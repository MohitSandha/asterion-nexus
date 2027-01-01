import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/client.js";

const decisionIdOf = decision => decision.decision_id ?? decision.decisionId;

const statusStyles = {
    pending: "text-bg-warning",
    approved: "text-bg-success",
    rejected: "text-bg-danger"
};

function errorMessage(error) {
    const status = error.response?.status;

    if (status === 403) return "You do not have permission for this operation.";
    if (status === 409) return "This decision has changed. Refresh the history and try again.";
    if (status >= 500) return "The server could not complete the request.";

    return typeof error.response?.data?.error === "string"
        ? error.response.data.error
        : "Unable to complete the request. Please try again.";
}

function ProjectDecisions({ projectId, user }) {
    const path = "/projects/" + encodeURIComponent(projectId) + "/decisions";
    const [decisions, setDecisions] = useState([]);
    const [description, setDescription] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Stage 4.5 assigns RECORD_DECISION and APPROVE_DECISION to managers.
    // The backend still checks actual project authority and access policies.
    const canManage = user?.role === "project_manager";

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setLoadError("");

        api.get(path, { signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return;
                if (!Array.isArray(data)) throw new Error("Invalid decision response");
                setDecisions(data);
            })
            .catch(err => {
                if (controller.signal.aborted) return;
                setDecisions([]);
                setLoadError(errorMessage(err));
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [path, refresh]);

    function reload() {
        setLoading(true);
        setRefresh(value => value + 1);
    }

    async function performAction(action, successMessage) {
        setBusy(true);
        setError("");
        setMessage("");

        try {
            await action();
            setMessage(successMessage);
            reload();
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    async function recordDecision(event) {
        event.preventDefault();
        const text = description.trim();
        if (!text || busy || loading) return;

        await performAction(async () => {
            await api.post(path, { description: text });
            setDescription("");
        }, "Project decision recorded.");
    }

    function changeDecision(decisionId, operation) {
        if (!decisionId || busy || loading) return;
        const url = "/decisions/" + encodeURIComponent(decisionId) + "/" + operation;

        return performAction(
            () => api.patch(url),
            operation === "approve" ? "Decision approved." : "Decision rejected."
        );
    }

    return (
        <>
            {message && <div className="alert alert-success" role="status">{message}</div>}
            {error && <div className="alert alert-danger" role="alert">{error}</div>}

            {canManage && (
                <section className="card p-3 p-md-4 mb-3">
                    <h2 className="h5">Record a decision</h2>
                    <form onSubmit={recordDecision}>
                        <label className="form-label" htmlFor="decision-description">Description</label>
                        <textarea id="decision-description" className="form-control mb-3"
                            placeholder="Describe the project decision."
                            rows={3} value={description} required disabled={busy}
                            onChange={event => setDescription(event.target.value)} />
                        <button className="btn btn-primary" type="submit"
                            disabled={busy || loading || !description.trim()}>
                            Record decision
                        </button>
                    </form>
                </section>
            )}

            <section className="card p-3 p-md-4">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                    <h2 className="h5 mb-0">Decision history</h2>
                    <button type="button" className="btn btn-outline-secondary btn-sm"
                        disabled={busy || loading} onClick={reload}>Refresh</button>
                </div>

                {loading && <p className="text-muted" role="status">Loading decisions…</p>}
                {busy && <p className="text-muted" role="status">Saving changes…</p>}
                {loadError && <div className="alert alert-danger mb-0" role="alert">{loadError}</div>}

                {!loading && !loadError && (
                    decisions.length ? (
                        <div className="table-responsive">
                            <table className="table align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th scope="col">Decision</th><th scope="col">Date</th>
                                        <th scope="col">Status</th>{canManage && <th scope="col">Actions</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {decisions.map(decision => {
                                        const id = decisionIdOf(decision);
                                        const status = decision.status;
                                        return (
                                            <tr key={id}>
                                                <td style={{ minWidth: "170px", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                                                    {decision.description}
                                                </td>
                                                <td>{String(decision.created_at ?? decision.createdAt ?? "").slice(0, 10) || "—"}</td>
                                                <td>
                                                    <span className={`badge text-capitalize ${statusStyles[status] || "text-bg-secondary"}`}>
                                                        {status || "Unknown"}
                                                    </span>
                                                </td>
                                                {canManage && (
                                                    <td>
                                                        {status === "pending" ? (
                                                            <div className="d-flex gap-2 flex-wrap">
                                                                <button type="button" className="btn btn-sm btn-success"
                                                                    disabled={busy || !id}
                                                                    onClick={() => changeDecision(id, "approve")}>Approve</button>
                                                                <button type="button" className="btn btn-sm btn-outline-danger"
                                                                    disabled={busy || !id}
                                                                    onClick={() => changeDecision(id, "reject")}>Reject</button>
                                                            </div>
                                                        ) : <span className="text-muted small">Completed</span>}
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : <p className="text-muted mb-0">No project decisions found.</p>
                )}
            </section>
        </>
    );
}

export default function ProjectCollaboration() {
    const { projectId, loading, error } = useOutletContext();
    const { user } = useAuth();

    return (
        <>
            <h1 className="h3 mb-2">Project Collaboration</h1>
            <p className="text-muted mb-4">Record project decisions, review pending decisions and view their history.</p>
            {loading ? <p>Loading project…</p>
                : error ? <div className="alert alert-warning">Project information is unavailable.</div>
                : projectId ? <ProjectDecisions key={projectId} projectId={projectId} user={user} />
                : <div className="alert alert-info">Select an authorised project to view its decisions.</div>}
        </>
    );
}
