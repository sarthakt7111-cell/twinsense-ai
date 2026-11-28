import React, { useEffect, useState } from "react";
import { Calendar, DollarSign, Plus, Wrench, X } from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../lib/api";

export default function MaintenancePage() {
  const [records, setRecords] = useState([]);
  const [totalCost, setTotalCost] = useState(0);
  const [machines, setMachines] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    machine_id: "",
    title: "",
    maintenance_type: "Predictive",
    scheduled_date: new Date().toISOString().slice(0, 10),
    technician: "Alex Rivera",
    estimated_cost: 500,
    notes: "",
  });

  const loadData = async () => {
    const [mnt, mch] = await Promise.all([apiRequest("/api/maintenance"), apiRequest("/api/machines")]);
    setRecords(mnt.records || []);
    setTotalCost(mnt.total_cost || 0);
    const mList = mch.machines || [];
    setMachines(mList);
    if (mList.length > 0 && !form.machine_id) {
      setForm((f) => ({ ...f, machine_id: mList[0].id }));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await apiRequest("/api/maintenance", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setModalOpen(false);
    await loadData();
  };

  const updateStatus = async (id, status) => {
    await apiRequest(`/api/maintenance/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
    await loadData();
  };

  return (
    <Layout
      title="Maintenance Management"
      subtitle="Preventive calendar, predictive work orders, service history & cost tracking"
      actions={
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs"
        >
          <Plus className="w-4 h-4" /> Schedule Maintenance
        </button>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="industrial-card rounded-xl p-4">
          <div className="text-xs text-slate-400">Total Work Orders</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">{records.length}</div>
        </div>
        <div className="industrial-card rounded-xl p-4">
          <div className="text-xs text-slate-400">Scheduled / Active</div>
          <div className="text-2xl font-bold font-mono text-cyan-300 mt-1">
            {records.filter((r) => r.status !== "completed").length}
          </div>
        </div>
        <div className="industrial-card rounded-xl p-4">
          <div className="text-xs text-slate-400">Completed</div>
          <div className="text-2xl font-bold font-mono text-emerald-300 mt-1">
            {records.filter((r) => r.status === "completed").length}
          </div>
        </div>
        <div className="industrial-card rounded-xl p-4">
          <div className="text-xs text-slate-400 flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5 text-amber-400" /> Tracked Cost
          </div>
          <div className="text-2xl font-bold font-mono text-amber-300 mt-1">${totalCost.toLocaleString()}</div>
        </div>
      </div>

      <div className="industrial-card rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-cyan-400" />
            Maintenance Schedule & Service Logs
          </h2>
        </div>
        <div className="divide-y divide-slate-800/80">
          {records.map((r) => (
            <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-900/40">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Wrench className="w-4 h-4 text-cyan-400" />
                  <span className="font-medium text-sm text-white">{r.title}</span>
                  <StatusBadge status={r.status} />
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {r.maintenance_type}
                  </span>
                </div>
                <div className="text-xs text-slate-400">
                  {r.machine_name} · Scheduled: <span className="font-mono text-slate-200">{r.scheduled_date}</span> · Tech:{" "}
                  {r.technician} · Est. Cost: <span className="font-mono text-amber-300">${r.estimated_cost}</span>
                </div>
                {r.notes && <p className="text-xs text-slate-500">{r.notes}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {r.status === "scheduled" && (
                  <button
                    onClick={() => updateStatus(r.id, "in_progress")}
                    className="px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs"
                  >
                    Start
                  </button>
                )}
                {r.status !== "completed" && (
                  <button
                    onClick={() => updateStatus(r.id, "completed")}
                    className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md industrial-card-glow rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Schedule Maintenance Work Order</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">Machine</label>
                <select
                  value={form.machine_id}
                  onChange={(e) => setForm({ ...form, machine_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                >
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Work Order Title</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Bearing Lubrication & Alignment"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Type</label>
                  <select
                    value={form.maintenance_type}
                    onChange={(e) => setForm({ ...form, maintenance_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="Predictive">Predictive</option>
                    <option value="Preventive">Preventive</option>
                    <option value="Corrective">Corrective</option>
                    <option value="Inspection">Inspection</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Scheduled Date</label>
                  <input
                    type="date"
                    value={form.scheduled_date}
                    onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Technician</label>
                  <input
                    value={form.technician}
                    onChange={(e) => setForm({ ...form, technician: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Estimated Cost ($)</label>
                  <input
                    type="number"
                    value={form.estimated_cost}
                    onChange={(e) => setForm({ ...form, estimated_cost: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold">
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}

