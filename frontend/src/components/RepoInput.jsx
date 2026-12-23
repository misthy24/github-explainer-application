import React, { useState } from 'react';
import { Search, Sparkles, Loader2, AlertCircle, ArrowRight } from 'lucide-react';

const EXAMPLE_REPOS = [
  { label: 'expressjs/express', url: 'https://github.com/expressjs/express' },
  { label: 'pallets/flask', url: 'https://github.com/pallets/flask' },
  { label: 'axios/axios', url: 'https://github.com/axios/axios' },
];

export default function RepoInput({ onAnalyze, isLoading, error }) {
  const [url, setUrl] = useState('');
  const [validationError, setValidationError] = useState('');

  const validateUrl = (value) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return 'Please enter a public GitHub repository URL.';
    }
    const pattern = /^(https?:\/\/)?(www\.)?github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/i;
    if (!pattern.test(trimmed)) {
      return 'Enter a valid GitHub URL like https://github.com/expressjs/express';
    }
    return '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const err = validateUrl(url);
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError('');
    onAnalyze(url.trim());
  };

  const handleExampleClick = (exampleUrl) => {
    setUrl(exampleUrl);
    setValidationError('');
    onAnalyze(exampleUrl);
  };

  const displayError = validationError || error;

  return (
    <div className="w-full max-w-3xl">
      <form onSubmit={handleSubmit} className="relative">
        <div className="group flex flex-col gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-2 shadow-2xl shadow-indigo-950/40 transition focus-within:border-indigo-500/60 focus-within:ring-2 focus-within:ring-indigo-500/20 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-3 px-3 py-1.5">
            <Search className="h-5 w-5 shrink-0 text-slate-400 group-focus-within:text-indigo-400" />
            <input
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (validationError) setValidationError('');
              }}
              placeholder="https://github.com/expressjs/express"
              disabled={isLoading}
              aria-label="GitHub repository URL"
              className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none sm:text-base"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:from-blue-500 hover:via-indigo-500 hover:to-purple-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Repo...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Analyze Repository
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Example Repositories */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
        <span className="text-slate-400">Try an example repository:</span>
        {EXAMPLE_REPOS.map((repo) => (
          <button
            key={repo.url}
            type="button"
            disabled={isLoading}
            onClick={() => handleExampleClick(repo.url)}
            className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 font-mono text-xs text-indigo-300 transition hover:border-indigo-500/50 hover:bg-indigo-500/10 hover:text-indigo-200 disabled:opacity-50"
          >
            {repo.label}
          </button>
        ))}
      </div>

      {/* Loading Status Pipeline */}
      {isLoading && (
        <div className="mt-6 rounded-xl border border-indigo-500/30 bg-indigo-950/30 p-4 text-left">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
            <div>
              <p className="text-sm font-medium text-indigo-200">
                Fetching repository metadata, folder tree & key source files...
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Google Gemini is analyzing the architecture, dependencies, and execution flow. This typically takes 8–18 seconds.
              </p>
            </div>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
          </div>
        </div>
      )}

      {/* Error Display */}
      {displayError && !isLoading && (
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-500/35 bg-rose-950/30 p-4 text-left text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <p className="font-semibold text-rose-100">Analysis Could Not Complete</p>
            <p className="mt-1 text-xs leading-relaxed text-rose-200/90">{displayError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
