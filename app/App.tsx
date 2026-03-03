import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Layout } from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Events from "./pages/Events";
import EventForm from "./pages/EventForm";
import Participants from "./pages/Participants";
import ParticipantForm from "./pages/ParticipantForm";
import CheckinConfig from "./pages/CheckinConfig";
import EventDetail from "./pages/EventDetail";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="eventos" element={<Events />} />
            <Route path="eventos/novo" element={<EventForm />} />
            <Route path="eventos/:id" element={<EventDetail />} />
            <Route path="eventos/:id/editar" element={<EventForm />} />
            <Route path="eventos/:id/checkin" element={<CheckinConfig />} />
            <Route path="participantes" element={<Participants />} />
            <Route path="participantes/novo" element={<ParticipantForm />} />
            <Route path="participantes/:id/editar" element={<ParticipantForm />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
