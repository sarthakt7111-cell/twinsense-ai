import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Box,
  Cpu,
  Factory,
  FlaskConical,
  Gauge,
  Layers,
  ShieldAlert,
  Sparkles,
  Zap,
} from "lucide-react";

const FEATURES = [
  {
    icon: Box,
    title: "Interactive 3D Digital Twins",
    desc: "Real-time procedural Three.js machine models that visualize thermal load, shaft RPM, vibration oscillation, and pressure spikes.",
  },
  {
    icon: Cpu,
    title: "XGBoost + Isolation Forest AI",
    desc: "Production-structured ML models trained on leak-free industrial trajectories to predict failure probability and detect multivariate anomalies.",
  },
  {
    icon: Gauge,
    title: "Remaining Useful Life (RUL)",
    desc: "Continuous RUL estimation in hours with confidence windows and PyTorch LSTM sequence-model extensibility.",
  },
  {
    icon: FlaskConical,
    title: "What-If Simulation Lab",
    desc: "Stress-test operating parameters with interactive sliders and compare baseline vs. simulated failure risk before touching physical assets.",
  },
  {
    icon: Activity,
    title: "WebSocket Live Telemetry",
    desc: "Sub-second streaming of temperature, vibration, pressure, RPM, and current draw with configurable fault scenario injection.",
  },
  {
    icon: ShieldAlert,
    title: "Automated Alerts & Maintenance",
    desc: "Threshold + AI anomaly alerts paired with preventive maintenance scheduling, technician assignment, and cost tracking.",
  },
];

const STEPS = [
  { step: "01", title: "Ingest Telemetry", desc: "Stream multi-sensor machine parameters via WebSockets or REST telemetry bridges." },
  { step: "02", title: "Sync Digital Twin", desc: "Mirror physical state onto an interactive 3D twin with component-level diagnostics." },
  { step: "03", title: "Predict & Detect", desc: "Run Isolation Forest anomaly scoring, XGBoost failure risk, and RUL regression." },
  { step: "04", title: "Act Before Failure", desc: "Simulate mitigations in the What-If Lab and dispatch scheduled maintenance." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#080D18] text-slate-100 grid-bg">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#080D18]/80 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center">
              <Cpu className="w-4 h-4 text-cyan-400" />
            </div>
            <span className="font-semibold text-white tracking-tight">TwinSense</span>
            <span className="text-xs font-mono text-cyan-400">AI</span>
          </div>
          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-300">
            <a href="#features" className="hover:text-cyan-400 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-cyan-400 transition-colors">Architecture</a>
            <a href="#industries" className="hover:text-cyan-400 transition-colors">Industries</a>
            <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold transition-colors"
            >
              Launch Dashboard
            </Link>
          </nav>
          <Link
            to="/dashboard"
            className="md:hidden px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-sm font-semibold"
          >
            Dashboard
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              Industrial Digital Twin & Predictive Maintenance Platform
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08]">
              Predict Failures <span className="text-cyan-400">Before They Happen.</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              TwinSense AI unifies real-time 3D digital twins, WebSocket sensor telemetry, and
              machine-learning failure prediction to eliminate unplanned factory downtime.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold transition-all shadow-lg shadow-cyan-500/20"
              >
                Launch Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium transition-colors"
              >
                Explore Technology
              </a>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800/80 max-w-lg">
              <div>
                <div className="text-xl font-bold font-mono text-white">XGBoost</div>
                <div className="text-xs text-slate-400">Failure & RUL Models</div>
              </div>
              <div>
                <div className="text-xl font-bold font-mono text-cyan-400">3D Twin</div>
                <div className="text-xs text-slate-400">Three.js Telemetry</div>
              </div>
              <div>
                <div className="text-xl font-bold font-mono text-emerald-400">Real-Time</div>
                <div className="text-xs text-slate-400">WebSocket Streams</div>
              </div>
            </div>
          </motion.div>

          {/* Interactive Animated Machine Visualization Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="industrial-card-glow rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-mono text-slate-300">TWIN-UNIT // C-301 COMPRESSOR</span>
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                  SYNTHETIC LIVE PREVIEW
                </span>
              </div>

              {/* Animated SVG Industrial Schematic */}
              <div className="relative h-56 rounded-xl bg-[#070B14] border border-slate-800/90 flex items-center justify-center overflow-hidden">
                <svg viewBox="0 0 420 180" className="w-full h-full">
                  <defs>
                    <linearGradient id="rotorGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#06b6d4" />
                      <stop offset="100%" stopColor="#8b5cf6" />
                    </linearGradient>
                  </defs>
                  {/* Baseplate */}
                  <rect x="60" y="138" width="300" height="14" rx="3" fill="#1e293b" stroke="#334155" />
                  {/* Stator Housing */}
                  <rect x="95" y="54" width="160" height="84" rx="8" fill="#111827" stroke="#06b6d4" strokeOpacity="0.6" strokeWidth="1.5" />
                  {/* Cooling Fins */}
                  {[115, 135, 155, 175, 195, 215, 235].map((x) => (
                    <line key={x} x1={x} y1="50" x2={x} y2="142" stroke="#1e293b" strokeWidth="4" />
                  ))}
                  {/* Animated Shaft */}
                  <rect x="255" y="86" width="85" height="20" rx="3" fill="url(#rotorGrad)" />
                  <motion.g
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 2.2, ease: "linear" }}
                    style={{ originX: "320px", originY: "96px" }}
                  >
                    <circle cx="320" cy="96" r="22" fill="none" stroke="#22d3ee" strokeWidth="2" strokeDasharray="8 6" />
                  </motion.g>
                  {/* Pressure Manifold */}
                  <rect x="155" y="26" width="38" height="28" rx="4" fill="#1e293b" stroke="#8b5cf6" strokeWidth="1.5" />
                  {/* Telemetry Pulse */}
                  <motion.polyline
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2"
                    points="20,96 55,96 65,78 75,112 85,96 105,96"
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{ repeat: Infinity, duration: 1.8 }}
                  />
                </svg>
                <div className="absolute bottom-3 right-3 text-[11px] font-mono text-cyan-300 bg-slate-950/80 px-2.5 py-1 rounded border border-cyan-500/20">
                  RUL: 468.2 hrs · Confidence 92%
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2.5 text-center">
                {[
                  { label: "Temp", val: "64.2°C", color: "text-cyan-400" },
                  { label: "Vibration", val: "2.1 mm/s", color: "text-emerald-400" },
                  { label: "Pressure", val: "8.4 bar", color: "text-purple-400" },
                  { label: "RPM", val: "1,752", color: "text-blue-400" },
                ].map((m) => (
                  <div key={m.label} className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5">
                    <div className="text-[11px] text-slate-400">{m.label}</div>
                    <div className={`text-sm font-mono font-semibold mt-0.5 ${m.color}`}>{m.val}</div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-slate-800/70">
        <div className="max-w-2xl mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">Built for Industrial Reliability Teams</h2>
          <p className="text-slate-400 mt-2">
            Every module connects to a live FastAPI + ML backend—no static mockups, no disconnected pages.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="industrial-card rounded-xl p-6 hover:border-cyan-500/40 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-cyan-400" />
                </div>
                <h3 className="text-base font-semibold text-white">{f.title}</h3>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works & AI Explanation */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-slate-800/70">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-purple-400 uppercase tracking-wider">
              <Layers className="w-4 h-4" />
              AI Predictive Architecture
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Real ML Models, Transparent Metrics</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              TwinSense AI trains an <span className="text-cyan-300 font-medium">XGBoost Classifier</span> for failure
              probability, an <span className="text-cyan-300 font-medium">Isolation Forest</span> for multivariate anomaly
              detection, and an <span className="text-cyan-300 font-medium">XGBoost + Random Forest + PyTorch LSTM</span>{" "}
              pipeline for Remaining Useful Life estimation.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Training uses unit-grouped splits on reproducible synthetic degradation trajectories (seed=42) to prevent
              temporal leakage, with all synthetic data clearly labeled across the platform.
            </p>
          </div>
          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {STEPS.map((s) => (
              <div key={s.step} className="industrial-card rounded-xl p-5">
                <div className="text-xs font-mono text-cyan-400 mb-2">STEP {s.step}</div>
                <h3 className="text-base font-semibold text-white">{s.title}</h3>
                <p className="text-sm text-slate-400 mt-1.5">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Industry Applications */}
      <section id="industries" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-slate-800/70">
        <h2 className="text-2xl font-bold text-white mb-8">Industry Applications</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { name: "Automotive & Robotics", desc: "CNC spindles, weld cells, and conveyor drives." },
            { name: "Energy & Utilities", desc: "High-pressure compressors and cooling pumps." },
            { name: "Semiconductor Fabs", desc: "Precision vacuum pumps and thermal loops." },
            { name: "Food & Pharma", desc: "Continuous packaging lines and cold-chain chillers." },
          ].map((ind) => (
            <div key={ind.name} className="industrial-card rounded-xl p-5">
              <Factory className="w-5 h-5 text-cyan-400 mb-3" />
              <div className="font-semibold text-white text-sm">{ind.name}</div>
              <div className="text-xs text-slate-400 mt-1">{ind.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span>TwinSense AI · Intelligent Digital Twin & Predictive Maintenance Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="hover:text-slate-300">Dashboard</Link>
            <Link to="/twin" className="hover:text-slate-300">3D Twin</Link>
            <Link to="/simulator" className="hover:text-slate-300">What-If Lab</Link>
            <Link to="/login" className="hover:text-slate-300">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

