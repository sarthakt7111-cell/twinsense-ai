import React, { useEffect, useState } from "react";
import { FlaskConical, Play, RotateCcw, BookmarkPlus, Info } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../lib/api";

export default function WhatIfLabPage() {
  const [machines, setMachines] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [params, setParams] = useState({
    temperature: 72,
    vibration: 3.2,
    pressure: 6.5,
    rpm: 1850,
    load: 75,
  });
  const [result, setResult] = useState(null);
  const [savedScenarios, setSavedScenarios] = useState([]);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    apiRequest("/api/machines").then((res) => {
      const list = res.machines || [];
      setMachines(list);
      if (list.length > 0) {
        const first = list[0];
        setSelectedId(first.id);
        if (first.latest_sensors) {
          setParams({
            temperature: first.latest_sensors.temperature,
            vibration: first.latest_sensors.vibration,
            pressure: first.latest_sensors.pressure,
            rpm: first.latest_sensors.rpm,
            load: first.load ?? 70,
          });
        }
      }
    });
  }, []);

  const runSimulation = async (overrideParams = params, mId = selectedId) => {
    if (!mId) return;
    setRunning(true);
    try {
      const res = await apiRequest("/api/simulate", {
        method: "POST",
        body: JSON.stringify({ machine_id: mId, ...overrideParams }),
      });
      setResult(res);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    if (selectedId) {
      const timer = setTimeout(() => runSimulation(params, selectedId), 180);
      return () => clearTimeout(timer);
    }
  }, [params, selectedId]);

  const handleMachineChange = (id) => {
    setSelectedId(id);
    const m = machines.find((x) => x.id === id);
    if (m?.latest_sensors) {
      setParams({
        temperature: m.latest_sensors.temperature,
        vibration: m.latest_sensors.vibration,
        pressure: m.latest_sensors.pressure,
        rpm: m.latest_sensors.rpm,
        load: m.load ?? 70,
      });
    }
  };

  const resetConditions = () => {
    const m = machines.find((x) => x.id === selectedId);
    if (m?.latest_sensors) {
      setParams({
        temperature: m.latest_sensors.temperature,
        vibration: m.latest_sensors.vibration,
        pressure: m.latest_sensors.pressure,
        rpm: m.latest_sensors.rpm,
        load: m.load ?? 70,
      });
    }
  };

  const saveScenario = () => {
    if (!result) return;
    setSavedScenarios((prev) => [
      ...prev.slice(-2),
      {
        name: `Scenario ${prev.length + 1} (${params.temperature}°C, ${params.vibration}mm/s)`,
        health: result.simulated.diagnosis.health_score,
        risk: result.simulated.diagnosis.failure_prediction.failure_probability_pct,
        rul: result.simulated.diagnosis.rul_prediction.rul_hours,
      },
    ]);
  };

  const baseDiag = result?.baseline?.diagnosis;
  const simDiag = result?.simulated?.diagnosis;

  const compareChartData = result
    ? [
        {
          metric: "Health Score (%)",
          Baseline: baseDiag.health_score,
          Simulated: simDiag.health_score,
        },
        {
          metric: "Failure Risk (%)",
          Baseline: baseDiag.failure_prediction.failure_probability_pct,
          Simulated: simDiag.failure_prediction.failure_probability_pct,
        },
        {
          metric: "Anomaly Score (%)",
          Baseline: Math.round(baseDiag.anomaly_detection.anomaly_score * 100),
          Simulated: Math.round(simDiag.anomaly_detection.anomaly_score * 100),
        },
      ]
    : [];

  return (
    <Layout
      title="What-If Simulation Lab"
      subtitle="Explore operating condition changes using live XGBoost, Isolation Forest & RUL models"
      actions={
        <select
          value={selectedId}
          onChange={(e) => handleMachineChange(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
        >
          {machines.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      }
    >
      <div className="mb-5 p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/25 flex items-start gap-3 text-xs text-cyan-200">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <span>
          <strong>Model Transparency:</strong> Predictions update from trained synthetic ML models (XGBoost & Isolation
          Forest) to illustrate sensitivity—not certified physical FEA equations.
        </span>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Sliders Panel */}
        <div className="lg:col-span-5 industrial-card rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-cyan-400" />
              Operating Parameter Controls
            </h2>
          </div>

          {[
            { key: "temperature", label: "Temperature", unit: "°C", min: 25, max: 140, step: 0.5 },
            { key: "vibration", label: "Vibration", unit: "mm/s", min: 0.5, max: 15, step: 0.1 },
            { key: "pressure", label: "Pressure", unit: "bar", min: 0.5, max: 18, step: 0.2 },
            { key: "rpm", label: "Shaft Speed", unit: "RPM", min: 300, max: 6000, step: 25 },
            { key: "load", label: "Operating Load", unit: "%", min: 10, max: 100, step: 1 },
          ].map((ctrl) => (
            <div key={ctrl.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">{ctrl.label}</span>
                <span className="font-mono text-cyan-300 font-semibold">
                  {params[ctrl.key]} {ctrl.unit}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                value={params[ctrl.key]}
                onChange={(e) => setParams((p) => ({ ...p, [ctrl.key]: Number(e.target.value) }))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          ))}

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              onClick={() => runSimulation()}
              disabled={running}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs"
            >
              <Play className="w-3.5 h-3.5" /> Run Simulation
            </button>
            <button
              onClick={resetConditions}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              onClick={saveScenario}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 text-xs"
            >
              <BookmarkPlus className="w-3.5 h-3.5" /> Compare Scenarios
            </button>
          </div>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-7 space-y-6">
          {result && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="industrial-card rounded-xl p-4">
                  <div className="text-[11px] text-slate-400">Simulated Health</div>
                  <div className="text-2xl font-bold font-mono text-cyan-300 mt-1">{simDiag.health_score}%</div>
                  <div className="text-[11px] text-slate-500 mt-1">Δ {result.delta.health_score}% vs base</div>
                </div>
                <div className="industrial-card rounded-xl p-4">
                  <div className="text-[11px] text-slate-400">Failure Risk</div>
                  <div className="text-2xl font-bold font-mono text-amber-300 mt-1">
                    {simDiag.failure_prediction.failure_probability_pct}%
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Δ {result.delta.failure_probability_pct}%</div>
                </div>
                <div className="industrial-card rounded-xl p-4">
                  <div className="text-[11px] text-slate-400">Estimated RUL</div>
                  <div className="text-2xl font-bold font-mono text-emerald-300 mt-1">
                    {simDiag.rul_prediction.rul_hours}h
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Δ {result.delta.rul_hours}h</div>
                </div>
                <div className="industrial-card rounded-xl p-4">
                  <div className="text-[11px] text-slate-400">Sensor Status</div>
                  <div className="mt-2">
                    <StatusBadge status={simDiag.status} />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-2">{simDiag.recommendations.urgency}</div>
                </div>
              </div>

              <div className="industrial-card rounded-xl p-5">
                <h3 className="text-sm font-semibold text-white mb-4">Baseline vs. Simulated Comparison</h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={compareChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="metric" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                      <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                      <Legend />
                      <Bar dataKey="Baseline" fill="#475569" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Simulated" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="industrial-card rounded-xl p-5 space-y-2">
                <h3 className="text-sm font-semibold text-white">AI Maintenance Recommendation</h3>
                <p className="text-xs text-cyan-200">{simDiag.recommendations.primary_recommendation}</p>
              </div>
            </>
          )}

          {savedScenarios.length > 0 && (
            <div className="industrial-card rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-3">Saved Scenario Comparison</h3>
              <div className="space-y-2">
                {savedScenarios.map((sc, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded bg-slate-900/80 border border-slate-800 text-xs">
                    <span className="text-slate-200">{sc.name}</span>
                    <div className="flex gap-4 font-mono">
                      <span className="text-cyan-300">Health: {sc.health}%</span>
                      <span className="text-amber-300">Risk: {sc.risk}%</span>
                      <span className="text-emerald-300">RUL: {sc.rul}h</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

