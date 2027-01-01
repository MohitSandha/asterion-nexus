import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import MainLayout from "./layouts/MainLayout.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import KnowledgeManagement from "./pages/KnowledgeManagement.jsx";
import ProjectCollaboration from "./pages/ProjectCollaboration.jsx";
import SpecialistAllocation from "./pages/SpecialistAllocation.jsx";
import FieldInspection from "./pages/FieldInspection.jsx";
import Projects from "./pages/Projects.jsx";
import ManagementReporting from "./pages/ManagementReporting.jsx";

export default function App() {
    return (
        <AuthProvider>
            <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/login" element={<Login />} />
                <Route element={<ProtectedRoute />}>
                    <Route element={<MainLayout />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/projects" element={<Projects />} />
                        <Route path="/knowledge" element={<KnowledgeManagement />} />
                        <Route path="/collaboration" element={<ProjectCollaboration />} />
                        <Route path="/specialists" element={<SpecialistAllocation />} />
                        <Route path="/inspections" element={<FieldInspection />} />
                        <Route path="/reports" element={<ManagementReporting />} />
                    </Route>
                </Route>
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
        </AuthProvider>
    );
}
