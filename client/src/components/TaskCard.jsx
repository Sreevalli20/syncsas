import { Calendar, CheckCircle2, Circle, Clock, Edit3, Trash2, Tag } from 'lucide-react';
import { PriorityBadge, StatusBadge } from './ui.jsx';

function isOverdue(task) {
  return task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'completed';
}

export function formatDue(dueDate) {
  if (!dueDate) return null;
  const d = new Date(dueDate);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const day = new Date(d); day.setHours(0, 0, 0, 0);
  const diff = Math.round((day - today) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function TaskCard({ task, onToggle, onEdit, onDelete, view = 'list' }) {
  const overdue = isOverdue(task);
  const done = task.status === 'completed';

  const StatusIcon = done ? CheckCircle2 : task.status === 'in_progress' ? Clock : Circle;

  if (view === 'grid') {
    return (
      <div className="card group flex flex-col p-4 transition-shadow hover:shadow-card-hover animate-slide-up">
        <div className="mb-2 flex items-start justify-between gap-2">
          <button onClick={() => onToggle(task)} title={done ? 'Mark as not done' : 'Mark as done'}
            className={`mt-0.5 shrink-0 rounded-full transition-colors ${done ? 'text-emerald-500' : 'text-slate-300 hover:text-brand-500 dark:text-slate-600'}`}>
            <StatusIcon className="h-5 w-5" />
          </button>
          <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <button onClick={() => onEdit(task)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"><Edit3 className="h-4 w-4" /></button>
            <button onClick={() => onDelete(task)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
          </div>
        </div>
        <h4 className={`mb-1 text-sm font-semibold leading-snug ${done ? 'text-slate-400 line-through' : ''}`}>{task.title}</h4>
        {task.description && <p className="mb-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{task.description}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
          <PriorityBadge priority={task.priority} />
          <StatusBadge status={task.status} />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
          <span className="badge bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">{task.category}</span>
          {task.dueDate && (
            <span className={`inline-flex items-center gap-1 ${overdue ? 'font-medium text-red-500' : ''}`}>
              <Calendar className="h-3 w-3" /> {formatDue(task.dueDate)}
            </span>
          )}
        </div>
        {task.tags?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {task.tags.slice(0, 3).map((t) => (
              <span key={t} className="inline-flex items-center gap-0.5 text-[10px] text-slate-400"><Tag className="h-2.5 w-2.5" />{t}</span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="card group flex items-center gap-3 px-4 py-3 transition-shadow hover:shadow-card-hover animate-slide-up">
      <button onClick={() => onToggle(task)} title={done ? 'Mark as not done' : 'Mark as done'}
        className={`shrink-0 rounded-full transition-colors ${done ? 'text-emerald-500' : 'text-slate-300 hover:text-brand-500 dark:text-slate-600'}`}>
        <StatusIcon className="h-5 w-5" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h4 className={`truncate text-sm font-semibold ${done ? 'text-slate-400 line-through' : ''}`}>{task.title}</h4>
        </div>
        {task.description && <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{task.description}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <PriorityBadge priority={task.priority} />
          <StatusBadge status={task.status} />
          <span className="badge bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">{task.category}</span>
          {task.dueDate && (
            <span className={`inline-flex items-center gap-1 text-xs ${overdue ? 'font-medium text-red-500' : 'text-slate-400'}`}>
              <Calendar className="h-3 w-3" /> {formatDue(task.dueDate)}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <button onClick={() => onEdit(task)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800" title="Edit"><Edit3 className="h-4 w-4" /></button>
        <button onClick={() => onDelete(task)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40" title="Delete"><Trash2 className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
