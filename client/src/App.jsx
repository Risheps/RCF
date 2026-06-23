import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProductionData from './pages/ProductionData';
import TrendAnalysis from './pages/TrendAnalysis';
import DepartmentPerformance from './pages/DepartmentPerformance';
import MachineUtilization from './pages/MachineUtilization';
import MaterialAvailability from './pages/MaterialAvailability';
import WorkforceMonitoring from './pages/WorkforceMonitoring';
import DelayAnalysis from './pages/DelayAnalysis';
import Reports from './pages/Reports';
import Users from './pages/Users';
import SetupPassword from './pages/SetupPassword';
import { ErrorBoundary } from './components/ErrorBoundary';
import InactivityWrapper from './components/InactivityWrapper';

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const mustChange = localStorage.getItem('mustChangePassword') === 'true';
  if (!token) return <Navigate to="/login" />;
  if (mustChange) return <Navigate to="/setup-password" replace />;
  return children;
};

const SetupRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const mustChange = localStorage.getItem('mustChangePassword') === 'true';
  if (!token) return <Navigate to="/login" />;
  if (!mustChange) return <Navigate to="/dashboard" replace />;
  return children;
};

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/setup-password" element={<SetupRoute><SetupPassword /></SetupRoute>} />
          <Route element={<InactivityWrapper><PrivateRoute><Layout /></PrivateRoute></InactivityWrapper>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="production" element={<ProductionData />} />
            <Route path="trends" element={<TrendAnalysis />} />
            <Route path="performance" element={<DepartmentPerformance />} />
            <Route path="machines" element={<MachineUtilization />} />
            <Route path="materials" element={<MaterialAvailability />} />
            <Route path="workforce" element={<WorkforceMonitoring />} />
            <Route path="delays" element={<DelayAnalysis />} />
            <Route path="reports" element={<Reports />} />
            <Route path="users" element={<Users />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
