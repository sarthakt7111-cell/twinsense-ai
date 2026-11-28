import React, { useEffect, useState } from "react";
import { Cpu, AlertTriangle, CheckCircle2, Clock, RefreshCw, Info } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../lib/api";

export default function PredictivePage() {
  const [machines, setMachines] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [diagnosisData, setDiagnosisData] = useState(null);
  const [metricsData, setMetricsData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest("/api/machines").then((res) => {
      const list = res.machines || [];
      setMachines(list);
      if (list.length > 0) setSelectedId(list[0].id);
    });
    apiRequest("/api/predict/metrics").then(setMetricsData).catch(() => {});
  }, []);

  const runDiagnosis = async (mId = selectedId) => {
    if (!mId) return;
    setLoading(true);
    try {
      const res = await apiRequest(`/api/predict/diagnose/${mId}`, { method: "POST" });
      setDiagnosisData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedId) runDiagnosis(selectedId);
  }, [selectedId]);

  const diag = diagnosisData?.diagnosis;
  const fp = diag?.failure_prediction;
  const rul = diag?.rul_prediction;
  const anom = diag?.anomaly_detection;
  const recs = diag?.recommendations;

  const importanceChart = (fp?.influential_parameters || []).map((p) => ({
    parameter: p.parameter,
    weight: Math.round(p.importance * 100),
  }));

  return (
    <Layout
      title="AI Predictive Maintenance"
      subtitle="XGBoost failure risk, Isolation Forest anomaly detection & RUL forecasting"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
          >
            {machines.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <button
            onClick={() => runDiagnosis()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Re-Analyze
          </button>
        </div>
      }
    >
      <div className="mb-5 p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/25 flex items-start gap-3 text-xs text-purple-200">
        <Info className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
        <span>
          <strong>Synthetic Training Disclosure:</strong> All predictive outputs below are computed by real trained
          Scikit-learn, XGBoost, and PyTorch LSTM models trained on reproducible synthetic degradation data (seed=42).
        </span>
      </div>

      {diag && (
        <div className="space-y-6">
          {/* Top KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="industrial-card rounded-xl p-4">
              <div className="text-xs text-slate-400">Failure Probability</div>
              <div className="text-2xl font-bold font-mono text-amber-300 mt-1">{fp.failure_probability_pct}%</div>
              <div className="mt-2"><StatusBadge status={fp.risk_classification} /></div>
            </div>
            <div className="industrial-card rounded-xl p-4">
              <div className="text-xs text-slate-400">Estimated RUL</div>
              <div className="text-2xl font-bold font-mono text-cyan-300 mt-1">{rul.rul_hours}h</div>
              <div className="text-[11px] text-slate-500 mt-1">~{rul.rul_days} days remaining</div>
            </div>
            <div className="industrial-card rounded-xl p-4">
              <div className="text-xs text-slate-400">Predicted Failure Window</div>
              <div className="text-lg font-bold font-mono text-white mt-2">{rul.predicted_failure_window}</div>
              <div className="text-[11px] text-slate-500 mt-1">Ensemble uncertainty band</div>
            </div>
            <div className="industrial-card rounded-xl p-4">
              <div className="text-xs text-slate-400">Model Confidence</div>
              <div className="text-2xl font-bold font-mono text-emerald-300 mt-1">
                {Math.round(fp.confidence_score * 100)}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">XGBoost margin score</div>
            </div>
            <div className="industrial-card rounded-xl p-4">
              <div className="text-xs text-slate-400">Isolation Forest Anomaly</div>
              <div className="mt-2">
                {anom.is_anomaly ? (
                  <span className="inline-flex items-center gap-1 text-rose-400 font-semibold text-sm">
                    <AlertTriangle className="w-4 h-4" /> Anomaly ({Math.round(anom.anomaly_score * 100)}%)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4" /> Normal Pattern
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Primary: {anom.primary_sensor}</div>
            </div>
          </div>

          {/* Feature Importance + Recommendations */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 industrial-card rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-1">Most Influential Sensor Parameters</h3>
              <p className="text-xs text-slate-400 mb-4">Weighted feature attribution (%) driving failure risk</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={importanceChart} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                    <YAxis type="category" dataKey="parameter" stroke="#cbd5e1" fontSize={11} width={110} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }} />
                    <Bar dataKey="weight" fill="#06b6d4" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 industrial-card rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  Recommended Maintenance Actions
                </h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  Urgency: {recs.urgency}
                </span>
              </div>
              <ul className="space-y-2.5">
                {recs.recommended_actions.map((act, idx) => (
                  <li key={idx} className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-200 leading-relaxed">
                    {act}
                  </li>
                ))}
              </ul>
              <div className="pt-2 border-t border-slate-800 grid grid-cols-3 gap-2 text-xs font-mono">
                <div className="p-2 rounded bg-slate-900/60">
                  <div className="text-[10px] text-slate-500">XGBoost RUL</div>
                  <div className="text-cyan-300">{rul.xgb_rul_hours}h</div>
                </div>
                <div className="p-2 rounded bg-slate-900/60">
                  <div className="text-[10px] text-slate-500">RandomForest RUL</div>
                  <div className="text-purple-300">{rul.rf_rul_hours}h</div>
                </div>
                <div className="p-2 rounded bg-slate-900/60">
                  <div className="text-[10px] text-slate-500">PyTorch LSTM</div>
                  <div className="text-emerald-300">{rul.pytorch_lstm_rul_hours}h</div>
                </div>
              </div>
            </div>
          </div>

          {/* Model Evaluation Metrics */}
          {metricsData?.metrics && (
            <div className="industrial-card rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-3">Holdout Test-Set Evaluation Metrics (Leak-Free Unit Split)</h3>
              <div className="grid md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
                  <div className="font-semibold text-cyan-300">Failure Classifier (XGBoost)</div>
                  <div>Precision: <span className="font-mono text-white">{metricsData.metrics.failure_prediction.precision}</span></div>
                  <div>Recall: <span className="font-mono text-white">{metricsData.metrics.failure_prediction.recall}</span></div>
                  <div>F1-Score: <span className="font-mono text-white">{metricsData.metrics.failure_prediction.f1_score}</span></div>
                  <div>ROC-AUC: <span className="font-mono text-white">{metricsData.metrics.failure_prediction.roc_auc}</span></div>
                </div>
                <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
                  <div className="font-semibold text-purple-300">Anomaly Detector (Isolation Forest)</div>
                  <div>Precision: <span className="font-mono text-white">{metricsData.metrics.anomaly_detection.precision}</span></div>
                  <div>Recall: <span className="font-mono text-white">{metricsData.metrics.anomaly_detection.recall}</span></div>
                  <div>F1-Score: <span className="font-mono text-white">{metricsData.metrics.anomaly_detection.f1_score}</span></div>
                </div>
                <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
                  <div className="font-semibold text-emerald-300">RUL Regressor (Ensemble)</div>
                  <div>MAE: <span className="font-mono text-white">{metricsData.metrics.rul_prediction.mae_hours} hrs</span></div>
                  <div>RMSE: <span className="font-mono text-white">{metricsData.metrics.rul_prediction.rmse_hours} hrs</span></div>
                  <div>R² Score: <span className="font-mono text-white">{metricsData.metrics.rul_prediction.r2_score}</span></div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}

