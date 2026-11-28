import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Cpu,
  RefreshCw,
  Server,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../lib/api";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const fetchOverview = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (typeFilter !== "All") params.set("machine_type", typeFilter);
      if (locationFilter !== "All") params.set("location", locationFilter);
      if (statusFilter !== "All") params.set("status", statusFilter);
      const res = await apiRequest(`/api/analytics/overview?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, [typeFilter, locationFilter, statusFilter]);

  const kpis = data?.kpis || {};
  const machines = data?.machines || [];
  const alerts = data?.alerts || [];
  const maintenance = data?.recent_maintenance || [];

  const failureChartData = machines.map((m) => ({
    name: m.name.split(" ").slice(0, 2).join(" "),
    probability: Math.round((m.failure_probability || 0) * 100),
    status: m.status,
  }));

  const sensorOverviewData = machines.map((m) => ({
    name: m.name.split(" ").slice(0, 2).join(" "),
    temp: m.latest_sensors?.temperature || 0,
    vib: (m.latest_sensors?.vibration || 0) * 10,
  }));

  return (
    <Layout
      title="Fleet Operations Overview"
      subtitle="Real-time digital twin health, predictive RUL & synthetic telemetry"
      actions={
        <button
          onClick={fetchOverview}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="industrial-card rounded-xl p-4 mb-6 flex flex-wrap items-center gap-3">
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider mr-1">Filters:</span>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
        >
          <option value="All">All Machine Types</option>
          {(data?.filter_options?.machine_types || []).map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
        >
          <option value="All">All Locations</option>
          {(data?.filter_options?.locations || []).map((loc) => (
            <option key={loc} value={loc}>{loc}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="healthy">Healthy</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
        {[
          { label: "Total Machines", val: kpis.total_machines ?? 0, icon: Server, color: "text-white" },
          { label: "Healthy", val: kpis.healthy_machines ?? 0, icon: CheckCircle2, color: "text-emerald-400" },
          { label: "Attention", val: kpis.warning_machines ?? 0, icon: Activity, color: "text-amber-400" },
          { label: "Critical Alerts", val: kpis.critical_machines ?? 0, icon: AlertTriangle, color: "text-rose-400" },
          { label: "Fleet Health Score", val: `${kpis.overall_health_score ?? 0}%`, icon: Cpu, color: "text-cyan-400" },
          { label: "Avg Predicted RUL", val: `${kpis.average_rul_hours ?? 0}h`, icon: Clock, color: "text-purple-400" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="industrial-card rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <div className={`text-2xl font-bold font-mono mt-2 ${kpi.color}`}>{kpi.val}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="industrial-card rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Failure Probability by Machine (%)</h2>
              <p className="text-xs text-slate-400">XGBoost classifier risk estimate (synthetic telemetry)</p>
            </div>
            <Link to="/predictive" className="text-xs text-cyan-400 hover:underline flex items-center gap-1">
              AI Details <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={failureChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="probability" radius={[6, 6, 0, 0]}>
                  {failureChartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.status === "critical"
                          ? "#ef4444"
                          : entry.status === "warning"
                          ? "#f59e0b"
                          : "#06b6d4"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="industrial-card rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Thermal & Vibration Snapshot</h2>
              <p className="text-xs text-slate-400">Temperature (°C) & scaled Vibration (x10 mm/s)</p>
            </div>
            <Link to="/sensors" className="text-xs text-cyan-400 hover:underline flex items-center gap-1">
              Live Stream <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sensorOverviewData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: 8, fontSize: 12 }}
                />
                <Line type="monotone" dataKey="temp" name="Temp (°C)" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="vib" name="Vib (x10 mm/s)" stroke="#a855f7" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Live Machine Feed + Alerts + Maintenance */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Live Machine Activity Feed */}
        <div className="industrial-card rounded-xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Live Machine Activity Feed</h2>
            <Link to="/twin" className="text-xs text-cyan-400 hover:underline">Open 3D Twin</Link>
          </div>
          <div className="space-y-3">
            {machines.map((m) => (
              <div
                key={m.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-900/70 border border-slate-800 hover:border-cyan-500/30 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium text-sm text-white">{m.name}</span>
                    <StatusBadge status={m.status} />
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {m.machine_type} · {m.location}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono">
                  <div>
                    <div className="text-slate-500">TEMP</div>
                    <div className="text-cyan-300">{m.latest_sensors?.temperature}°C</div>
                  </div>
                  <div>
                    <div className="text-slate-500">VIB</div>
                    <div className="text-purple-300">{m.latest_sensors?.vibration} mm/s</div>
                  </div>
                  <div>
                    <div className="text-slate-500">RUL</div>
                    <div className="text-emerald-300">{m.rul_hours}h</div>
                  </div>
                  <Link
                    to={`/twin/${m.id}`}
                    className="px-2.5 py-1.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20"
                  >
                    3D Twin
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Alerts & Maintenance Column */}
        <div className="space-y-6">
          <div className="industrial-card rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-white">Recent Alerts</h2>
              <Link to="/alerts" className="text-xs text-cyan-400 hover:underline">View all</Link>
            </div>
            <div className="space-y-2.5">
              {alerts.slice(0, 4).map((a) => (
                <div key={a.id} className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-200 truncate">{a.machine_name}</span>
                    <StatusBadge status={a.severity} />
                  </div>
                  <p className="text-slate-400 mt-1">{a.sensor}: {a.value} {a.unit}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="industrial-card rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-cyan-400" />
                Recent Maintenance
              </h2>
              <Link to="/maintenance" className="text-xs text-cyan-400 hover:underline">Schedule</Link>
            </div>
            <div className="space-y-2.5">
              {maintenance.slice(0, 3).map((rec) => (
                <div key={rec.id} className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-200 truncate">{rec.title}</span>
                    <StatusBadge status={rec.status} />
                  </div>
                  <div className="text-slate-400 mt-1">
                    {rec.machine_name} · {rec.scheduled_date}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

