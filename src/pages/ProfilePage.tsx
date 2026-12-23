import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { DietPreference, EmissionRegion } from '../types/index.ts';
import { REGION_LABELS } from '../utils/emissionFactors.ts';

export function ProfilePage() {
  const { profile, user, saveProfileUpdates } = useAuth();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [city, setCity] = useState(profile?.city || '');
  const [householdSize, setHouseholdSize] = useState(String(profile?.householdSize || 1));
  const [dietPreference, setDietPreference] = useState<DietPreference>(profile?.dietPreference || 'Mixed');
  const [transportationPreference, setTransportationPreference] = useState(profile?.transportationPreference || '');
  const [emissionRegion, setEmissionRegion] = useState<EmissionRegion>(profile?.emissionRegion || 'GLOBAL');
  const [avgDailyTravelKm, setAvgDailyTravelKm] = useState(String(profile?.avgDailyTravelKm ?? 15));
  const [monthlyElectricityKwh, setMonthlyElectricityKwh] = useState(String(profile?.monthlyElectricityKwh ?? 180));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await saveProfileUpdates({
        fullName: fullName.trim(),
        country: country.trim(),
        city: city.trim(),
        householdSize: Math.max(1, Math.min(20, Math.round(Number(householdSize) || 1))),
        dietPreference,
        transportationPreference: transportationPreference.trim(),
        emissionRegion,
        avgDailyTravelKm: Math.max(0, Number(avgDailyTravelKm) || 0),
        monthlyElectricityKwh: Math.max(0, Number(monthlyElectricityKwh) || 0),
        onboarded: true,
      });
      setFeedback({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Unable to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          User Profile
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Edit your lifestyle preferences, household baseline, and regional grid emission factor.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Full name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Email (read-only)
            </label>
            <input
              id="prof-email"
              type="email"
              disabled
              value={profile?.email || user?.email || ''}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prof-country" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Country
            </label>
            <input
              id="prof-country"
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            />
          </div>
          <div>
            <label htmlFor="prof-city" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              City
            </label>
            <input
              id="prof-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            />
          </div>
          <div>
            <label htmlFor="prof-hh" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Household size
            </label>
            <input
              id="prof-hh"
              type="number"
              min="1"
              max="20"
              value={householdSize}
              onChange={(e) => setHouseholdSize(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-diet" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Diet preference
            </label>
            <select
              id="prof-diet"
              value={dietPreference}
              onChange={(e) => setDietPreference(e.target.value as DietPreference)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            >
              <option value="Vegetarian">Vegetarian</option>
              <option value="Vegan">Vegan</option>
              <option value="Non-vegetarian">Non-vegetarian</option>
              <option value="Mixed">Mixed</option>
            </select>
          </div>
          <div>
            <label htmlFor="prof-region" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Regional grid factor
            </label>
            <select
              id="prof-region"
              value={emissionRegion}
              onChange={(e) => setEmissionRegion(e.target.value as EmissionRegion)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            >
              {(Object.keys(REGION_LABELS) as EmissionRegion[]).map((key) => (
                <option key={key} value={key}>
                  {REGION_LABELS[key].name} ({REGION_LABELS[key].electricityFactor} kg/kWh)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prof-transport" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Primary transport
            </label>
            <input
              id="prof-transport"
              type="text"
              value={transportationPreference}
              onChange={(e) => setTransportationPreference(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            />
          </div>
          <div>
            <label htmlFor="prof-km" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Daily travel (km)
            </label>
            <input
              id="prof-km"
              type="number"
              min="0"
              value={avgDailyTravelKm}
              onChange={(e) => setAvgDailyTravelKm(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            />
          </div>
          <div>
            <label htmlFor="prof-elec" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Electricity (kWh/mo)
            </label>
            <input
              id="prof-elec"
              type="number"
              min="0"
              value={monthlyElectricityKwh}
              onChange={(e) => setMonthlyElectricityKwh(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            />
          </div>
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
          Save profile
        </button>
      </form>
    </div>
  );
}
