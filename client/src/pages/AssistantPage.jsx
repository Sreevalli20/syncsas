import { useState } from 'react';
import {
  Sparkles, CalendarClock, Lightbulb, Wand2, ListTree, Gauge,
  CheckCircle2, ChevronRight, Info,
} from 'lucide-react';
import api from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader, Spinner, EmptyState, PriorityBadge } from '../components/ui.jsx';
import { formatDue } from '../components/TaskCard.jsx';

const tabs = [
  { id: 'plan', label: 'Daily Plan', icon: CalendarClock },
  { id: 'insights', label: 'Insights', icon: Lightbulb },
  { id: 'tools', label: 'Task Tools', icon: Wand2 },
];

export default function AssistantPage() {
  const [tab, setTab] = useState('plan');
  return (
    <div>
      <PageHeader
        title="AI Productivity Assistant"
        subtitle="Powered by SyncFlow's local rule-based AI — no external API key required"
      />
      <div className="mb-5 inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      <div className="mb-4 flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-xs text-brand-800 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          The AI productivity assistant currently uses a locally implemented rule-based/mock AI service.
          No external AI API key is required. The service is modular and can be integrated with a real
          AI provider in the future.
        </span>
      </div>
      {tab === 'plan' && <DailyPlan />}
      {tab === 'insights' && <Insights />}
      {tab === 'tools' && <TaskTools />}
    </div>
  );
}

function PlanList({ title, items, empty }) {
  return (
    <div className="card p-5">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {items.length === 0 ? (
        <p className="py-4 text-center text-xs text-slate-400">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <div className="flex min-w-0 items-center gap-2">
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-brand-400" />
                <span className="truncate text-sm">{t.title}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-[11px] text-slate-400">{t.reason}</span>
                <PriorityBadge priority={t.priority} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DailyPlan() {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const toast = useToast();

  const generate = async () => {
    setLoading(true);
    try {
      const res = await api.post('/ai/daily-plan', {});
      setPlan(res.result);
      setLoaded(true);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (!loaded && !loading) {
    return (
      <EmptyState
        icon={CalendarClock}
        title="Plan your day with AI"
        message="Generate a personalized daily plan based on your pending tasks, deadlines, and priorities."
        action={<button className="btn-primary" onClick={generate}><Sparkles className="h-4 w-4" /> Generate plan</button>}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
        <Spinner className="h-8 w-8 text-brand-500" />
        <p className="text-sm">Analyzing your tasks and building your plan…</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">Plan for <span className="font-semibold text-slate-700 dark:text-slate-200">{plan?.date}</span></p>
        <button className="btn-secondary !py-1.5 text-xs" onClick={generate}><Sparkles className="h-3.5 w-3.5" /> Regenerate</button>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PlanList title="Focus today" items={plan?.focus || []} empty="Nothing urgent — enjoy the breathing room" />
        <PlanList title="Later this week" items={plan?.laterThisWeek || []} empty="No upcoming deadlines" />
        <PlanList title="Backlog" items={plan?.backlog || []} empty="Backlog is clear" />
        <div className="card p-5">
          <h3 className="mb-3 text-sm font-semibold">Tips</h3>
          <ul className="space-y-2">
            {(plan?.tips || []).map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {tip}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Insights() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const toast = useToast();

  const generate = async () => {
    setLoading(true);
    try {
      const res = await api.post('/ai/insights', {});
      setData(res.result);
      setLoaded(true);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (!loaded && !loading) {
    return (
      <EmptyState
        icon={Lightbulb}
        title="Get personalized recommendations"
        message="The AI analyzes your real task statistics and suggests ways to improve productivity."
        action={<button className="btn-primary" onClick={generate}><Sparkles className="h-4 w-4" /> Analyze my productivity</button>}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
        <Spinner className="h-8 w-8 text-brand-500" />
        <p className="text-sm">Analyzing your productivity data…</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {data?.summary && (
        <div className="grid grid-cols-3 gap-4">
          <div className="card p-4 text-center"><p className="text-xl font-bold">{data.summary.openTasks}</p><p className="text-xs text-slate-500">Open tasks</p></div>
          <div className="card p-4 text-center"><p className="text-xl font-bold">{data.summary.completionRate}%</p><p className="text-xs text-slate-500">Completion rate</p></div>
          <div className="card p-4 text-center"><p className="text-xl font-bold">{data.summary.overdue}</p><p className="text-xs text-slate-500">Overdue</p></div>
        </div>
      )}
      <div className="card p-5">
        <h3 className="mb-3 text-sm font-semibold">Recommendations</h3>
        <ul className="space-y-3">
          {(data?.recommendations || []).map((r, i) => (
            <li key={i} className="flex items-start gap-3 rounded-xl border border-slate-100 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-600 dark:bg-brand-900/50 dark:text-brand-300">{i + 1}</span>
              {r}
            </li>
          ))}
        </ul>
        <button className="btn-secondary mt-4 !py-1.5 text-xs" onClick={generate}><Sparkles className="h-3.5 w-3.5" /> Refresh analysis</button>
      </div>
    </div>
  );
}

function TaskTools() {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(null);
  const [descResult, setDescResult] = useState('');
  const [breakdown, setBreakdown] = useState(null);
  const [priority, setPriority] = useState(null);

  const run = async (kind, fn) => {
    if (!title.trim()) { toast.warning('Enter a task title first'); return; }
    setLoading(kind);
    try {
      const res = await fn();
      if (kind === 'desc') { setDescResult(res.result.description); setDescription(res.result.description); }
      if (kind === 'breakdown') setBreakdown(res.result);
      if (kind === 'priority') setPriority(res.result);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="card space-y-4 p-5">
        <h3 className="text-sm font-semibold">Task input</h3>
        <div>
          <label className="label">Task title</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Write Q4 performance review" />
        </div>
        <div>
          <label className="label">Description (optional)</label>
          <textarea className="input min-h-[80px]" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Extra context helps the AI…" />
        </div>
        <div>
          <label className="label">Due date (for priority)</label>
          <input type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary !text-xs" disabled={!!loading} onClick={() => run('desc', () => api.post('/ai/generate-description', { title }))}>
            {loading === 'desc' ? <Spinner className="h-3.5 w-3.5" /> : <Wand2 className="h-3.5 w-3.5" />} Generate description
          </button>
          <button className="btn-secondary !text-xs" disabled={!!loading} onClick={() => run('breakdown', () => api.post('/ai/breakdown-task', { title, description }))}>
            {loading === 'breakdown' ? <Spinner className="h-3.5 w-3.5" /> : <ListTree className="h-3.5 w-3.5" />} Break down task
          </button>
          <button className="btn-secondary !text-xs" disabled={!!loading} onClick={() => run('priority', () => api.post('/ai/suggest-priority', { title, description, dueDate: dueDate || null }))}>
            {loading === 'priority' ? <Spinner className="h-3.5 w-3.5" /> : <Gauge className="h-3.5 w-3.5" />} Suggest priority
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {descResult && (
          <div className="card border-brand-200 p-5 dark:border-brand-800">
            <h4 className="mb-2 text-sm font-semibold text-brand-700 dark:text-brand-300">Generated description</h4>
            <p className="text-sm text-slate-600 dark:text-slate-300">{descResult}</p>
            <p className="mt-2 text-[11px] text-slate-400">Editable — the text was also placed into the description field above.</p>
          </div>
        )}
        {priority && (
          <div className="card p-5">
            <h4 className="mb-2 text-sm font-semibold">Priority suggestion</h4>
            <div className="flex items-center gap-3">
              <PriorityBadge priority={priority.priority} />
              <span className="text-xs text-slate-400">confidence {Math.round(priority.confidence * 100)}%</span>
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-500 dark:text-slate-400">
              {priority.reasons.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
        )}
        {breakdown && (
          <div className="card p-5">
            <h4 className="mb-2 text-sm font-semibold">Suggested subtasks <span className="ml-1 text-xs font-normal text-slate-400">({breakdown.estimatedEffort})</span></h4>
            <ol className="space-y-1.5">
              {breakdown.subtasks.map((s) => (
                <li key={s.order} className="flex gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-brand-500">{s.order}.</span> {s.title}
                </li>
              ))}
            </ol>
          </div>
        )}
        {!descResult && !priority && !breakdown && (
          <EmptyState icon={Wand2} title="AI tools" message="Use the buttons to generate a description, break down a large task, or get a priority suggestion." />
        )}
      </div>
    </div>
  );
}
