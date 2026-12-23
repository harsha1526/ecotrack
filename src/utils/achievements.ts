import type { AchievementDefinition, Activity, CarbonBudget } from '../types/index.ts';

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'green_beginner',
    title: 'Green Beginner',
    description: 'Log your first carbon tracking activity to start measuring your impact.',
    ruleText: '1 logged activity',
    category: 'milestone',
  },
  {
    id: 'eco_warrior',
    title: 'Eco Warrior',
    description: 'Build a consistent habit by logging 20 distinct activities across categories.',
    ruleText: '20 logged activities',
    category: 'milestone',
  },
  {
    id: 'carbon_saver',
    title: 'Carbon Saver',
    description: 'Log 5 low-carbon choices such as walking, cycling, transit, or plant-based meals.',
    ruleText: '5 low-carbon entries',
    category: 'milestone',
  },
  {
    id: 'public_transport_champion',
    title: 'Public Transport Champion',
    description: 'Choose bus, train, metro, bicycle, or walking at least 5 times.',
    ruleText: '5 sustainable commutes',
    category: 'transportation',
  },
  {
    id: 'energy_saver',
    title: 'Energy Saver',
    description: 'Track household electricity, LPG, or gas usage on 4 or more separate entries.',
    ruleText: '4 energy logs',
    category: 'energy',
  },
  {
    id: 'plant_based_pioneer',
    title: 'Plant-Based Pioneer',
    description: 'Log 5 plant-based meals, vegetables, fruits, or grain entries.',
    ruleText: '5 plant-forward meals',
    category: 'food',
  },
  {
    id: 'seven_day_streak',
    title: '7-Day Green Streak',
    description: 'Record at least one activity on 7 consecutive calendar days.',
    ruleText: '7-day active streak',
    category: 'streak',
  },
  {
    id: 'monthly_champion',
    title: 'Monthly Sustainability Champion',
    description: 'Stay below your monthly carbon budget while logging at least 10 activities in the last 30 days.',
    ruleText: 'Under monthly budget with 10+ logs',
    category: 'milestone',
  },
];

export interface ComputedAchievement extends AchievementDefinition {
  progress: number;
  unlocked: boolean;
  currentValue: number;
  targetValue: number;
}

export function calculateStreak(activities: Activity[]): number {
  if (activities.length === 0) return 0;
  const uniqueDates = new Set(activities.map((a) => a.date));
  const today = new Date();
  let streak = 0;

  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    if (uniqueDates.has(key)) {
      streak++;
    } else if (i === 0) {
      // Allow streak continuing from yesterday if nothing logged yet today
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function computeAchievements(
  activities: Activity[],
  budget: CarbonBudget | null
): ComputedAchievement[] {
  const totalCount = activities.length;
  const transitTypes = new Set(['Bus', 'Train', 'Metro', 'Bicycle', 'Walking']);
  const plantTypes = new Set(['Plant-based meals', 'Vegetables', 'Fruits', 'Grains']);

  const transitCount = activities.filter(
    (a) => a.category === 'transportation' && transitTypes.has(a.activityType)
  ).length;
  const energyCount = activities.filter((a) => a.category === 'energy').length;
  const plantCount = activities.filter(
    (a) => a.category === 'food' && plantTypes.has(a.activityType)
  ).length;
  const lowCarbonCount = transitCount + plantCount;
  const streak = calculateStreak(activities);

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const cutoff = thirtyDaysAgo.toISOString().slice(0, 10);
  const last30 = activities.filter((a) => a.date >= cutoff);
  const last30Total = last30.reduce((sum, a) => sum + a.co2Emission, 0);
  const underMonthlyBudget =
    budget && last30.length >= 10 && last30Total <= budget.monthlyBudget;

  return ACHIEVEMENT_DEFINITIONS.map((def) => {
    let current = 0;
    let target = 1;
    let unlocked = false;

    switch (def.id) {
      case 'green_beginner':
        current = Math.min(totalCount, 1);
        target = 1;
        unlocked = totalCount >= 1;
        break;
      case 'eco_warrior':
        current = Math.min(totalCount, 20);
        target = 20;
        unlocked = totalCount >= 20;
        break;
      case 'carbon_saver':
        current = Math.min(lowCarbonCount, 5);
        target = 5;
        unlocked = lowCarbonCount >= 5;
        break;
      case 'public_transport_champion':
        current = Math.min(transitCount, 5);
        target = 5;
        unlocked = transitCount >= 5;
        break;
      case 'energy_saver':
        current = Math.min(energyCount, 4);
        target = 4;
        unlocked = energyCount >= 4;
        break;
      case 'plant_based_pioneer':
        current = Math.min(plantCount, 5);
        target = 5;
        unlocked = plantCount >= 5;
        break;
      case 'seven_day_streak':
        current = Math.min(streak, 7);
        target = 7;
        unlocked = streak >= 7;
        break;
      case 'monthly_champion':
        current = underMonthlyBudget ? 10 : Math.min(last30.length, 9);
        target = 10;
        unlocked = Boolean(underMonthlyBudget);
        break;
    }

    return {
      ...def,
      currentValue: current,
      targetValue: target,
      progress: Math.min(100, Math.round((current / target) * 100)),
      unlocked,
    };
  });
}
