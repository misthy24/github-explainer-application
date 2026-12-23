const GITHUB_API_BASE = 'https://api.github.com';

const MAX_CONTEXT_FILES = 14;
const MAX_CHARS_PER_FILE = 6000;
const MAX_TOTAL_CONTEXT_CHARS = 55000;
const MAX_SINGLE_FILE_BYTES = 350 * 1024; // 350 KB cap for viewer

const IGNORED_DIRS = [
  'node_modules/',
  '.git/',
  'dist/',
  'build/',
  '.next/',
  '.nuxt/',
  'coverage/',
  '__pycache__/',
  '.venv/',
  'venv/',
  'target/',
  'vendor/',
  '.idea/',
  '.vscode/',
];

const IGNORED_FILES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lockb',
  'poetry.lock',
  'cargo.lock',
  'gemfile.lock',
  'composer.lock',
  '.ds_store',
  'thumbs.db',
]);

const BINARY_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.svg', '.bmp', '.avif',
  '.woff', '.woff2', '.ttf', '.eot', '.otf',
  '.pdf', '.zip', '.tar', '.gz', '.7z', '.rar',
  '.mp3', '.mp4', '.wav', '.avi', '.mov', '.webm',
  '.exe', '.dll', '.so', '.dylib', '.bin', '.wasm', '.pyc', '.class', '.jar',
  '.sqlite', '.db',
]);

export class GitHubApiError extends Error {
  constructor(message, statusCode = 500, code = 'GITHUB_ERROR') {
    super(message);
    this.name = 'GitHubApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function parseGitHubUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new GitHubApiError('Please provide a GitHub repository URL.', 400, 'INVALID_URL');
  }

  let input = rawUrl.trim();
  if (!/^https?:\/\//i.test(input)) {
    if (/^github\.com\//i.test(input)) {
      input = `https://${input}`;
    } else {
      throw new GitHubApiError(
        'Invalid URL format. Expected https://github.com/owner/repository',
        400,
        'INVALID_URL'
      );
    }
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    throw new GitHubApiError(
      'Invalid URL format. Expected https://github.com/owner/repository',
      400,
      'INVALID_URL'
    );
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') {
    throw new GitHubApiError(
      'Only public github.com repository URLs are supported.',
      400,
      'INVALID_HOST'
    );
  }

  const segments = parsed.pathname
    .replace(/\.git$/i, '')
    .split('/')
    .filter(Boolean);

  if (segments.length < 2) {
    throw new GitHubApiError(
      'Repository URL must include both owner and repository name (e.g., https://github.com/expressjs/express).',
      400,
      'INVALID_REPO_PATH'
    );
  }

  const [owner, repo] = segments;
  const validSegment = /^[A-Za-z0-9_.-]+$/;
  if (!validSegment.test(owner) || !validSegment.test(repo)) {
    throw new GitHubApiError('Invalid GitHub owner or repository name.', 400, 'INVALID_REPO_PATH');
  }

  return {
    owner,
    repo,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
  };
}

function getHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'RepoLens-AI-Hackathon-App',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function githubFetch(path) {
  const url = `${GITHUB_API_BASE}${path}`;
  let response;

  try {
    response = await fetch(url, { headers: getHeaders() });
  } catch (err) {
    throw new GitHubApiError(
      `Network error contacting GitHub API: ${err.message}`,
      502,
      'GITHUB_NETWORK_ERROR'
    );
  }

  if (!response.ok) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    const resetEpoch = response.headers.get('x-ratelimit-reset');
    let bodyMessage = '';

    try {
      const errJson = await response.json();
      bodyMessage = errJson?.message || '';
    } catch {
      bodyMessage = response.statusText;
    }

    if (response.status === 404) {
      throw new GitHubApiError(
        'Repository or file not found. Make sure the repository exists and is public.',
        404,
        'NOT_FOUND'
      );
    }

    if (response.status === 403 && remaining === '0') {
      const resetTime = resetEpoch
        ? new Date(Number(resetEpoch) * 1000).toLocaleTimeString()
        : 'soon';
      throw new GitHubApiError(
        `GitHub API rate limit exceeded. Limit resets at ${resetTime}. Add a GITHUB_TOKEN in backend/.env for higher limits.`,
        429,
        'RATE_LIMITED'
      );
    }

    if (response.status === 429) {
      throw new GitHubApiError(
        'GitHub API rate limit exceeded. Please try again shortly or configure GITHUB_TOKEN.',
        429,
        'RATE_LIMITED'
      );
    }

    throw new GitHubApiError(
      `GitHub API error (${response.status}): ${bodyMessage || response.statusText}`,
      response.status,
      'GITHUB_API_ERROR'
    );
  }

  return response.json();
}

export async function getRepoMetadata(owner, repo) {
  const data = await githubFetch(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);

  if (data.private) {
    throw new GitHubApiError(
      'Private repositories are not supported. Please enter a public GitHub repository URL.',
      403,
      'PRIVATE_REPO'
    );
  }

  let languages = {};
  try {
    languages = await githubFetch(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`
    );
  } catch {
    languages = data.language ? { [data.language]: 1 } : {};
  }

  return {
    name: data.name,
    fullName: data.full_name,
    owner: {
      login: data.owner?.login || owner,
      avatarUrl: data.owner?.avatar_url || '',
      url: data.owner?.html_url || '',
    },
    description: data.description || 'No description provided on GitHub.',
    stars: data.stargazers_count ?? 0,
    forks: data.forks_count ?? 0,
    watchers: data.subscribers_count ?? data.watchers_count ?? 0,
    openIssues: data.open_issues_count ?? 0,
    primaryLanguage: data.language || 'Unknown',
    languages,
    defaultBranch: data.default_branch || 'main',
    visibility: data.visibility || 'public',
    topics: Array.isArray(data.topics) ? data.topics : [],
    license: data.license?.spdx_id || data.license?.name || 'Not specified',
    htmlUrl: data.html_url,
    homepage: data.homepage || '',
    updatedAt: data.updated_at,
    sizeKb: data.size ?? 0,
  };
}

export async function getRepoTree(owner, repo, branch) {
  const data = await githubFetch(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`
  );

  const rawTree = Array.isArray(data.tree) ? data.tree : [];

  const filteredFlat = rawTree
    .filter((item) => {
      const lower = item.path.toLowerCase();
      return !IGNORED_DIRS.some((dir) => lower.startsWith(dir) || lower.includes(`/${dir}`));
    })
    .slice(0, 2500)
    .map((item) => ({
      path: item.path,
      type: item.type, // 'blob' or 'tree'
      size: item.size ?? 0,
      sha: item.sha,
    }));

  return {
    truncated: Boolean(data.truncated) || rawTree.length > 2500,
    totalItems: rawTree.length,
    flat: filteredFlat,
    nested: buildNestedTree(filteredFlat),
  };
}

export function buildNestedTree(flatItems) {
  const root = [];
  const dirMap = new Map();

  for (const item of flatItems) {
    const parts = item.path.split('/');
    const name = parts[parts.length - 1];
    const parentPath = parts.slice(0, -1).join('/');

    const node = {
      name,
      path: item.path,
      type: item.type === 'tree' ? 'dir' : 'file',
      size: item.size ?? 0,
      ...(item.type === 'tree' ? { children: [] } : {}),
    };

    if (item.type === 'tree') {
      dirMap.set(item.path, node);
    }

    if (!parentPath) {
      root.push(node);
    } else {
      const parent = dirMap.get(parentPath);
      if (parent && parent.children) {
        parent.children.push(node);
      } else {
        root.push(node);
      }
    }
  }

  const sortNodes = (nodes) => {
    nodes.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'dir' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
    for (const node of nodes) {
      if (node.children) {
        sortNodes(node.children);
      }
    }
  };

  sortNodes(root);
  return root;
}

function getExtension(filePath) {
  const base = filePath.split('/').pop() || '';
  const idx = base.lastIndexOf('.');
  return idx >= 0 ? base.slice(idx).toLowerCase() : '';
}

function isBinaryPath(filePath) {
  const ext = getExtension(filePath);
  return BINARY_EXTENSIONS.has(ext);
}

export async function getFileContent(owner, repo, filePath, ref) {
  if (!filePath || typeof filePath !== 'string') {
    throw new GitHubApiError('File path is required.', 400, 'INVALID_FILE_PATH');
  }

  if (isBinaryPath(filePath)) {
    return {
      path: filePath,
      name: filePath.split('/').pop(),
      size: 0,
      isBinary: true,
      truncated: false,
      content: '',
      message: 'Binary file preview is not supported.',
    };
  }

  const encodedPath = filePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  // Prefer raw.githubusercontent.com when branch/ref is known to avoid burning GitHub REST API rate limits
  if (ref) {
    try {
      const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(ref)}/${encodedPath}`;
      const rawResp = await fetch(rawUrl, {
        headers: { 'User-Agent': 'RepoLens-AI-Hackathon-App' },
      });

      if (rawResp.ok) {
        const contentLen = Number(rawResp.headers.get('content-length') || 0);
        if (contentLen > MAX_SINGLE_FILE_BYTES) {
          return {
            path: filePath,
            name: filePath.split('/').pop(),
            size: contentLen,
            isBinary: false,
            truncated: true,
            content: `// File is ${(contentLen / 1024).toFixed(1)} KB, which exceeds the ${(MAX_SINGLE_FILE_BYTES / 1024).toFixed(0)} KB viewer limit.`,
            htmlUrl: `https://github.com/${owner}/${repo}/blob/${ref}/${encodedPath}`,
          };
        }

        const text = await rawResp.text();
        const byteSize = Buffer.byteLength(text, 'utf8');
        if (byteSize > MAX_SINGLE_FILE_BYTES) {
          return {
            path: filePath,
            name: filePath.split('/').pop(),
            size: byteSize,
            isBinary: false,
            truncated: true,
            content: `// File is ${(byteSize / 1024).toFixed(1)} KB, which exceeds the ${(MAX_SINGLE_FILE_BYTES / 1024).toFixed(0)} KB viewer limit.`,
            htmlUrl: `https://github.com/${owner}/${repo}/blob/${ref}/${encodedPath}`,
          };
        }

        if (text.includes('\u0000')) {
          return {
            path: filePath,
            name: filePath.split('/').pop(),
            size: byteSize,
            isBinary: true,
            truncated: false,
            content: '',
            message: 'Binary file preview is not supported.',
            htmlUrl: `https://github.com/${owner}/${repo}/blob/${ref}/${encodedPath}`,
          };
        }

        return {
          path: filePath,
          name: filePath.split('/').pop(),
          size: byteSize,
          isBinary: false,
          truncated: false,
          content: text,
          htmlUrl: `https://github.com/${owner}/${repo}/blob/${ref}/${encodedPath}`,
        };
      }
    } catch {
      // Fall back to GitHub REST API below
    }
  }

  const query = ref ? `?ref=${encodeURIComponent(ref)}` : '';
  const data = await githubFetch(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}${query}`
  );

  if (Array.isArray(data) || data.type !== 'file') {
    throw new GitHubApiError('Selected path is a directory, not a file.', 400, 'NOT_A_FILE');
  }

  if ((data.size ?? 0) > MAX_SINGLE_FILE_BYTES) {
    return {
      path: data.path,
      name: data.name,
      size: data.size,
      isBinary: false,
      truncated: true,
      content: `// File is ${(data.size / 1024).toFixed(1)} KB, which exceeds the ${(MAX_SINGLE_FILE_BYTES / 1024).toFixed(0)} KB viewer limit.`,
      htmlUrl: data.html_url,
    };
  }

  let decoded = '';
  if (data.content && data.encoding === 'base64') {
    decoded = Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf8');
  } else if (data.download_url) {
    const rawResp = await fetch(data.download_url, { headers: getHeaders() });
    decoded = await rawResp.text();
  }

  // Check for null bytes indicating undetected binary content
  if (decoded.includes('\u0000')) {
    return {
      path: data.path,
      name: data.name,
      size: data.size,
      isBinary: true,
      truncated: false,
      content: '',
      message: 'Binary file preview is not supported.',
      htmlUrl: data.html_url,
    };
  }

  return {
    path: data.path,
    name: data.name,
    size: data.size ?? decoded.length,
    isBinary: false,
    truncated: false,
    content: decoded,
    htmlUrl: data.html_url,
  };
}

function scoreFileImportance(filePath) {
  const lower = filePath.toLowerCase();
  const fileName = lower.split('/').pop() || '';
  const depth = lower.split('/').length - 1;

  if (IGNORED_FILES.has(fileName)) return -100;
  if (lower.endsWith('.min.js') || lower.endsWith('.min.css')) return -100;
  if (isBinaryPath(lower)) return -100;
  if (lower.includes('/test/') || lower.includes('/tests/') || lower.includes('__tests__/')) {
    return -10;
  }

  let score = 0;

  // High-value docs and manifests
  if (/^readme(\.\w+)?$/i.test(fileName) && depth === 0) score += 200;
  else if (/^readme(\.\w+)?$/i.test(fileName)) score += 90;

  const manifests = [
    'package.json',
    'requirements.txt',
    'pyproject.toml',
    'cargo.toml',
    'go.mod',
    'pom.xml',
    'build.gradle',
    'gemfile',
    'composer.json',
    'dockerfile',
    'docker-compose.yml',
    'docker-compose.yaml',
  ];
  if (manifests.includes(fileName)) score += depth === 0 ? 180 : 120;

  const configs = [
    'tsconfig.json',
    'vite.config.js',
    'vite.config.ts',
    'next.config.js',
    'next.config.mjs',
    'webpack.config.js',
    '.env.example',
  ];
  if (configs.includes(fileName)) score += 110;

  // Entry points & core application files
  const entryNames = [
    'index.js',
    'index.ts',
    'index.jsx',
    'index.tsx',
    'main.js',
    'main.ts',
    'main.py',
    'main.go',
    'main.rs',
    'app.js',
    'app.ts',
    'app.py',
    'app.jsx',
    'app.tsx',
    'server.js',
    'server.ts',
    'application.js',
    'router.js',
    'manage.py',
    'lib.rs',
  ];
  if (entryNames.includes(fileName)) score += 100;

  // Core source folders
  const keyDirs = ['src/', 'lib/', 'app/', 'server/', 'api/', 'routes/', 'services/', 'controllers/', 'core/', 'cmd/', 'pkg/'];
  if (keyDirs.some((dir) => lower.startsWith(dir) || lower.includes(`/${dir}`))) {
    score += 45;
  }

  // Code file extensions
  const codeExts = new Set(['.js', '.jsx', '.ts', '.tsx', '.py', '.go', '.rs', '.java', '.rb', '.php', '.cs', '.cpp', '.c']);
  if (codeExts.has(getExtension(lower))) {
    score += 25;
  }

  // Prefer shallower files slightly
  score -= depth * 6;

  return score;
}

export async function collectImportantFiles(owner, repo, branch, flatTree) {
  const candidates = flatTree
    .filter((item) => item.type === 'blob' && (item.size ?? 0) <= MAX_SINGLE_FILE_BYTES)
    .map((item) => ({
      ...item,
      score: scoreFileImportance(item.path),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CONTEXT_FILES);

  const fetched = [];
  let totalChars = 0;

  // Fetch in small batches to stay polite and fast
  const batchSize = 5;
  for (let i = 0; i < candidates.length; i += batchSize) {
    if (totalChars >= MAX_TOTAL_CONTEXT_CHARS) break;

    const batch = candidates.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map((file) => getFileContent(owner, repo, file.path, branch))
    );

    for (const res of results) {
      if (res.status !== 'fulfilled') continue;
      const file = res.value;
      if (file.isBinary || !file.content) continue;

      const remainingBudget = MAX_TOTAL_CONTEXT_CHARS - totalChars;
      if (remainingBudget <= 300) break;

      const limit = Math.min(MAX_CHARS_PER_FILE, remainingBudget);
      const snippet =
        file.content.length > limit
          ? `${file.content.slice(0, limit)}\n// ... [truncated for analysis]`
          : file.content;

      totalChars += snippet.length;
      fetched.push({
        path: file.path,
        size: file.size,
        content: snippet,
        truncated: file.content.length > limit,
      });
    }
  }

  return fetched;
}
