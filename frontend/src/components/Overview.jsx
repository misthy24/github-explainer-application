import React from 'react';
import {
  Star,
  GitFork,
  Eye,
  Code,
  Globe,
  GitBranch,
  Scale,
  ExternalLink,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  FolderOpen,
  FileText,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

function formatNumber(n) {
  if (typeof n !== 'number') return '0';
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

const LANG_COLORS = [
  'bg-indigo-500',
  'bg-blue-500',
  'bg-purple-500',
  'bg-cyan-500',
  'bg-emerald-500',
  'bg-amber-500',
];

export default function Overview({
  metadata,
  analysis,
  mode,
  onSelectFile,
  onNavigateTab,
}) {
  const overview = analysis?.overview || {};
  const languages = metadata?.languages || {};
  const totalBytes = Object.values(languages).reduce((sum, val) => sum + val, 0);
  const languageEntries = Object.entries(languages)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const explanationText =
    mode === 'beginner'
      ? overview.beginnerExplanation || overview.summary
      : overview.developerExplanation || overview.summary;

  return (
    <div className="space-y-6">
      {/* Top Repository Banner */}
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex items-start gap-4">
            {metadata.owner?.avatarUrl && (
              <img
                src={metadata.owner.avatarUrl}
                alt={metadata.owner.login}
                className="h-14 w-14 rounded-xl border border-slate-700/80 bg-slate-800 object-cover"
              />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-white sm:text-2xl">
                  {metadata.fullName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium capitalize text-emerald-300">
                  <Globe className="h-3 w-3" />
                  {metadata.visibility || 'public'}
                </span>
                {analysis?.architecture?.pattern && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
                    <Layers className="h-3 w-3" />
                    {analysis.architecture.pattern}
                  </span>
                )}
              </div>
              <p className="mt-1.5 max-w-3xl text-sm text-slate-300">
                {metadata.description}
              </p>

              {metadata.topics?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {metadata.topics.slice(0, 8).map((topic) => (
                    <span
                      key={topic}
                      className="rounded-md border border-slate-700/70 bg-slate-800/70 px-2 py-0.5 text-[11px] text-slate-300"
                    >
                      #{topic}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <a
            href={metadata.htmlUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800"
          >
            View on GitHub
            <ExternalLink className="h-3.5 w-3.5 text-indigo-400" />
          </a>
        </div>

        {/* Stat Pills */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Star className="h-3.5 w-3.5 text-amber-400" />
              Stars
            </div>
            <p className="mt-1 text-lg font-bold text-white">{formatNumber(metadata.stars)}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <GitFork className="h-3.5 w-3.5 text-blue-400" />
              Forks
            </div>
            <p className="mt-1 text-lg font-bold text-white">{formatNumber(metadata.forks)}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Eye className="h-3.5 w-3.5 text-purple-400" />
              Watchers
            </div>
            <p className="mt-1 text-lg font-bold text-white">{formatNumber(metadata.watchers)}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Code className="h-3.5 w-3.5 text-indigo-400" />
              Primary Lang
            </div>
            <p className="mt-1 truncate text-base font-bold text-white">
              {metadata.primaryLanguage}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <GitBranch className="h-3.5 w-3.5 text-cyan-400" />
              Default Branch
            </div>
            <p className="mt-1 truncate font-mono text-sm font-bold text-white">
              {metadata.defaultBranch}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Scale className="h-3.5 w-3.5 text-emerald-400" />
              License
            </div>
            <p className="mt-1 truncate text-sm font-bold text-white">{metadata.license}</p>
          </div>
        </div>

        {/* Language Breakdown Bar */}
        {totalBytes > 0 && languageEntries.length > 0 && (
          <div className="mt-5">
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-800">
              {languageEntries.map(([lang, bytes], idx) => (
                <div
                  key={lang}
                  style={{ width: `${Math.max((bytes / totalBytes) * 100, 1.5)}%` }}
                  className={LANG_COLORS[idx % LANG_COLORS.length]}
                  title={`${lang}: ${((bytes / totalBytes) * 100).toFixed(1)}%`}
                />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
              {languageEntries.map(([lang, bytes], idx) => (
                <span key={lang} className="inline-flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${LANG_COLORS[idx % LANG_COLORS.length]}`}
                  />
                  <span className="text-slate-200">{lang}</span>
                  <span>{((bytes / totalBytes) * 100).toFixed(1)}%</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Gemini Project Explanation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              <h2 className="text-base font-semibold text-white">
                What Does This Project Do?
              </h2>
            </div>
            <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium capitalize text-indigo-300">
              {mode} Mode
            </span>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-200">
            {overview.summary}
          </p>

          {explanationText && explanationText !== overview.summary && (
            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                {mode === 'beginner' ? 'Beginner Breakdown' : 'Technical Overview'}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                {explanationText}
              </p>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                Problem Solved
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {overview.problemSolved || 'Not explicitly specified.'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-purple-400">
                Who Should Use It
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {overview.targetAudience || 'Developers working with this technology stack.'}
              </p>
            </div>
          </div>
        </div>

        {/* Major Functionalities */}
        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
          <h2 className="text-base font-semibold text-white">Major Functionalities</h2>
          <ul className="mt-4 space-y-2.5">
            {(overview.majorFunctionalities || []).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => onNavigateTab('architecture')}
              className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/20"
            >
              View Architecture Diagram
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('chat')}
              className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 py-1.5 text-xs font-medium text-purple-300 transition hover:bg-purple-500/20"
            >
              Ask RepoLens AI
            </button>
          </div>
        </div>
      </div>

      {/* Key Folders & Important Files */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-5 w-5 text-blue-400" />
            <h2 className="text-base font-semibold text-white">Key Folders</h2>
          </div>
          <div className="mt-4 space-y-3">
            {(analysis?.folders || []).map((folder, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-xs font-semibold text-blue-300">
                    {folder.path}
                  </code>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                    {folder.importance || 'Medium'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {folder.purpose}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-purple-400" />
              <h2 className="text-base font-semibold text-white">Important Files</h2>
            </div>
            <span className="text-[11px] text-slate-400">Click a file to inspect & explain</span>
          </div>
          <div className="mt-4 space-y-3">
            {(analysis?.importantFiles || []).map((file, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectFile(file.path)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 text-left transition hover:border-indigo-500/50 hover:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-xs font-semibold text-indigo-300">
                    {file.path}
                  </code>
                  <span className="rounded border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                    {file.role || 'Core File'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {file.responsibility}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Codebase Health Insights & Missing Info */}
      {(analysis?.healthInsights || analysis?.missingInformation?.length > 0) && (
        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-400" />
              <h2 className="text-base font-semibold text-white">
                Codebase Health Insights & Improvements
              </h2>
            </div>
            <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-[11px] text-amber-300">
              AI-generated observations, not verified security findings
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {(analysis?.healthInsights?.improvements || []).map((imp, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-amber-400" />
                    <h3 className="text-xs font-semibold text-white">{imp.title}</h3>
                  </div>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                    {imp.priority || 'Medium'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {imp.description}
                </p>
              </div>
            ))}
          </div>

          {analysis?.missingInformation?.length > 0 && (
            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                Analysis Scope & Missing Context
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-400">
                {analysis.missingInformation.map((gap, idx) => (
                  <li key={idx}>{gap}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
