import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AmbientBackground } from './components/AmbientBackground';
import { Navbar } from './components/Navbar';
import { LandingIntroSection } from './components/LandingIntroSection';
import { CinematicExperience } from './components/CinematicExperience';
import { ContactAndFooterSection } from './components/ContactAndFooterSection';
import { SimulationProvider } from './simulation/SimulationContext';
import { AuthProvider, useAuth } from './portal/context/AuthContext';
import { ThemeProvider } from './portal/context/ThemeContext';
import { PortalLogin } from './portal/pages/PortalLogin';
import { PortalLayout } from './portal/components/PortalLayout';
import { PortalDashboard } from './portal/pages/PortalDashboard';
import { PortalLiveMonitor } from './portal/pages/PortalLiveMonitor';
import { PortalSensorData } from './portal/pages/PortalSensorData';
import { PortalVehicleMap } from './portal/pages/PortalVehicleMap';
import { PortalEvents } from './portal/pages/PortalEvents';
import { PortalSettings } from './portal/pages/PortalSettings';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#cfe0e3] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#087d80] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Navigate to="/portal" replace />;
  return <>{children}</>;
};

const LandingPage: React.FC = () => (
  <SimulationProvider>
    <div className="relative min-h-screen text-[#123744]">
      <AmbientBackground />
      <Navbar />
      <main>
        <LandingIntroSection />
        <CinematicExperience />
        <ContactAndFooterSection />
      </main>
    </div>
  </SimulationProvider>
);

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<PortalLogin />} />
              <Route
                path="/portal"
                element={
                  <ProtectedRoute>
                    <PortalLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<PortalDashboard />} />
                <Route
                  path="live"
                  element={
                    <AdminRoute>
                      <PortalLiveMonitor />
                    </AdminRoute>
                  }
                />
                <Route
                  path="sensors"
                  element={
                    <AdminRoute>
                      <PortalSensorData />
                    </AdminRoute>
                  }
                />
                <Route path="map" element={<PortalVehicleMap />} />
                <Route path="events" element={<PortalEvents />} />
                <Route path="settings" element={<PortalSettings />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
