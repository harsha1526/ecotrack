import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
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
  calculateSustainabilityScore,
  filterActivitiesByRange,
  formatShortDate,
  getBudgetStatus,
  getCategoryBreakdown,
  getDailySeries,
  getTodayISO,
  getWeeklyComparisonSeries,
  sumEmissions,
} from '../utils/analytics.ts';
import { calculateStreak, computeAchievements } from '../utils/achievements.ts';
import { fetchAiRecommendations } from '../services/api.ts';

type RangeKey = 'today' | '7d' | '30d' | 'custom';

export function DashboardPage() {
  const {
    profile,
    activities,
    budget,
    recommendations,
    dataLoading,
    addRecommendation,
    toggleRecommendation,
  } = useAuth();

  const [range, setRange] = useState<RangeKey>('7d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState(getTodayISO());
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const dailyBudget = budget?.dailyBudget ?? 12;
  const weeklyBudget = budget?.weeklyBudget ?? 84;
  const monthlyBudget = budget?.monthlyBudget ?? 360;

  const todayActivities = useMemo(() => filterActivitiesByRange(activities, 'today'), [activities]);
  const weekActivities = useMemo(() => filterActivitiesByRange(activities, '7d'), [activities]);
  const monthActivities = useMemo(() => filterActivitiesByRange(activities, '30d'), [activities]);
  const filteredActivities = useMemo(
    () => filterActivitiesByRange(activities, range, customStart || undefined, customEnd || undefined),
    [activities, range, customStart, customEnd]
  );

  const todayTotal = sumEmissions(todayActivities);
  const weekTotal = sumEmissions(weekActivities);
  const monthTotal = sumEmissions(monthActivities);
  const carbonSaved = calculateCarbonSaved(monthActivities, dailyBudget);
  const sustainabilityScore = calculateSustainabilityScore(activities, budget);
  const remainingToday = Number((dailyBudget - todayTotal).toFixed(2));
  const dailyBudgetStatus = getBudgetStatus(todayTotal, dailyBudget);
  const monthlyBudgetStatus = getBudgetStatus(monthTotal, monthlyBudget);

  const weeklyLineData = useMemo(() => getDailySeries(activities, 7), [activities]);
  const monthlyBarData = useMemo(() => getWeeklyComparisonSeries(activities, 4), [activities]);
  const pieData = useMemo(() => getCategoryBreakdown(filteredActivities), [filteredActivities]);
  const hasPieValues = pieData.some((d) => d.value > 0);

  const achievements = useMemo(() => computeAchievements(activities, budget), [activities, budget]);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const streak = calculateStreak(activities);

  // Daily eco-friendly challenge derived from highest category
  const challenge = useMemo(() => {
    const topCat = [...getCategoryBreakdown(weekActivities)].sort((a, b) => b.value - a.value)[0];
    if (!topCat || topCat.value === 0) {
      return {
        title: 'Log one meal, commute, or utility reading today',
        desc: 'Start building an accurate baseline to unlock personalized daily reduction challenges.',
        target: '/track/transportation',
      };
    }
    if (topCat.key === 'transportation') {
      return {
        title: 'Replace one solo car trip with rail, bus, or cycling',
        desc: `Transportation led your last 7 days (${topCat.value.toFixed(1)} kg CO₂e). Even one 10 km switch saves ~1.4–1.7 kg CO₂e.`,
        target: '/track/transportation',
      };
    }
    if (topCat.key === 'food') {
      return {
        title: 'Choose a plant-based lunch or dinner today',
        desc: `Food led your last 7 days (${topCat.value.toFixed(1)} kg CO₂e). Swapping one meat-heavy meal typically trims 1.5–5 kg CO₂e.`,
        target: '/track/food',
      };
    }
    return {
      title: 'Cut peak-hour electricity usage by 2 kWh today',
      desc: `Household energy led your last 7 days (${topCat.value.toFixed(1)} kg CO₂e). Unplug standby loads and wash clothes in cold water.`,
      target: '/track/energy',
    };
  }, [weekActivities]);

  const handleGenerateRecommendations = async () => {
    setAiLoading(true);
    setAiNotice(null);
    try {
      const res = await fetchAiRecommendations(profile, budget, activities);
      if (res.needsData) {
        setAiNotice(res.message || 'Please log at least one activity first.');
        return;
      }
      for (const draft of res.recommendations.slice(0, 3)) {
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
      setAiNotice(`Added ${Math.min(3, res.recommendations.length)} personalized recommendations from EcoBot.`);
    } catch (err) {
      setAiNotice(err instanceof Error ? err.message : 'Unable to generate recommendations right now.');
    } finally {
      setAiLoading(false);
    }
  };

  // SVG semicircular gauge calculation
  const gaugePct = Math.min(100, Math.max(0, dailyBudgetStatus.percentage));
  const gaugeRadius = 70;
  const gaugeCircumference = Math.PI * gaugeRadius;
  const gaugeDashOffset = gaugeCircumference * (1 - gaugePct / 100);
  const gaugeColor =
    dailyBudgetStatus.status === 'exceeded'
      ? '#DC2626'
      : dailyBudgetStatus.status === 'approaching'
      ? '#D97706'
      : '#15803D';

  if (dataLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-[108px] rounded-xl bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
        <div className="h-[300px] rounded-xl bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Welcome back, {profile?.fullName?.split(' ')[0] || 'there'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {streak > 0 ? `${streak}-day active logging streak` : 'Log an activity today to start your streak'} · All emissions shown as estimated kg CO₂e
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: '7d', label: '7 days' },
                { id: '30d', label: '30 days' },
                { id: 'custom', label: 'Custom' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  range === opt.id
                    ? 'bg-white dark:bg-[#111A17] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {range === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A17]"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A17]"
              />
            </div>
          )}
        </div>
      </div>

      {/* Empty state CTA when no activities logged */}
      {activities.length === 0 && (
        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Start tracking your first activity
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
            Your dashboard KPIs, charts, budget gauges, and EcoBot recommendations calculate dynamically from real entries you log.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              to="/track/transportation"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Log transportation
            </Link>
            <Link
              to="/track/food"
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Log food
            </Link>
            <Link
              to="/track/energy"
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Log energy
            </Link>
          </div>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Today's Carbon Footprint</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {todayTotal.toFixed(2)} <span className="text-xs font-normal text-slate-500">kg CO₂e</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {todayActivities.length} {todayActivities.length === 1 ? 'entry' : 'entries'} · {dailyBudgetStatus.label}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Weekly Carbon Footprint</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {weekTotal.toFixed(2)} <span className="text-xs font-normal text-slate-500">kg CO₂e</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Budget: <span className="font-mono tabular-nums">{weeklyBudget.toFixed(1)}</span> kg CO₂e
          </p>
        </div>

        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Monthly Carbon Footprint</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {monthTotal.toFixed(2)} <span className="text-xs font-normal text-slate-500">kg CO₂e</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {monthlyBudgetStatus.percentage}% of {monthlyBudget.toFixed(0)} kg target
          </p>
        </div>

        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Estimated Carbon Saved</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#15803D] dark:text-emerald-400">
            {carbonSaved.toFixed(2)} <span className="text-xs font-normal text-slate-500">kg CO₂e</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            vs. solo car & mixed-diet baseline (30d)
          </p>
        </div>

        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Remaining Daily Budget</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              remainingToday < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {remainingToday >= 0 ? remainingToday.toFixed(2) : `-${Math.abs(remainingToday).toFixed(2)}`}{' '}
            <span className="text-xs font-normal text-slate-500">kg CO₂e</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Daily limit: <span className="font-mono tabular-nums">{dailyBudget.toFixed(1)}</span> kg CO₂e
          </p>
        </div>

        <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Sustainability Score</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {activities.length > 0 ? sustainabilityScore : '—'}
            {activities.length > 0 && <span className="text-xs font-normal text-slate-500"> / 100</span>}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Budget adherence · eco share · streak
          </p>
        </div>
      </div>

      {/* Gauge + Weekly Line Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Daily emissions gauge
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Status: <span className="font-medium text-slate-800 dark:text-slate-200">{dailyBudgetStatus.label}</span>
            </p>
          </div>

          <div className="flex flex-col items-center my-4">
            <svg viewBox="0 0 180 105" className="w-full max-w-[220px]" aria-label="Daily carbon budget gauge">
              <path
                d="M 20 90 A 70 70 0 0 1 160 90"
                fill="none"
                stroke="currentColor"
                strokeWidth="14"
                strokeLinecap="round"
                className="text-slate-100 dark:text-slate-800"
              />
              <path
                d="M 20 90 A 70 70 0 0 1 160 90"
                fill="none"
                stroke={gaugeColor}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={gaugeCircumference}
                strokeDashoffset={gaugeDashOffset}
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
              <text
                x="90"
                y="76"
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white font-mono text-2xl font-semibold"
              >
                {dailyBudgetStatus.percentage}%
              </text>
              <text
                x="90"
                y="94"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[11px]"
              >
                of {dailyBudget} kg CO₂e
              </text>
            </svg>
          </div>

          {/* Monthly Carbon Budget progress bar */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-300">Monthly budget</span>
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                {monthTotal.toFixed(1)} / {monthlyBudget.toFixed(0)} kg
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, monthlyBudgetStatus.percentage)}%`,
                  backgroundColor:
                    monthlyBudgetStatus.status === 'exceeded'
                      ? '#DC2626'
                      : monthlyBudgetStatus.status === 'approaching'
                      ? '#D97706'
                      : '#10B981',
                }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>{monthlyBudgetStatus.label}</span>
              <Link to="/budget" className="text-[#15803D] dark:text-emerald-400 hover:underline">
                Edit targets
              </Link>
            </p>
          </div>
        </div>

        <div className="lg:col-span-8 bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Weekly carbon emissions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Daily kg CO₂e across all categories (last 7 days)
              </p>
            </div>
            <Link to="/analytics" className="text-xs font-medium text-[#15803D] dark:text-emerald-400 hover:underline">
              Full analytics
            </Link>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyLineData} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: unknown) => [`${Number(v).toFixed(2)} kg CO₂e`, 'Total']}
                  contentStyle={{ backgroundColor: '#0F172A', border: 'none', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#15803D"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#15803D' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Bar Chart + Category Pie Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Monthly comparison (4-week view)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Weekly totals in kg CO₂e over the past month
          </p>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyBarData} margin={{ top: 6, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: unknown) => [`${Number(v).toFixed(2)} kg CO₂e`, 'Emissions']}
                  contentStyle={{ backgroundColor: '#0F172A', border: 'none', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }}
                />
                <Bar dataKey="emissions" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Emissions by category
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Filtered range: {range === 'today' ? 'Today' : range === '7d' ? 'Last 7 days' : range === '30d' ? 'Last 30 days' : 'Custom range'}
          </p>
          {!hasPieValues ? (
            <div className="h-[230px] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              No emission data in selected date range.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-[210px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {pieData
                        .filter((d) => d.value > 0)
                        .map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: unknown) => [`${Number(v).toFixed(2)} kg CO₂e`]}
                      contentStyle={{ backgroundColor: '#0F172A', border: 'none', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3">
                {pieData.map((d) => (
                  <div key={d.key} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
                      {d.name}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      {d.value.toFixed(2)} kg
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recommendations + Daily Challenge + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                AI sustainability recommendations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Advisory estimates based strictly on your logged activities
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleGenerateRecommendations()}
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors"
            >
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Refresh with EcoBot
            </button>
          </div>

          {aiNotice && (
            <p className="mb-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0B1210] border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2">
              {aiNotice}
            </p>
          )}

          {recommendations.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              No saved recommendations yet. Click "Refresh with EcoBot" after logging activities to generate personalized tips.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recommendations.slice(0, 4).map((rec) => (
                <div key={rec.recommendationId} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {rec.difficulty} · {rec.category} · {rec.impactEstimate}
                    </div>
                    <h3
                      className={`text-sm font-semibold mt-0.5 ${
                        rec.completed
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {rec.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{rec.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleRecommendation(rec.recommendationId, !rec.completed)}
                    className={`p-1.5 rounded-lg shrink-0 transition-colors ${
                      rec.completed
                        ? 'text-[#15803D] dark:text-emerald-400'
                        : 'text-slate-300 dark:text-slate-600 hover:text-[#15803D]'
                    }`}
                    aria-label={rec.completed ? 'Mark recommendation incomplete' : 'Mark recommendation completed'}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <p className="text-xs font-medium text-[#15803D] dark:text-emerald-400">Daily eco-friendly challenge</p>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1.5">
              {challenge.title}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">{challenge.desc}</p>
            <Link
              to={challenge.target}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] dark:text-emerald-400 hover:underline"
            >
              Log this choice
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-[#15803D] dark:text-emerald-400" />
                Achievements
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {unlockedCount} / {achievements.length} unlocked
              </span>
            </div>
            <div className="space-y-2.5">
              {achievements.slice(0, 3).map((a) => (
                <div key={a.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{a.title}</span>
                    <span className="font-mono tabular-nums text-slate-500">{a.progress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#15803D] dark:bg-emerald-500"
                      style={{ width: `${a.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <Link
              to="/achievements"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              View all badges
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Activities Table */}
      <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Recent activities
          </h2>
          <Link to="/history" className="text-xs font-medium text-[#15803D] dark:text-emerald-400 hover:underline">
            View full history
          </Link>
        </div>
        {filteredActivities.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No activities found for the selected date filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-[#0B1210] text-left text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Activity</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                  <th className="py-2.5 px-5 font-medium text-right">CO₂e (kg)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredActivities.slice(0, 8).map((a) => (
                  <tr key={a.activityId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-5">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{a.activityType}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[260px]">{a.description}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 capitalize">{a.category}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">{formatShortDate(a.date)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {a.quantity} {a.unit}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {a.co2Emission.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
