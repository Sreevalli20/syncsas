import { Mail, User, CalendarDays } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { PageHeader } from '../components/ui.jsx';

export default function ProfilePage() {
  const { user } = useAuth();
  return (
    <div className="max-w-xl">
      <PageHeader title="Profile" subtitle="Your account information" />
      <div className="card p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 text-2xl font-bold text-white">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold">{user?.name}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
          </div>
        </div>
        <div className="mt-6 space-y-3 border-t border-slate-100 pt-6 dark:border-slate-800">
          <div className="flex items-center gap-3 text-sm">
            <User className="h-4 w-4 text-slate-400" />
            <span className="w-24 text-slate-500">Name</span>
            <span className="font-medium">{user?.name}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Mail className="h-4 w-4 text-slate-400" />
            <span className="w-24 text-slate-500">Email</span>
            <span className="font-medium">{user?.email}</span>
          </div>
          {user?.createdAt && (
            <div className="flex items-center gap-3 text-sm">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              <span className="w-24 text-slate-500">Member since</span>
              <span className="font-medium">{new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
