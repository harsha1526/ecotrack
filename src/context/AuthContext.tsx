import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from '../services/firebase.ts';
import {
  createActivity as fsCreateActivity,
  createUserProfile,
  deleteActivity as fsDeleteActivity,
  deleteRecommendation as fsDeleteRecommendation,
  deleteReport as fsDeleteReport,
  getUserBudget,
  getUserProfile,
  listUserActivities,
  listUserRecommendations,
  listUserReports,
  saveRecommendation as fsSaveRecommendation,
  saveReport as fsSaveReport,
  toggleRecommendationCompleted as fsToggleRec,
  updateActivity as fsUpdateActivity,
  updateUserProfile as fsUpdateProfile,
  upsertUserBudget,
} from '../services/firestoreService.ts';
import type {
  Activity,
  CarbonBudget,
  DietPreference,
  EmissionRegion,
  Recommendation,
  SustainabilityReport,
  UserProfile,
} from '../types/index.ts';
import {
  createDemoActivities,
  DEMO_BUDGET,
  DEMO_RECOMMENDATIONS,
  DEMO_USER_PROFILE,
} from '../utils/demoData.ts';

interface AuthContextValue {
  user: User | null;
  isDemoMode: boolean;
  authReady: boolean;
  dataLoading: boolean;
  dataError: string | null;
  profile: UserProfile | null;
  activities: Activity[];
  budget: CarbonBudget | null;
  recommendations: Recommendation[];
  reports: SustainabilityReport[];
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (params: {
    fullName: string;
    email: string;
    password: string;
    country: string;
    city: string;
    transportationPreference: string;
  }) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  saveProfileUpdates: (updates: Partial<Omit<UserProfile, 'uid' | 'email' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  addActivity: (input: Omit<Activity, 'activityId' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<Activity>;
  editActivity: (activityId: string, updates: Partial<Omit<Activity, 'activityId' | 'userId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  removeActivity: (activityId: string) => Promise<void>;
  saveBudget: (budgetInput: Omit<CarbonBudget, 'budgetId' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  addRecommendation: (rec: Omit<Recommendation, 'recommendationId' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<Recommendation>;
  toggleRecommendation: (recommendationId: string, completed: boolean) => Promise<void>;
  removeRecommendation: (recommendationId: string) => Promise<void>;
  addReport: (report: Omit<SustainabilityReport, 'reportId' | 'userId' | 'generatedAt'>) => Promise<SustainabilityReport>;
  removeReport: (reportId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function makeDefaultProfile(firebaseUser: User, extra?: Partial<UserProfile>): UserProfile {
  return {
    uid: firebaseUser.uid,
    fullName: extra?.fullName || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'EcoTrack Member',
    email: firebaseUser.email || '',
    country: extra?.country || '',
    city: extra?.city || '',
    householdSize: extra?.householdSize || 1,
    dietPreference: (extra?.dietPreference as DietPreference) || 'Mixed',
    transportationPreference: extra?.transportationPreference || 'Public transit',
    avgDailyTravelKm: extra?.avgDailyTravelKm ?? 15,
    monthlyElectricityKwh: extra?.monthlyElectricityKwh ?? 180,
    emissionRegion: (extra?.emissionRegion as EmissionRegion) || 'GLOBAL',
    sustainabilityGoals: extra?.sustainabilityGoals || [],
    onboarded: extra?.onboarded ?? false,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [budget, setBudget] = useState<CarbonBudget | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [reports, setReports] = useState<SustainabilityReport[]>([]);

  const loadFirebaseData = useCallback(async (firebaseUser: User) => {
    setDataLoading(true);
    setDataError(null);
    try {
      let userProf = await getUserProfile(firebaseUser.uid);
      if (!userProf && firebaseUser.emailVerified) {
        const defaultProf = makeDefaultProfile(firebaseUser);
        await createUserProfile(defaultProf);
        userProf = await getUserProfile(firebaseUser.uid);
      } else if (!userProf) {
        userProf = makeDefaultProfile(firebaseUser);
      }
      setProfile(userProf);

      const [acts, bud, recs, reps] = await Promise.all([
        listUserActivities(firebaseUser.uid),
        getUserBudget(firebaseUser.uid),
        listUserRecommendations(firebaseUser.uid),
        listUserReports(firebaseUser.uid),
      ]);
      setActivities(acts);
      setBudget(
        bud ?? {
          budgetId: firebaseUser.uid,
          userId: firebaseUser.uid,
          dailyBudget: 12,
          weeklyBudget: 84,
          monthlyBudget: 360,
          reductionTarget: 15,
        }
      );
      setRecommendations(recs);
      setReports(reps);
    } catch (err) {
      console.error('Failed loading user data:', err);
      setDataError(
        err instanceof Error
          ? err.message.includes('Missing or insufficient permissions')
            ? 'Please verify your email address or check Firestore permissions to access your records.'
            : 'Unable to load your EcoTrack records right now.'
          : 'Unable to load your EcoTrack records.'
      );
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setIsDemoMode(false);
        void loadFirebaseData(firebaseUser);
      } else {
        setProfile(null);
        setActivities([]);
        setBudget(null);
        setRecommendations([]);
        setReports([]);
      }
    });
    return unsub;
  }, [loadFirebaseData]);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    setDataError(null);
    setProfile(DEMO_USER_PROFILE);
    setActivities(createDemoActivities());
    setBudget(DEMO_BUDGET);
    setRecommendations(DEMO_RECOMMENDATIONS);
    setReports([]);
  }, []);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
    setProfile(null);
    setActivities([]);
    setBudget(null);
    setRecommendations([]);
    setReports([]);
  }, []);

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    setIsDemoMode(false);
    await loadFirebaseData(result.user);
  };

  const loginWithEmail = async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    setIsDemoMode(false);
    await loadFirebaseData(result.user);
  };

  const registerWithEmail = async (params: {
    fullName: string;
    email: string;
    password: string;
    country: string;
    city: string;
    transportationPreference: string;
  }) => {
    const cred = await createUserWithEmailAndPassword(auth, params.email, params.password);
    await updateProfile(cred.user, { displayName: params.fullName });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Verification email dispatch may be throttled; surface gracefully in UI banner
    }
    const newProfile = makeDefaultProfile(cred.user, {
      fullName: params.fullName,
      country: params.country,
      city: params.city,
      transportationPreference: params.transportationPreference,
      onboarded: false,
    });
    setProfile(newProfile);
    if (cred.user.emailVerified) {
      await createUserProfile(newProfile);
    }
    setIsDemoMode(false);
  };

  const sendResetEmail = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const resendVerification = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const logout = async () => {
    if (isDemoMode) {
      exitDemoMode();
      return;
    }
    await signOut(auth);
  };

  const refreshData = async () => {
    if (isDemoMode || !user) return;
    await loadFirebaseData(user);
  };

  const saveProfileUpdates = async (
    updates: Partial<Omit<UserProfile, 'uid' | 'email' | 'createdAt' | 'updatedAt'>>
  ) => {
    if (isDemoMode) {
      setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
      return;
    }
    if (!user) throw new Error('Not signed in.');
    if (!user.emailVerified) {
      throw new Error('Please verify your email address before saving profile changes to Firestore.');
    }
    const existing = await getUserProfile(user.uid);
    if (!existing) {
      await createUserProfile(makeDefaultProfile(user, { ...profile, ...updates }));
    } else {
      await fsUpdateProfile(user.uid, updates);
    }
    const updated = await getUserProfile(user.uid);
    setProfile(updated);
  };

  const addActivity = async (
    input: Omit<Activity, 'activityId' | 'userId' | 'createdAt' | 'updatedAt'>
  ): Promise<Activity> => {
    if (isDemoMode) {
      const act: Activity = {
        ...input,
        activityId: `demo_${Date.now()}`,
        userId: DEMO_USER_PROFILE.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setActivities((prev) => [act, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
      return act;
    }
    if (!user) throw new Error('Please sign in first.');
    if (!user.emailVerified) {
      throw new Error('Please verify your email address before saving activities.');
    }
    const created = await fsCreateActivity(user.uid, input);
    setActivities((prev) => [created, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
    return created;
  };

  const editActivity = async (
    activityId: string,
    updates: Partial<Omit<Activity, 'activityId' | 'userId' | 'createdAt' | 'updatedAt'>>
  ) => {
    if (isDemoMode) {
      setActivities((prev) =>
        prev
          .map((a) => (a.activityId === activityId ? { ...a, ...updates, updatedAt: new Date().toISOString() } : a))
          .sort((a, b) => b.date.localeCompare(a.date))
      );
      return;
    }
    if (!user) throw new Error('Please sign in first.');
    await fsUpdateActivity(activityId, updates);
    setActivities((prev) =>
      prev
        .map((a) => (a.activityId === activityId ? { ...a, ...updates, updatedAt: new Date().toISOString() } : a))
        .sort((a, b) => b.date.localeCompare(a.date))
    );
  };

  const removeActivity = async (activityId: string) => {
    if (isDemoMode) {
      setActivities((prev) => prev.filter((a) => a.activityId !== activityId));
      return;
    }
    if (!user) throw new Error('Please sign in first.');
    await fsDeleteActivity(activityId);
    setActivities((prev) => prev.filter((a) => a.activityId !== activityId));
  };

  const saveBudget = async (
    budgetInput: Omit<CarbonBudget, 'budgetId' | 'userId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (isDemoMode) {
      setBudget({
        ...budgetInput,
        budgetId: 'demo-budget',
        userId: DEMO_USER_PROFILE.uid,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    if (!user) throw new Error('Please sign in first.');
    if (!user.emailVerified) {
      throw new Error('Please verify your email address before updating your carbon budget.');
    }
    await upsertUserBudget(user.uid, budgetInput);
    setBudget({
      ...budgetInput,
      budgetId: user.uid,
      userId: user.uid,
      updatedAt: new Date().toISOString(),
    });
  };

  const addRecommendation = async (
    rec: Omit<Recommendation, 'recommendationId' | 'userId' | 'createdAt' | 'updatedAt'>
  ): Promise<Recommendation> => {
    if (isDemoMode) {
      const created: Recommendation = {
        ...rec,
        recommendationId: `demo_rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: DEMO_USER_PROFILE.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setRecommendations((prev) => [created, ...prev]);
      return created;
    }
    if (!user) throw new Error('Please sign in first.');
    const created = await fsSaveRecommendation(user.uid, rec);
    setRecommendations((prev) => [created, ...prev]);
    return created;
  };

  const toggleRecommendation = async (recommendationId: string, completed: boolean) => {
    if (isDemoMode) {
      setRecommendations((prev) =>
        prev.map((r) => (r.recommendationId === recommendationId ? { ...r, completed } : r))
      );
      return;
    }
    await fsToggleRec(recommendationId, completed);
    setRecommendations((prev) =>
      prev.map((r) => (r.recommendationId === recommendationId ? { ...r, completed } : r))
    );
  };

  const removeRecommendation = async (recommendationId: string) => {
    if (isDemoMode) {
      setRecommendations((prev) => prev.filter((r) => r.recommendationId !== recommendationId));
      return;
    }
    await fsDeleteRecommendation(recommendationId);
    setRecommendations((prev) => prev.filter((r) => r.recommendationId !== recommendationId));
  };

  const addReport = async (
    report: Omit<SustainabilityReport, 'reportId' | 'userId' | 'generatedAt'>
  ): Promise<SustainabilityReport> => {
    if (isDemoMode) {
      const created: SustainabilityReport = {
        ...report,
        reportId: `demo_rep_${Date.now()}`,
        userId: DEMO_USER_PROFILE.uid,
        generatedAt: new Date().toISOString(),
      };
      setReports((prev) => [created, ...prev]);
      return created;
    }
    if (!user) throw new Error('Please sign in first.');
    const created = await fsSaveReport(user.uid, report);
    setReports((prev) => [created, ...prev]);
    return created;
  };

  const removeReport = async (reportId: string) => {
    if (isDemoMode) {
      setReports((prev) => prev.filter((r) => r.reportId !== reportId));
      return;
    }
    await fsDeleteReport(reportId);
    setReports((prev) => prev.filter((r) => r.reportId !== reportId));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isDemoMode,
        authReady,
        dataLoading,
        dataError,
        profile,
        activities,
        budget,
        recommendations,
        reports,
        enterDemoMode,
        exitDemoMode,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        sendResetEmail,
        resendVerification,
        logout,
        refreshData,
        saveProfileUpdates,
        addActivity,
        editActivity,
        removeActivity,
        saveBudget,
        addRecommendation,
        toggleRecommendation,
        removeRecommendation,
        addReport,
        removeReport,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
