import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/client.js";

const resourceIdOf = row => row.resource_id ?? row.resourceId;
const versionIdOf = row => row.version_id ?? row.versionId;
const versionNumberOf = row => row.version_number ?? row.versionNumber;

function errorMessage(error) {
    const status = error.response?.status;
    if (status === 403) return "You do not have permission for this operation.";
    if (status === 409) return "The document state has changed or this operation conflicts with another change.";
    if (status === 500) return "The server could not complete the request.";
    return typeof error.response?.data?.error === "string"
        ? error.response.data.error
        : "Unable to complete the request. Please try again.";
}

function resourceTitle(resource) {
    return resource.title || resource.name || resource.resource_name || resourceIdOf(resource);
}

function DocumentVersions({ projectId, resource, user }) {
    const resourceId = resourceIdOf(resource);
    const projectPath = "/projects/" + encodeURIComponent(projectId);
    const resourcePath = projectPath + "/resources/" + encodeURIComponent(resourceId);
    const [versions, setVersions] = useState([]);
    const [versionId, setVersionId] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [content, setContent] = useState("");
    const [comments, setComments] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // The backend still validates every permission and state transition.
    const canEdit = user?.role === "field_engineer";
    const canReview = user?.role === "knowledge_reviewer";

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setLoadError("");
        api.get(resourcePath + "/versions", { signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return;
                if (!Array.isArray(data)) throw new Error("Invalid version response");
                const sorted = [...data].sort((a, b) => Number(versionNumberOf(b)) - Number(versionNumberOf(a)));
                setVersions(sorted);
                setVersionId(previous =>
                    sorted.some(row => versionIdOf(row) === previous)
                        ? previous
                        : versionIdOf(sorted[0] ?? {}) || ""
                );
            })
            .catch(err => {
                if (controller.signal.aborted) return;
                setVersions([]);
                setVersionId("");
                setLoadError(errorMessage(err));
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [resourcePath, refresh]);

    const selected = versions.find(row => versionIdOf(row) === versionId);

    async function performAction(action, successMessage) {
        setBusy(true);
        setError("");
        setMessage("");
        try {
            await action();
            setMessage(successMessage);
            setLoading(true);
            setRefresh(previous => previous + 1);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    async function createRevision(event) {
        event.preventDefault();
        if (!content.trim()) return;
        await performAction(async () => {
            const { data } = await api.post(resourcePath + "/versions", { content });
            setContent("");
            setVersionId(data.versionId ?? "");
        }, "Draft revision created.");
    }

    function changeStatus(operation, decision) {
        if (!selected) return;
        const path = projectPath + "/versions/" + encodeURIComponent(versionIdOf(selected));
        const action = operation === "review"
            ? () => api.post(path + "/review", { decision, comments: comments.trim() || null })
            : () => api.patch(path + "/" + operation);
        const message = operation === "submit" ? "Revision submitted for review."
            : operation === "publish" ? "Revision published."
            : decision === "approved" ? "Revision approved." : "Revision rejected.";
        return performAction(async () => {
            await action();
            setComments("");
        }, message);
    }

    return (
        <section className="card p-3 p-md-4 mt-3">
            <h2 className="h5 mb-1">{resourceTitle(resource)}</h2>
            <p className="text-muted mb-3">Document versions</p>

            {message && <div className="alert alert-success" role="status">{message}</div>}
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {loadError && <div className="alert alert-danger" role="alert">
                {loadError} <button className="btn btn-outline-danger btn-sm ms-2"
                    onClick={() => setRefresh(value => value + 1)}>Retry</button>
            </div>}
            {loading && <p className="text-muted" role="status">Loading versions…</p>}

            {!loading && !loadError && (
                <>
                    {versions.length > 0 ? (
                        <div className="table-responsive mb-3">
                            <table className="table align-middle">
                                <thead><tr><th>Version</th><th>Status</th><th>Created</th><th>Action</th></tr></thead>
                                <tbody>
                                    {versions.map(row => (
                                        <tr key={versionIdOf(row)}>
                                            <td>{versionNumberOf(row)}</td>
                                            <td className="text-capitalize">{String(row.status ?? "").replaceAll("_", " ")}</td>
                                            <td>{String(row.created_at ?? row.createdAt ?? "").slice(0, 10) || "—"}</td>
                                            <td><button className="btn btn-sm btn-outline-primary" type="button"
                                                disabled={busy || versionId === versionIdOf(row)}
                                                onClick={() => { setVersionId(versionIdOf(row)); setComments(""); }}>
                                                {versionId === versionIdOf(row) ? "Selected" : "Open"}
                                            </button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : <p className="text-muted">No accessible document versions found.</p>}

                    {selected && (
                        <div className="border rounded p-3 mb-3">
                            <h3 className="h6">Version {versionNumberOf(selected)} content</h3>
                            <div className="bg-light border rounded p-3 mb-3"
                                style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                                {selected.content ?? "Content unavailable."}
                            </div>
                            {canEdit && selected.status === "draft" && (
                                <button type="button" className="btn btn-primary" disabled={busy}
                                    onClick={() => changeStatus("submit")}>Submit for review</button>
                            )}
                            {canReview && selected.status === "under_review" &&
                                (selected.created_by ?? selected.createdBy) !== user?.personId && (
                                    <>
                                        <label htmlFor="review-comments" className="form-label">Review comments</label>
                                        <textarea id="review-comments" className="form-control mb-3" rows={2}
                                            value={comments} onChange={event => setComments(event.target.value)}
                                            disabled={busy} />
                                        <div className="d-flex gap-2 flex-wrap">
                                            <button type="button" className="btn btn-success" disabled={busy}
                                                onClick={() => changeStatus("review", "approved")}>Approve</button>
                                            <button type="button" className="btn btn-outline-danger" disabled={busy}
                                                onClick={() => changeStatus("review", "rejected")}>Reject</button>
                                        </div>
                                    </>
                                )}
                            {canReview && selected.status === "approved" && (
                                <button type="button" className="btn btn-primary" disabled={busy}
                                    onClick={() => changeStatus("publish")}>Publish</button>
                            )}
                            {selected.status === "published" && (
                                <p className="text-success small mb-0">Published. This version cannot be edited.</p>
                            )}
                        </div>
                    )}

                    {canEdit && (
                        <form onSubmit={createRevision} className="border-top pt-3">
                            <h3 className="h6">Create new revision</h3>
                            <label htmlFor="revision-content" className="form-label">Document content</label>
                            <textarea id="revision-content" className="form-control mb-3" rows={5}
                                required value={content} onChange={event => setContent(event.target.value)}
                                disabled={busy} placeholder="Enter the text of the new document revision." />
                            <button className="btn btn-primary" type="submit"
                                disabled={busy || !content.trim()}>Save draft</button>
                        </form>
                    )}
                    {busy && <p className="text-muted mt-3 mb-0" role="status">Saving changes…</p>}
                </>
            )}
        </section>
    );
}

function KnowledgeProject({ projectId, user }) {
    const [keyword, setKeyword] = useState("");
    const [search, setSearch] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [resources, setResources] = useState([]);
    const [selectedId, setSelectedId] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError("");
        api.get("/projects/" + encodeURIComponent(projectId) + "/resources", {
            params: { search }, signal: controller.signal
        }).then(({ data }) => {
            if (controller.signal.aborted) return;
            if (!Array.isArray(data)) throw new Error("Invalid resource response");
            setResources(data);
            setSelectedId(previous => data.some(row => resourceIdOf(row) === previous) ? previous : "");
        }).catch(err => {
            if (controller.signal.aborted) return;
            setResources([]);
            setSelectedId("");
            setError(errorMessage(err));
        }).finally(() => {
            if (!controller.signal.aborted) setLoading(false);
        });
        return () => controller.abort();
    }, [projectId, search, refresh]);

    function searchResources(event) {
        event.preventDefault();
        setSelectedId("");
        setLoading(true);
        setSearch(keyword.trim());
        setRefresh(previous => previous + 1);
    }

    const selected = resources.find(row => resourceIdOf(row) === selectedId);

    return (
        <>
            <section className="card p-3 p-md-4">
                <form onSubmit={searchResources} className="mb-3">
                    <label htmlFor="resource-search" className="form-label">Search knowledge resources</label>
                    <div className="d-flex flex-wrap gap-2">
                        <input id="resource-search" type="search" className="form-control flex-grow-1"
                            style={{ flexBasis: "200px", width: "auto" }}
                            placeholder="Search by keyword" value={keyword}
                            onChange={event => setKeyword(event.target.value)} />
                        <button className="btn btn-primary" type="submit" disabled={loading}>Search</button>
                    </div>
                </form>
                {error && <div className="alert alert-danger" role="alert">{error}</div>}
                {loading ? <p className="text-muted mb-0" role="status">Loading resources…</p>
                    : !error && (resources.length ? (
                        <div className="table-responsive">
                            <table className="table align-middle mb-0">
                                <thead><tr><th>Resource</th><th>Classification</th><th>Action</th></tr></thead>
                                <tbody>
                                    {resources.map(resource => (
                                        <tr key={resourceIdOf(resource)}>
                                            <td><strong>{resourceTitle(resource)}</strong>
                                                {resource.description && <div className="small text-muted">{resource.description}</div>}
                                            </td>
                                            <td className="text-capitalize">{resource.classification || "—"}</td>
                                            <td><button className="btn btn-sm btn-outline-primary" type="button"
                                                disabled={selectedId === resourceIdOf(resource)}
                                                onClick={() => setSelectedId(resourceIdOf(resource))}>
                                                {selectedId === resourceIdOf(resource) ? "Selected" : "View versions"}
                                            </button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : <p className="text-muted mb-0">No authorised resources match your search.</p>)}
            </section>
            {!loading && !error && selected && (
                <DocumentVersions key={selectedId} projectId={projectId} resource={selected} user={user} />
            )}
        </>
    );
}

export default function KnowledgeManagement() {
    const { projectId, loading, error } = useOutletContext();
    const { user } = useAuth();

    return (
        <>
            <h1 className="h3 mb-2">Knowledge Management</h1>
            <p className="text-muted mb-4">Search project resources, manage document revisions and publish approved versions.</p>
            {loading ? <p>Loading project…</p>
                : error ? <div className="alert alert-warning">Project information is unavailable.</div>
                : projectId ? <KnowledgeProject key={projectId} projectId={projectId} user={user} />
                : <div className="alert alert-info">Select an authorised project to view its resources.</div>}
        </>
    );
}
