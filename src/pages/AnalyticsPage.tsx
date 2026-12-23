import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext.tsx';
import {
  calculateCarbonSaved,
  getCategoryBreakdown,
  getDailySeries,
  getDateDaysAgoISO,
  getWeeklyComparisonSeries,
  sumEmissions,
} from '../utils/analytics.ts';
import type { ActivityCategory } from '../types/index.ts';

export function AnalyticsPage() {
  const { activities, budget } = useAuth();
  const [days, setDays] = useState<7 | 14 | 30>(30);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategory>('all');

  const scopedActivities = useMemo(() => {
    const start = getDateDaysAgoISO(days - 1);
    return activities.filter((a) => {
      if (a.date < start) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      return true;
    });
  }, [activities, days, categoryFilter]);

  const previousPeriodTotal = useMemo(() => {
    const prevEnd = getDateDaysAgoISO(days);
    const prevStart = getDateDaysAgoISO(days * 2 - 1);
    const prev = activities.filter((a) => {
      if (a.date < prevStart || a.date > prevEnd) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      return true;
    });
    return sumEmissions(prev);
  }, [activities, days, categoryFilter]);

  const currentTotal = sumEmissions(scopedActivities);
  const diff = Number((currentTotal - previousPeriodTotal).toFixed(2));
  const dailySeries = useMemo(() => getDailySeries(scopedActivities, days), [scopedActivities, days]);
  const weeklyStacked = useMemo(() => getWeeklyComparisonSeries(activities, 4), [activities]);
  const pieData = useMemo(() => getCategoryBreakdown(scopedActivities), [scopedActivities]);
  const savedTotal = calculateCarbonSaved(scopedActivities, budget?.dailyBudget ?? 12);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Historical Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Trends, category breakdowns, and period-over-period comparisons built from your logged records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  days === d
                    ? 'bg-white dark:bg-[#111A17] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | ActivityCategory)}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A17] text-slate-700 dark:text-slate-200"
          >
            <option value="all">All categories</option>
            <option value="transportation">Transportation</option>
            <option value="food">Food</option>
            <option value="energy">Household energy</option>
          </select>
        </div>
      </div>

      {/* Period comparison summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Current {days}-day total</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {currentTotal.toFixed(2)} <span className="text-xs font-normal text-slate-500">kg CO₂e</span>
          </p>
        </div>
        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Previous {days}-day period</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {previousPeriodTotal.toFixed(2)} <span className="text-xs font-normal text-slate-500">kg CO₂e</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {diff === 0 ? 'No change' : diff > 0 ? `+${diff.toFixed(2)} kg higher` : `${diff.toFixed(2)} kg lower`}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Estimated carbon saved</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#15803D] dark:text-emerald-400">
            {savedTotal.toFixed(2)} <span className="text-xs font-normal text-slate-500">kg CO₂e</span>
          </p>
        </div>
      </div>

      {/* Area Chart */}
      <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
          Daily emission trend ({days} days)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Daily sum of estimated emissions in kg CO₂e
        </p>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailySeries} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id="ecoAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#15803D" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#15803D" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v: unknown) => [`${Number(v).toFixed(2)} kg CO₂e`, 'Total']}
                contentStyle={{ backgroundColor: '#0F172A', border: 'none', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }}
              />
              <Area type="monotone" dataKey="total" stroke="#15803D" strokeWidth={2.2} fill="url(#ecoAreaGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Stacked Weekly + Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Weekly emissions by category
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Stacked weekly comparison across transportation, food, and household energy
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyStacked} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', border: 'none', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="transportation" name="Transportation" stackId="a" fill="#15803D" />
                <Bar dataKey="food" name="Food" stackId="a" fill="#10B981" />
                <Bar dataKey="energy" name="Energy" stackId="a" fill="#0F172A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Category share ({days}d)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Proportion of total kg CO₂e across selected window
          </p>
          {currentTotal === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              No activities logged in this window.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-[190px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData.filter((p) => p.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={76}
                    >
                      {pieData
                        .filter((p) => p.value > 0)
                        .map((p) => (
                          <Cell key={p.key} fill={p.color} />
                        ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: unknown) => [`${Number(v).toFixed(2)} kg CO₂e`]}
                      contentStyle={{ backgroundColor: '#0F172A', border: 'none', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {pieData.map((p) => {
                  const pct = currentTotal > 0 ? Math.round((p.value / currentTotal) * 100) : 0;
                  return (
                    <div key={p.key} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: p.color }} />
                        {p.name}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                        {p.value.toFixed(2)} kg ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
