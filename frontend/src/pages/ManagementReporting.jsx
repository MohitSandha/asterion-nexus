import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/client.js";

const metricLabels = {
    reservations: "Reservations",
    confirmed_reservations: "Confirmed reservations",
    inspections: "Inspections",
    signed_inspections: "Signed inspections",
    decisions: "Decisions",
    approved_decisions: "Approved decisions"
};

function errorMessage(error) {
    const status = error.response?.status;
    if (status === 403 || status === 404) return "This report or operation is unavailable to your account.";
    if (status >= 500) return "The server could not complete the request.";
    return typeof error.response?.data?.error === "string"
        ? error.response.data.error : "Unable to complete the request. Check your connection and try again.";
}

function ReportPanel({ projectId }) {
    const [periodStart, setPeriodStart] = useState("");
    const [periodEnd, setPeriodEnd] = useState("");
    const [reportId, setReportId] = useState("");
    const [generated, setGenerated] = useState(null);
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const validPeriod = Boolean(periodStart && periodEnd && periodStart < periodEnd);

    async function fetchMetrics(id, period = null) {
        const { data } = await api.get("/reports/" + encodeURIComponent(id) + "/metrics");
        if (!Array.isArray(data) || data.some(row =>
            !row || typeof row.metricName !== "string" ||
            (typeof row.metricValue !== "number" && typeof row.metricValue !== "string")
        )) {
            throw new Error("Invalid metrics response");
        }
        // Only present metrics the backend has actually authorised and returned.
        setResult({ id, period, metrics: data });
    }

    async function generateReport(event) {
        event.preventDefault();
        if (busy || !validPeriod) return;

        setBusy(true);
        setError("");
        setMessage("");
        setResult(null);
        setGenerated(null);
        setReportId("");

        try {
            const { data } = await api.post(
                "/projects/" + encodeURIComponent(projectId) + "/reports",
                { periodStart, periodEnd }
            );
            if (typeof data.reportId !== "string" || !data.reportId) {
                throw new Error("Missing report ID");
            }

            // Keep the ID even if the subsequent metrics request fails.
            const period = { periodStart, periodEnd };
            setGenerated({ id: data.reportId, period });
            setReportId(data.reportId);
            setMessage("Report generated. Keep its ID to view it again.");
            try {
                await fetchMetrics(data.reportId, period);
            } catch (err) {
                setError("Report created, but metrics could not be loaded. Use View report to retry. " + errorMessage(err));
            }
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    async function viewReport(event) {
        event.preventDefault();
        const id = reportId.trim();
        if (busy || !id) return;

        setBusy(true);
        setError("");
        setMessage("");
        setResult(null);
        try {
            await fetchMetrics(id, generated?.id === id ? generated.period : null);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    return (
        <>
            <section className="card p-3 p-md-4 mb-3">
                <h2 className="h5 mb-3">Generate project summary</h2>
                <form onSubmit={generateReport}>
                    <div className="row g-3 mb-3">
                        <div className="col-12 col-md-6">
                            <label className="form-label" htmlFor="report-start">Period start</label>
                            <input id="report-start" className="form-control" type="date" required
                                value={periodStart} disabled={busy}
                                onChange={event => setPeriodStart(event.target.value)} />
                        </div>
                        <div className="col-12 col-md-6">
                            <label className="form-label" htmlFor="report-end">Period end</label>
                            <input id="report-end" className="form-control" type="date" required
                                value={periodEnd} disabled={busy}
                                onChange={event => setPeriodEnd(event.target.value)} />
                        </div>
                    </div>
                    {periodStart && periodEnd && !validPeriod &&
                        <p className="text-danger small" role="alert">The end date must be after the start date.</p>}
                    <button className="btn btn-primary" type="submit" disabled={busy || !validPeriod}>
                        Generate report
                    </button>
                </form>
            </section>

            <section className="card p-3 p-md-4 mb-3">
                <h2 className="h5 mb-3">View saved report</h2>
                <form onSubmit={viewReport}>
                    <label className="form-label" htmlFor="report-id">Report ID</label>
                    <input id="report-id" className="form-control mb-2" required
                        value={reportId} disabled={busy} onChange={event => setReportId(event.target.value)} />
                    <p className="small text-muted">
                        Enter a previously generated report ID. The server checks access to its original project.
                    </p>
                    <button className="btn btn-outline-primary" type="submit" disabled={busy || !reportId.trim()}>
                        View report
                    </button>
                </form>
            </section>

            {busy && <p role="status" className="text-muted">Processing report…</p>}
            {message && <div className="alert alert-success" role="status">{message}</div>}
            {error && <div className="alert alert-danger" role="alert">{error}</div>}

            {result && (
                <section className="card p-3 p-md-4">
                    <h2 className="h5 mb-3">Authorised report metrics</h2>
                    <p className="small text-muted text-break mb-1">Report ID: {result.id}</p>
                    {result.period
                        ? <p className="small text-muted">{result.period.periodStart} to {result.period.periodEnd}</p>
                        : <p className="small text-muted">Saved report — original project and period are not returned by this metrics endpoint.</p>}
                    {result.metrics.length ? (
                        <div className="row g-3">
                            {result.metrics.map((metric, index) => (
                                <div className="col-12 col-sm-6 col-xl-4" key={metric.metricName + ":" + index}>
                                    <div className="border rounded p-3 h-100">
                                        <h3 className="h6 text-muted text-break">
                                            {Object.hasOwn(metricLabels, metric.metricName)
                                                ? metricLabels[metric.metricName]
                                                : metric.metricName.replaceAll("_", " ")}
                                        </h3>
                                        <p className="h3 mb-0 text-break">{metric.metricValue}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : <p className="text-muted mb-0">No authorised metrics were returned.</p>}
                    <p className="small text-muted mt-3 mb-0">Metrics omitted by the server are not displayed or treated as zero.</p>
                </section>
            )}
        </>
    );
}

export default function ManagementReporting() {
    const { projectId, loading, error } = useOutletContext();
    const { user } = useAuth();

    return (
        <>
            <h1 className="h3 mb-2">Management Reporting</h1>
            <p className="text-muted mb-4">Generate and retrieve authorised project summaries for a selected period.</p>
            {loading ? <p>Loading project…</p>
                : error ? <div className="alert alert-warning">Project information is unavailable.</div>
                : user?.role !== "project_manager"
                    ? <div className="alert alert-info">Management reporting is available to authorised project managers.</div>
                    : projectId
                        ? <ReportPanel key={JSON.stringify([projectId, user.personId])} projectId={projectId} />
                        : <div className="alert alert-info">Select an authorised project to generate a report.</div>}
        </>
    );
}
