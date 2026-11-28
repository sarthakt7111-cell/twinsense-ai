import React, { useEffect, useState } from "react";
import { Check, CreditCard, ShieldCheck, User } from "lucide-react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

export default function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const [plans, setPlans] = useState([]);
  const [machineCount, setMachineCount] = useState(0);
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [orgName, setOrgName] = useState(user?.organization_name || "");
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setOrgName(user.organization_name);
    }
    apiRequest("/api/auth/plans").then((r) => setPlans(r.plans || []));
    apiRequest("/api/machines").then((r) => setMachineCount(r.total || 0));
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    await updateProfile({ full_name: fullName, organization_name: orgName });
    setSavedMsg("Profile & workspace updated.");
    setTimeout(() => setSavedMsg(""), 3000);
  };

  const handleSelectPlan = async (planName) => {
    await updateProfile({ plan: planName });
    setSavedMsg(`Switched workspace to ${planName} plan.`);
    setTimeout(() => setSavedMsg(""), 3000);
  };

  const limit = user?.machine_limit || 25;
  const usagePct = Math.min(100, Math.round((machineCount / limit) * 100));

  return (
    <Layout
      title="Workspace Settings & Subscription"
      subtitle="Organization profile, machine quota usage, and SaaS plan tiers"
    >
      {savedMsg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300">
          {savedMsg}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 mb-8">
        <form onSubmit={handleSaveProfile} className="lg:col-span-6 industrial-card rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <User className="w-4 h-4 text-cyan-400" /> User & Organization Profile
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Full Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Organization / Workspace</label>
              <input
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Email</label>
              <input
                disabled
                value={user?.email || "demo@twinsense.ai"}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-500"
              />
            </div>
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs">
            Save Changes
          </button>
        </form>

        <div className="lg:col-span-6 industrial-card rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" /> Usage Analytics & Quota
          </h2>
          <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">Registered Digital Twins</span>
              <span className="font-mono text-cyan-300">
                {machineCount} / {limit} machines
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-cyan-400 transition-all" style={{ width: `${usagePct}%` }} />
            </div>
            <p className="text-[11px] text-slate-500">
              Current Plan: <span className="text-slate-200 font-medium">{user?.plan || "Professional"}</span>. No payment
              gateway is connected in this preview environment.
            </p>
          </div>
        </div>
      </div>

      {/* Subscription Plans */}
      <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
        <CreditCard className="w-4 h-4 text-cyan-400" /> Conceptual Subscription Plans
      </h2>
      <div className="grid md:grid-cols-3 gap-5">
        {plans.map((p) => {
          const isCurrent = (user?.plan || "Professional") === p.name;
          return (
            <div
              key={p.name}
              className={`rounded-2xl p-6 flex flex-col justify-between ${
                p.recommended ? "industrial-card-glow" : "industrial-card"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">{p.name}</h3>
                  {p.recommended && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      RECOMMENDED
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold font-mono text-white">${p.price_monthly}</span>
                  <span className="text-xs text-slate-400">/month</span>
                </div>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-300">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => handleSelectPlan(p.name)}
                disabled={isCurrent}
                className={`mt-6 w-full py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  isCurrent
                    ? "bg-slate-800 text-slate-400 cursor-default"
                    : "bg-cyan-500 hover:bg-cyan-400 text-slate-950"
                }`}
              >
                {isCurrent ? "Current Plan" : `Switch to ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </Layout>
  );
}

