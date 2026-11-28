import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Edit3, Plus, Server, Trash2, X } from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { apiRequest } from "../lib/api";

const CATEGORIES = [
  "Industrial Motor",
  "Centrifugal Pump",
  "Industrial Compressor",
  "CNC Machine",
  "Conveyor System",
];

export default function MachinesPage() {
  const [machines, setMachines] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    machine_type: "Industrial Motor",
    location: "Plant A · Bay 2",
    serial_number: "TS-NEW-101",
    operating_hours: 1200,
    load: 68,
    description: "",
  });

  const loadMachines = async () => {
    const res = await apiRequest("/api/machines");
    setMachines(res.machines || []);
  };

  useEffect(() => {
    loadMachines();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setError("");
    setForm({
      name: "",
      machine_type: "Industrial Motor",
      location: "Plant A · Bay 2",
      serial_number: `TS-${Math.floor(1000 + Math.random() * 9000)}`,
      operating_hours: 1000,
      load: 65,
      description: "",
    });
    setModalOpen(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setError("");
    setForm({
      name: m.name,
      machine_type: m.machine_type,
      location: m.location,
      serial_number: m.serial_number,
      operating_hours: m.operating_hours,
      load: m.load,
      description: m.description || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editing) {
        await apiRequest(`/api/machines/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
      } else {
        await apiRequest("/api/machines", {
          method: "POST",
          body: JSON.stringify(form),
        });
      }
      setModalOpen(false);
      await loadMachines();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    await apiRequest(`/api/machines/${id}`, { method: "DELETE" });
    await loadMachines();
  };

  return (
    <Layout
      title="Machine Asset Registry"
      subtitle="Manage industrial equipment, locations, and digital twin provisioning"
      actions={
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs"
        >
          <Plus className="w-4 h-4" /> Add Machine
        </button>
      }
    >
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {machines.map((m) => (
          <div key={m.id} className="industrial-card rounded-xl p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center">
                    <Server className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{m.name}</h3>
                    <div className="text-xs text-slate-400">{m.machine_type}</div>
                  </div>
                </div>
                <StatusBadge status={m.status} />
              </div>

              <p className="text-xs text-slate-400 mt-3 line-clamp-2">{m.description || "Industrial monitored asset."}</p>

              <div className="grid grid-cols-3 gap-2 mt-4 text-xs font-mono">
                <div className="p-2 rounded bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] text-slate-500">HEALTH</div>
                  <div className="text-cyan-300">{m.health_score}%</div>
                </div>
                <div className="p-2 rounded bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] text-slate-500">RUL</div>
                  <div className="text-emerald-300">{m.rul_hours}h</div>
                </div>
                <div className="p-2 rounded bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] text-slate-500">HOURS</div>
                  <div className="text-slate-200">{Math.round(m.operating_hours)}h</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 mt-3">
                Location: <span className="text-slate-300">{m.location}</span> · SN: {m.serial_number}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <Link to={`/twin/${m.id}`} className="text-xs font-medium text-cyan-400 hover:underline">
                Open 3D Twin →
              </Link>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => openEdit(m)}
                  className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300"
                  title="Edit machine"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(m.id)}
                  className="p-1.5 rounded bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400"
                  title="Delete machine"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg industrial-card-glow rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                {editing ? "Edit Machine" : "Register New Machine"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && (
              <div className="p-2.5 rounded bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">Machine Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Hydraulic Press HP-400"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Category</label>
                  <select
                    value={form.machine_type}
                    onChange={(e) => setForm({ ...form, machine_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Location</label>
                  <input
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Serial #</label>
                  <input
                    value={form.serial_number}
                    onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Operating Hrs</label>
                  <input
                    type="number"
                    value={form.operating_hours}
                    onChange={(e) => setForm({ ...form, operating_hours: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Load (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.load}
                    onChange={(e) => setForm({ ...form, load: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold">
                  {editing ? "Save Changes" : "Create Machine"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}

