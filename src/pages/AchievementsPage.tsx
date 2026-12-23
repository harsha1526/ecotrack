import { useMemo } from 'react';
import { Award, CheckCircle2, Flame, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { calculateStreak, computeAchievements } from '../utils/achievements.ts';
import { calculateSustainabilityScore, filterActivitiesByRange, sumEmissions } from '../utils/analytics.ts';

export function AchievementsPage() {
  const { activities, budget } = useAuth();
  const achievements = useMemo(() => computeAchievements(activities, budget), [activities, budget]);
  const unlocked = achievements.filter((a) => a.unlocked).length;
  const streak = calculateStreak(activities);
  const score = calculateSustainabilityScore(activities, budget);
  const monthTotal = sumEmissions(filterActivitiesByRange(activities, '30d'));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Achievements & Streaks
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Every badge unlocks strictly from real logged activities and clear milestone rules.
        </p>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-[#15803D] dark:text-emerald-400 shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Badges unlocked</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {unlocked} / {achievements.length}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Active logging streak</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {streak} {streak === 1 ? 'day' : 'days'}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Sustainability score</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {activities.length > 0 ? `${score} / 100` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {achievements.map((badge) => (
          <div
            key={badge.id}
            className={`bg-white dark:bg-[#111A17] border rounded-xl p-5 flex flex-col justify-between gap-4 ${
              badge.unlocked
                ? 'border-[#15803D]/40 dark:border-emerald-500/40'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">{badge.category}</span>
                {badge.unlocked ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-emerald-400" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-400" />
                )}
              </div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {badge.title}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                {badge.description}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-500 dark:text-slate-400">{badge.ruleText}</span>
                <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                  {badge.currentValue}/{badge.targetValue}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${badge.unlocked ? 'bg-[#15803D] dark:bg-emerald-500' : 'bg-slate-400 dark:bg-slate-600'}`}
                  style={{ width: `${badge.progress}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Active Challenges */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <p className="text-xs text-[#15803D] dark:text-emerald-400 font-medium">Weekly challenge</p>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1">
            Log 5 consecutive days of habits
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">
            Current progress: <span className="font-mono tabular-nums">{Math.min(streak, 5)} / 5</span> days active.
          </p>
        </div>
        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <p className="text-xs text-[#15803D] dark:text-emerald-400 font-medium">Monthly challenge</p>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1">
            Stay within your {budget?.monthlyBudget ?? 360} kg monthly budget
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">
            Current 30-day total: <span className="font-mono tabular-nums">{monthTotal.toFixed(2)} kg CO₂e</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
