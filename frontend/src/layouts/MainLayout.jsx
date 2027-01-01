import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/client.js";
import "../styles/layout.css";

const links = [
    ["/dashboard", "Dashboard"],
    ["/projects", "Projects"],
    ["/knowledge", "Knowledge Management"],
    ["/collaboration", "Project Collaboration"],
    ["/specialists", "Specialist Allocation"],
    ["/inspections", "Field Inspection"],
    ["/reports", "Management Reporting"]
];

export function projectName(project) {
    return project.name || project.project_name || project.title || project.project_id;
}

export default function MainLayout() {
    const { user, logout } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);
    const [isOnline, setIsOnline] = useState(() => navigator.onLine);
    const [projects, setProjects] = useState([]);
    const [projectId, setProjectId] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    useEffect(() => {
        const update = () => setIsOnline(navigator.onLine);
        window.addEventListener("online", update);
        window.addEventListener("offline", update);
        update();
        return () => {
            window.removeEventListener("online", update);
            window.removeEventListener("offline", update);
        };
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        async function loadProjects() {
            setLoading(true);
            setError("");
            try {
                const { data } = await api.get("/projects", {
                    signal: controller.signal
                });

                if (controller.signal.aborted) return;
                if (!Array.isArray(data)) {
                    throw new Error("Invalid project response");
                }

                setProjects(data);
                setProjectId(previous =>
                    data.some(project => project.project_id === previous)
                        ? previous
                        : data[0]?.project_id || ""
                );
            } catch (err) {
                if (controller.signal.aborted) return;
                setProjects([]);
                setProjectId("");
                setError(typeof err.response?.data?.error === "string"
                    ? err.response.data.error
                    : "Unable to load projects. Check the API connection.");
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        loadProjects();
        return () => controller.abort();
    }, [user?.personId, reload]);

    const selectedProject = projects.find(
        project => project.project_id === projectId
    );

    return (
        <div className="nexus-shell">
            <header className="nexus-header">
                <div className="nexus-header-group d-flex align-items-center gap-3">
                    <button type="button" className="btn btn-outline-light btn-sm d-lg-none"
                        aria-label="Toggle navigation" aria-expanded={menuOpen}
                        aria-controls="nexus-nav"
                        onClick={() => setMenuOpen(value => !value)}>
                        Menu
                    </button>
                    <span className="nexus-brand">Asterion Nexus</span>
                </div>
                <div className="nexus-header-group d-flex align-items-center gap-3 flex-wrap">
                    <div className="nexus-account">
                        <strong>{user?.name}</strong>
                        <small>{user?.role?.replaceAll("_", " ")}</small>
                    </div>
                    <button type="button" className="btn btn-outline-light btn-sm"
                        onClick={logout}>Log out</button>
                </div>
            </header>

            <div className="nexus-body">
                <nav id="nexus-nav" aria-label="Main navigation"
                    className={`nexus-sidebar ${menuOpen ? "is-open" : ""}`}>
                    {links.map(([path, label]) => (
                        <NavLink key={path} to={path}
                            className={({ isActive }) =>
                                `nexus-nav-link${isActive ? " active" : ""}`}
                            onClick={() => setMenuOpen(false)}>
                            {label}
                        </NavLink>
                    ))}
                </nav>

                <main className="nexus-content">
                    {!isOnline && (
                        <div className="alert alert-warning" role="status">
                            <strong>Offline.</strong> Keep an already opened inspection on screen and save your observations as an offline draft. Reconnect to synchronise. Other features need an internet connection.
                        </div>
                    )}
                    <div className="nexus-project-bar">
                        <label htmlFor="project-select" className="form-label mb-0">
                            Current project
                        </label>
                        <select id="project-select" className="form-select"
                            value={projectId}
                            onChange={event => setProjectId(event.target.value)}
                            disabled={!isOnline || loading || !projects.length}>
                            {!projects.length && <option value="">
                                {loading ? "Loading projects…" : "No project available"}
                            </option>}
                            {projects.map(project => (
                                <option key={project.project_id} value={project.project_id}>
                                    {projectName(project)}
                                </option>
                            ))}
                        </select>
                        <button type="button" className="btn btn-outline-secondary"
                            disabled={!isOnline || loading} onClick={() => setReload(value => value + 1)}>
                            Refresh
                        </button>
                    </div>

                    {error && <div className="alert alert-danger" role="alert">{error}</div>}
                    {loading && <p role="status" className="text-muted">Loading projects…</p>}

                    <Outlet context={{
                        projects, projectId, selectedProject,
                        setProjectId, loading, error, isOnline
                    }} />
                </main>
            </div>
        </div>
    );
}
