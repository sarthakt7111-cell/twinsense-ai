import React, { useEffect, useState } from "react";
import { AlertTriangle, Check, CheckCheck } from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../lib/api";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const loadAlerts = async () => {
    const params = new URLSearchParams();
    if (severityFilter !== "All") params.set("severity", severityFilter);
    if (statusFilter !== "All") params.set("status", statusFilter);
    const res = await apiRequest(`/api/alerts?${params.toString()}`);
    setAlerts(res.alerts || []);
  };

  useEffect(() => {
    loadAlerts();
  }, [severityFilter, statusFilter]);

  const acknowledge = async (id) => {
    await apiRequest(`/api/alerts/${id}/acknowledge`, { method: "PUT" });
    await loadAlerts();
  };

  const resolve = async (id) => {
    await apiRequest(`/api/alerts/${id}/resolve`, { method: "PUT" });
    await loadAlerts();
  };

  return (
    <Layout
      title="Alerts & Incident Management"
      subtitle="Automated threshold & Isolation Forest anomaly notifications"
      actions={
        <div className="flex gap-2">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200"
          >
            <option value="All">All Severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="normal">Normal</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200"
          >
            <option value="All">All Statuses</option>
            <option value="active">Active</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      }
    >
      <div className="space-y-3">
        {alerts.length === 0 ? (
          <div className="industrial-card rounded-xl p-10 text-center text-sm text-slate-400">
            No alerts match your current filters.
          </div>
        ) : (
          alerts.map((a) => (
            <div key={a.id} className="industrial-card rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <AlertTriangle
                    className={`w-4 h-4 ${
                      a.severity === "critical"
                        ? "text-rose-400"
                        : a.severity === "warning"
                        ? "text-amber-400"
                        : "text-emerald-400"
                    }`}
                  />
                  <span className="font-semibold text-sm text-white">{a.machine_name}</span>
                  <StatusBadge status={a.severity} />
                  <StatusBadge status={a.status} />
                  <span className="text-xs font-mono text-slate-400">
                    {new Date(a.timestamp).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-slate-300">{a.message}</p>
                <div className="text-xs text-slate-400">
                  <span className="font-mono text-cyan-300">
                    {a.sensor}: {a.value} {a.unit}
                  </span>{" "}
                  (Threshold: {a.threshold} {a.unit}) · Recommended:{" "}
                  <span className="text-slate-200">{a.recommended_action}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {a.status === "active" && (
                  <button
                    onClick={() => acknowledge(a.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-medium"
                  >
                    <Check className="w-3.5 h-3.5" /> Acknowledge
                  </button>
                )}
                {a.status !== "resolved" && (
                  <button
                    onClick={() => resolve(a.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-medium"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Resolve
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </Layout>
  );
}

