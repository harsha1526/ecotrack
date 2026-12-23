import { useMemo, useState, type FormEvent } from 'react';
import { Eye, Pencil, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { formatShortDate } from '../utils/analytics.ts';
import { calculateEmissionLocal } from '../utils/emissionFactors.ts';
import type { Activity, ActivityCategory } from '../types/index.ts';

export function HistoryPage() {
  const { activities, profile, editActivity, removeActivity } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | ActivityCategory>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [inspecting, setInspecting] = useState<Activity | null>(null);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [editQty, setEditQty] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDate, setEditDate] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (dateFilter && a.date !== dateFilter) return false;
      if (q) {
        const hay = `${a.activityType} ${a.description} ${a.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, search, category, dateFilter]);

  const startEdit = (a: Activity) => {
    setEditing(a);
    setEditQty(String(a.quantity));
    setEditDesc(a.description);
    setEditDate(a.date);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const qty = Number(editQty);
    if (!Number.isFinite(qty) || qty <= 0) return;

    setSaving(true);
    try {
      const recalc = calculateEmissionLocal({
        category: editing.category,
        activityType: editing.activityType,
        quantity: qty,
        passengers: editing.passengers,
        fuelType: editing.fuelType,
        region: profile?.emissionRegion ?? 'GLOBAL',
      });
      await editActivity(editing.activityId, {
        quantity: qty,
        description: editDesc.trim(),
        date: editDate,
        emissionFactor: recalc.emissionFactor,
        emissionSource: recalc.emissionSource,
        co2Emission: recalc.co2Emission,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Activity History
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Search, filter, inspect emission calculations, edit, or delete any recorded activity.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by type or description..."
            className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A17]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as 'all' | ActivityCategory)}
          className="px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A17]"
        >
          <option value="all">All categories</option>
          <option value="transportation">Transportation</option>
          <option value="food">Food</option>
          <option value="energy">Household energy</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A17]"
        />
        {dateFilter && (
          <button
            type="button"
            onClick={() => setDateFilter('')}
            className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Clear date
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching activities found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-[#0B1210] text-left text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-5 font-medium">Activity</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Quantity</th>
                  <th className="py-3 px-4 font-medium text-right">CO₂e (kg)</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((a) => (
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
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {a.co2Emission.toFixed(2)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setInspecting(a)}
                          aria-label="Inspect calculation"
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(a)}
                          aria-label="Edit activity"
                          className="p-1.5 rounded-md text-slate-400 hover:text-[#15803D] hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeActivity(a.activityId)}
                          aria-label="Delete activity"
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspect modal */}
      {inspecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Calculation breakdown
              </h2>
              <button type="button" onClick={() => setInspecting(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Activity</dt>
                <dd className="font-medium">{inspecting.activityType}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Quantity</dt>
                <dd className="font-mono tabular-nums">{inspecting.quantity} {inspecting.unit}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Emission factor</dt>
                <dd className="font-mono tabular-nums">{inspecting.emissionFactor} kg CO₂e/{inspecting.unit}</dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <dt className="font-medium">Estimated total</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#15803D] dark:text-emerald-400">
                  {inspecting.co2Emission.toFixed(2)} kg CO₂e
                </dd>
              </div>
              <div className="pt-2 text-xs text-slate-500 dark:text-slate-400">
                Source: {inspecting.emissionSource} ({inspecting.calculationMethod === 'carbon_interface' ? 'Carbon Interface API' : 'Local documented factor'})
              </div>
            </dl>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={(e) => void handleSaveEdit(e)}
            className="w-full max-w-md bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Edit {editing.activityType}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Quantity ({editing.unit})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={editQty}
                onChange={(e) => setEditQty(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Date</label>
              <input
                type="date"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Description</label>
              <input
                type="text"
                maxLength={240}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#15803D] hover:bg-[#166534] text-white"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
