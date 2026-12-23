const API_BASE = '/api';

export class ApiError extends Error {
  constructor(message, status, code, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (err) {
    throw new ApiError(
      'Unable to reach the RepoLens AI backend server. Make sure Express is running on port 5000.',
      0,
      'NETWORK_ERROR'
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error || `Request failed with status ${response.status}`,
      response.status,
      data?.code || 'API_ERROR',
      data
    );
  }

  return data;
}

export function checkHealth() {
  return request('/health');
}

export function analyzeRepository(repoUrl, forceRefresh = false) {
  return request('/repo/analyze', {
    method: 'POST',
    body: JSON.stringify({ repoUrl, forceRefresh }),
  });
}

export function fetchRepoTree(url, branch) {
  const params = new URLSearchParams({ url });
  if (branch) params.set('branch', branch);
  return request(`/repo/tree?${params.toString()}`);
}

export function fetchFileContent(url, path, branch) {
  const params = new URLSearchParams({ url, path });
  if (branch) params.set('branch', branch);
  return request(`/repo/file?${params.toString()}`);
}

export function explainFile({ repoUrl, path, content, mode = 'developer' }) {
  return request('/ai/explain', {
    method: 'POST',
    body: JSON.stringify({ repoUrl, path, content, mode }),
  });
}

export function sendChatMessage({ repoUrl, message, history, mode = 'developer' }) {
  return request('/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ repoUrl, message, history, mode }),
  });
}
