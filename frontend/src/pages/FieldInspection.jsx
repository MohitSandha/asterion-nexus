import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/client.js";
import { draftKey, getDraft, addDraft, removeDraft, markDraftConflict } from "../utils/inspectionDrafts.js";

const inspectionIdOf = row => row.inspection_id ?? row.inspectionId;
const revisionIdOf = row => row.revision_id ?? row.revisionId;
const revisionNumber = row => row.revision_number ?? row.revisionNumber;
const signed = row => [true, 1].includes(row.is_signed ?? row.isSigned);

function errorMessage(error) {
    const status = error.response?.status;
    if (status === 403) return "You do not have permission for this operation.";
    if (status === 409) return "The inspection has changed. Refresh its revisions and review the conflict.";
    if (status >= 500) return "The server could not complete the request.";
    return typeof error.response?.data?.error === "string"
        ? error.response.data.error : "Unable to complete the request. Please try again.";
}

function InspectionDetail({ inspection, projectId, user, refreshInspections, isOnline }) {
    const id = inspectionIdOf(inspection);
    const path = "/inspections/" + encodeURIComponent(id);
    const engineer = user?.role === "field_engineer";
    const client = user?.role === "client_representative";
    const key = draftKey(user?.personId, projectId, id);
    const [revisions, setRevisions] = useState([]);
    const [selectedRevision, setSelectedRevision] = useState("");
    const [content, setContent] = useState("");
    const [signature, setSignature] = useState("");
    const [draft, setDraft] = useState(null);
    const [draftLoading, setDraftLoading] = useState(engineer);
    const [storageError, setStorageError] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setLoadError("");
        api.get(path + "/revisions", { signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return;
                if (!Array.isArray(data)) throw new Error("Invalid revision response");
                const sorted = [...data].sort((a, b) => Number(revisionNumber(b)) - Number(revisionNumber(a)));
                setRevisions(sorted);
                setSelectedRevision(previous =>
                    sorted.some(row => revisionIdOf(row) === previous)
                        ? previous : revisionIdOf(sorted[0] ?? {}) || ""
                );
            })
            .catch(err => {
                if (controller.signal.aborted) return;
                setRevisions([]);
                setSelectedRevision("");
                setLoadError(errorMessage(err));
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [path, refresh]);

    useEffect(() => {
        if (!engineer || !user?.personId) {
            setDraftLoading(false);
            return;
        }
        let cancelled = false;
        setDraftLoading(true);
        getDraft(key).then(value => {
            if (!cancelled) setDraft(value);
        }).catch(() => {
            if (!cancelled) setStorageError("Offline storage is unavailable. Online actions remain available.");
        }).finally(() => {
            if (!cancelled) setDraftLoading(false);
        });
        return () => { cancelled = true; };
    }, [key, engineer, user?.personId]);

    const latest = revisions[0];
    const selected = revisions.find(row => revisionIdOf(row) === selectedRevision);
    const editable = inspection.status === "draft" || inspection.status === "signed";
    const hash = latest?.content_hash ?? latest?.contentHash;
    const disabled = busy || loading || Boolean(loadError);
    const hasKnownDraftState = !draftLoading && !storageError;
    const canWriteOnline = isOnline && !draftLoading && !draft;
    const canSaveOffline = hasKnownDraftState && !draft && Boolean(user?.personId);

    function reload() {
        setLoading(true);
        setRefresh(value => value + 1);
        refreshInspections();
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

    function saveRevision(event) {
        event.preventDefault();
        if (!content.trim() || !editable || disabled || !canWriteOnline) return;
        return performAction(async () => {
            const { data } = await api.post(path + "/revisions", { content });
            setSelectedRevision(data.revisionId ?? "");
            setContent("");
        }, "Inspection revision saved.");
    }

    function submitInspection() {
        if (disabled || !canWriteOnline || inspection.status !== "draft" || !latest || signed(latest)) return;
        return performAction(() => api.patch(path + "/submit"), "Inspection submitted for signing.");
    }

    function signInspection(event) {
        event.preventDefault();
        if (!isOnline || disabled || !signature.trim() || inspection.status !== "submitted" ||
            !latest || signed(latest) || !hash || selectedRevision !== revisionIdOf(latest)) return;

        return performAction(async () => {
            await api.post(path + "/sign", {
                revisionId: revisionIdOf(latest),
                contentHash: hash,
                signatureData: signature.trim()
            });
            setSignature("");
        }, "Client signature recorded.");
    }

    async function queueOffline() {
        if (disabled || !canSaveOffline || !editable || !content.trim()) return;
        setBusy(true);
        setError("");
        setMessage("");
        try {
            const value = {
                key,
                idempotencyKey: crypto.randomUUID(),
                baseRevisionId: latest ? revisionIdOf(latest) : null,
                content,
                status: "pending"
            };
            await addDraft(value);
            setDraft(value);
            setContent("");
            setMessage("Draft saved on this device. Synchronise when connected.");
        } catch {
            setError("Unable to save the offline draft. Check browser storage and try again.");
            try { setDraft(await getDraft(key)); } catch { /* storage unavailable */ }
        } finally {
            setBusy(false);
        }
    }

    async function syncDraft() {
        if (!isOnline || !draft || draft.status !== "pending" || busy) return;
        const queued = draft;
        setBusy(true);
        setError("");
        setMessage("");

        async function recordConflict() {
            await markDraftConflict(key, queued.idempotencyKey);
            setDraft(await getDraft(key));
            setError("Revision conflict detected. Your offline content is retained. Review the latest revision before creating a new draft.");
            reload();
        }

        try {
            const { data } = await api.post(path + "/sync", {
                idempotencyKey: queued.idempotencyKey,
                baseRevisionId: queued.baseRevisionId,
                content: queued.content
            });
            if (data.status === "conflict") {
                await recordConflict();
                return;
            }
            if (data.status !== "synced") {
                setError("Synchronisation did not complete. Your draft has been retained.");
                return;
            }

            await removeDraft(key, queued.idempotencyKey);
            setDraft(await getDraft(key));
            setSelectedRevision(data.revisionId ?? "");
            setMessage("Offline revision synchronised.");
            reload();
        } catch (err) {
            if (err.response?.status === 409 &&
                (err.response?.data?.status === "conflict" || err.response?.data?.code === "SUBMISSION_CONFLICT")) {
                try {
                    await recordConflict();
                } catch {
                    setError("A conflict occurred and local storage could not be updated. Keep your draft and retry later.");
                }
            } else {
                setError("Synchronisation failed. Your original draft and submission key are retained for retry.");
            }
        } finally {
            setBusy(false);
        }
    }

    async function discardDraft() {
        if (!draft || busy || !window.confirm("Discard this locally saved inspection draft?")) return;
        setBusy(true);
        try {
            await removeDraft(key, draft.idempotencyKey);
            setDraft(await getDraft(key));
            setError("");
            setMessage("Local draft removed.");
        } catch {
            setError("Unable to remove the local draft.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="card p-3 p-md-4 mt-3">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <h2 className="h5 mb-0">{inspection.title}</h2>
                <button type="button" className="btn btn-sm btn-outline-secondary" disabled={!isOnline || busy || loading} onClick={reload}>
                    Refresh revisions
                </button>
            </div>
            {message && <div className="alert alert-success" role="status">{message}</div>}
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
            {storageError && <div className="alert alert-warning" role="alert">{storageError}</div>}
            {loading && <p role="status" className="text-muted">Loading revisions…</p>}
            {busy && <p role="status" className="text-muted">Processing request…</p>}

            {engineer && draft && (
                <div className={`border rounded p-3 mb-3 ${draft.status === "conflict" ? "border-warning" : ""}`}>
                    <h3 className="h6">Saved offline draft</h3>
                    <p className="text-muted small">Status: {draft.status}</p>
                    <pre className="bg-light rounded p-3" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{draft.content}</pre>
                    <div className="d-flex flex-wrap gap-2">
                        <button type="button" className="btn btn-primary" disabled={!isOnline || busy || draft.status !== "pending"} onClick={syncDraft}>Synchronise draft</button>
                        <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={discardDraft}>Discard local draft</button>
                    </div>
                    {draft.status === "conflict" && <p className="small mt-2 mb-0">Copy any content you wish to preserve, discard the conflicted local draft and compare it with the current revision before saving a new draft.</p>}
                </div>
            )}

            {!loading && !loadError && (
                <>
                    {revisions.length ? (
                        <div className="table-responsive mb-3">
                            <table className="table align-middle">
                                <thead><tr><th>Revision</th><th>Signature</th><th>Date</th><th>Action</th></tr></thead>
                                <tbody>
                                    {revisions.map(row => (
                                        <tr key={revisionIdOf(row)}>
                                            <td>{revisionNumber(row)}</td>
                                            <td><span className={`badge ${signed(row) ? "text-bg-success" : "text-bg-secondary"}`}>{signed(row) ? "Signed" : "Unsigned"}</span></td>
                                            <td>{String(row.created_at ?? row.createdAt ?? "").slice(0, 10) || "—"}</td>
                                            <td><button type="button" className="btn btn-sm btn-outline-primary"
                                                disabled={busy || selectedRevision === revisionIdOf(row)}
                                                onClick={() => { setSelectedRevision(revisionIdOf(row)); setSignature(""); }}>
                                                {selectedRevision === revisionIdOf(row) ? "Selected" : "Open"}
                                            </button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : <p className="text-muted">No inspection revisions yet.</p>}

                    {selected && (
                        <div className="border rounded p-3 mb-3">
                            <h3 className="h6">Revision {revisionNumber(selected)} content</h3>
                            <div className="bg-light p-3 rounded" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>
                                {selected.content ?? "Content unavailable."}
                            </div>
                            {signed(selected) && <p className="text-success small mt-2 mb-0">Signed revision preserved.</p>}
                        </div>
                    )}

                    {engineer && editable && (
                        <form onSubmit={saveRevision} className="border-top pt-3 mb-3">
                            <h3 className="h6">Create revision</h3>
                            <label className="form-label" htmlFor="inspection-content">Inspection observations</label>
                            <textarea id="inspection-content" className="form-control mb-3" rows={4} required
                                disabled={busy || Boolean(draft)} value={content} onChange={event=>setContent(event.target.value)} />
                            <div className="d-flex gap-2 flex-wrap">
                                <button className="btn btn-primary" type="submit" disabled={disabled || !canWriteOnline || !content.trim()}>Save revision</button>
                                <button className="btn btn-outline-primary" type="button" disabled={disabled || !canSaveOffline || !content.trim()} onClick={queueOffline}>Save offline draft</button>
                            </div>
                        </form>
                    )}

                    {engineer && inspection.status === "draft" && latest && !signed(latest) &&
                        <button type="button" className="btn btn-outline-primary" disabled={disabled || !canWriteOnline} onClick={submitInspection}>Submit inspection</button>}

                    {client && inspection.status === "submitted" && latest && !signed(latest) && (
                        selectedRevision === revisionIdOf(latest) && hash ? (
                            <form onSubmit={signInspection} className="border-top pt-3">
                                <h3 className="h6">Client acknowledgement</h3>
                                <label className="form-label" htmlFor="inspection-signature">Signature / acknowledgement text</label>
                                <input className="form-control mb-3" id="inspection-signature" required
                                    value={signature} onChange={event => setSignature(event.target.value)} disabled={busy} />
                                <button type="submit" className="btn btn-success" disabled={!isOnline || disabled || !signature.trim()}>Sign revision</button>
                            </form>
                        ) : <p className="text-muted">Open the latest unsigned revision before signing. A content hash is required.</p>
                    )}
                </>
            )}
        </section>
    );
}

function InspectionProject({ projectId, user, isOnline }) {
    const [inspections, setInspections] = useState([]);
    const [selectedId, setSelectedId] = useState("");
    const [title, setTitle] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const path = "/projects/" + encodeURIComponent(projectId) + "/inspections";

    function reload() {
        setLoading(true);
        setRefresh(value => value + 1);
    }

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setLoadError("");
        api.get(path, { signal: controller.signal }).then(({ data }) => {
            if (controller.signal.aborted) return;
            if (!Array.isArray(data)) throw new Error("Invalid inspection response");
            setInspections(data);
            setSelectedId(previous => data.some(row => inspectionIdOf(row) === previous) ? previous : "");
        }).catch(err => {
            if (controller.signal.aborted) return;
            setInspections([]);
            setSelectedId("");
            setLoadError(errorMessage(err));
        }).finally(() => {
            if (!controller.signal.aborted) setLoading(false);
        });
        return () => controller.abort();
    }, [path, refresh]);

    async function createInspection(event) {
        event.preventDefault();
        if (!isOnline || busy || loading || !title.trim()) return;
        setBusy(true);
        setError("");
        setMessage("");
        try {
            const { data } = await api.post(path, { title: title.trim() });
            setSelectedId(inspectionIdOf(data) ?? "");
            setTitle("");
            setMessage("Inspection created.");
            reload();
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    const selected = inspections.find(row => inspectionIdOf(row) === selectedId);

    return (
        <>
            {message && <div className="alert alert-success" role="status">{message}</div>}
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {user?.role === "field_engineer" && (
                <section className="card p-3 p-md-4 mb-3">
                    <h2 className="h5">Create inspection</h2>
                    <form onSubmit={createInspection}>
                        <label className="form-label" htmlFor="inspection-title">Inspection title</label>
                        <input id="inspection-title" className="form-control mb-3" required disabled={busy}
                            value={title} onChange={event => setTitle(event.target.value)} />
                        <button type="submit" className="btn btn-primary" disabled={!isOnline || busy || loading || !title.trim()}>Create inspection</button>
                    </form>
                </section>
            )}

            <section className="card p-3 p-md-4">
                <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap mb-3">
                    <h2 className="h5 mb-0">Project inspections</h2>
                    <button type="button" className="btn btn-sm btn-outline-secondary" disabled={!isOnline || busy || loading} onClick={reload}>Refresh</button>
                </div>
                {loadError && <div className="alert alert-danger mb-0" role="alert">{loadError}</div>}
                {loading ? <p className="text-muted mb-0" role="status">Loading inspections…</p>
                    : !loadError && (inspections.length ? (
                        <div className="table-responsive"><table className="table align-middle mb-0">
                            <thead><tr><th>Inspection</th><th>Status</th><th>Action</th></tr></thead>
                            <tbody>
                                {inspections.map(row => (
                                    <tr key={inspectionIdOf(row)}>
                                        <td>{row.title}</td>
                                        <td className="text-capitalize">{row.status}</td>
                                        <td><button className="btn btn-sm btn-outline-primary" type="button"
                                            disabled={!isOnline || selectedId === inspectionIdOf(row)}
                                            onClick={() => setSelectedId(inspectionIdOf(row))}>
                                            {selectedId === inspectionIdOf(row) ? "Selected" : "Open inspection"}
                                        </button></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table></div>
                    ) : <p className="text-muted mb-0">No project inspections found.</p>)}
            </section>

            {!loadError && selected && <InspectionDetail key={selectedId} inspection={selected} projectId={projectId}
                user={user} refreshInspections={reload} isOnline={isOnline} />}
        </>
    );
}

export default function FieldInspection() {
    const { projectId, loading, error, isOnline = true } = useOutletContext();
    const { user } = useAuth();

    return (
        <>
            <h1 className="h3 mb-2">Field Inspection</h1>
            <p className="text-muted mb-4">Manage inspection revisions, client acknowledgements and offline submissions.</p>
            {loading ? <p>Loading project…</p>
                : error ? <div className="alert alert-warning">Project information is unavailable.</div>
                : projectId ? <InspectionProject key={`${projectId}:${user?.personId}:${user?.role}`} projectId={projectId} user={user} isOnline={isOnline} />
                : <div className="alert alert-info">Select an authorised project to view its inspections.</div>}
        </>
    );
}
