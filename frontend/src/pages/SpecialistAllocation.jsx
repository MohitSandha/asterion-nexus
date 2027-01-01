import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/client.js";

const specialistIdOf = row => row.specialist_id ?? row.specialistId;
const reservationIdOf = row => row.reservation_id ?? row.reservationId;

function errorMessage(error) {
    const status = error.response?.status;
    if (status === 403) return "You do not have permission for this operation.";
    if (status === 409) return "The reservation could not be completed. Check eligibility and client acceptance.";
    if (status >= 500) return "The server could not complete the request.";
    return typeof error.response?.data?.error === "string"
        ? error.response.data.error : "Unable to complete the request. Please try again.";
}

function formatTime(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("en-GB");
}

function SpecialistProject({ projectId, user }) {
    const path = "/projects/" + encodeURIComponent(projectId);
    const manager = user?.role === "project_manager";
    const client = user?.role === "client_representative";

    const [specialists, setSpecialists] = useState([]);
    const [reservations, setReservations] = useState([]);
    const [specialistId, setSpecialistId] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");
    const [eligibility, setEligibility] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        if (!manager && !client) {
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        setLoading(true);
        setLoadError("");

        async function load() {
            try {
                const [history, directory] = await Promise.all([
                    api.get(path + "/reservations", { signal: controller.signal }),
                    manager ? api.get(path + "/specialists", { signal: controller.signal }) : Promise.resolve({ data: [] })
                ]);

                if (controller.signal.aborted) return;
                if (!Array.isArray(history.data) || !Array.isArray(directory.data)) {
                    throw new Error("Invalid reservation response");
                }

                setReservations(history.data);
                setSpecialists(directory.data);
                setSpecialistId(previous =>
                    directory.data.some(row => specialistIdOf(row) === previous)
                        ? previous : ""
                );
            } catch (err) {
                if (controller.signal.aborted) return;
                setReservations([]);
                setSpecialists([]);
                setLoadError(errorMessage(err));
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        load();
        return () => controller.abort();
    }, [path, manager, client, refresh]);

    const start = new Date(startTime);
    const end = new Date(endTime);
    const validDates = Number.isFinite(start.getTime()) &&
        Number.isFinite(end.getTime()) && start < end;

    function datePayload() {
        return { startTime: start.toISOString(), endTime: end.toISOString() };
    }

    function reload() {
        setEligibility(null);
        setLoading(true);
        setRefresh(value => value + 1);
    }

    async function checkEligibility(event) {
        event.preventDefault();
        if (!specialistId || !validDates || busy || loading) return;
        setEligibility(null);
        setBusy(true);
        setError("");
        setMessage("");

        try {
            const { data } = await api.post(
                path + "/specialists/" + encodeURIComponent(specialistId) + "/eligibility",
                datePayload()
            );
            setEligibility(data.eligible === true);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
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

    function createReservation() {
        if (!specialistId || !validDates || eligibility !== true || busy || loading) return;
        return performAction(
            () => api.post(path + "/reservations", { specialistId, ...datePayload() }),
            "Reservation created. Client acceptance is required before confirmation."
        );
    }

    function updateReservation(id, action) {
        if (!id || busy || loading) return;
        const url = "/reservations/" + encodeURIComponent(id);

        if (action === "accepted" || action === "rejected") {
            return performAction(
                () => api.post(url + "/acceptance", { decision: action, comments: null }),
                action === "accepted" ? "Client acceptance recorded." : "Client rejection recorded."
            );
        }

        return performAction(
            () => api.patch(url + "/" + action),
            action === "confirm" ? "Reservation confirmed." : "Reservation cancelled."
        );
    }

    function labelFor(row) {
        const id = specialistIdOf(row);
        const profile = specialists.find(item => specialistIdOf(item) === id);
        return row.specialist_name ?? row.specialistName ?? profile?.name ?? id;
    }

    if (!manager && !client) {
        return <div className="alert alert-info">Specialist reservation management is available to authorised project managers and client representatives.</div>;
    }

    const disabled = busy || loading || Boolean(loadError);

    return (
        <>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {message && <div className="alert alert-success" role="status">{message}</div>}
            {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}

            {manager && (
                <section className="card p-3 p-md-4 mb-3">
                    <h2 className="h5 mb-3">Request a specialist</h2>
                    <form onSubmit={checkEligibility}>
                        <div className="mb-3">
                            <label htmlFor="specialist-select" className="form-label">Specialist</label>
                            <select id="specialist-select" className="form-select" required
                                disabled={disabled} value={specialistId}
                                onChange={event => { setSpecialistId(event.target.value); setEligibility(null); }}>
                                <option value="">{loading ? "Loading specialists…" : "Select a specialist"}</option>
                                {specialists.map(row => (
                                    <option key={specialistIdOf(row)} value={specialistIdOf(row)}>
                                        {row.name || specialistIdOf(row)}{row.expertise ? " — " + row.expertise : ""}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="row g-3 mb-3">
                            <div className="col-12 col-md-6">
                                <label htmlFor="reservation-start" className="form-label">Start (local time)</label>
                                <input id="reservation-start" className="form-control" type="datetime-local"
                                    disabled={disabled} required value={startTime}
                                    onChange={event => { setStartTime(event.target.value); setEligibility(null); }} />
                            </div>
                            <div className="col-12 col-md-6">
                                <label htmlFor="reservation-end" className="form-label">End (local time)</label>
                                <input id="reservation-end" className="form-control" type="datetime-local"
                                    disabled={disabled} required value={endTime}
                                    onChange={event => { setEndTime(event.target.value); setEligibility(null); }} />
                            </div>
                        </div>
                        {startTime && endTime && !validDates && <p className="text-danger">End time must be after start time.</p>}
                        {eligibility !== null && (
                            <div className={`alert ${eligibility ? "alert-success" : "alert-warning"}`} role="status">
                                {eligibility ? "Specialist is eligible for this period." : "Specialist is unavailable or does not meet certification requirements."}
                            </div>
                        )}
                        <div className="d-flex gap-2 flex-wrap">
                            <button className="btn btn-outline-primary" type="submit"
                                disabled={disabled || !validDates || !specialistId}>Check eligibility</button>
                            <button className="btn btn-primary" type="button" onClick={createReservation}
                                disabled={disabled || eligibility !== true}>Create reservation</button>
                        </div>
                    </form>
                </section>
            )}

            <section className="card p-3 p-md-4">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                    <h2 className="h5 mb-0">Project reservations</h2>
                    <button type="button" className="btn btn-outline-secondary btn-sm"
                        disabled={loading || busy} onClick={reload}>Refresh</button>
                </div>

                {loading && <p className="text-muted" role="status">Loading reservations…</p>}
                {busy && <p className="text-muted" role="status">Processing request…</p>}

                {!loading && !loadError && (reservations.length ? (
                    <div className="table-responsive">
                        <table className="table align-middle mb-0">
                            <thead><tr><th>Specialist</th><th>Start / end</th><th>Status</th><th>Actions</th></tr></thead>
                            <tbody>
                                {reservations.map(row => {
                                    const id = reservationIdOf(row);
                                    const pending = row.status === "pending";
                                    const confirmed = row.status === "confirmed";
                                    return (
                                        <tr key={id}>
                                            <td style={{overflowWrap:"anywhere"}}>{labelFor(row)}</td>
                                            <td className="small">
                                                <div>{formatTime(row.start_time ?? row.startTime)}</div>
                                                <div>{formatTime(row.end_time ?? row.endTime)}</div>
                                            </td>
                                            <td><span className={`badge text-capitalize ${pending ? "text-bg-warning" : confirmed ? "text-bg-success" : "text-bg-secondary"}`}>{row.status}</span></td>
                                            <td>
                                                <div className="d-flex gap-2 flex-wrap">
                                                    {client && pending && <>
                                                        <button type="button" className="btn btn-sm btn-success" disabled={busy}
                                                            onClick={() => updateReservation(id, "accepted")}>Accept</button>
                                                        <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy}
                                                            onClick={() => updateReservation(id, "rejected")}>Reject</button>
                                                    </>}
                                                    {manager && pending && <button type="button" className="btn btn-sm btn-success" disabled={busy}
                                                        onClick={() => updateReservation(id, "confirm")}>Confirm</button>}
                                                    {manager && (pending || confirmed) && <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy}
                                                        onClick={() => updateReservation(id, "cancel")}>Cancel</button>}
                                                    {!pending && !(manager && confirmed) && <span className="text-muted small">—</span>}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : <p className="text-muted mb-0">No reservations for this project.</p>)}
            </section>
        </>
    );
}

export default function SpecialistAllocation() {
    const { projectId, loading, error } = useOutletContext();
    const { user } = useAuth();

    return (
        <>
            <h1 className="h3 mb-2">Specialist Allocation</h1>
            <p className="text-muted mb-4">Check availability, request specialists and manage project reservations.</p>
            {loading ? <p>Loading project…</p>
                : error ? <div className="alert alert-warning">Project information is unavailable.</div>
                : projectId ? <SpecialistProject key={`${projectId}:${user?.personId}:${user?.role}`} projectId={projectId} user={user} />
                : <div className="alert alert-info">Select an authorised project to manage its reservations.</div>}
        </>
    );
}
