import React, { useEffect, useRef, useState } from "react";
import { Activity, AlertCircle } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest, getWsBase } from "../lib/api";

export default function LiveSensorsPage() {
  const [machines, setMachines] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [refreshMs, setRefreshMs] = useState(1000);
  const [history, setHistory] = useState([]);
  const [latest, setLatest] = useState(null);
  const [diagnosis, setDiagnosis] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    apiRequest("/api/machines").then((res) => {
      const list = res.machines || [];
      setMachines(list);
      if (list.length > 0) setSelectedId(list[0].id);
    });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    apiRequest(`/api/sensors/${selectedId}/history?limit=30`).then((res) => {
      const rows = (res.readings || []).map((r) => ({
        ...r,
        time: new Date(r.timestamp).toLocaleTimeString([], { hour12: false, minute: "2-digit", second: "2-digit" }),
      }));
      setHistory(rows);
    });

    if (wsRef.current) wsRef.current.close();
    const ws = new WebSocket(`${getWsBase()}/ws/sensors/${selectedId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ interval_ms: refreshMs }));
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.telemetry) {
          const point = {
            ...msg.telemetry,
            time: new Date(msg.telemetry.timestamp).toLocaleTimeString([], {
              hour12: false,
              minute: "2-digit",
              second: "2-digit",
            }),
          };
          setLatest(point);
          setDiagnosis(msg.diagnosis);
          setHistory((prev) => [...prev.slice(-39), point]);
        }
      } catch {
        // ignore
      }
    };

    return () => ws.close();
  }, [selectedId]);

  useEffect(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ interval_ms: refreshMs }));
    }
  }, [refreshMs]);

  const changeScenario = async (scenario) => {
    if (!selectedId) return;
    await apiRequest(`/api/sensors/${selectedId}/scenario`, {
      method: "POST",
      body: JSON.stringify({ scenario }),
    });
  };

  const thresholds = latest?.thresholds || {};

  return (
    <Layout
      title="Live Sensor Monitoring"
      subtitle="WebSocket-streamed synthetic telemetry with threshold & anomaly highlighting"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
          >
            {machines.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <select
            value={refreshMs}
            onChange={(e) => setRefreshMs(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200"
          >
            <option value={500}>0.5s Refresh</option>
            <option value={1000}>1.0s Refresh</option>
            <option value={2000}>2.0s Refresh</option>
            <option value={5000}>5.0s Refresh</option>
          </select>
        </div>
      }
    >
      {/* Scenario & Anomaly Banner */}
      <div className="industrial-card rounded-xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Activity className="w-5 h-5 text-cyan-400" />
          <div>
            <div className="text-xs font-medium text-white flex items-center gap-2">
              Active Stream Scenario:
              <span className="font-mono text-cyan-300 uppercase">{latest?.scenario || "normal"}</span>
              {diagnosis?.is_anomaly && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 border border-rose-500/30 text-[11px]">
                  <AlertCircle className="w-3 h-3" /> Anomaly Detected ({diagnosis.primary_sensor})
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              Synthetic sensor stream · Health: {diagnosis?.health_score ?? "--"}% · RUL: {diagnosis?.rul_hours ?? "--"}h
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {["normal", "gradual_degradation", "overheating", "excessive_vibration", "pressure_fluctuation"].map((sc) => (
            <button
              key={sc}
              onClick={() => changeScenario(sc)}
              className={`px-2.5 py-1 rounded text-xs border capitalize ${
                latest?.scenario === sc
                  ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                  : "bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500"
              }`}
            >
              {sc.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Live Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {[
          { label: "Temperature", val: latest?.temperature, unit: "°C", warn: thresholds.temp_warn, crit: thresholds.temp_crit },
          { label: "Vibration", val: latest?.vibration, unit: "mm/s", warn: thresholds.vib_warn, crit: thresholds.vib_crit },
          { label: "Pressure", val: latest?.pressure, unit: "bar", warn: thresholds.press_warn, crit: thresholds.press_crit },
          { label: "RPM", val: latest?.rpm, unit: "rpm", warn: thresholds.rpm_warn, crit: thresholds.rpm_crit },
          { label: "Current", val: latest?.current, unit: "A", warn: thresholds.current_warn, crit: thresholds.current_crit },
        ].map((s) => {
          const isCrit = s.crit && s.val >= s.crit;
          const isWarn = s.warn && s.val >= s.warn && !isCrit;
          return (
            <div
              key={s.label}
              className={`industrial-card rounded-xl p-4 border ${
                isCrit ? "border-rose-500/60" : isWarn ? "border-amber-500/60" : "border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{s.label}</span>
                <StatusBadge status={isCrit ? "critical" : isWarn ? "warning" : "normal"} />
              </div>
              <div className="text-2xl font-bold font-mono text-white mt-2">
                {s.val ?? "--"} <span className="text-xs text-slate-400 font-normal">{s.unit}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-mono">
                Warn: {s.warn ?? "--"} · Crit: {s.crit ?? "--"}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="industrial-card rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Temperature (°C) & Current (A)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                {thresholds.temp_warn && (
                  <ReferenceLine y={thresholds.temp_warn} stroke="#f59e0b" strokeDasharray="4 4" />
                )}
                <Line type="monotone" dataKey="temperature" stroke="#06b6d4" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="current" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="industrial-card rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Vibration (mm/s) & Pressure (bar)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                {thresholds.vib_warn && (
                  <ReferenceLine y={thresholds.vib_warn} stroke="#ef4444" strokeDasharray="4 4" />
                )}
                <Line type="monotone" dataKey="vibration" stroke="#a855f7" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="pressure" stroke="#10b981" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Layout>
  );
}

