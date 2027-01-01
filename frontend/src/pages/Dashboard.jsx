import { Link, useOutletContext } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { projectName } from "../layouts/MainLayout.jsx";

export default function Dashboard() {
    const { user } = useAuth();
    const { projects, selectedProject, loading, error } = useOutletContext();

    const activeProjects = projects.filter(project => project.status === "active").length;

    return (
        <>
            <div className="mb-4">
                <h1 className="h3 mb-1">Dashboard</h1>
                <p className="text-muted mb-0">Welcome, {user?.name}.</p>
            </div>
            {!error && !loading && (
                <div className="row g-3 mb-4">
                    <div className="col-12 col-sm-6">
                        <div className="card p-4 h-100">
                            <div className="text-muted small">Authorised projects</div>
                            <div className="display-6 fw-semibold">{projects.length}</div>
                        </div>
                    </div>
                    <div className="col-12 col-sm-6">
                        <div className="card p-4 h-100">
                            <div className="text-muted small">Active projects</div>
                            <div className="display-6 fw-semibold">{activeProjects}</div>
                        </div>
                    </div>
                </div>
            )}

            <section className="card p-4">
                <h2 className="h5 mb-3">Project overview</h2>

                {selectedProject ? (
                    <>
                        <h3 className="h5">{projectName(selectedProject)}</h3>
                        <p className="text-muted text-capitalize">
                            {selectedProject.status || "Status unavailable"}
                        </p>
                        {selectedProject.description && (
                            <p>{selectedProject.description}</p>
                        )}
                        <div>
                            <Link className="btn btn-primary" to="/projects">
                                View projects
                            </Link>
                        </div>
                    </>
                ) : (
                    <p className="text-muted mb-0">
                        {loading ? "Retrieving your projects."
                            : error ? "Project details are unavailable."
                            : "You currently have no authorised projects."}
                    </p>
                )}
            </section>
        </>
    );
}
