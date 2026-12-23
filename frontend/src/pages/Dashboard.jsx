import React, { useState } from 'react';
import {
  LayoutDashboard,
  FolderTree,
  Network,
  Cpu,
  GitCommitHorizontal,
  MessageSquareCode,
  Terminal,
  FileCode2,
  Package,
  RefreshCw,
} from 'lucide-react';
import Overview from '../components/Overview';
import FileExplorer from '../components/FileExplorer';
import Architecture from '../components/Architecture';
import AIChat from '../components/AIChat';
import SetupGuide from '../components/SetupGuide';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'explorer', label: 'File Explorer', icon: FolderTree },
  { id: 'architecture', label: 'Architecture', icon: Network },
  { id: 'techstack', label: 'Tech Stack', icon: Cpu },
  { id: 'execution', label: 'Execution Flow', icon: GitCommitHorizontal },
  { id: 'chat', label: 'Ask RepoLens AI', icon: MessageSquareCode },
  { id: 'setup', label: 'Setup Guide', icon: Terminal },
];

export default function Dashboard({
  repoData,
  mode,
  onModeChange,
  onReanalyze,
  isReanalyzing,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedFilePath, setSelectedFilePath] = useState(
    repoData?.analysis?.importantFiles?.[0]?.path || ''
  );

  const { metadata, tree, analysis, repoUrl, sampledFiles, cached } = repoData;

  const handleOpenFile = (filePath) => {
    setSelectedFilePath(filePath);
    setActiveTab('explorer');
  };

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full shrink-0 lg:w-60">
        <div className="sticky top-20 rounded-2xl border border-slate-800/90 bg-slate-900/70 p-3">
          <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600/25 to-purple-600/20 text-white ring-1 ring-inset ring-indigo-500/40'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-indigo-400' : 'text-slate-500'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Session Metadata & Re-analyze */}
          <div className="mt-4 hidden border-t border-slate-800 pt-3 lg:block">
            <div className="space-y-1.5 px-1 text-[11px] text-slate-400">
              <div className="flex justify-between">
                <span>Sampled Files</span>
                <span className="font-mono text-slate-200">{sampledFiles?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Source</span>
                <span className="font-mono text-slate-200">
                  {cached ? 'Session Cache' : 'Live Gemini'}
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={isReanalyzing}
              onClick={onReanalyze}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-indigo-500/40 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isReanalyzing ? 'animate-spin' : ''}`} />
              {isReanalyzing ? 'Re-analyzing...' : 'Refresh Analysis'}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1">
        {activeTab === 'overview' && (
          <Overview
            metadata={metadata}
            analysis={analysis}
            mode={mode}
            onSelectFile={handleOpenFile}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'explorer' && (
          <FileExplorer
            repoUrl={repoUrl}
            metadata={metadata}
            tree={tree}
            importantFiles={analysis?.importantFiles || []}
            initialSelectedPath={selectedFilePath}
            mode={mode}
            onModeChange={onModeChange}
          />
        )}

        {activeTab === 'architecture' && (
          <Architecture
            architecture={analysis?.architecture}
            onSelectFile={handleOpenFile}
          />
        )}

        {activeTab === 'techstack' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
              <div className="flex items-center gap-2.5">
                <Cpu className="h-5 w-5 text-indigo-400" />
                <h2 className="text-lg font-semibold text-white">
                  Detected Technology Stack
                </h2>
              </div>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(analysis?.techStack || []).map((tech, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">{tech.name}</h3>
                      <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                        {tech.category}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {tech.purpose}
                    </p>
                    {tech.evidence && (
                      <p className="mt-2 font-mono text-[10px] text-slate-500">
                        Evidence: {tech.evidence}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
              <div className="flex items-center gap-2.5">
                <Package className="h-5 w-5 text-cyan-400" />
                <h2 className="text-lg font-semibold text-white">Key Dependencies</h2>
              </div>
              {analysis?.dependencies?.length > 0 ? (
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {analysis.dependencies.map((dep, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
                    >
                      <div>
                        <code className="font-mono text-xs font-semibold text-cyan-300">
                          {dep.name}
                        </code>
                        <p className="mt-1 text-xs text-slate-400">{dep.purpose}</p>
                      </div>
                      <span className="shrink-0 rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                        {dep.type || 'runtime'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-400">
                  No external package dependencies detected in the sampled manifests.
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'execution' && (
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
            <div className="flex items-center gap-2.5">
              <GitCommitHorizontal className="h-5 w-5 text-purple-400" />
              <h2 className="text-lg font-semibold text-white">
                End-to-End Execution Flow
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              How requests, commands, or data move through the repository from entry point to output.
            </p>

            <div className="mt-6 space-y-4">
              {(analysis?.executionFlow || []).map((step, idx) => (
                <div
                  key={idx}
                  className="relative rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 font-mono text-xs font-bold text-white">
                      {step.step || idx + 1}
                    </span>
                    <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                  </div>
                  <p className="mt-2 pl-10 text-xs leading-relaxed text-slate-300">
                    {step.description}
                  </p>
                  {step.involvedFiles?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5 pl-10">
                      {step.involvedFiles.map((fp) => (
                        <button
                          key={fp}
                          type="button"
                          onClick={() => handleOpenFile(fp)}
                          className="inline-flex items-center gap-1 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 font-mono text-[11px] text-indigo-300 transition hover:bg-indigo-500/20"
                        >
                          <FileCode2 className="h-3 w-3" />
                          {fp}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <AIChat
            repoUrl={repoUrl}
            metadata={metadata}
            mode={mode}
            onModeChange={onModeChange}
          />
        )}

        {activeTab === 'setup' && (
          <SetupGuide setupGuide={analysis?.setupGuide} repoUrl={repoUrl} />
        )}
      </main>
    </div>
  );
}
