import React from 'react';
import {
  FolderTree,
  Network,
  MessageSquareCode,
  FileCode2,
  Terminal,
  ShieldAlert,
  Sparkles,
  KeyRound,
} from 'lucide-react';
import RepoInput from '../components/RepoInput';

const FEATURES = [
  {
    icon: Network,
    title: 'AI Architecture Analyzer',
    description:
      'Generates an interactive React Flow diagram from real modules, entry points, and file relationships.',
    color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  },
  {
    icon: FolderTree,
    title: 'Interactive File Explorer',
    description:
      'Browse the live repository tree, inspect syntax-highlighted code, and get Gemini explanations per file.',
    color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
  },
  {
    icon: MessageSquareCode,
    title: 'Repo-Aware AI Chat',
    description:
      'Ask questions grounded in the analyzed codebase—routing, startup flow, or how to add features.',
    color: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  },
  {
    icon: FileCode2,
    title: 'Beginner & Developer Modes',
    description:
      'Switch instantly between plain-English student explanations and deep technical breakdowns.',
    color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  },
  {
    icon: Terminal,
    title: 'Config-Based Setup Guide',
    description:
      'Extracts real install, build, and start commands directly from package.json and repo manifests.',
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    icon: ShieldAlert,
    title: 'Codebase Health Insights',
    description:
      'Highlights missing docs, complex modules, and actionable architectural improvements.',
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
];

export default function Home({ onAnalyze, isLoading, error, health }) {
  return (
    <main className="relative overflow-hidden">
      {/* Background radial glow */}
      <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center overflow-hidden blur-3xl">
        <div className="h-[360px] w-[780px] rounded-full bg-gradient-to-r from-blue-600/20 via-indigo-600/25 to-purple-600/20 opacity-80" />
      </div>

      <section className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-20 pt-14 text-center sm:px-6 sm:pt-20">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-medium text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          Powered by Google Gemini API & GitHub REST API
        </div>

        <h1 className="max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          Understand Any Codebase.{' '}
          <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
            Instantly.
          </span>
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
          Paste any public GitHub repository URL. RepoLens AI inspects the folder structure,
          samples critical source files, visualizes the real architecture, and answers your
          codebase questions in seconds.
        </p>

        {/* Configuration Notice if Gemini API Key is missing */}
        {health && !health.geminiConfigured && (
          <div className="mt-6 flex w-full max-w-3xl items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-950/30 p-4 text-left">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div className="text-xs leading-relaxed text-amber-200/90">
              <p className="font-semibold text-amber-100">
                Gemini API Key Configuration Required
              </p>
              <p className="mt-1">
                No <code className="rounded bg-amber-900/50 px-1.5 py-0.5 font-mono">GEMINI_API_KEY</code>{' '}
                was detected on the backend. Create a key in Google AI Studio, add it to{' '}
                <code className="rounded bg-amber-900/50 px-1.5 py-0.5 font-mono">backend/.env</code>, and
                restart the backend server to enable live AI analysis.
              </p>
            </div>
          </div>
        )}

        <div className="mt-8 flex w-full justify-center">
          <RepoInput onAnalyze={onAnalyze} isLoading={isLoading} error={error} />
        </div>

        {/* Feature Grid */}
        <div className="mt-16 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 transition hover:border-indigo-500/40 hover:bg-slate-900/90"
              >
                <div
                  className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border ${feature.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-sm font-semibold text-white">{feature.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
