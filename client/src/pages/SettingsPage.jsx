import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Moon, Sun, LogOut, Database, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/ui.jsx';

export default function SettingsPage() {
  const { dark, toggle } = useTheme();
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Settings" subtitle="Manage your application preferences" />

      <div className="card p-6">
        <h3 className="mb-4 text-sm font-semibold">Appearance</h3>
        <button onClick={toggle} className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
          <div className="flex items-center gap-3">
            {dark ? <Moon className="h-5 w-5 text-brand-500" /> : <Sun className="h-5 w-5 text-amber-500" />}
            <div className="text-left">
              <p className="text-sm font-medium">Dark mode</p>
              <p className="text-xs text-slate-400">{dark ? 'Enabled' : 'Disabled'}</p>
            </div>
          </div>
          <div className={`relative h-6 w-11 rounded-full transition-colors ${dark ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-700'}`}>
            <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${dark ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
          </div>
        </button>
      </div>

      <div className="card p-6">
        <h3 className="mb-4 text-sm font-semibold">Account</h3>
        <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-700">
          <div>
            <p className="text-sm font-medium">Signed in as</p>
            <p className="text-xs text-slate-400">{user?.email}</p>
          </div>
          {!confirmLogout ? (
            <button onClick={() => setConfirmLogout(true)} className="btn-danger !py-1.5 text-xs"><LogOut className="h-3.5 w-3.5" /> Logout</button>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => setConfirmLogout(false)} className="btn-secondary !py-1.5 text-xs">Cancel</button>
              <button onClick={() => { logout(); navigate('/login'); toast.success('Logged out'); }} className="btn-danger !py-1.5 text-xs">Confirm</button>
            </div>
          )}
        </div>
      </div>

      <div className="card p-6">
        <h3 className="mb-3 text-sm font-semibold">About SyncFlow</h3>
        <div className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <p className="flex items-center gap-2"><Info className="h-4 w-4" /> Version 1.0.0 — AI-Powered Task & Productivity Management</p>
          <p className="flex items-center gap-2"><Database className="h-4 w-4" /> Storage: auto-detected (MongoDB when configured, otherwise persistent local JSON store)</p>
          <p className="text-xs">The AI assistant uses a local rule-based mock service — no external AI API key required.</p>
        </div>
      </div>
    </div>
  );
}
