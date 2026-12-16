import React, { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  User,
  Lock,
  Palette,
  Bell,
  Key,
  Sliders,
  Copy,
  RefreshCw,
  Check,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { INITIAL_API_KEYS } from '../data/mockData';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { pageTransition } from '../animations/motionVariants';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'password', label: 'Password', icon: Lock },
  { id: 'theme', label: 'Theme', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'api-keys', label: 'API Keys', icon: Key },
  { id: 'system', label: 'System Settings', icon: Sliders },
];

export default function SettingsPage() {
  const { user } = useAuth();
  const { darkMode, setDarkMode } = useTheme();
  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState({
    name: user?.name || 'Vikram Sethi',
    email: user?.email || 'ops@fleetflow.io',
    role: 'Operations Lead',
    zone: 'Metro Zone 04 — Central',
  });
  const [notifPrefs, setNotifPrefs] = useState({
    slaAlerts: true,
    riderOffline: true,
    orderCancellations: true,
    dailyDigest: false,
  });
  const [sysSettings, setSysSettings] = useState({
    autoDispatch: true,
    maxOrdersPerRider: '3',
    slaThresholdMins: '18',
  });
  const [apiKeys, setApiKeys] = useState(INITIAL_API_KEYS);
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = (key) => {
    navigator.clipboard?.writeText(key.prefix);
    setCopiedId(key.id);
    toast.success(`Copied ${key.name} to clipboard.`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const regenerateKey = (id) => {
    const randomHex = Math.random().toString(16).slice(2, 6);
    setApiKeys((prev) =>
      prev.map((k) =>
        k.id === id
          ? { ...k, prefix: `ff_live_${randomHex}••••••••••••9a2e`, lastUsed: 'Rotated just now' }
          : k
      )
    );
    toast.success('API key rotated successfully.');
  };

  return (
    <motion.div {...pageTransition} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <Card padding="p-2.5" className="lg:col-span-3 h-fit">
        <nav className="space-y-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {t.label}
              </button>
            );
          })}
        </nav>
      </Card>

      <div className="lg:col-span-9">
        {tab === 'profile' && (
          <Card className="space-y-5">
            <div>
              <h2 className="text-base font-heading font-bold text-[#0F172A] dark:text-white">
                Admin Profile
              </h2>
              <p className="text-xs text-[#64748B]">
                Manage your operations console identity and assigned dispatch zone.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">Full Name</label>
                <input
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full h-10 px-3.5 text-sm bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl text-[#0F172A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">Email Address</label>
                <input
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="w-full h-10 px-3.5 text-sm bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl text-[#0F172A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">Role</label>
                <input
                  value={profile.role}
                  disabled
                  className="w-full h-10 px-3.5 text-sm bg-slate-100 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl text-[#64748B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">Primary Zone</label>
                <input
                  value={profile.zone}
                  onChange={(e) => setProfile({ ...profile, zone: e.target.value })}
                  className="w-full h-10 px-3.5 text-sm bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl text-[#0F172A] dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button onClick={() => toast.success('Profile changes saved.')}>
                Save Profile
              </Button>
            </div>
          </Card>
        )}

        {tab === 'password' && (
          <Card className="space-y-5">
            <div>
              <h2 className="text-base font-heading font-bold text-[#0F172A] dark:text-white">
                Password &amp; Security
              </h2>
              <p className="text-xs text-[#64748B]">
                Update your console password. Two-factor authentication is enforced for Admin accounts.
              </p>
            </div>
            <div className="space-y-4 max-w-md">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">Current Password</label>
                <input
                  type="password"
                  defaultValue="••••••••••••"
                  className="w-full h-10 px-3.5 text-sm bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">New Password</label>
                <input
                  type="password"
                  placeholder="Minimum 12 characters"
                  className="w-full h-10 px-3.5 text-sm bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">Confirm New Password</label>
                <input
                  type="password"
                  placeholder="Re-enter new password"
                  className="w-full h-10 px-3.5 text-sm bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl"
                />
              </div>
              <Button onClick={() => toast.success('Password updated successfully.')}>
                Update Password
              </Button>
            </div>
          </Card>
        )}

        {tab === 'theme' && (
          <Card className="space-y-5">
            <div>
              <h2 className="text-base font-heading font-bold text-[#0F172A] dark:text-white">
                Appearance &amp; Theme
              </h2>
              <p className="text-xs text-[#64748B]">
                Switch between crisp Light operations mode and low-glare Dark mode.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDarkMode(false)}
                className={`p-5 rounded-2xl border text-left transition-all ${
                  !darkMode
                    ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20 bg-blue-50/40 dark:bg-blue-950/20'
                    : 'border-[#E2E8F0] dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <Sun className="w-5 h-5 text-amber-500" />
                  {!darkMode && <StatusBadge status="Active" />}
                </div>
                <p className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">Light Mode</p>
                <p className="text-xs text-[#64748B] mt-1">
                  High-contrast enterprise surface (#F8FAFC &amp; #FFFFFF)
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDarkMode(true)}
                className={`p-5 rounded-2xl border text-left transition-all ${
                  darkMode
                    ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20 bg-blue-950/20'
                    : 'border-[#E2E8F0] dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <Moon className="w-5 h-5 text-blue-400" />
                  {darkMode && <StatusBadge status="Active" />}
                </div>
                <p className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">Dark Mode</p>
                <p className="text-xs text-[#64748B] mt-1">
                  Low-glare night dispatch console (#0F172A)
                </p>
              </button>
            </div>
          </Card>
        )}

        {tab === 'notifications' && (
          <Card className="space-y-5">
            <div>
              <h2 className="text-base font-heading font-bold text-[#0F172A] dark:text-white">
                Notification Settings
              </h2>
              <p className="text-xs text-[#64748B]">
                Configure real-time dispatch alerts and operational digests.
              </p>
            </div>
            <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {[
                { key: 'slaAlerts', title: 'SLA Breach Warnings', desc: 'Alert when an order exceeds 15 mins without pickup' },
                { key: 'riderOffline', title: 'Rider Offline Alerts', desc: 'Notify when an assigned rider loses telemetry' },
                { key: 'orderCancellations', title: 'Order Cancellations', desc: 'Immediate push alert on store or customer cancellation' },
                { key: 'dailyDigest', title: 'Daily Executive Summary', desc: 'Send end-of-day KPI report at 11:00 PM' },
              ].map((item) => (
                <div key={item.key} className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A] dark:text-white">{item.title}</p>
                    <p className="text-xs text-[#64748B]">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifPrefs[item.key]}
                    onClick={() => setNotifPrefs((p) => ({ ...p, [item.key]: !p[item.key] }))}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                      notifPrefs[item.key] ? 'bg-[#2563EB]' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        notifPrefs[item.key] ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === 'api-keys' && (
          <Card className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-heading font-bold text-[#0F172A] dark:text-white">
                  API Keys &amp; Webhooks
                </h2>
                <p className="text-xs text-[#64748B]">
                  Authenticate store POS integrations and rider telemetry streams.
                </p>
              </div>
              <Button size="sm" onClick={() => toast.success('New API key provisioned.')}>
                Generate Key
              </Button>
            </div>
            <div className="space-y-3">
              {apiKeys.map((k) => (
                <div
                  key={k.id}
                  className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-white">{k.name}</p>
                      <StatusBadge status={k.status} />
                    </div>
                    <p className="font-mono-num text-xs text-[#64748B] mt-1">{k.prefix}</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Created {k.created} • Last used {k.lastUsed}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="xs" onClick={() => handleCopy(k)}>
                      {copiedId === k.id ? (
                        <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Copy
                    </Button>
                    <Button variant="ghost" size="xs" onClick={() => regenerateKey(k.id)}>
                      <RefreshCw className="w-3.5 h-3.5" />
                      Rotate
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === 'system' && (
          <Card className="space-y-5">
            <div>
              <h2 className="text-base font-heading font-bold text-[#0F172A] dark:text-white">
                System Settings
              </h2>
              <p className="text-xs text-[#64748B]">
                Configure automated dispatch engine rules and fleet capacity limits.
              </p>
            </div>
            <div className="space-y-4 max-w-lg">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
                <div>
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-white">Auto-Dispatch Engine</p>
                  <p className="text-[11px] text-[#64748B]">
                    Automatically match accepted orders to nearest available rider
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sysSettings.autoDispatch}
                  onClick={() => setSysSettings((s) => ({ ...s, autoDispatch: !s.autoDispatch }))}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                    sysSettings.autoDispatch ? 'bg-[#2563EB]' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      sysSettings.autoDispatch ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1.5">
                    Max Concurrent Orders / Rider
                  </label>
                  <input
                    type="number"
                    value={sysSettings.maxOrdersPerRider}
                    onChange={(e) =>
                      setSysSettings({ ...sysSettings, maxOrdersPerRider: e.target.value })
                    }
                    className="w-full h-10 px-3.5 text-sm font-mono-num bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1.5">
                    SLA Target (Minutes)
                  </label>
                  <input
                    type="number"
                    value={sysSettings.slaThresholdMins}
                    onChange={(e) =>
                      setSysSettings({ ...sysSettings, slaThresholdMins: e.target.value })
                    }
                    className="w-full h-10 px-3.5 text-sm font-mono-num bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>

              <Button onClick={() => toast.success('System dispatch settings updated.')}>
                Save System Configuration
              </Button>
            </div>
          </Card>
        )}
      </div>
    </motion.div>
  );
}
