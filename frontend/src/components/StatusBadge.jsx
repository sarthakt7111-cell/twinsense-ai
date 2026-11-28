import React from "react";

const STYLES = {
  healthy: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  normal: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  low: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  warning: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  moderate: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  high: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  critical: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  active: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  acknowledged: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  resolved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  scheduled: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
  in_progress: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  completed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
};

export default function StatusBadge({ status, label }) {
  const key = (status || "normal").toLowerCase();
  const cls = STYLES[key] || "bg-slate-700/40 text-slate-300 border-slate-600";
  const text = label || (status ? status.replace("_", " ") : "Unknown");

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${cls}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          key === "critical" || key === "active"
            ? "bg-rose-400 animate-pulse"
            : key === "warning" || key === "moderate" || key === "acknowledged"
            ? "bg-amber-400"
            : "bg-emerald-400"
        }`}
      />
      {text}
    </span>
  );
}

