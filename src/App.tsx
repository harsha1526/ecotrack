import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { DashboardLayout } from './layouts/DashboardLayout.tsx';

import { LandingPage } from './pages/LandingPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { OnboardingPage } from './pages/OnboardingPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { TransportationPage } from './pages/TransportationPage.tsx';
import { FoodPage } from './pages/FoodPage.tsx';
import { EnergyPage } from './pages/EnergyPage.tsx';
import { EcoBotPage } from './pages/EcoBotPage.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import { BudgetPage } from './pages/BudgetPage.tsx';
import { AchievementsPage } from './pages/AchievementsPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { ReportsPage } from './pages/ReportsPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';

function ProtectedWorkspace({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Onboarding */}
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute>
                    <OnboardingPage />
                  </ProtectedRoute>
                }
              />

              {/* Protected Dashboard Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedWorkspace>
                    <DashboardPage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/track/transportation"
                element={
                  <ProtectedWorkspace>
                    <TransportationPage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/track/food"
                element={
                  <ProtectedWorkspace>
                    <FoodPage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/track/energy"
                element={
                  <ProtectedWorkspace>
                    <EnergyPage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/ecobot"
                element={
                  <ProtectedWorkspace>
                    <EcoBotPage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedWorkspace>
                    <AnalyticsPage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/budget"
                element={
                  <ProtectedWorkspace>
                    <BudgetPage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/achievements"
                element={
                  <ProtectedWorkspace>
                    <AchievementsPage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedWorkspace>
                    <HistoryPage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedWorkspace>
                    <ReportsPage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedWorkspace>
                    <ProfilePage />
                  </ProtectedWorkspace>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedWorkspace>
                    <SettingsPage />
                  </ProtectedWorkspace>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
