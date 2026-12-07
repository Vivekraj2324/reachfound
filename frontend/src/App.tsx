import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { LandingPage } from "@/pages/LandingPage";
import { AuthPage } from "@/pages/AuthPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { DiscoverPage } from "@/pages/DiscoverPage";
import { FounderDetailPage } from "@/pages/FounderDetailPage";
import { StartupDatabasePage } from "@/pages/StartupDatabasePage";
import { EmailStudioPage } from "@/pages/EmailStudioPage";
import { OutreachTrackerPage } from "@/pages/OutreachTrackerPage";
import { SettingsPage } from "@/pages/SettingsPage";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading ReachFound...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/app/overview" replace />} />
          <Route path="overview" element={<OverviewPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="discover" element={<DiscoverPage />} />
          <Route path="founders/:founderId" element={<FounderDetailPage />} />
          <Route path="startups" element={<StartupDatabasePage />} />
          <Route path="email-studio" element={<EmailStudioPage />} />
          <Route path="outreach" element={<OutreachTrackerPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;

