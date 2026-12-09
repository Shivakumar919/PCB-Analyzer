// ---------------------------------------------------------------------------
// Route table.
// Pages inside <DashboardLayout> share the ChatGPT-style sidebar & history.
// ---------------------------------------------------------------------------
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';

import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Workspace from './pages/Workspace.jsx';
import Analysis from './pages/Analysis.jsx';
import Reports from './pages/Reports.jsx';
import Profile from './pages/Profile.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Workspace />} />
        <Route path="/c/:sessionId" element={<Workspace />} />
        <Route path="/upload" element={<Workspace />} />
        <Route path="/chat" element={<Workspace />} />
        <Route path="/analysis/:id" element={<Analysis />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
