import type {
  Activity,
  ActivityCategory,
  CarbonBudget,
  DifficultyLevel,
  EmissionCalculationResult,
  EmissionRegion,
  UserProfile,
} from '../types/index.ts';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: 'Unexpected server response.' }));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export async function getApiHealth(): Promise<{
  status: string;
  aiConfigured: boolean;
  carbonInterfaceConfigured: boolean;
}> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}

export async function calculateEmissionsApi(params: {
  category: ActivityCategory;
  activityType: string;
  quantity: number;
  passengers?: number;
  fuelType?: string;
  region?: EmissionRegion;
  useExternalApi?: boolean;
}): Promise<EmissionCalculationResult> {
  return postJson<EmissionCalculationResult>('/api/calculate-emissions', params);
}

function buildContextPayload(
  profile: UserProfile | null,
  budget: CarbonBudget | null,
  activities: Activity[]
) {
  return {
    profile: profile
      ? {
          fullName: profile.fullName,
          city: profile.city,
          country: profile.country,
          householdSize: profile.householdSize,
          dietPreference: profile.dietPreference,
          transportationPreference: profile.transportationPreference,
          emissionRegion: profile.emissionRegion,
          sustainabilityGoals: profile.sustainabilityGoals,
        }
      : undefined,
    budget: budget
      ? {
          dailyBudget: budget.dailyBudget,
          weeklyBudget: budget.weeklyBudget,
          monthlyBudget: budget.monthlyBudget,
          reductionTarget: budget.reductionTarget,
        }
      : undefined,
    activities: activities.slice(0, 120).map((a) => ({
      category: a.category,
      activityType: a.activityType,
      description: a.description,
      quantity: a.quantity,
      unit: a.unit,
      co2Emission: a.co2Emission,
      date: a.date,
    })),
  };
}

export interface AiRecommendationDraft {
  title: string;
  description: string;
  impactEstimate: string;
  difficulty: DifficultyLevel;
  category: ActivityCategory | 'general';
  actionSteps: string[];
}

export async function fetchAiRecommendations(
  profile: UserProfile | null,
  budget: CarbonBudget | null,
  activities: Activity[]
): Promise<{ needsData: boolean; message?: string; recommendations: AiRecommendationDraft[] }> {
  return postJson('/api/ai/recommendations', buildContextPayload(profile, budget, activities));
}

export async function sendEcoBotMessage(params: {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  profile: UserProfile | null;
  budget: CarbonBudget | null;
  activities: Activity[];
}): Promise<{
  structured: {
    title: string;
    explanation: string;
    estimatedImpact: string;
    difficulty: DifficultyLevel;
    actionSteps: string[];
  };
}> {
  return postJson('/api/ai/chat', {
    message: params.message,
    history: params.history,
    ...buildContextPayload(params.profile, params.budget, params.activities),
  });
}

export async function fetchWeeklyAiReport(
  profile: UserProfile | null,
  budget: CarbonBudget | null,
  activities: Activity[]
): Promise<{ summary: string; highlights: string[]; nextWeekFocus: string[] }> {
  return postJson('/api/ai/weekly-report', buildContextPayload(profile, budget, activities));
}

export async function parseActivityWithAi(text: string, region?: EmissionRegion): Promise<{
  parsed: {
    category: ActivityCategory;
    activityType: string;
    quantity: number;
    description: string;
    passengers?: number;
    fuelType?: string;
    mealType?: string;
  };
  calculation: EmissionCalculationResult;
}> {
  return postJson('/api/ai/parse-activity', { text, region });
}
