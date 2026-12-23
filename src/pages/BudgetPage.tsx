import { useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { filterActivitiesByRange, getBudgetStatus, sumEmissions } from '../utils/analytics.ts';

export function BudgetPage() {
  const { activities, budget, saveBudget } = useAuth();

  const [dailyInput, setDailyInput] = useState(String(budget?.dailyBudget ?? 12));
  const [weeklyInput, setWeeklyInput] = useState(String(budget?.weeklyBudget ?? 84));
  const [monthlyInput, setMonthlyInput] = useState(String(budget?.monthlyBudget ?? 360));
  const [reductionTarget, setReductionTarget] = useState(String(budget?.reductionTarget ?? 15));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const todayUsed = sumEmissions(filterActivitiesByRange(activities, 'today'));
  const weekUsed = sumEmissions(filterActivitiesByRange(activities, '7d'));
  const monthUsed = sumEmissions(filterActivitiesByRange(activities, '30d'));

  const dailyTarget = budget?.dailyBudget ?? 12;
  const weeklyTarget = budget?.weeklyBudget ?? 84;
  const monthlyTarget = budget?.monthlyBudget ?? 360;

  const meters = [
    { label: 'Daily budget', used: todayUsed, target: dailyTarget, info: getBudgetStatus(todayUsed, dailyTarget) },
    { label: 'Weekly budget', used: weekUsed, target: weeklyTarget, info: getBudgetStatus(weekUsed, weeklyTarget) },
    { label: 'Monthly budget', used: monthUsed, target: monthlyTarget, info: getBudgetStatus(monthUsed, monthlyTarget) },
  ];

  const handleDailySync = (val: string) => {
    setDailyInput(val);
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) {
      setWeeklyInput(String(Number((num * 7).toFixed(1))));
      setMonthlyInput(String(Number((num * 30).toFixed(1))));
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const d = Number(dailyInput);
    const w = Number(weeklyInput);
    const m = Number(monthlyInput);
    const r = Number(reductionTarget);
    if (d <= 0 || w <= 0 || m <= 0 || r < 0 || r > 90) {
      setFeedback({ type: 'error', text: 'Budgets must be greater than 0 and reduction target between 0% and 90%.' });
      return;
    }

    setSaving(true);
    try {
      await saveBudget({
        dailyBudget: d,
        weeklyBudget: w,
        monthlyBudget: m,
        reductionTarget: r,
      });
      setFeedback({ type: 'success', text: 'Carbon budget targets saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Unable to save budget.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Personal Carbon Budget
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Set daily, weekly, and monthly emission limits. Bars update automatically from logged activities.
        </p>
      </div>

      {/* Budget Alert */}
      {meters.some((m) => m.info.status === 'exceeded') && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-300 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Carbon budget exceeded</p>
            <p className="text-xs mt-0.5">
              One or more of your active budget periods is above 100%. Review recent activities or ask EcoBot for targeted reduction swaps.
            </p>
          </div>
        </div>
      )}

      {/* Progress Meters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {meters.map((m) => {
          const remaining = m.target - m.used;
          const barColor =
            m.info.status === 'exceeded'
              ? 'bg-red-600'
              : m.info.status === 'approaching'
              ? 'bg-amber-500'
              : 'bg-[#15803D] dark:bg-emerald-500';
          const statusColor =
            m.info.status === 'exceeded'
              ? 'text-red-700 dark:text-red-400'
              : m.info.status === 'approaching'
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-[#15803D] dark:text-emerald-400';

          return (
            <div key={m.label} className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">{m.label}</h2>
                <span className={`text-xs font-medium ${statusColor}`}>{m.info.label}</span>
              </div>

              <div>
                <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                  {m.used.toFixed(2)}{' '}
                  <span className="text-xs font-normal text-slate-500">/ {m.target.toFixed(1)} kg CO₂e</span>
                </p>
                <div className="mt-3 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${Math.min(100, m.info.percentage)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums">{m.info.percentage}% used</span>
                <span className="font-mono tabular-nums">
                  {remaining >= 0 ? `${remaining.toFixed(2)} kg left` : `${Math.abs(remaining).toFixed(2)} kg over`}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Form */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="max-w-2xl bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Update budget targets
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Changing the daily budget suggests proportional weekly and monthly targets automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="bud-daily" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Daily (kg CO₂e)
            </label>
            <input
              id="bud-daily"
              type="number"
              step="0.5"
              min="0.5"
              value={dailyInput}
              onChange={(e) => handleDailySync(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            />
          </div>
          <div>
            <label htmlFor="bud-weekly" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Weekly (kg CO₂e)
            </label>
            <input
              id="bud-weekly"
              type="number"
              step="1"
              min="1"
              value={weeklyInput}
              onChange={(e) => setWeeklyInput(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            />
          </div>
          <div>
            <label htmlFor="bud-monthly" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Monthly (kg CO₂e)
            </label>
            <input
              id="bud-monthly"
              type="number"
              step="1"
              min="5"
              value={monthlyInput}
              onChange={(e) => setMonthlyInput(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            />
          </div>
        </div>

        <div className="max-w-xs">
          <label htmlFor="bud-reduction" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Personal reduction target (%)
          </label>
          <input
            id="bud-reduction"
            type="number"
            min="0"
            max="90"
            step="1"
            value={reductionTarget}
            onChange={(e) => setReductionTarget(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
          />
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 text-xs p-3 rounded-lg border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
                : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
            }`}
          >
            {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-medium transition-colors"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save carbon budget
        </button>
      </form>
    </div>
  );
}
