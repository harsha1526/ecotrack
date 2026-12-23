import { useState, type FormEvent } from 'react';
import { BookmarkPlus, Check, Loader2, RefreshCw, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { fetchAiRecommendations, sendEcoBotMessage } from '../services/api.ts';
import type { ChatMessage } from '../types/index.ts';
import { SafeImage } from '../components/SafeImage.tsx';

const SUGGESTED_PROMPTS = [
  'How can I reduce my carbon footprint?',
  'Which activity generates the most emissions?',
  'How much carbon did I save this month?',
  'Suggest an eco-friendly diet.',
  'How can I reduce my electricity consumption?',
  'Give me a 7-day sustainability plan.',
];

export function EcoBotPage() {
  const {
    profile,
    budget,
    activities,
    recommendations,
    addRecommendation,
    removeRecommendation,
  } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await sendEcoBotMessage({
        message: text,
        history: messages.map((m) => ({ role: m.role, content: m.structured ? m.structured.explanation : m.content })),
        profile,
        budget,
        activities,
      });

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: res.structured.explanation,
        structured: res.structured,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Unable to reach EcoBot right now.',
          timestamp: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSaveStructured = async (msg: ChatMessage) => {
    if (!msg.structured) return;
    try {
      await addRecommendation({
        title: msg.structured.title,
        description: msg.structured.explanation,
        impactEstimate: msg.structured.estimatedImpact,
        difficulty: msg.structured.difficulty,
        category: 'general',
        actionSteps: msg.structured.actionSteps,
        completed: false,
      });
      setSavedIds((prev) => new Set(prev).add(msg.id));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not save recommendation.');
    }
  };

  const handleGenerateBatch = async () => {
    setGenLoading(true);
    setNotice(null);
    try {
      const res = await fetchAiRecommendations(profile, budget, activities);
      if (res.needsData) {
        setNotice(res.message || 'Log activities first so EcoBot has real data to analyze.');
        return;
      }
      for (const draft of res.recommendations) {
        await addRecommendation({
          title: draft.title,
          description: draft.description,
          impactEstimate: draft.impactEstimate,
          difficulty: draft.difficulty,
          category: draft.category,
          actionSteps: draft.actionSteps,
          completed: false,
        });
      }
      setNotice(`Generated ${res.recommendations.length} personalized recommendations from your logged history.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to generate recommendations.');
    } finally {
      setGenLoading(false);
    }
  };

  const onFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSend();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Chat panel */}
      <div className="lg:col-span-8 bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col min-h-[620px]">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
              <SafeImage
                src="/src/assets/images/ecobot_climate_visual_1798020460826.jpg"
                alt="EcoBot emblem"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-tight">
                EcoBot Sustainability Assistant
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Grounded in {activities.length} logged {activities.length === 1 ? 'activity' : 'activities'} · Advisory estimates only
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Ask EcoBot about your real carbon footprint
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-md">
                {activities.length === 0
                  ? 'You have not logged any activities yet. Ask a general question or log a trip, meal, or utility bill so EcoBot can analyze your numbers.'
                  : 'Every answer references your actual recorded activities, emission calculations, and personal carbon budget.'}
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-xl">
                {SUGGESTED_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void handleSend(q)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-left text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'user' ? (
                  <div className="max-w-[82%] px-4 py-2.5 rounded-xl bg-[#15803D] text-white text-sm">
                    {msg.content}
                  </div>
                ) : msg.structured ? (
                  <div className="max-w-[92%] p-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1210] space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {msg.structured.difficulty} · {msg.structured.estimatedImpact}
                        </p>
                        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                          {msg.structured.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSaveStructured(msg)}
                        disabled={savedIds.has(msg.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] dark:text-emerald-400 hover:underline shrink-0"
                      >
                        {savedIds.has(msg.id) ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                        {savedIds.has(msg.id) ? 'Saved' : 'Save'}
                      </button>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {msg.structured.explanation}
                    </p>
                    {msg.structured.actionSteps.length > 0 && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Action steps</p>
                        <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                          {msg.structured.actionSteps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">
                      Advisory estimate only; actual reductions depend on personal circumstances.
                    </p>
                  </div>
                ) : (
                  <div
                    className={`max-w-[85%] px-4 py-3 rounded-xl text-sm border ${
                      msg.isError
                        ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {msg.content}
                  </div>
                )}
              </div>
            ))
          )}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#15803D]" />
              <span>Analyzing your activity data...</span>
            </div>
          )}
        </div>

        <form onSubmit={onFormSubmit} className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask EcoBot about your emissions, diet, commute, or weekly plan..."
            className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1210] text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white text-sm font-medium transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
            Ask
          </button>
        </form>
      </div>

      {/* Saved Recommendations Rail */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Action plan library
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Generate fresh recommendations from your real emissions history.
          </p>
          <button
            type="button"
            onClick={() => void handleGenerateBatch()}
            disabled={genLoading}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-medium transition-colors"
          >
            {genLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            Generate personalized plan
          </button>
          {notice && (
            <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">{notice}</p>
          )}
        </div>

        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Saved recommendations
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">{recommendations.length}</span>
          </div>
          {recommendations.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recommendations you save from EcoBot appear here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto">
              {recommendations.map((rec) => (
                <div key={rec.recommendationId} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {rec.difficulty} · {rec.impactEstimate}
                      </p>
                      <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                        {rec.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeRecommendation(rec.recommendationId)}
                      aria-label="Remove recommendation"
                      className="p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
