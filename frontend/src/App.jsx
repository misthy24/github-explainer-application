import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import { analyzeRepository, checkHealth } from './services/api';

function buildMarkdownReport(repoData) {
  const { metadata, analysis, repoUrl } = repoData;
  const lines = [
    `# RepoLens AI Analysis: ${metadata.fullName}`,
    '',
    `- **Repository**: ${repoUrl}`,
    `- **Primary Language**: ${metadata.primaryLanguage}`,
    `- **Stars**: ${metadata.stars} | **Forks**: ${metadata.forks}`,
    `- **Default Branch**: ${metadata.defaultBranch}`,
    '',
    '## Project Overview',
    analysis?.overview?.summary || '',
    '',
    '### Problem Solved',
    analysis?.overview?.problemSolved || '',
    '',
    '## Architecture',
    analysis?.architecture?.summary || '',
    '',
    '## Technology Stack',
    ...(analysis?.techStack || []).map(
      (t) => `- **${t.name}** (${t.category}): ${t.purpose}`
    ),
    '',
    '## Important Files',
    ...(analysis?.importantFiles || []).map(
      (f) => `- \`${f.path}\` (${f.role}): ${f.responsibility}`
    ),
    '',
    '## Setup Guide',
    ...(analysis?.setupGuide?.steps || []).map(
      (s) => `${s.stepNumber}. **${s.title}**: \`${s.command || ''}\` — ${s.description || ''}`
    ),
  ];
  return lines.join('\n');
}

export default function App() {
  const [health, setHealth] = useState(null);
  const [repoData, setRepoData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('developer');

  useEffect(() => {
    checkHealth()
      .then((res) => setHealth(res))
      .catch(() => setHealth(null));
  }, []);

  const handleAnalyze = async (url, forceRefresh = false) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await analyzeRepository(url, forceRefresh);
      setRepoData(data);
    } catch (err) {
      setError(err.message || 'Failed to analyze repository.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReanalyze = () => {
    if (!repoData?.repoUrl) return;
    handleAnalyze(repoData.repoUrl, true);
  };

  const handleExportMarkdown = () => {
    if (!repoData) return;
    const md = buildMarkdownReport(repoData);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${repoData.metadata.name}-repolens-analysis.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        repoMetadata={repoData?.metadata}
        mode={mode}
        onModeChange={setMode}
        onBackHome={() => {
          setRepoData(null);
          setError('');
        }}
        onExportMarkdown={repoData ? handleExportMarkdown : null}
        health={health}
      />

      {repoData ? (
        <Dashboard
          repoData={repoData}
          mode={mode}
          onModeChange={setMode}
          onReanalyze={handleReanalyze}
          isReanalyzing={isLoading}
        />
      ) : (
        <Home
          onAnalyze={(url) => handleAnalyze(url, false)}
          isLoading={isLoading}
          error={error}
          health={health}
        />
      )}
    </div>
  );
}
