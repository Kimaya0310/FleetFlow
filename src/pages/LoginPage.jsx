import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Navigation,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Shield,
  Truck,
  Package,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../constants/routes';
import { USER_ROLES } from '../constants/status';
import { Button } from '../components/ui/Button';
import { pageTransition } from '../animations/motionVariants';

export default function LoginPage() {
  const { login, authLoading } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState(USER_ROLES.ADMIN);
  const [email, setEmail] = useState('ops@fleetflow.io');
  const [password, setPassword] = useState('••••••••••••');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    setEmail(nextRole === USER_ROLES.ADMIN ? 'ops@fleetflow.io' : 'arjun.rider@fleetflow.io');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await login(email, password, role);
    navigate(role === USER_ROLES.ADMIN ? ROUTES.DASHBOARD : ROUTES.RIDER_DASHBOARD);
  };

  return (
    <motion.div
      {...pageTransition}
      className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F8FAFC] dark:bg-slate-950"
    >
      {/* LEFT: Split Screen City Map & Delivery Operations Illustration */}
      <div className="relative lg:w-[56%] min-h-[340px] lg:min-h-screen bg-[#0F172A] overflow-hidden flex flex-col justify-between p-8 lg:p-12 text-white">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-[#06B6D4]/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#2563EB] flex items-center justify-center shadow-lg shadow-blue-600/30">
            <Navigation className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-heading font-bold text-xl tracking-tight">FleetFlow</span>
            <span className="ml-2 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-white/10 border border-white/15 rounded-full text-cyan-300">
              Enterprise v2.4
            </span>
          </div>
        </div>

        <div className="relative z-10 my-8 flex-1 flex items-center justify-center">
          <div className="w-full max-w-xl rounded-[20px] bg-slate-900/75 border border-slate-800/90 backdrop-blur-md p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
                Live Dispatch Grid — Metro Zone 04
              </div>
              <span className="text-[11px] font-mono text-slate-400">99.4% SLA</span>
            </div>

            <svg viewBox="0 0 540 300" className="w-full h-auto rounded-xl bg-slate-950/80 border border-slate-800/80">
              <defs>
                <pattern id="loginGrid" width="36" height="36" patternUnits="userSpaceOnUse">
                  <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="540" height="300" fill="url(#loginGrid)" />

              <path d="M 0 110 Q 200 130 540 90" fill="none" stroke="rgba(51,65,85,0.65)" strokeWidth="10" />
              <path d="M 0 215 Q 270 190 540 230" fill="none" stroke="rgba(51,65,85,0.65)" strokeWidth="10" />
              <path d="M 165 0 Q 180 150 150 300" fill="none" stroke="rgba(51,65,85,0.65)" strokeWidth="9" />
              <path d="M 375 0 Q 360 150 395 300" fill="none" stroke="rgba(51,65,85,0.65)" strokeWidth="9" />

              <path
                d="M 110 210 L 165 160 L 265 118 L 375 95"
                fill="none"
                stroke="#2563EB"
                strokeWidth="3"
                strokeDasharray="6 6"
                className="animate-route-dash"
              />
              <path
                d="M 165 112 L 265 198 L 430 220"
                fill="none"
                stroke="#06B6D4"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                className="animate-route-dash"
              />

              <g transform="translate(110, 210)">
                <rect x="-14" y="-14" width="28" height="28" rx="8" fill="#7C3AED" stroke="#0F172A" strokeWidth="2" />
                <text y="4" textAnchor="middle" className="fill-white text-[10px] font-bold">S</text>
              </g>

              <g transform="translate(375, 95)">
                <circle r="14" fill="#22C55E" fillOpacity="0.2" className="animate-pulseRing" />
                <circle r="8" fill="#22C55E" stroke="#0F172A" strokeWidth="2" />
              </g>
              <g transform="translate(430, 220)">
                <circle r="14" fill="#06B6D4" fillOpacity="0.2" className="animate-pulseRing" />
                <circle r="8" fill="#06B6D4" stroke="#0F172A" strokeWidth="2" />
              </g>

              <g transform="translate(265, 118)" className="animate-markerBounce">
                <circle r="15" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.5" />
                <text y="3.5" textAnchor="middle" className="fill-white text-[9px] font-bold">R1</text>
                <g transform="translate(0, -24)">
                  <rect x="-42" y="-10" width="84" height="18" rx="6" fill="#1E293B" stroke="#334155" />
                  <text y="2.5" textAnchor="middle" className="fill-slate-100 text-[9px] font-mono">
                    ETA 4 min
                  </text>
                </g>
              </g>

              <g transform="translate(265, 198)">
                <circle r="13" fill="#0F172A" stroke="#06B6D4" strokeWidth="2.5" />
                <text y="3.5" textAnchor="middle" className="fill-white text-[9px] font-bold">R2</text>
              </g>
            </svg>

            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Truck className="w-3.5 h-3.5 text-[#06B6D4]" /> Active Fleet
                </div>
                <p className="font-mono-num text-base font-semibold mt-1">142 Riders</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Package className="w-3.5 h-3.5 text-[#22C55E]" /> Avg. SLA
                </div>
                <p className="font-mono-num text-base font-semibold mt-1">14.2 mins</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-[#7C3AED]" /> Coverage
                </div>
                <p className="font-mono-num text-base font-semibold mt-1">18 Zones</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400">
          <span>Real-time hyperlocal dispatch &amp; telemetry</span>
          <span className="font-mono">SOC2 Type II Certified</span>
        </div>
      </div>

      {/* RIGHT: Glassmorphism Login Card */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-12 relative">
        <div className="hidden lg:flex justify-end">
          <span className="text-xs text-[#64748B]">
            Internal Operations Portal • Authorized Personnel Only
          </span>
        </div>

        <div className="w-full max-w-md mx-auto my-auto">
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-[#E2E8F0] dark:border-slate-800 rounded-[20px] shadow-glass p-7 sm:p-9">
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-sm">
                <Navigation className="w-4 h-4" />
              </div>
              <span className="font-heading font-bold text-lg text-[#0F172A] dark:text-white">
                FleetFlow
              </span>
            </div>

            <h1 className="text-2xl font-heading font-bold text-[#0F172A] dark:text-white tracking-tight">
              Smart Delivery Operations
            </h1>
            <p className="text-sm text-[#64748B] mt-1.5">
              Sign in to manage live fleet dispatch, orders, and analytics.
            </p>

            <div className="grid grid-cols-2 gap-2 p-1 mt-6 rounded-xl bg-slate-100 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
              <button
                type="button"
                onClick={() => handleRoleChange(USER_ROLES.ADMIN)}
                className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                  role === USER_ROLES.ADMIN
                    ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-[#2563EB]" />
                Admin Console
              </button>
              <button
                type="button"
                onClick={() => handleRoleChange(USER_ROLES.RIDER)}
                className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                  role === USER_ROLES.RIDER
                    ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <Truck className="w-3.5 h-3.5 text-[#22C55E]" />
                Rider App
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-6">
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ops@fleetflow.io"
                    className="w-full h-11 pl-10 pr-4 text-sm bg-white dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 rounded-xl text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 pl-10 pr-10 text-sm bg-white dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 rounded-xl text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-all"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs text-[#64748B] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  Remember Me
                </label>
                <button
                  type="button"
                  onClick={() => toast.success('Password reset link sent to your work email.')}
                  className="text-xs font-medium text-[#2563EB] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <Button type="submit" size="lg" disabled={authLoading} className="w-full mt-2">
                <span>
                  {authLoading
                    ? 'Authenticating...'
                    : `Sign In to ${role === USER_ROLES.ADMIN ? 'Operations Console' : 'Rider Dashboard'}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </div>

        <footer className="text-center text-xs text-[#64748B] pt-6">
          © FleetFlow. All rights reserved.
        </footer>
      </div>
    </motion.div>
  );
}
