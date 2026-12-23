import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { EcoTrackLogo } from '../components/EcoTrackLogo.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import type { DietPreference, EmissionRegion } from '../types/index.ts';
import { REGION_LABELS } from '../utils/emissionFactors.ts';

const GOAL_OPTIONS = [
  'Reduce daily commute emissions',
  'Eat more plant-based meals',
  'Cut household electricity use',
  'Track weekly carbon budget',
  'Lower air travel footprint',
  'Build a 7-day logging streak',
];

export function OnboardingPage() {
  const { profile, saveProfileUpdates, saveBudget } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [city, setCity] = useState(profile?.city || '');
  const [householdSize, setHouseholdSize] = useState(String(profile?.householdSize || 1));
  const [dietPreference, setDietPreference] = useState<DietPreference>(profile?.dietPreference || 'Mixed');
  const [transportationPreference, setTransportationPreference] = useState(
    profile?.transportationPreference || 'Public transit'
  );
  const [avgDailyTravelKm, setAvgDailyTravelKm] = useState(String(profile?.avgDailyTravelKm ?? 15));
  const [monthlyElectricityKwh, setMonthlyElectricityKwh] = useState(String(profile?.monthlyElectricityKwh ?? 180));
  const [emissionRegion, setEmissionRegion] = useState<EmissionRegion>(profile?.emissionRegion || 'GLOBAL');
  const [goals, setGoals] = useState<string[]>(profile?.sustainabilityGoals || [GOAL_OPTIONS[0]]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleGoal = (goal: string) => {
    setGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : prev.length < 6 ? [...prev, goal] : prev
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const travel = Math.max(0, Number(avgDailyTravelKm) || 0);
      const elec = Math.max(0, Number(monthlyElectricityKwh) || 0);
      const hhSize = Math.max(1, Math.min(20, Math.round(Number(householdSize) || 1)));

      await saveProfileUpdates({
        fullName: fullName.trim() || 'EcoTrack Member',
        country: country.trim(),
        city: city.trim(),
        householdSize: hhSize,
        dietPreference,
        transportationPreference: transportationPreference.trim(),
        avgDailyTravelKm: travel,
        monthlyElectricityKwh: elec,
        emissionRegion,
        sustainabilityGoals: goals,
        onboarded: true,
      });

      // Suggest a realistic starting daily budget from onboarding inputs
      const gridFactor = REGION_LABELS[emissionRegion].electricityFactor;
      const dailyElec = (elec / 30 / hhSize) * gridFactor;
      const dailyDiet =
        dietPreference === 'Vegan' ? 2.9 : dietPreference === 'Vegetarian' ? 3.8 : dietPreference === 'Mixed' ? 5.2 : 6.8;
      const dailyTravel = travel * 0.11;
      const baselineDaily = Math.max(6, Math.round((dailyElec + dailyDiet + dailyTravel) * 0.9 * 10) / 10);

      await saveBudget({
        dailyBudget: baselineDaily,
        weeklyBudget: Number((baselineDaily * 7).toFixed(1)),
        monthlyBudget: Number((baselineDaily * 30).toFixed(1)),
        reductionTarget: 15,
      });

      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save onboarding profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1210] py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <EcoTrackLogo size={28} />
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            Skip for now
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Personalize your carbon baseline
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              EcoTrack uses these details to pick your regional electricity factor and set a realistic starting carbon budget. You can edit them anytime in Profile.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ob-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Full name
              </label>
              <input
                id="ob-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
              />
            </div>
            <div>
              <label htmlFor="ob-region" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Emission factor region
              </label>
              <select
                id="ob-region"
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
              <label htmlFor="ob-country" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Country
              </label>
              <input
                id="ob-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="United States"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
              />
            </div>
            <div>
              <label htmlFor="ob-city" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                City
              </label>
              <input
                id="ob-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Portland"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
              />
            </div>
            <div>
              <label htmlFor="ob-hh" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Household size
              </label>
              <input
                id="ob-hh"
                type="number"
                min="1"
                max="20"
                step="1"
                value={householdSize}
                onChange={(e) => setHouseholdSize(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ob-diet" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Diet preference
              </label>
              <select
                id="ob-diet"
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
              <label htmlFor="ob-transport" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Primary transportation
              </label>
              <input
                id="ob-transport"
                type="text"
                value={transportationPreference}
                onChange={(e) => setTransportationPreference(e.target.value)}
                placeholder="Metro, bus, cycling, car..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ob-travel" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Average daily travel (km)
              </label>
              <input
                id="ob-travel"
                type="number"
                min="0"
                max="2000"
                step="1"
                value={avgDailyTravelKm}
                onChange={(e) => setAvgDailyTravelKm(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
              />
            </div>
            <div>
              <label htmlFor="ob-elec" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Monthly household electricity (kWh)
              </label>
              <input
                id="ob-elec"
                type="number"
                min="0"
                max="50000"
                step="1"
                value={monthlyElectricityKwh}
                onChange={(e) => setMonthlyElectricityKwh(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2.5">
              Sustainability goals (choose up to 6)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {GOAL_OPTIONS.map((goal) => {
                const selected = goals.includes(goal);
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => toggleGoal(goal)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-left text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[#15803D] bg-emerald-50 dark:bg-emerald-950/40 text-[#15803D] dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                        selected ? 'bg-[#15803D] border-[#15803D] text-white' : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                    </span>
                    <span>{goal}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="text-xs p-3 rounded-lg border bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save profile & go to dashboard
          </button>
        </form>
      </div>
    </div>
  );
}
