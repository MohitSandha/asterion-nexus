import { useOutletContext } from "react-router-dom";
import { projectName } from "../layouts/MainLayout.jsx";

export default function Projects() {
    const { projects, projectId, setProjectId, loading, error } = useOutletContext();

    return (
        <>
            <h1 className="h3 mb-4">Projects</h1>
            {!loading && !error && (
                projects.length ? (
                    <div className="card">
                        <div className="table-responsive">
                            <table className="table align-middle mb-0">
                                <thead>
                                    <tr><th>Project</th><th>Status</th><th>Action</th></tr>
                                </thead>
                                <tbody>
                                    {projects.map(project => (
                                        <tr key={project.project_id}>
                                            <td>
                                                <strong>{projectName(project)}</strong>
                                                {project.description && (
                                                    <div className="small text-muted">{project.description}</div>
                                                )}
                                            </td>
                                            <td className="text-capitalize">{project.status || "Unknown"}</td>
                                            <td>
                                                <button type="button"
                                                    className={`btn btn-sm ${projectId === project.project_id
                                                        ? "btn-outline-secondary" : "btn-outline-primary"}`}
                                                    disabled={projectId === project.project_id}
                                                    onClick={() => setProjectId(project.project_id)}>
                                                    {projectId === project.project_id ? "Selected" : "Select"}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : <div className="alert alert-info">No authorised projects are available.</div>
            )}
        </>
    );
}
