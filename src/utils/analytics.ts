import type { Activity, ActivityCategory, CarbonBudget } from '../types/index.ts';

export function getTodayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDateDaysAgoISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export function formatShortDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function sumEmissions(activities: Activity[]): number {
  return Number(activities.reduce((acc, a) => acc + (Number(a.co2Emission) || 0), 0).toFixed(2));
}

export function filterActivitiesByRange(
  activities: Activity[],
  range: 'today' | '7d' | '30d' | 'custom',
  customStart?: string,
  customEnd?: string
): Activity[] {
  const today = getTodayISO();
  if (range === 'today') {
    return activities.filter((a) => a.date === today);
  }
  if (range === '7d') {
    const start = getDateDaysAgoISO(6);
    return activities.filter((a) => a.date >= start && a.date <= today);
  }
  if (range === '30d') {
    const start = getDateDaysAgoISO(29);
    return activities.filter((a) => a.date >= start && a.date <= today);
  }
  return activities.filter((a) => {
    if (customStart && a.date < customStart) return false;
    if (customEnd && a.date > customEnd) return false;
    return true;
  });
}

export function getCategoryBreakdown(activities: Activity[]) {
  const totals: Record<ActivityCategory, number> = {
    transportation: 0,
    food: 0,
    energy: 0,
  };
  for (const a of activities) {
    totals[a.category] = (totals[a.category] || 0) + (Number(a.co2Emission) || 0);
  }
  return [
    { name: 'Transportation', key: 'transportation' as const, value: Number(totals.transportation.toFixed(2)), color: '#15803D' },
    { name: 'Food', key: 'food' as const, value: Number(totals.food.toFixed(2)), color: '#10B981' },
    { name: 'Household Energy', key: 'energy' as const, value: Number(totals.energy.toFixed(2)), color: '#0F172A' },
  ];
}

export function getDailySeries(activities: Activity[], days: number) {
  const series: {
    date: string;
    label: string;
    total: number;
    transportation: number;
    food: number;
    energy: number;
  }[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const date = getDateDaysAgoISO(i);
    const dayItems = activities.filter((a) => a.date === date);
    const transportation = sumEmissions(dayItems.filter((a) => a.category === 'transportation'));
    const food = sumEmissions(dayItems.filter((a) => a.category === 'food'));
    const energy = sumEmissions(dayItems.filter((a) => a.category === 'energy'));
    series.push({
      date,
      label: formatShortDate(date),
      total: Number((transportation + food + energy).toFixed(2)),
      transportation,
      food,
      energy,
    });
  }
  return series;
}

export function getWeeklyComparisonSeries(activities: Activity[], weeks = 4) {
  const results: { label: string; emissions: number; transportation: number; food: number; energy: number }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const end = getDateDaysAgoISO(w * 7);
    const start = getDateDaysAgoISO(w * 7 + 6);
    const slice = activities.filter((a) => a.date >= start && a.date <= end);
    results.push({
      label: w === 0 ? 'This week' : `${w}w ago`,
      emissions: sumEmissions(slice),
      transportation: sumEmissions(slice.filter((a) => a.category === 'transportation')),
      food: sumEmissions(slice.filter((a) => a.category === 'food')),
      energy: sumEmissions(slice.filter((a) => a.category === 'energy')),
    });
  }
  return results;
}

/**
 * Estimates CO2e saved relative to baseline daily budget and eco-friendly choices.
 * Clearly transparent heuristic based strictly on logged activities.
 */
export function calculateCarbonSaved(activities: Activity[], dailyBudget: number): number {
  if (activities.length === 0) return 0;
  const activeDates = new Set(activities.map((a) => a.date));
  const baselineCarPerKm = 0.171;
  let saved = 0;

  // Low-carbon transport substitution savings vs average solo petrol car
  for (const a of activities) {
    if (a.category === 'transportation' && ['Bus', 'Train', 'Metro', 'Bicycle', 'Walking', 'Electric vehicle'].includes(a.activityType)) {
      const diff = (baselineCarPerKm - a.emissionFactor) * a.quantity;
      if (diff > 0) saved += diff;
    }
    if (a.category === 'food' && a.activityType === 'Plant-based meals') {
      // Relative to a typical mixed meat-inclusive meal (~2.5 kg CO2e)
      const diff = (2.5 - a.emissionFactor) * a.quantity;
      if (diff > 0) saved += diff;
    }
  }

  // Also include days stayed under daily budget
  const daysTotal = Array.from(activeDates).reduce((acc, d) => {
    const dayEmission = sumEmissions(activities.filter((a) => a.date === d));
    return acc + Math.max(0, dailyBudget - dayEmission);
  }, 0);

  return Number((saved + daysTotal * 0.25).toFixed(2));
}

export function calculateSustainabilityScore(activities: Activity[], budget: CarbonBudget | null): number {
  if (activities.length === 0) return 0;
  const activeBudget = budget?.dailyBudget ?? 12;
  const last7 = filterActivitiesByRange(activities, '7d');
  const total7 = sumEmissions(last7);
  const avgDaily = last7.length > 0 ? total7 / 7 : sumEmissions(activities) / Math.max(1, new Set(activities.map((a) => a.date)).size);

  // Budget adherence (up to 60 pts)
  const budgetRatio = activeBudget > 0 ? avgDaily / activeBudget : 1;
  const budgetPoints = Math.max(0, Math.min(60, Math.round(60 * (1.25 - Math.min(budgetRatio, 1.25)) / 0.85)));

  // Low-carbon share (up to 25 pts)
  const lowCarbonChoices = last7.filter(
    (a) =>
      (a.category === 'transportation' && ['Bus', 'Train', 'Metro', 'Bicycle', 'Walking', 'Electric vehicle'].includes(a.activityType)) ||
      (a.category === 'food' && ['Plant-based meals', 'Vegetables', 'Fruits', 'Grains'].includes(a.activityType))
  ).length;
  const ecoShare = last7.length > 0 ? lowCarbonChoices / last7.length : 0;
  const ecoPoints = Math.round(ecoShare * 25);

  // Tracking consistency (up to 15 pts)
  const uniqueDays = new Set(last7.map((a) => a.date)).size;
  const consistencyPoints = Math.round((Math.min(uniqueDays, 7) / 7) * 15);

  return Math.max(0, Math.min(100, budgetPoints + ecoPoints + consistencyPoints));
}

export function getBudgetStatus(used: number, target: number): {
  status: 'within' | 'approaching' | 'exceeded';
  label: string;
  percentage: number;
} {
  const safeTarget = Math.max(0.1, target);
  const pct = Math.round((used / safeTarget) * 100);
  if (pct > 100) {
    return { status: 'exceeded', label: 'Budget Exceeded', percentage: pct };
  }
  if (pct >= 80) {
    return { status: 'approaching', label: 'Approaching Budget', percentage: pct };
  }
  return { status: 'within', label: 'Within Budget', percentage: pct };
}
