import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import MainLayout, { projectName } from "./layouts/MainLayout.jsx";
import { useOutletContext } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import KnowledgeManagement from "./pages/KnowledgeManagement.jsx";
import ProjectCollaboration from "./pages/ProjectCollaboration.jsx";
import SpecialistAllocation from "./pages/SpecialistAllocation.jsx";
import FieldInspection from "./pages/FieldInspection.jsx";
import Projects from "./pages/Projects.jsx";

function UpcomingPage({ title }) {
    const { selectedProject } = useOutletContext();
    return (
        <section className="card p-4">
            <h1 className="h3">{title}</h1>
            {selectedProject && <p>{projectName(selectedProject)}</p>}
            <p className="text-muted mb-0">This page will be connected in the next development stages.</p>
        </section>
    );
}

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
                        <Route path="/reports" element={<UpcomingPage title="Management Reporting" />} />
                    </Route>
                </Route>
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
        </AuthProvider>
    );
}
