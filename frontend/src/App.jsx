import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import DigitalTwinPage from "./pages/DigitalTwinPage";
import LiveSensorsPage from "./pages/LiveSensorsPage";
import PredictivePage from "./pages/PredictivePage";
import WhatIfLabPage from "./pages/WhatIfLabPage";
import MachinesPage from "./pages/MachinesPage";
import AlertsPage from "./pages/AlertsPage";
import MaintenancePage from "./pages/MaintenancePage";
import SettingsPage from "./pages/SettingsPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/twin" element={<DigitalTwinPage />} />
          <Route path="/twin/:machineId" element={<DigitalTwinPage />} />
          <Route path="/sensors" element={<LiveSensorsPage />} />
          <Route path="/predictive" element={<PredictivePage />} />
          <Route path="/simulator" element={<WhatIfLabPage />} />
          <Route path="/machines" element={<MachinesPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/maintenance" element={<MaintenancePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

