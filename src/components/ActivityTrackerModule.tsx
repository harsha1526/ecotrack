import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext.tsx';
import { calculateEmissionsApi, parseActivityWithAi } from '../services/api.ts';
import {
  ENERGY_FACTORS,
  FOOD_FACTORS,
  TRANSPORT_FACTORS,
  calculateEmissionLocal,
} from '../utils/emissionFactors.ts';
import { formatShortDate, getDailySeries, getTodayISO, sumEmissions } from '../utils/analytics.ts';
import type { ActivityCategory } from '../types/index.ts';
import { SafeImage } from './SafeImage.tsx';

interface ActivityTrackerModuleProps {
  category: ActivityCategory;
  title: string;
  subtitle: string;
  heroImage: string;
  heroAlt: string;
  naturalPromptPlaceholder: string;
}

const FUEL_OPTIONS = ['Petrol', 'Diesel', 'Hybrid', 'CNG', 'LPG', 'Electric'];
const MEAL_OPTIONS = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Groceries'];

export function ActivityTrackerModule({
  category,
  title,
  subtitle,
  heroImage,
  heroAlt,
  naturalPromptPlaceholder,
}: ActivityTrackerModuleProps) {
  const { profile, activities, addActivity, removeActivity } = useAuth();
  const region = profile?.emissionRegion ?? 'GLOBAL';

  const factors =
    category === 'transportation'
      ? TRANSPORT_FACTORS
      : category === 'food'
      ? FOOD_FACTORS
      : ENERGY_FACTORS;

  const [activityType, setActivityType] = useState(factors[0].key);
  const [quantity, setQuantity] = useState(category === 'transportation' ? '12' : category === 'food' ? '1' : '8');
  const [date, setDate] = useState(getTodayISO());
  const [description, setDescription] = useState('');
  const [passengers, setPassengers] = useState('1');
  const [fuelType, setFuelType] = useState('Petrol');
  const [mealType, setMealType] = useState('Lunch');
  const [useExternalApi, setUseExternalApi] = useState(false);

  const [nlText, setNlText] = useState('');
  const [nlLoading, setNlLoading] = useState(false);
  const [nlMessage, setNlMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const selectedDef = factors.find((f) => f.key === activityType) ?? factors[0];

  const livePreview = useMemo(() => {
    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) return null;
    return calculateEmissionLocal({
      category,
      activityType,
      quantity: qtyNum,
      passengers: category === 'transportation' ? Number(passengers) || 1 : undefined,
      fuelType: category === 'transportation' && selectedDef.fuelMultipliers ? fuelType : undefined,
      region,
    });
  }, [category, activityType, quantity, passengers, fuelType, region, selectedDef.fuelMultipliers]);

  const categoryActivities = useMemo(
    () => activities.filter((a) => a.category === category),
    [activities, category]
  );

  const todayTotal = useMemo(
    () => sumEmissions(categoryActivities.filter((a) => a.date === getTodayISO())),
    [categoryActivities]
  );

  const chartSeries = useMemo(
    () => getDailySeries(categoryActivities, 7).map((d) => ({ label: d.label, value: d.total })),
    [categoryActivities]
  );

  const weekTotal = useMemo(
    () => Number(chartSeries.reduce((s, d) => s + d.value, 0).toFixed(2)),
    [chartSeries]
  );

  const handleNaturalParse = async () => {
    if (!nlText.trim()) return;
    setNlLoading(true);
    setNlMessage(null);
    setFeedback(null);
    try {
      const res = await parseActivityWithAi(nlText.trim(), region);
      if (res.parsed.category === category) {
        const match = factors.find((f) => f.key.toLowerCase() === res.parsed.activityType.toLowerCase());
        if (match) setActivityType(match.key);
        setQuantity(String(res.parsed.quantity));
        setDescription(res.parsed.description);
        if (res.parsed.passengers) setPassengers(String(res.parsed.passengers));
        if (res.parsed.fuelType) setFuelType(res.parsed.fuelType);
        if (res.parsed.mealType) setMealType(res.parsed.mealType);
        setNlMessage(`Filled form from description: ${res.parsed.activityType} · ${res.parsed.quantity} ${res.calculation.unit}. Review and save below.`);
      } else {
        setNlMessage(`Detected a "${res.parsed.category}" activity (${res.parsed.activityType}, ~${res.calculation.co2Emission} kg CO₂e). Switch to the ${res.parsed.category} page to log it.`);
      }
    } catch (err) {
      setNlMessage(err instanceof Error ? err.message : 'Unable to parse description right now.');
    } finally {
      setNlLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setFeedback({ type: 'error', text: 'Enter a positive quantity greater than zero.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFeedback({ type: 'error', text: 'Select a valid date.' });
      return;
    }

    setSubmitting(true);
    try {
      const calc = await calculateEmissionsApi({
        category,
        activityType,
        quantity: qtyNum,
        passengers: category === 'transportation' ? Math.max(1, Math.round(Number(passengers) || 1)) : undefined,
        fuelType: category === 'transportation' && selectedDef.fuelMultipliers ? fuelType : undefined,
        region,
        useExternalApi: category === 'energy' && activityType === 'Electricity' ? useExternalApi : false,
      });

      await addActivity({
        category,
        activityType,
        description: description.trim() || `${activityType} (${qtyNum} ${calc.unit})`,
        quantity: qtyNum,
        unit: calc.unit,
        passengers: category === 'transportation' ? Math.max(1, Math.round(Number(passengers) || 1)) : undefined,
        fuelType: category === 'transportation' && selectedDef.fuelMultipliers ? fuelType : undefined,
        mealType: category === 'food' ? mealType : undefined,
        emissionFactor: calc.emissionFactor,
        emissionSource: calc.emissionSource,
        calculationMethod: calc.calculationMethod,
        co2Emission: calc.co2Emission,
        date,
      });

      setDescription('');
      setNlText('');
      setNlMessage(null);
      setFeedback({
        type: 'success',
        text: `Logged ${activityType}: ${calc.co2Emission.toFixed(2)} kg CO₂e (${calc.calculationMethod === 'carbon_interface' ? 'Carbon Interface API' : calc.emissionSource}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save activity.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact editorial header band */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="lg:col-span-8 p-6 flex flex-col justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
              {subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-baseline gap-8 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Today</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                {todayTotal.toFixed(2)} <span className="text-xs font-normal text-slate-500">kg CO₂e</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Last 7 days</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                {weekTotal.toFixed(2)} <span className="text-xs font-normal text-slate-500">kg CO₂e</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Entries logged</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                {categoryActivities.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Region grid</p>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-1">{region}</p>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 min-h-[180px] relative">
          <SafeImage
            src={heroImage}
            alt={heroAlt}
            className="w-full h-full object-cover"
            fallbackLabel={title}
          />
        </div>
      </div>

      {/* Natural language quick-fill */}
      <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="flex-1">
            <label htmlFor="nl-activity" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Quick entry with natural language
            </label>
            <input
              id="nl-activity"
              type="text"
              value={nlText}
              onChange={(e) => setNlText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleNaturalParse();
                }
              }}
              placeholder={naturalPromptPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1210] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleNaturalParse()}
            disabled={nlLoading || !nlText.trim()}
            className="sm:mt-6 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {nlLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquarePlus className="w-4 h-4" />}
            Parse description
          </button>
        </div>
        {nlMessage && (
          <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300">{nlMessage}</p>
        )}
      </div>

      {/* Form + 7-day trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-5 bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Record {category === 'transportation' ? 'trip' : category === 'food' ? 'meal or item' : 'energy usage'}
          </h2>

          <div>
            <label htmlFor="activity-type" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Type
            </label>
            <select
              id="activity-type"
              value={activityType}
              onChange={(e) => setActivityType(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-slate-100"
            >
              {factors.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label} ({f.baseFactor} kg CO₂e/{f.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="activity-qty" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Quantity ({selectedDef.unit})
              </label>
              <input
                id="activity-qty"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="activity-date" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Date
              </label>
              <input
                id="activity-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {category === 'transportation' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="activity-passengers" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Passengers
                </label>
                <input
                  id="activity-passengers"
                  type="number"
                  min="1"
                  max="200"
                  step="1"
                  value={passengers}
                  onChange={(e) => setPassengers(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-slate-100"
                />
              </div>
              {selectedDef.fuelMultipliers && (
                <div>
                  <label htmlFor="activity-fuel" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    Fuel type
                  </label>
                  <select
                    id="activity-fuel"
                    value={fuelType}
                    onChange={(e) => setFuelType(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-slate-100"
                  >
                    {FUEL_OPTIONS.filter((opt) => selectedDef.fuelMultipliers && opt in selectedDef.fuelMultipliers).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {category === 'food' && (
            <div>
              <label htmlFor="activity-meal" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Meal type
              </label>
              <select
                id="activity-meal"
                value={mealType}
                onChange={(e) => setMealType(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-slate-100"
              >
                {MEAL_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          )}

          {category === 'energy' && activityType === 'Electricity' && (
            <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={useExternalApi}
                onChange={(e) => setUseExternalApi(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-[#15803D] focus:ring-[#15803D]"
              />
              <span>
                Use Carbon Interface API when configured on the server (falls back automatically to documented regional grid factors).
              </span>
            </label>
          )}

          <div>
            <label htmlFor="activity-desc" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Description (optional)
            </label>
            <input
              id="activity-desc"
              type="text"
              maxLength={240}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={`e.g. ${selectedDef.label} entry`}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210] text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>

          {livePreview && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Estimated emissions</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-[#15803D] dark:text-emerald-400">
                  {livePreview.co2Emission.toFixed(2)} kg CO₂e
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Factor: <span className="font-mono tabular-nums">{livePreview.emissionFactor}</span> kg CO₂e/{livePreview.unit} · {livePreview.emissionSource}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Estimates are based on published average factors, not exact direct measurements.
              </p>
            </div>
          )}

          {feedback && (
            <div
              className={`flex items-start gap-2 text-xs p-3 rounded-lg border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              }`}
            >
              {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-medium transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Log activity
          </button>
        </form>

        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
              7-day {category} trend
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Daily estimated kg CO₂e calculated from logged entries
            </p>
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartSeries} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: unknown) => [`${Number(v).toFixed(2)} kg CO₂e`, 'Emissions']}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="value" fill="#15803D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Recent {category} logs
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {categoryActivities.length} total
              </span>
            </div>
            {categoryActivities.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No {category} entries recorded yet. Use the form on the left to log your first entry.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-[#0B1210] text-left text-xs text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Activity</th>
                      <th className="py-2.5 px-4 font-medium">Date</th>
                      <th className="py-2.5 px-4 font-medium text-right">Quantity</th>
                      <th className="py-2.5 px-4 font-medium text-right">CO₂e (kg)</th>
                      <th className="py-2.5 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {categoryActivities.slice(0, 8).map((item) => (
                      <tr key={item.activityId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">{item.activityType}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                            {item.description}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatShortDate(item.date)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white whitespace-nowrap">
                          {item.co2Emission.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => void removeActivity(item.activityId)}
                            aria-label={`Delete ${item.activityType}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
