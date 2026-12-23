import React from 'react';
import {
  Sparkles,
  GitBranch,
  GraduationCap,
  Code2,
  Download,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

export default function Navbar({
  repoMetadata,
  mode,
  onModeChange,
  onBackHome,
  onExportMarkdown,
  health,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="group flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/20 transition-transform group-hover:scale-105">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">
                  RepoLens <span className="text-indigo-400">AI</span>
                </span>
                <span className="hidden rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300 sm:inline-block">
                  Gemini Powered
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                Understand Any Codebase. Instantly.
              </p>
            </div>
          </button>

          {repoMetadata && (
            <>
              <div className="hidden h-6 w-px bg-slate-800 md:block" />
              <div className="hidden items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1.5 md:flex">
                <GitBranch className="h-3.5 w-3.5 text-indigo-400" />
                <span className="text-xs font-medium text-slate-200">
                  {repoMetadata.fullName}
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  {repoMetadata.defaultBranch}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {health && !health.geminiConfigured && (
            <span
              title="Set GEMINI_API_KEY in backend/.env"
              className="hidden items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300 lg:inline-flex"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Gemini Key Missing
            </span>
          )}

          {health?.geminiConfigured && !repoMetadata && (
            <span className="hidden items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 sm:inline-flex">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Gemini Ready
            </span>
          )}

          {repoMetadata && (
            <>
              {/* Beginner vs Developer Mode Toggle */}
              <div
                className="flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5"
                role="group"
                aria-label="Explanation mode"
              >
                <button
                  type="button"
                  onClick={() => onModeChange('beginner')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    mode === 'beginner'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Beginner</span>
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('developer')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    mode === 'developer'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Developer</span>
                </button>
              </div>

              {onExportMarkdown && (
                <button
                  type="button"
                  onClick={onExportMarkdown}
                  className="hidden items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800 sm:inline-flex"
                >
                  <Download className="h-3.5 w-3.5 text-indigo-400" />
                  Export MD
                </button>
              )}

              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">New Repo</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
