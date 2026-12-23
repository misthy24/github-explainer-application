import { Router } from 'express';
import {
  parseGitHubUrl,
  getRepoMetadata,
  getRepoTree,
  getFileContent,
  collectImportantFiles,
  GitHubApiError,
} from '../services/githubService.js';
import { analyzeRepository, GeminiServiceError } from '../services/geminiService.js';
import { repoCache } from '../services/cacheService.js';

const router = Router();

function resolveOwnerRepo({ url, repoUrl, owner, repo }) {
  if (repoUrl || url) {
    return parseGitHubUrl(repoUrl || url);
  }
  if (owner && repo) {
    return parseGitHubUrl(`https://github.com/${owner}/${repo}`);
  }
  throw new GitHubApiError('Provide either a GitHub repoUrl or owner and repo.', 400, 'INVALID_PARAMS');
}

router.post('/analyze', async (req, res, next) => {
  try {
    const { repoUrl, forceRefresh = false } = req.body || {};
    const { owner, repo, canonicalUrl } = parseGitHubUrl(repoUrl);

    if (!forceRefresh) {
      const cached = repoCache.getRepo(owner, repo);
      if (cached && cached.analysis) {
        return res.json({
          cached: true,
          repoUrl: canonicalUrl,
          metadata: cached.metadata,
          tree: cached.tree.nested,
          treeStats: {
            totalItems: cached.tree.totalItems,
            truncated: cached.tree.truncated,
          },
          sampledFiles: cached.importantFiles.map((f) => ({
            path: f.path,
            size: f.size,
            truncated: f.truncated,
          })),
          analysis: cached.analysis,
          analyzedAt: cached.analyzedAt,
        });
      }
    }

    const metadata = await getRepoMetadata(owner, repo);
    const tree = await getRepoTree(owner, repo, metadata.defaultBranch);
    const importantFiles = await collectImportantFiles(
      owner,
      repo,
      metadata.defaultBranch,
      tree.flat
    );

    // Cache fetched GitHub files so individual clicks & chat can reuse them
    for (const file of importantFiles) {
      if (!file.truncated) {
        repoCache.setFile(owner, repo, metadata.defaultBranch, file.path, {
          path: file.path,
          name: file.path.split('/').pop(),
          size: file.size,
          isBinary: false,
          truncated: false,
          content: file.content,
        });
      }
    }

    let analysis;
    try {
      analysis = await analyzeRepository({
        metadata,
        flatTree: tree.flat,
        importantFiles,
      });
    } catch (aiErr) {
      // Save GitHub data in cache even if Gemini failed (e.g. missing API key)
      repoCache.setRepo(owner, repo, {
        metadata,
        tree,
        importantFiles,
        analysis: null,
        analyzedAt: null,
      });

      if (aiErr instanceof GeminiServiceError) {
        return res.status(aiErr.statusCode).json({
          error: aiErr.message,
          code: aiErr.code,
          repoUrl: canonicalUrl,
          metadata,
          tree: tree.nested,
        });
      }
      throw aiErr;
    }

    const analyzedAt = new Date().toISOString();
    repoCache.setRepo(owner, repo, {
      metadata,
      tree,
      importantFiles,
      analysis,
      analyzedAt,
    });

    return res.json({
      cached: false,
      repoUrl: canonicalUrl,
      metadata,
      tree: tree.nested,
      treeStats: {
        totalItems: tree.totalItems,
        truncated: tree.truncated,
      },
      sampledFiles: importantFiles.map((f) => ({
        path: f.path,
        size: f.size,
        truncated: f.truncated,
      })),
      analysis,
      analyzedAt,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/tree', async (req, res, next) => {
  try {
    const { url, owner: qOwner, repo: qRepo, branch } = req.query;
    const { owner, repo } = resolveOwnerRepo({ url, owner: qOwner, repo: qRepo });

    const cached = repoCache.getRepo(owner, repo);
    if (cached?.tree && (!branch || branch === cached.metadata.defaultBranch)) {
      return res.json({
        cached: true,
        branch: cached.metadata.defaultBranch,
        truncated: cached.tree.truncated,
        totalItems: cached.tree.totalItems,
        tree: cached.tree.nested,
      });
    }

    const metadata = cached?.metadata || (await getRepoMetadata(owner, repo));
    const targetBranch = branch || metadata.defaultBranch;
    const tree = await getRepoTree(owner, repo, targetBranch);

    return res.json({
      cached: false,
      branch: targetBranch,
      truncated: tree.truncated,
      totalItems: tree.totalItems,
      tree: tree.nested,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/file', async (req, res, next) => {
  try {
    const { url, owner: qOwner, repo: qRepo, path, branch } = req.query;
    if (!path || typeof path !== 'string') {
      throw new GitHubApiError('Query parameter "path" is required.', 400, 'MISSING_PATH');
    }

    const { owner, repo } = resolveOwnerRepo({ url, owner: qOwner, repo: qRepo });
    const cachedRepo = repoCache.getRepo(owner, repo);
    const targetBranch = branch || cachedRepo?.metadata?.defaultBranch;

    const cachedFile = repoCache.getFile(owner, repo, targetBranch, path);
    if (cachedFile) {
      return res.json({
        cached: true,
        file: cachedFile,
      });
    }

    const file = await getFileContent(owner, repo, path, targetBranch);
    repoCache.setFile(owner, repo, targetBranch, path, file);

    return res.json({
      cached: false,
      file,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
