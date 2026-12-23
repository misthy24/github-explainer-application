const DEFAULT_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_REPOS = 20;

class RepoCache {
  constructor() {
    this.repos = new Map();
    this.fileContents = new Map();
    this.fileExplanations = new Map();
  }

  _repoKey(owner, repo) {
    return `${owner.toLowerCase()}/${repo.toLowerCase()}`;
  }

  _isExpired(entry) {
    return !entry || Date.now() > entry.expiresAt;
  }

  getRepo(owner, repo) {
    const key = this._repoKey(owner, repo);
    const entry = this.repos.get(key);
    if (this._isExpired(entry)) {
      this.repos.delete(key);
      return null;
    }
    return entry.value;
  }

  setRepo(owner, repo, value) {
    const key = this._repoKey(owner, repo);
    if (this.repos.size >= MAX_REPOS && !this.repos.has(key)) {
      const oldestKey = this.repos.keys().next().value;
      this.repos.delete(oldestKey);
    }
    this.repos.set(key, {
      value,
      expiresAt: Date.now() + DEFAULT_TTL_MS,
    });
  }

  getFile(owner, repo, branch, path) {
    const key = `${this._repoKey(owner, repo)}:${branch || 'default'}:${path}`;
    const entry = this.fileContents.get(key);
    if (this._isExpired(entry)) {
      this.fileContents.delete(key);
      return null;
    }
    return entry.value;
  }

  setFile(owner, repo, branch, path, value) {
    const key = `${this._repoKey(owner, repo)}:${branch || 'default'}:${path}`;
    if (this.fileContents.size >= 250) {
      const oldestKey = this.fileContents.keys().next().value;
      this.fileContents.delete(oldestKey);
    }
    this.fileContents.set(key, {
      value,
      expiresAt: Date.now() + DEFAULT_TTL_MS,
    });
  }

  getExplanation(owner, repo, path, mode) {
    const key = `${this._repoKey(owner, repo)}:${path}:${mode}`;
    const entry = this.fileExplanations.get(key);
    if (this._isExpired(entry)) {
      this.fileExplanations.delete(key);
      return null;
    }
    return entry.value;
  }

  setExplanation(owner, repo, path, mode, value) {
    const key = `${this._repoKey(owner, repo)}:${path}:${mode}`;
    if (this.fileExplanations.size >= 250) {
      const oldestKey = this.fileExplanations.keys().next().value;
      this.fileExplanations.delete(oldestKey);
    }
    this.fileExplanations.set(key, {
      value,
      expiresAt: Date.now() + DEFAULT_TTL_MS,
    });
  }
}

export const repoCache = new RepoCache();
