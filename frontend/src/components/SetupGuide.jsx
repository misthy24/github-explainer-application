import React, { useState } from 'react';
import { Terminal, Copy, Check, AlertCircle, KeyRound, CheckCircle2 } from 'lucide-react';

export default function SetupGuide({ setupGuide, repoUrl }) {
  const [copiedIndex, setCopiedIndex] = useState(null);

  const handleCopy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const steps = setupGuide?.steps || [];
  const prerequisites = setupGuide?.prerequisites || [];
  const envVars = setupGuide?.envVariables || [];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
        <div className="flex items-center gap-2.5">
          <Terminal className="h-5 w-5 text-emerald-400" />
          <h2 className="text-lg font-semibold text-white">Project Setup Guide</h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Generated from the repository&apos;s actual manifest, configuration, and documentation files ({repoUrl}).
        </p>

        {prerequisites.length > 0 && (
          <div className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Prerequisites
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {prerequisites.map((req, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-200"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  {req}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Steps */}
        <div className="mt-6 space-y-4">
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600/20 font-mono text-xs font-bold text-indigo-300">
                  {step.stepNumber || idx + 1}
                </span>
                <h3 className="text-sm font-semibold text-white">{step.title}</h3>
              </div>
              {step.description && (
                <p className="mt-1.5 pl-8 text-xs text-slate-400">{step.description}</p>
              )}
              {step.command && (
                <div className="mt-3 ml-8 flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2.5">
                  <code className="overflow-x-auto font-mono text-xs text-emerald-300">
                    {step.command}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(step.command, idx)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-300 transition hover:bg-slate-700 hover:text-white"
                  >
                    {copiedIndex === idx ? (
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
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Environment Variables */}
      {envVars.length > 0 && (
        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-amber-400" />
            <h3 className="text-base font-semibold text-white">Environment Variables</h3>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2 font-medium">Variable</th>
                  <th className="pb-2 font-medium">Required</th>
                  <th className="pb-2 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {envVars.map((env, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 pr-4 font-mono text-indigo-300">{env.name}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                          env.required
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {env.required ? 'Required' : 'Optional'}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-300">{env.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {setupGuide?.notes && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
          <p className="leading-relaxed">{setupGuide.notes}</p>
        </div>
      )}
    </div>
  );
}
