export type EmissionRegion = 'GLOBAL' | 'US' | 'UK' | 'EU' | 'IN';
export type DietPreference = 'Vegetarian' | 'Vegan' | 'Non-vegetarian' | 'Mixed';
export type ActivityCategory = 'transportation' | 'food' | 'energy';
export type CalculationMethod = 'factor' | 'carbon_interface';
export type DifficultyLevel = 'Easy' | 'Moderate' | 'Challenging';
export type ReportType = 'daily' | 'weekly' | 'monthly' | 'category';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  country: string;
  city: string;
  householdSize: number;
  dietPreference: DietPreference;
  transportationPreference: string;
  avgDailyTravelKm?: number;
  monthlyElectricityKwh?: number;
  emissionRegion: EmissionRegion;
  sustainabilityGoals?: string[];
  onboarded: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Activity {
  activityId: string;
  userId: string;
  category: ActivityCategory;
  activityType: string;
  description: string;
  quantity: number;
  unit: string;
  passengers?: number;
  fuelType?: string;
  mealType?: string;
  emissionFactor: number;
  emissionSource: string;
  calculationMethod: CalculationMethod;
  co2Emission: number;
  date: string; // YYYY-MM-DD
  createdAt?: string;
  updatedAt?: string;
}

export interface CarbonBudget {
  budgetId: string;
  userId: string;
  dailyBudget: number;
  weeklyBudget: number;
  monthlyBudget: number;
  reductionTarget: number; // %
  createdAt?: string;
  updatedAt?: string;
}

export interface Recommendation {
  recommendationId: string;
  userId: string;
  title: string;
  description: string;
  impactEstimate: string;
  difficulty: DifficultyLevel;
  category: ActivityCategory | 'general';
  actionSteps: string[];
  completed: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Achievement {
  achievementId: string;
  userId: string;
  achievementType: string;
  progress: number; // 0-100
  unlocked: boolean;
  unlockedAt?: string;
  updatedAt?: string;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  ruleText: string;
  category: 'milestone' | 'transportation' | 'food' | 'energy' | 'streak';
}

export interface SustainabilityReport {
  reportId: string;
  userId: string;
  reportType: ReportType;
  dateRangeStart: string;
  dateRangeEnd: string;
  totalEmissions: number;
  transportationEmissions: number;
  foodEmissions: number;
  energyEmissions: number;
  budgetTarget: number;
  summary: string;
  generatedAt?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  structured?: {
    title: string;
    explanation: string;
    estimatedImpact: string;
    difficulty: DifficultyLevel;
    actionSteps: string[];
  };
  timestamp: string;
  isError?: boolean;
}

export interface EmissionCalculationResult {
  co2Emission: number;
  emissionFactor: number;
  unit: string;
  emissionSource: string;
  calculationMethod: CalculationMethod;
  notes: string;
}
