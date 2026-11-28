import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Cpu, Lock, Mail, User, Building2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AuthPage({ mode = "login" }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("Apex Industrial Robotics");
  const [email, setEmail] = useState(isRegister ? "" : "demo@twinsense.ai");
  const [password, setPassword] = useState(isRegister ? "" : "TwinSense2026!");
  const [plan, setPlan] = useState("Professional");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ full_name: fullName, email, password, organization_name: orgName, plan });
      } else {
        await login(email, password);
      }
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D18] grid-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md industrial-card-glow rounded-2xl p-7 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 justify-center">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-cyan-400" />
            </div>
            <span className="text-xl font-bold text-white">TwinSense</span>
            <span className="text-xs font-mono text-cyan-400">AI</span>
          </Link>
          <h1 className="text-xl font-semibold text-white">
            {isRegister ? "Create Workspace Account" : "Sign In to TwinSense AI"}
          </h1>
          <p className="text-xs text-slate-400">
            {isRegister
              ? "Provision your organization's digital twin workspace"
              : "Demo credentials are pre-filled for instant access"}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Elena Vance"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Organization</label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Work Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          {isRegister && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Subscription Plan</label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="Starter">Starter (Up to 5 machines)</option>
                <option value="Professional">Professional (Up to 25 machines)</option>
                <option value="Enterprise">Enterprise (Up to 500 machines)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-semibold text-sm transition-colors"
          >
            {submitting ? "Authenticating..." : isRegister ? "Create Workspace" : "Sign In"}
          </button>
        </form>

        <div className="text-center text-xs text-slate-400">
          {isRegister ? (
            <>
              Already have an account?{" "}
              <Link to="/login" className="text-cyan-400 hover:underline">Sign In</Link>
            </>
          ) : (
            <>
              Need a workspace?{" "}
              <Link to="/register" className="text-cyan-400 hover:underline">Register Organization</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

