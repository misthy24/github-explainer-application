import React, { useEffect, useMemo, useRef, useState } from 'react';
import Prism from 'prismjs';
import 'prismjs/themes/prism-tomorrow.css';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-markdown';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-yaml';
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  FileCode2,
  Search,
  Sparkles,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  GraduationCap,
  Code2,
  GitCommitHorizontal,
  Package,
  ArrowRightLeft,
} from 'lucide-react';
import { fetchFileContent, explainFile } from '../services/api';

function detectPrismLanguage(filePath = '') {
  const ext = filePath.split('.').pop()?.toLowerCase() || '';
  const map = {
    js: 'javascript',
    mjs: 'javascript',
    cjs: 'javascript',
    jsx: 'jsx',
    ts: 'typescript',
    tsx: 'tsx',
    py: 'python',
    json: 'json',
    md: 'markdown',
    markdown: 'markdown',
    css: 'css',
    scss: 'css',
    sh: 'bash',
    bash: 'bash',
    yml: 'yaml',
    yaml: 'yaml',
  };
  return map[ext] || 'javascript';
}

function filterTree(nodes, query) {
  if (!query) return nodes;
  const lower = query.toLowerCase();
  const result = [];

  for (const node of nodes) {
    if (node.type === 'file') {
      if (node.path.toLowerCase().includes(lower)) {
        result.push(node);
      }
    } else if (node.children) {
      const filteredChildren = filterTree(node.children, query);
      if (filteredChildren.length > 0 || node.name.toLowerCase().includes(lower)) {
        result.push({
          ...node,
          children: filteredChildren,
        });
      }
    }
  }
  return result;
}

function TreeNode({
  node,
  depth,
  selectedPath,
  expandedDirs,
  onToggleDir,
  onSelectFile,
  forceExpand,
  importantSet,
}) {
  const isDir = node.type === 'dir';
  const isExpanded = forceExpand || expandedDirs.has(node.path);
  const isSelected = selectedPath === node.path;
  const isImportant = importantSet.has(node.path);

  if (isDir) {
    return (
      <div>
        <button
          type="button"
          onClick={() => onToggleDir(node.path)}
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
          className="flex w-full items-center gap-1.5 rounded-lg py-1.5 pr-2 text-left text-xs text-slate-300 transition hover:bg-slate-800/70 hover:text-white"
        >
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          )}
          {isExpanded ? (
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
          ) : (
            <Folder className="h-3.5 w-3.5 shrink-0 text-blue-400" />
          )}
          <span className="truncate font-medium">{node.name}</span>
        </button>

        {isExpanded && node.children?.length > 0 && (
          <div>
            {node.children.map((child) => (
              <TreeNode
                key={child.path}
                node={child}
                depth={depth + 1}
                selectedPath={selectedPath}
                expandedDirs={expandedDirs}
                onToggleDir={onToggleDir}
                onSelectFile={onSelectFile}
                forceExpand={forceExpand}
                importantSet={importantSet}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelectFile(node.path)}
      style={{ paddingLeft: `${depth * 14 + 26}px` }}
      className={`flex w-full items-center justify-between gap-2 rounded-lg py-1.5 pr-2 text-left text-xs transition ${
        isSelected
          ? 'bg-indigo-600/20 font-medium text-indigo-200 ring-1 ring-inset ring-indigo-500/40'
          : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
      }`}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <FileCode2
          className={`h-3.5 w-3.5 shrink-0 ${
            isSelected ? 'text-indigo-400' : 'text-slate-500'
          }`}
        />
        <span className="truncate">{node.name}</span>
      </span>
      {isImportant && (
        <span
          title="Key repository file"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400"
        />
      )}
    </button>
  );
}

export default function FileExplorer({
  repoUrl,
  metadata,
  tree,
  importantFiles = [],
  initialSelectedPath,
  mode,
  onModeChange,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDirs, setExpandedDirs] = useState(() => {
    const initial = new Set();
    for (const node of tree || []) {
      if (node.type === 'dir') {
        initial.add(node.path);
      }
    }
    return initial;
  });

  const [selectedPath, setSelectedPath] = useState(
    initialSelectedPath || importantFiles[0]?.path || ''
  );
  const [fileData, setFileData] = useState(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState('');

  const [explanation, setExplanation] = useState(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainError, setExplainError] = useState('');
  const [copied, setCopied] = useState(false);

  const codeRef = useRef(null);

  const importantSet = useMemo(
    () => new Set(importantFiles.map((f) => f.path)),
    [importantFiles]
  );

  const filteredTree = useMemo(
    () => filterTree(tree || [], searchQuery.trim()),
    [tree, searchQuery]
  );

  // Sync if user jumped here from Overview / Execution Flow
  useEffect(() => {
    if (initialSelectedPath && initialSelectedPath !== selectedPath) {
      setSelectedPath(initialSelectedPath);
    }
  }, [initialSelectedPath]);

  // Fetch file content whenever selectedPath changes
  useEffect(() => {
    if (!selectedPath || !repoUrl) return;
    let cancelled = false;

    async function loadFile() {
      setFileLoading(true);
      setFileError('');
      setExplanation(null);
      setExplainError('');

      try {
        const res = await fetchFileContent(repoUrl, selectedPath, metadata?.defaultBranch);
        if (cancelled) return;
        setFileData(res.file);

        // Automatically trigger Gemini explanation for non-binary files
        if (res.file && !res.file.isBinary && res.file.content) {
          setExplainLoading(true);
          try {
            const expRes = await explainFile({
              repoUrl,
              path: selectedPath,
              content: res.file.content,
              mode,
            });
            if (!cancelled) {
              setExplanation(expRes.explanation);
            }
          } catch (aiErr) {
            if (!cancelled) {
              setExplainError(aiErr.message);
            }
          } finally {
            if (!cancelled) {
              setExplainLoading(false);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setFileError(err.message);
          setFileData(null);
        }
      } finally {
        if (!cancelled) {
          setFileLoading(false);
        }
      }
    }

    loadFile();
    return () => {
      cancelled = true;
    };
  }, [selectedPath, repoUrl, metadata?.defaultBranch]);

  // Re-explain when mode changes for the current file
  const handleRunExplain = async (targetMode = mode) => {
    if (!selectedPath || !fileData || fileData.isBinary) return;
    setExplainLoading(true);
    setExplainError('');
    try {
      const res = await explainFile({
        repoUrl,
        path: selectedPath,
        content: fileData.content,
        mode: targetMode,
      });
      setExplanation(res.explanation);
    } catch (err) {
      setExplainError(err.message);
    } finally {
      setExplainLoading(false);
    }
  };

  useEffect(() => {
    if (selectedPath && fileData && !fileData.isBinary && fileData.content) {
      if (explanation && explanation.mode !== mode) {
        handleRunExplain(mode);
      }
    }
  }, [mode]);

  // Apply Prism highlighting
  useEffect(() => {
    if (codeRef.current && fileData?.content) {
      Prism.highlightElement(codeRef.current);
    }
  }, [fileData]);

  const toggleDir = (dirPath) => {
    setExpandedDirs((prev) => {
      const next = new Set(prev);
      if (next.has(dirPath)) next.delete(dirPath);
      else next.add(dirPath);
      return next;
    });
  };

  const handleCopyCode = async () => {
    if (!fileData?.content) return;
    try {
      await navigator.clipboard.writeText(fileData.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const prismLang = detectPrismLanguage(selectedPath);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Collapsible File Tree */}
      <aside className="flex h-[720px] flex-col rounded-2xl border border-slate-800/90 bg-slate-900/70 lg:col-span-4 xl:col-span-3">
        <div className="border-b border-slate-800 p-3.5">
          <h2 className="text-sm font-semibold text-white">Repository Explorer</h2>
          <div className="relative mt-2.5">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter files..."
              className="w-full rounded-lg border border-slate-800 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500/60 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {filteredTree.length === 0 ? (
            <p className="p-4 text-center text-xs text-slate-500">
              No matching files found.
            </p>
          ) : (
            filteredTree.map((node) => (
              <TreeNode
                key={node.path}
                node={node}
                depth={0}
                selectedPath={selectedPath}
                expandedDirs={expandedDirs}
                onToggleDir={toggleDir}
                onSelectFile={setSelectedPath}
                forceExpand={Boolean(searchQuery.trim())}
                importantSet={importantSet}
              />
            ))
          )}
        </div>
      </aside>

      {/* Code & Gemini Explanation Split */}
      <section className="flex flex-col gap-5 lg:col-span-8 xl:col-span-9">
        {!selectedPath ? (
          <div className="flex h-[400px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
            <FileCode2 className="h-10 w-10 text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-300">
              Select a file from the repository tree
            </p>
            <p className="mt-1 text-xs text-slate-500">
              View source code and generate a Gemini explanation in Beginner or Developer mode.
            </p>
          </div>
        ) : (
          <>
            {/* Source Code Panel */}
            <div className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/70">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/60 px-4 py-3">
                <div className="flex items-center gap-2">
                  <FileCode2 className="h-4 w-4 text-indigo-400" />
                  <code className="font-mono text-xs font-medium text-slate-200">
                    {selectedPath}
                  </code>
                  {fileData?.size !== undefined && (
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                      {(fileData.size / 1024).toFixed(1)} KB
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {fileData?.content && (
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 transition hover:bg-slate-700"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={explainLoading || fileLoading || fileData?.isBinary}
                    onClick={() => handleRunExplain(mode)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                  >
                    {explainLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    Explain File
                  </button>
                </div>
              </div>

              <div className="max-h-[340px] overflow-auto bg-[#0b1020] p-4">
                {fileLoading ? (
                  <div className="flex items-center gap-2 py-10 text-xs text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                    Fetching file content from GitHub...
                  </div>
                ) : fileError ? (
                  <div className="flex items-center gap-2 text-xs text-rose-300">
                    <AlertCircle className="h-4 w-4 text-rose-400" />
                    {fileError}
                  </div>
                ) : fileData?.isBinary ? (
                  <p className="py-6 text-xs text-slate-400">
                    {fileData.message || 'Binary files cannot be displayed as source text.'}
                  </p>
                ) : (
                  <pre className={`language-${prismLang}`}>
                    <code ref={codeRef} className={`language-${prismLang}`}>
                      {fileData?.content || ''}
                    </code>
                  </pre>
                )}
              </div>
            </div>

            {/* Gemini File Explanation Panel */}
            <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-400" />
                  <h3 className="text-sm font-semibold text-white">
                    Gemini File Explanation
                  </h3>
                </div>

                <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950 p-0.5">
                  <button
                    type="button"
                    onClick={() => onModeChange('beginner')}
                    className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      mode === 'beginner'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <GraduationCap className="h-3 w-3" />
                    Beginner Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => onModeChange('developer')}
                    className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      mode === 'developer'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Code2 className="h-3 w-3" />
                    Developer Mode
                  </button>
                </div>
              </div>

              {explainLoading ? (
                <div className="flex items-center gap-3 py-8 text-xs text-slate-300">
                  <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                  Analyzing <code className="font-mono text-indigo-300">{selectedPath}</code> in{' '}
                  {mode} mode with Google Gemini...
                </div>
              ) : explainError ? (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-950/30 p-3.5 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <div>
                    <p className="font-medium">Could not generate file explanation</p>
                    <p className="mt-0.5 text-rose-200/80">{explainError}</p>
                  </div>
                </div>
              ) : explanation ? (
                <div className="mt-4 space-y-5">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-400">
                        Purpose
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-200">
                        {explanation.purpose}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-400">
                        Importance in Project
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-200">
                        {explanation.importance}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-white">
                      Detailed Walkthrough ({mode === 'beginner' ? 'Beginner' : 'Developer'})
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-300">
                      {explanation.explanation}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Important Functions */}
                    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        <Code2 className="h-4 w-4 text-indigo-400" />
                        Important Functions & Exports
                      </div>
                      {explanation.importantFunctions?.length > 0 ? (
                        <ul className="mt-2.5 space-y-2">
                          {explanation.importantFunctions.map((fn, idx) => (
                            <li key={idx} className="text-xs">
                              <code className="font-mono font-semibold text-indigo-300">
                                {fn.name}
                              </code>
                              <p className="mt-0.5 text-slate-400">{fn.description}</p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-slate-500">
                          No standalone functions exported or defined.
                        </p>
                      )}
                    </div>

                    {/* Dependencies & Interactions */}
                    <div className="space-y-4">
                      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          <Package className="h-4 w-4 text-cyan-400" />
                          Dependencies
                        </div>
                        {explanation.dependencies?.length > 0 ? (
                          <ul className="mt-2 space-y-1.5">
                            {explanation.dependencies.map((dep, idx) => (
                              <li key={idx} className="text-xs text-slate-300">
                                <code className="font-mono text-cyan-300">{dep.name}</code>{' '}
                                <span className="text-slate-500">({dep.kind})</span> —{' '}
                                <span className="text-slate-400">{dep.purpose}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2 text-xs text-slate-500">No explicit imports detected.</p>
                        )}
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          <ArrowRightLeft className="h-4 w-4 text-emerald-400" />
                          Module Interactions
                        </div>
                        {explanation.interactions?.length > 0 ? (
                          <ul className="mt-2 space-y-1.5">
                            {explanation.interactions.map((inter, idx) => (
                              <li key={idx} className="text-xs text-slate-300">
                                <span className="font-medium text-emerald-300">{inter.target}:</span>{' '}
                                <span className="text-slate-400">{inter.relationship}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2 text-xs text-slate-500">
                            No cross-file interactions identified in this file.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Execution Flow */}
                  {explanation.executionFlow?.length > 0 && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        <GitCommitHorizontal className="h-4 w-4 text-purple-400" />
                        File Execution Flow
                      </div>
                      <ol className="mt-2.5 space-y-1.5">
                        {explanation.executionFlow.map((step, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-purple-500/20 font-mono text-[10px] text-purple-300">
                              {idx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {explanation.missingContext && (
                    <p className="text-[11px] italic text-slate-400">
                      Note: {explanation.missingContext}
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
