import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Activity, AlertTriangle, Box, Cpu, Flame, Gauge, Thermometer, Zap } from "lucide-react";
import Layout from "../components/Layout";
import DigitalTwin3D from "../components/DigitalTwin3D";
import StatusBadge from "../components/StatusBadge";
import { apiRequest, getWsBase } from "../lib/api";

const COMPONENT_INFO = {
  housing: {
    name: "Stator & Cooling Housing",
    sensors: ["Temperature (°C)", "Current Draw (A)"],
    desc: "Primary thermal dissipation enclosure and electromagnetic stator core.",
  },
  rotor: {
    name: "Main Rotor & Drive Shaft",
    sensors: ["RPM", "Operating Load (%)"],
    desc: "High-torque rotating shaft assembly coupled to the driven load.",
  },
  bearings: {
    name: "Bearing Pedestal Assembly",
    sensors: ["Vibration (mm/s)", "Bearing Temp"],
    desc: "Precision roller bearings monitored for imbalance, misalignment, and wear.",
  },
  manifold: {
    name: "Pressure & Fluid Manifold",
    sensors: ["Pressure (bar)", "Flow Stability"],
    desc: "Pressurized intake/discharge manifold with relief valve telemetry.",
  },
};

export default function DigitalTwinPage() {
  const { machineId: routeMachineId } = useParams();
  const [machines, setMachines] = useState([]);
  const [selectedId, setSelectedId] = useState(routeMachineId || "");
  const [telemetry, setTelemetry] = useState(null);
  const [diagnosis, setDiagnosis] = useState(null);
  const [selectedComponent, setSelectedComponent] = useState("housing");
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef(null);

  useEffect(() => {
    apiRequest("/api/machines")
      .then((res) => {
        const list = res.machines || [];
        setMachines(list);
        if (!selectedId && list.length > 0) {
          setSelectedId(list[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    if (wsRef.current) {
      wsRef.current.close();
    }

    const ws = new WebSocket(`${getWsBase()}/ws/sensors/${selectedId}`);
    wsRef.current = ws;

    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.telemetry) setTelemetry(payload.telemetry);
        if (payload.diagnosis) setDiagnosis(payload.diagnosis);
      } catch {
        // ignore parse errors
      }
    };

    return () => {
      ws.close();
    };
  }, [selectedId]);

  const activeMachine = machines.find((m) => m.id === selectedId);
  const currentStatus = diagnosis?.status || activeMachine?.status || "healthy";
  const comp = COMPONENT_INFO[selectedComponent] || COMPONENT_INFO.housing;

  const triggerScenario = async (scenario) => {
    if (!selectedId) return;
    await apiRequest(`/api/sensors/${selectedId}/scenario`, {
      method: "POST",
      body: JSON.stringify({ scenario }),
    });
  };

  return (
    <Layout
      title="3D Digital Twin Simulator"
      subtitle="Interactive Three.js procedural assembly synchronized to live WebSocket telemetry"
      actions={
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono border ${
              wsConnected
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                : "bg-slate-800 text-slate-400 border-slate-700"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${wsConnected ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
            {wsConnected ? "WS LIVE" : "CONNECTING"}
          </span>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
          >
            {machines.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
      }
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* 3D Viewport */}
        <div className="lg:col-span-8 space-y-4">
          <DigitalTwin3D
            machineType={activeMachine?.machine_type || "Industrial Motor"}
            telemetry={telemetry || activeMachine?.latest_sensors || {}}
            status={currentStatus}
            selectedComponent={selectedComponent}
            onSelectComponent={setSelectedComponent}
            heightClass="h-[480px]"
          />

          {/* Scenario Injection Bar */}
          <div className="industrial-card rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Inject Synthetic Operating Condition</div>
              <div className="text-[11px] text-slate-400">Test how the 3D twin and ML models respond in real time</div>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "normal", label: "Normal" },
                { id: "overheating", label: "Overheating" },
                { id: "excessive_vibration", label: "High Vibration" },
                { id: "pressure_fluctuation", label: "Pressure Surge" },
              ].map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => triggerScenario(sc.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    telemetry?.scenario === sc.id
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Telemetry & Component Inspector */}
        <div className="lg:col-span-4 space-y-4">
          <div className="industrial-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">{activeMachine?.machine_type}</div>
                <h2 className="text-base font-semibold text-white">{activeMachine?.name}</h2>
              </div>
              <StatusBadge status={currentStatus} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                <div className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-cyan-400" /> Health Score
                </div>
                <div className="text-xl font-bold font-mono text-cyan-300 mt-1">
                  {diagnosis?.health_score ?? activeMachine?.health_score ?? "--"}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                <div className="text-[11px] text-slate-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Failure Risk
                </div>
                <div className="text-xl font-bold font-mono text-amber-300 mt-1">
                  {diagnosis?.failure_probability_pct ?? Math.round((activeMachine?.failure_probability || 0) * 100)}%
                </div>
              </div>
            </div>

            {/* Live Sensor Bars */}
            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              {[
                { label: "Temperature", val: `${telemetry?.temperature ?? "--"} °C`, icon: Thermometer, color: "text-cyan-400" },
                { label: "Vibration", val: `${telemetry?.vibration ?? "--"} mm/s`, icon: Activity, color: "text-purple-400" },
                { label: "Pressure", val: `${telemetry?.pressure ?? "--"} bar`, icon: Gauge, color: "text-blue-400" },
                { label: "Speed", val: `${telemetry?.rpm ?? "--"} RPM`, icon: Box, color: "text-emerald-400" },
                { label: "Current", val: `${telemetry?.current ?? "--"} A`, icon: Zap, color: "text-amber-400" },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-2">
                      <Icon className={`w-3.5 h-3.5 ${s.color}`} />
                      {s.label}
                    </span>
                    <span className="font-mono font-medium text-white">{s.val}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected 3D Component */}
          <div className="industrial-card-glow rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400">
                Selected 3D Component
              </span>
              <Flame className="w-4 h-4 text-cyan-400" />
            </div>
            <h3 className="text-sm font-semibold text-white">{comp.name}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{comp.desc}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {comp.sensors.map((sn) => (
                <span key={sn} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[11px] font-mono text-slate-300">
                  {sn}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-1.5 pt-2">
              {Object.keys(COMPONENT_INFO).map((k) => (
                <button
                  key={k}
                  onClick={() => setSelectedComponent(k)}
                  className={`py-1 rounded text-[11px] capitalize border ${
                    selectedComponent === k
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

