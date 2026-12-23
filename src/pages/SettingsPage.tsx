import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.tsx';
import { ALL_FACTORS, REGION_LABELS } from '../utils/emissionFactors.ts';
import { getApiHealth } from '../services/api.ts';
import type { EmissionRegion } from '../types/index.ts';

export function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const [health, setHealth] = useState<{ aiConfigured: boolean; carbonInterfaceConfigured: boolean } | null>(null);

  useEffect(() => {
    void getApiHealth()
      .then((res) => setHealth(res))
      .catch(() => setHealth(null));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Settings & Emission Factors
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Manage appearance and review the documented factors behind every kg CO₂e estimate.
        </p>
      </div>

      {/* Appearance */}
      <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Color theme
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Currently using {theme === 'light' ? 'Light mode' : 'Dark mode'}.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          Switch to {theme === 'light' ? 'Dark' : 'Light'}
        </button>
      </div>

      {/* Connected Calculation Providers (non-secret status only) */}
      <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Calculation & AI providers
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          <div className="py-2.5 flex items-center justify-between">
            <span className="text-slate-700 dark:text-slate-300">EcoBot AI (server-side Gemini)</span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {health === null ? 'Checking...' : health.aiConfigured ? 'Connected' : 'Not configured'}
            </span>
          </div>
          <div className="py-2.5 flex items-center justify-between">
            <span className="text-slate-700 dark:text-slate-300">Carbon Interface API (optional)</span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {health === null
                ? 'Checking...'
                : health.carbonInterfaceConfigured
                ? 'Connected'
                : 'Using documented factor fallback'}
            </span>
          </div>
        </div>
      </div>

      {/* Regional Grid Factors */}
      <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Regional electricity grid factors
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Change your active region in Profile or during Onboarding.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-[#0B1210] text-left text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-6 font-medium">Region</th>
                <th className="py-2.5 px-4 font-medium text-right">Factor (kg CO₂e/kWh)</th>
                <th className="py-2.5 px-6 font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(Object.keys(REGION_LABELS) as EmissionRegion[]).map((key) => (
                <tr key={key}>
                  <td className="py-2.5 px-6 font-medium text-slate-900 dark:text-slate-100">
                    {REGION_LABELS[key].name}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {REGION_LABELS[key].electricityFactor.toFixed(3)}
                  </td>
                  <td className="py-2.5 px-6 text-xs text-slate-500 dark:text-slate-400">
                    {REGION_LABELS[key].source}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reference Factor Catalog */}
      <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Documented emission factors catalog
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All values represent average lifecycle or operational estimates in kg CO₂e per unit, not direct measurements.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-[#0B1210] text-left text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-6 font-medium">Item</th>
                <th className="py-2.5 px-4 font-medium">Category</th>
                <th className="py-2.5 px-4 font-medium text-right">Base factor</th>
                <th className="py-2.5 px-6 font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ALL_FACTORS.map((f) => (
                <tr key={`${f.category}_${f.key}`}>
                  <td className="py-2.5 px-6 font-medium text-slate-900 dark:text-slate-100">{f.label}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400 capitalize">{f.category}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {f.baseFactor} kg/{f.unit}
                  </td>
                  <td className="py-2.5 px-6 text-xs text-slate-500 dark:text-slate-400">{f.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
