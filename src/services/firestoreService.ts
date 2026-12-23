import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import type {
  Activity,
  CarbonBudget,
  Recommendation,
  SustainabilityReport,
  UserProfile,
} from '../types/index.ts';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

// --- User Profiles ---
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid),
      fullName: String(d.fullName || ''),
      email: String(d.email || ''),
      country: String(d.country || ''),
      city: String(d.city || ''),
      householdSize: Number(d.householdSize || 1),
      dietPreference: d.dietPreference || 'Mixed',
      transportationPreference: String(d.transportationPreference || 'Public transit'),
      avgDailyTravelKm: typeof d.avgDailyTravelKm === 'number' ? d.avgDailyTravelKm : 15,
      monthlyElectricityKwh: typeof d.monthlyElectricityKwh === 'number' ? d.monthlyElectricityKwh : 180,
      emissionRegion: d.emissionRegion || 'GLOBAL',
      sustainabilityGoals: Array.isArray(d.sustainabilityGoals) ? d.sustainabilityGoals : [],
      onboarded: Boolean(d.onboarded),
      createdAt: timestampToIso(d.createdAt),
      updatedAt: timestampToIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createUserProfile(profile: Omit<UserProfile, 'createdAt' | 'updatedAt'>): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    const payload = stripUndefined({
      uid: profile.uid,
      fullName: profile.fullName.trim().slice(0, 120),
      email: profile.email.trim().slice(0, 200),
      country: profile.country.trim().slice(0, 80),
      city: profile.city.trim().slice(0, 80),
      householdSize: Math.min(20, Math.max(1, Math.round(profile.householdSize || 1))),
      dietPreference: profile.dietPreference,
      transportationPreference: profile.transportationPreference.trim().slice(0, 60),
      avgDailyTravelKm: Math.min(2000, Math.max(0, Number(profile.avgDailyTravelKm ?? 0))),
      monthlyElectricityKwh: Math.min(50000, Math.max(0, Number(profile.monthlyElectricityKwh ?? 0))),
      emissionRegion: profile.emissionRegion,
      sustainabilityGoals: (profile.sustainabilityGoals ?? []).slice(0, 8).map((g) => String(g).slice(0, 240)),
      onboarded: Boolean(profile.onboarded),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'users', profile.uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<Omit<UserProfile, 'uid' | 'email' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const existing = await getDoc(doc(db, 'users', uid));
    if (!existing.exists()) {
      throw new Error('User profile document does not exist.');
    }
    const payload = stripUndefined({
      fullName: updates.fullName !== undefined ? updates.fullName.trim().slice(0, 120) : undefined,
      country: updates.country !== undefined ? updates.country.trim().slice(0, 80) : undefined,
      city: updates.city !== undefined ? updates.city.trim().slice(0, 80) : undefined,
      householdSize:
        updates.householdSize !== undefined
          ? Math.min(20, Math.max(1, Math.round(updates.householdSize)))
          : undefined,
      dietPreference: updates.dietPreference,
      transportationPreference:
        updates.transportationPreference !== undefined
          ? updates.transportationPreference.trim().slice(0, 60)
          : undefined,
      avgDailyTravelKm:
        updates.avgDailyTravelKm !== undefined
          ? Math.min(2000, Math.max(0, Number(updates.avgDailyTravelKm)))
          : undefined,
      monthlyElectricityKwh:
        updates.monthlyElectricityKwh !== undefined
          ? Math.min(50000, Math.max(0, Number(updates.monthlyElectricityKwh)))
          : undefined,
      emissionRegion: updates.emissionRegion,
      sustainabilityGoals:
        updates.sustainabilityGoals !== undefined
          ? updates.sustainabilityGoals.slice(0, 8).map((g) => String(g).slice(0, 240))
          : undefined,
      onboarded: updates.onboarded,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Activities ---
export async function listUserActivities(uid: string): Promise<Activity[]> {
  const path = 'activities';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(250));
    const snap = await getDocs(q);
    const items: Activity[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        activityId: String(d.activityId || docSnap.id),
        userId: String(d.userId),
        category: d.category,
        activityType: String(d.activityType),
        description: String(d.description || ''),
        quantity: Number(d.quantity || 0),
        unit: String(d.unit || ''),
        passengers: typeof d.passengers === 'number' ? d.passengers : undefined,
        fuelType: typeof d.fuelType === 'string' ? d.fuelType : undefined,
        mealType: typeof d.mealType === 'string' ? d.mealType : undefined,
        emissionFactor: Number(d.emissionFactor || 0),
        emissionSource: String(d.emissionSource || ''),
        calculationMethod: d.calculationMethod === 'carbon_interface' ? 'carbon_interface' : 'factor',
        co2Emission: Number(d.co2Emission || 0),
        date: String(d.date),
        createdAt: timestampToIso(d.createdAt),
        updatedAt: timestampToIso(d.updatedAt),
      };
    });
    return items.sort((a, b) => (b.date + (b.createdAt || '')).localeCompare(a.date + (a.createdAt || '')));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createActivity(
  uid: string,
  input: Omit<Activity, 'activityId' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<Activity> {
  const activityId = makeSafeId('act');
  const path = `activities/${activityId}`;
  try {
    const payload = stripUndefined({
      activityId,
      userId: uid,
      category: input.category,
      activityType: input.activityType.slice(0, 80),
      description: (input.description || '').slice(0, 240),
      quantity: Math.min(1_000_000, Math.max(0.01, Number(input.quantity))),
      unit: input.unit.slice(0, 32),
      passengers: input.passengers !== undefined ? Math.min(200, Math.max(1, Math.round(input.passengers))) : undefined,
      fuelType: input.fuelType ? input.fuelType.slice(0, 40) : undefined,
      mealType: input.mealType ? input.mealType.slice(0, 40) : undefined,
      emissionFactor: Math.min(1000, Math.max(0, Number(input.emissionFactor))),
      emissionSource: input.emissionSource.slice(0, 120),
      calculationMethod: input.calculationMethod,
      co2Emission: Math.min(1_000_000, Math.max(0, Number(input.co2Emission))),
      date: input.date,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'activities', activityId), payload);
    return {
      ...input,
      activityId,
      userId: uid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateActivity(
  activityId: string,
  updates: Partial<Omit<Activity, 'activityId' | 'userId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `activities/${activityId}`;
  try {
    const payload = stripUndefined({
      category: updates.category,
      activityType: updates.activityType?.slice(0, 80),
      description: updates.description?.slice(0, 240),
      quantity: updates.quantity !== undefined ? Math.min(1_000_000, Math.max(0.01, Number(updates.quantity))) : undefined,
      unit: updates.unit?.slice(0, 32),
      passengers: updates.passengers !== undefined ? Math.min(200, Math.max(1, Math.round(updates.passengers))) : undefined,
      fuelType: updates.fuelType?.slice(0, 40),
      mealType: updates.mealType?.slice(0, 40),
      emissionFactor: updates.emissionFactor !== undefined ? Math.min(1000, Math.max(0, Number(updates.emissionFactor))) : undefined,
      emissionSource: updates.emissionSource?.slice(0, 120),
      calculationMethod: updates.calculationMethod,
      co2Emission: updates.co2Emission !== undefined ? Math.min(1_000_000, Math.max(0, Number(updates.co2Emission))) : undefined,
      date: updates.date,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'activities', activityId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteActivity(activityId: string): Promise<void> {
  const path = `activities/${activityId}`;
  try {
    await deleteDoc(doc(db, 'activities', activityId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Carbon Budget ---
export async function getUserBudget(uid: string): Promise<CarbonBudget | null> {
  const path = `carbon_budgets/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'carbon_budgets', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      budgetId: String(d.budgetId || snap.id),
      userId: String(d.userId),
      dailyBudget: Number(d.dailyBudget),
      weeklyBudget: Number(d.weeklyBudget),
      monthlyBudget: Number(d.monthlyBudget),
      reductionTarget: Number(d.reductionTarget),
      createdAt: timestampToIso(d.createdAt),
      updatedAt: timestampToIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function upsertUserBudget(
  uid: string,
  budget: Omit<CarbonBudget, 'budgetId' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `carbon_budgets/${uid}`;
  try {
    const ref = doc(db, 'carbon_budgets', uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        dailyBudget: Math.min(5000, Math.max(0.5, Number(budget.dailyBudget))),
        weeklyBudget: Math.min(35000, Math.max(1, Number(budget.weeklyBudget))),
        monthlyBudget: Math.min(150000, Math.max(5, Number(budget.monthlyBudget))),
        reductionTarget: Math.min(90, Math.max(0, Number(budget.reductionTarget))),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        budgetId: uid,
        userId: uid,
        dailyBudget: Math.min(5000, Math.max(0.5, Number(budget.dailyBudget))),
        weeklyBudget: Math.min(35000, Math.max(1, Number(budget.weeklyBudget))),
        monthlyBudget: Math.min(150000, Math.max(5, Number(budget.monthlyBudget))),
        reductionTarget: Math.min(90, Math.max(0, Number(budget.reductionTarget))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// --- Recommendations ---
export async function listUserRecommendations(uid: string): Promise<Recommendation[]> {
  const path = 'recommendations';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          recommendationId: String(d.recommendationId || docSnap.id),
          userId: String(d.userId),
          title: String(d.title),
          description: String(d.description),
          impactEstimate: String(d.impactEstimate || ''),
          difficulty: d.difficulty,
          category: d.category,
          actionSteps: Array.isArray(d.actionSteps) ? d.actionSteps : [],
          completed: Boolean(d.completed),
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveRecommendation(
  uid: string,
  rec: Omit<Recommendation, 'recommendationId' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<Recommendation> {
  const recommendationId = makeSafeId('rec');
  const path = `recommendations/${recommendationId}`;
  try {
    await setDoc(doc(db, 'recommendations', recommendationId), {
      recommendationId,
      userId: uid,
      title: rec.title.slice(0, 140),
      description: rec.description.slice(0, 800),
      impactEstimate: rec.impactEstimate.slice(0, 100),
      difficulty: rec.difficulty,
      category: rec.category,
      actionSteps: rec.actionSteps.slice(0, 8).map((s) => String(s).slice(0, 240)),
      completed: Boolean(rec.completed),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...rec,
      recommendationId,
      userId: uid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleRecommendationCompleted(recommendationId: string, completed: boolean): Promise<void> {
  const path = `recommendations/${recommendationId}`;
  try {
    await updateDoc(doc(db, 'recommendations', recommendationId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteRecommendation(recommendationId: string): Promise<void> {
  const path = `recommendations/${recommendationId}`;
  try {
    await deleteDoc(doc(db, 'recommendations', recommendationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Reports ---
export async function listUserReports(uid: string): Promise<SustainabilityReport[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          reportId: String(d.reportId || docSnap.id),
          userId: String(d.userId),
          reportType: d.reportType,
          dateRangeStart: String(d.dateRangeStart),
          dateRangeEnd: String(d.dateRangeEnd),
          totalEmissions: Number(d.totalEmissions || 0),
          transportationEmissions: Number(d.transportationEmissions || 0),
          foodEmissions: Number(d.foodEmissions || 0),
          energyEmissions: Number(d.energyEmissions || 0),
          budgetTarget: Number(d.budgetTarget || 0),
          summary: String(d.summary || ''),
          generatedAt: timestampToIso(d.generatedAt),
        };
      })
      .sort((a, b) => (b.generatedAt || '').localeCompare(a.generatedAt || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveReport(
  uid: string,
  report: Omit<SustainabilityReport, 'reportId' | 'userId' | 'generatedAt'>
): Promise<SustainabilityReport> {
  const reportId = makeSafeId('rep');
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      reportId,
      userId: uid,
      reportType: report.reportType,
      dateRangeStart: report.dateRangeStart,
      dateRangeEnd: report.dateRangeEnd,
      totalEmissions: Math.max(0, Number(report.totalEmissions)),
      transportationEmissions: Math.max(0, Number(report.transportationEmissions)),
      foodEmissions: Math.max(0, Number(report.foodEmissions)),
      energyEmissions: Math.max(0, Number(report.energyEmissions)),
      budgetTarget: Math.max(0, Number(report.budgetTarget)),
      summary: report.summary.slice(0, 1200),
      generatedAt: serverTimestamp(),
    });
    return {
      ...report,
      reportId,
      userId: uid,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteReport(reportId: string): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await deleteDoc(doc(db, 'reports', reportId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
