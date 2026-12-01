import { useEffect, useRef, useState } from 'react';
import {
  Bot, Check, ChevronRight, CircleAlert, LoaderCircle, MessageCircle, RotateCcw, Send, Sparkles, UserRound,
} from 'lucide-react';
import { api } from '../api/client.js';
import PageHeader from '../components/PageHeader.jsx';

const openingMessage = {
  role: 'assistant',
  text: "Hi! I'm your HabitFlow coach. I can help you understand your progress, build a routine that fits your day, or set a small, achievable goal.",
};

const suggestions = [
  'Analyze my progress.',
  'How can I improve my consistency?',
  'Create a better daily routine.',
  'Why am I missing my habits?',
  'Give me a weekly report.',
];

export default function Coach() {
  const [messages, setMessages] = useState([openingMessage]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  async function sendMessage(text = draft) {
    const prompt = text.trim();
    if (!prompt || loading) return;
    const userMessage = { role: 'user', text: prompt };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraft('');
    setError('');
    setLoading(true);
    try {
      const history = nextMessages
        .filter((message) => message !== openingMessage && !message.failed)
        .slice(-12)
        .map(({ role, text: messageText }) => ({ role, text: messageText }));
      const result = await api.ai.chat(history);
      setMessages((current) => [...current, { role: 'assistant', text: result.reply }]);
    } catch (requestError) {
      setMessages((current) => current.map((message) => message === userMessage ? { ...message, failed: true } : message));
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function requestReport(kind) {
    if (loading) return;
    const prompt = kind === 'weekly'
      ? 'Give me a weekly report.'
      : 'Analyze my progress.';
    const userMessage = { role: 'user', text: prompt };
    setMessages((current) => [...current, userMessage]);
    setError('');
    setLoading(true);
    try {
      const result = kind === 'weekly' ? await api.ai.weeklyReport() : await api.ai.analyze();
      setMessages((current) => [...current, { role: 'assistant', text: result.reply }]);
    } catch (requestError) {
      setMessages((current) => current.map((message) => message === userMessage ? { ...message, failed: true } : message));
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function clearHistory() {
    setMessages([openingMessage]);
    setDraft('');
    setError('');
    inputRef.current?.focus();
  }

  return (
    <div className="fade-in">
      <PageHeader
        eyebrow="Your personal guide"
        title="AI Habit Coach"
        description="Thoughtful guidance grounded in your actual habit activity."
        action={(
          <button type="button" className="btn-secondary" onClick={clearHistory} disabled={loading}>
            <RotateCcw size={15} /> Clear chat
          </button>
        )}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
        <section className="card flex min-h-[min(72vh,720px)] min-w-0 flex-col overflow-hidden">
          <div className="flex items-center gap-3 border-b border-[#e9eeea] px-4 py-3.5 dark:border-[#29352e] sm:px-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"><Sparkles size={18} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">HabitFlow Coach</p>
              <p className="mt-0.5 text-[11px] text-muted">Guidance powered by Google Gemini</p>
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Ready</span>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-3 py-5 sm:px-5">
            {messages.map((message, index) => {
              const isUser = message.role === 'user';
              return (
                <div key={`${index}-${message.role}`} className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${isUser ? 'bg-[#e9eeea] text-[#536159] dark:bg-[#28352d] dark:text-[#c0cdc4]' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'}`}>
                    {isUser ? <UserRound size={15} /> : <Bot size={16} />}
                  </span>
                  <div className={`max-w-[88%] rounded-2xl px-3.5 py-3 text-[13px] leading-6 sm:max-w-[78%] ${isUser ? 'rounded-tr-md bg-emerald-600 text-white' : 'rounded-tl-md bg-[#f5f8f5] text-[#26342b] dark:bg-[#202c24] dark:text-[#e2ebe5]'}`}>
                    <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  </div>
                </div>
              );
            })}
            {loading && (
              <div className="flex items-start gap-2.5" role="status" aria-label="Coach is responding">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"><Bot size={16} /></span>
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-md bg-[#f5f8f5] px-4 py-3 text-xs text-muted dark:bg-[#202c24]"><LoaderCircle className="animate-spin" size={15} /> Thinking through your habits...</div>
              </div>
            )}
            {error && (
              <div className="ml-10 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200" role="alert">
                <CircleAlert className="mt-0.5 shrink-0" size={15} />{error}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {messages.length === 1 && (
            <div className="border-t border-[#edf1ed] px-3 py-4 dark:border-[#29352e] sm:px-5">
              <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[.13em] text-muted">Try asking</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <button key={suggestion} type="button" disabled={loading} onClick={() => sendMessage(suggestion)} className="min-h-10 rounded-xl border border-[#e4eae5] bg-white px-3 py-2 text-left text-[11px] font-medium text-[#57665d] transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50 dark:border-[#344138] dark:bg-[#1d2922] dark:text-[#c1ccc4] dark:hover:border-emerald-900 dark:hover:bg-emerald-950/40">
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            className="border-t border-[#e9eeea] p-3 dark:border-[#29352e] sm:p-4"
            onSubmit={(event) => { event.preventDefault(); sendMessage(); }}
          >
            <label htmlFor="coach-message" className="sr-only">Message your habit coach</label>
            <div className="flex items-end gap-2 rounded-2xl border border-[#e1e8e2] bg-white p-2 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 dark:border-[#344138] dark:bg-[#121a15]">
              <textarea
                id="coach-message"
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                maxLength={2000}
                rows={1}
                placeholder="Ask about your habits or goals..."
                className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-ink outline-none placeholder:text-[#9aa69f] dark:text-[#e4eee8]"
              />
              <button type="submit" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50" disabled={loading || !draft.trim()} aria-label="Send message">
                <Send size={16} />
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] leading-4 text-muted">Habit names and recent completion totals are shared with Google Gemini; completion notes are not sent.</p>
          </form>
        </section>

        <aside className="space-y-4">
          <section className="card p-4 sm:p-5">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300"><MessageCircle size={16} /><h2 className="text-sm font-semibold text-ink dark:text-[#e4eee8]">A little more focus</h2></div>
            <p className="mt-2 text-xs leading-5 text-muted">Get a data-based snapshot, then turn it into a small next step.</p>
            <div className="mt-4 space-y-2">
              <button type="button" onClick={() => requestReport('analysis')} disabled={loading} className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-[#e8eee9] px-3 text-left text-xs font-medium transition hover:bg-[#f5f8f5] disabled:opacity-50 dark:border-[#344138] dark:hover:bg-[#202c24]">
                <Check size={14} className="text-emerald-600" /><span className="flex-1">Analyze my progress</span><ChevronRight size={14} className="text-muted" />
              </button>
              <button type="button" onClick={() => requestReport('weekly')} disabled={loading} className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-[#e8eee9] px-3 text-left text-xs font-medium transition hover:bg-[#f5f8f5] disabled:opacity-50 dark:border-[#344138] dark:hover:bg-[#202c24]">
                <Sparkles size={14} className="text-emerald-600" /><span className="flex-1">Create weekly report</span><ChevronRight size={14} className="text-muted" />
              </button>
            </div>
          </section>
          <section className="rounded-2xl border border-emerald-100 bg-emerald-50/80 p-4 dark:border-emerald-950 dark:bg-emerald-950/25 sm:p-5">
            <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">Small steps count</p>
            <p className="mt-1.5 text-xs leading-5 text-emerald-800/80 dark:text-emerald-100/70">Your coach looks at your last 30 days of scheduled habits and completions to keep advice specific to your progress. Google may use data sent through its free tier to improve its products. Avoid sharing sensitive details.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
