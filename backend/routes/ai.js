import { Router } from 'express';
import {
  parseGitHubUrl,
  getRepoMetadata,
  getRepoTree,
  getFileContent,
  collectImportantFiles,
  GitHubApiError,
} from '../services/githubService.js';
import {
  explainFile,
  chatWithRepository,
} from '../services/geminiService.js';
import { repoCache } from '../services/cacheService.js';

const router = Router();

function resolveOwnerRepo({ repoUrl, owner, repo }) {
  if (repoUrl) {
    return parseGitHubUrl(repoUrl);
  }
  if (owner && repo) {
    return parseGitHubUrl(`https://github.com/${owner}/${repo}`);
  }
  throw new GitHubApiError('Provide repoUrl or owner and repo.', 400, 'INVALID_PARAMS');
}

router.post('/explain', async (req, res, next) => {
  try {
    const { repoUrl, owner: bOwner, repo: bRepo, path, content, mode = 'developer' } = req.body || {};

    if (!path || typeof path !== 'string') {
      return res.status(400).json({ error: 'File path is required.', code: 'MISSING_PATH' });
    }

    const safeMode = mode === 'beginner' ? 'beginner' : 'developer';
    const { owner, repo } = resolveOwnerRepo({ repoUrl, owner: bOwner, repo: bRepo });

    const cachedExplanation = repoCache.getExplanation(owner, repo, path, safeMode);
    if (cachedExplanation) {
      return res.json({
        cached: true,
        explanation: cachedExplanation,
      });
    }

    let cachedRepo = repoCache.getRepo(owner, repo);
    const metadata = cachedRepo?.metadata || (await getRepoMetadata(owner, repo));

    let fileData;
    if (typeof content === 'string') {
      fileData = {
        path,
        name: path.split('/').pop(),
        size: Buffer.byteLength(content, 'utf8'),
        content,
        isBinary: false,
      };
    } else {
      const cachedFile = repoCache.getFile(owner, repo, metadata.defaultBranch, path);
      fileData = cachedFile || (await getFileContent(owner, repo, path, metadata.defaultBranch));
      repoCache.setFile(owner, repo, metadata.defaultBranch, path, fileData);
    }

    if (fileData.isBinary) {
      return res.status(400).json({
        error: 'Binary files cannot be explained as source code.',
        code: 'BINARY_FILE',
      });
    }

    const repoSummary = cachedRepo?.analysis?.overview?.summary || metadata.description;
    const explanation = await explainFile({
      metadata,
      file: fileData,
      mode: safeMode,
      repoSummary,
    });

    repoCache.setExplanation(owner, repo, path, safeMode, explanation);

    return res.json({
      cached: false,
      explanation,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/chat', async (req, res, next) => {
  try {
    const {
      repoUrl,
      owner: bOwner,
      repo: bRepo,
      message,
      history = [],
      mode = 'developer',
    } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Chat message cannot be empty.', code: 'EMPTY_MESSAGE' });
    }

    const { owner, repo } = resolveOwnerRepo({ repoUrl, owner: bOwner, repo: bRepo });

    let cachedRepo = repoCache.getRepo(owner, repo);
    if (!cachedRepo) {
      const metadata = await getRepoMetadata(owner, repo);
      const tree = await getRepoTree(owner, repo, metadata.defaultBranch);
      const importantFiles = await collectImportantFiles(
        owner,
        repo,
        metadata.defaultBranch,
        tree.flat
      );
      cachedRepo = {
        metadata,
        tree,
        importantFiles,
        analysis: null,
        analyzedAt: null,
      };
      repoCache.setRepo(owner, repo, cachedRepo);
    }

    const result = await chatWithRepository({
      metadata: cachedRepo.metadata,
      flatTree: cachedRepo.tree.flat,
      importantFiles: cachedRepo.importantFiles,
      analysis: cachedRepo.analysis,
      message: message.trim(),
      history,
      mode,
    });

    return res.json({
      repo: cachedRepo.metadata.fullName,
      ...result,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
