import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import {
  CheckCircle2, Clock, AlertTriangle, TrendingUp, ArrowRight, ListChecks, Sparkles,
} from 'lucide-react';
import api from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Skeleton, PriorityBadge, StatusBadge } from '../components/ui.jsx';
import { formatDue } from '../components/TaskCard.jsx';

const PRIORITY_COLORS = { low: '#94a3b8', medium: '#38bdf8', high: '#f59e0b', urgent: '#ef4444' };

function StatCard({ icon: Icon, label, value, sub, tone = 'brand' }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
    red: 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400',
  };
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-tight">{value}</p>
        <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        {sub && <p className="text-[11px] text-slate-400">{sub}</p>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then((res) => setStats(res.stats))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const priorityData = stats
    ? Object.entries(stats.byPriority)
        .filter(([, v]) => v > 0)
        .map(([name, value]) => ({ name: name[0].toUpperCase() + name.slice(1), value, color: PRIORITY_COLORS[name] }))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{greeting}, {user?.name?.split(' ')[0]}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{today}</p>
        </div>
        <Link to="/assistant" className="btn-secondary !py-2 text-xs">
          <Sparkles className="h-3.5 w-3.5" /> Ask AI Assistant
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : stats && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={ListChecks} label="Total Tasks" value={stats.total} sub={`${stats.completed} completed`} />
            <StatCard icon={Clock} label="In Progress" value={stats.inProgress} tone="brand" sub={`${stats.pending} to do`} />
            <StatCard icon={CheckCircle2} label="Completed" value={stats.completed} tone="green" sub={`${stats.completionRate}% completion rate`} />
            <StatCard icon={AlertTriangle} label="Overdue" value={stats.overdue} tone={stats.overdue > 0 ? 'red' : 'amber'} sub="needs attention" />
          </div>

          {/* Completion progress */}
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Overall Completion</h3>
              <span className="text-sm font-bold text-brand-600 dark:text-brand-400">{stats.completionRate}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500 transition-all duration-700" style={{ width: `${stats.completionRate}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Weekly chart */}
            <div className="card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Weekly Productivity</h3>
                <TrendingUp className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.weekly} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(99,102,241,0.08)' }} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                    <Bar dataKey="created" name="Created" fill="#c7d2fe" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Priority distribution */}
            <div className="card p-5">
              <h3 className="mb-2 text-sm font-semibold">Open Tasks by Priority</h3>
              {priorityData.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">No open tasks</p>
              ) : (
                <>
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={priorityData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={3} strokeWidth={0}>
                          {priorityData.map((d) => <Cell key={d.name} fill={d.color} />)}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {priorityData.map((d) => (
                      <div key={d.name} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} /> {d.name}
                        </span>
                        <span className="font-semibold">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Upcoming deadlines */}
            <div className="card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Upcoming Deadlines</h3>
                <Link to="/upcoming" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">View all <ArrowRight className="h-3 w-3" /></Link>
              </div>
              {stats.upcoming.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">No deadlines in the next 7 days</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.upcoming.slice(0, 5).map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{t.title}</p>
                        <p className="text-xs text-slate-400">{formatDue(t.dueDate)}</p>
                      </div>
                      <div className="flex shrink-0 gap-1.5"><PriorityBadge priority={t.priority} /></div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Insights */}
            <div className="card p-5">
              <h3 className="mb-3 text-sm font-semibold">Productivity Insights</h3>
              <ul className="space-y-2.5">
                {stats.insights.map((ins, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      ins.type === 'warning' ? 'bg-amber-500' : ins.type === 'success' ? 'bg-emerald-500' : 'bg-brand-500'
                    }`} />
                    <span className="text-slate-600 dark:text-slate-300">{ins.text}</span>
                  </li>
                ))}
              </ul>
              <Link to="/assistant" className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">
                <Sparkles className="h-3.5 w-3.5" /> Get AI recommendations
              </Link>
            </div>
          </div>

          {/* Recent tasks */}
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Recent Tasks</h3>
              <Link to="/tasks" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">View all <ArrowRight className="h-3 w-3" /></Link>
            </div>
            {stats.recent.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No tasks yet — create one to get started</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {stats.recent.map((t) => (
                  <Link key={t.id} to="/tasks" className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3.5 py-2.5 transition-colors hover:border-brand-200 hover:bg-brand-50/50 dark:border-slate-800 dark:hover:border-brand-800 dark:hover:bg-brand-950/30">
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-medium ${t.status === 'completed' ? 'text-slate-400 line-through' : ''}`}>{t.title}</p>
                      <p className="text-[11px] text-slate-400">{t.category}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5"><StatusBadge status={t.status} /></div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
