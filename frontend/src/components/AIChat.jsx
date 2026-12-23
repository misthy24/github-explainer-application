import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Sparkles,
  Trash2,
  Loader2,
  User,
  Bot,
  AlertCircle,
  GraduationCap,
  Code2,
} from 'lucide-react';
import { sendChatMessage } from '../services/api';

const SUGGESTED_QUESTIONS = [
  'Explain how this project works.',
  'Where does execution start?',
  'Which file handles routing or core logic?',
  'Which technologies are used?',
  'Explain the project as if I am a beginner.',
  'How can I add a new feature?',
];

function FormattedMessage({ text }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-xs leading-relaxed sm:text-sm">
      {lines.map((line, idx) => {
        if (!line.trim()) return <div key={idx} className="h-1" />;

        // Render inline `code` and **bold**
        const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
        return (
          <p key={idx} className={line.trim().startsWith('- ') || line.trim().startsWith('* ') ? 'pl-3' : ''}>
            {parts.map((part, pIdx) => {
              if (part.startsWith('`') && part.endsWith('`')) {
                return (
                  <code
                    key={pIdx}
                    className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[11px] text-indigo-300"
                  >
                    {part.slice(1, -1)}
                  </code>
                );
              }
              if (part.startsWith('**') && part.endsWith('**')) {
                return (
                  <strong key={pIdx} className="font-semibold text-white">
                    {part.slice(2, -2)}
                  </strong>
                );
              }
              return <React.Fragment key={pIdx}>{part}</React.Fragment>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export default function AIChat({ repoUrl, metadata, mode, onModeChange }) {
  const initialGreeting = {
    role: 'assistant',
    content: `Hello! I have analyzed **${metadata.fullName}**. Ask me anything about its files, execution flow, dependencies, or how to extend it.`,
  };

  const [messages, setMessages] = useState([initialGreeting]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    setMessages([initialGreeting]);
    setError('');
  }, [repoUrl, metadata.fullName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleSend = async (questionText) => {
    const trimmed = (questionText ?? input).trim();
    if (!trimmed || isSending) return;

    const userMsg = { role: 'user', content: trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!questionText) setInput('');
    setError('');
    setIsSending(true);

    try {
      const historyForApi = nextMessages.slice(1, -1); // exclude static greeting and current msg
      const res = await sendChatMessage({
        repoUrl,
        message: trimmed,
        history: historyForApi,
        mode,
      });

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.reply },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSending(false);
    }
  };

  const handleClear = () => {
    setMessages([initialGreeting]);
    setError('');
  };

  return (
    <div className="flex h-[700px] flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/70">
      {/* Chat Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/70 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Ask RepoLens AI</h2>
            <p className="text-[11px] text-slate-400">
              Grounded in <span className="font-mono text-indigo-300">{metadata.fullName}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => onModeChange('beginner')}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                mode === 'beginner'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GraduationCap className="h-3 w-3" />
              Beginner
            </button>
            <button
              type="button"
              onClick={() => onModeChange('developer')}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                mode === 'developer'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code2 className="h-3 w-3" />
              Developer
            </button>
          </div>

          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Suggested Question Chips */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800/80 bg-slate-950/30 px-5 py-2.5">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isSending}
            onClick={() => handleSend(q)}
            className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-[11px] text-slate-300 transition hover:border-indigo-500/50 hover:bg-indigo-500/10 hover:text-indigo-200 disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Message List */}
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={idx}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  isUser
                    ? 'border-blue-500/30 bg-blue-600/20 text-blue-300'
                    : 'border-indigo-500/30 bg-indigo-600/20 text-indigo-300'
                }`}
              >
                {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>

              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 ${
                  isUser
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-800 bg-slate-950/80 text-slate-200'
                }`}
              >
                {isUser ? (
                  <p className="text-xs leading-relaxed sm:text-sm">{msg.content}</p>
                ) : (
                  <FormattedMessage text={msg.content} />
                )}
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-600/20 text-indigo-300">
              <Bot className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-xs text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
              RepoLens AI is analyzing repository context...
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="border-t border-slate-800 bg-slate-950/80 p-4"
      >
        <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 focus-within:border-indigo-500/60">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask anything about ${metadata.fullName}...`}
            disabled={isSending}
            className="flex-1 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
