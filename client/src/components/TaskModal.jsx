import { useEffect, useState } from 'react';
import { Sparkles, Wand2, ListTree, Gauge, Plus, X } from 'lucide-react';
import api from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Modal, Spinner } from './ui.jsx';

const emptyForm = {
  title: '', description: '', priority: 'medium', status: 'todo',
  category: 'General', dueDate: '', tags: '',
};

export default function TaskModal({ open, onClose, onSave, initial = null, categories = [] }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(null); // 'desc' | 'breakdown' | 'priority'
  const [breakdown, setBreakdown] = useState(null);
  const [errors, setErrors] = useState({});
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    setBreakdown(null);
    setErrors({});
    if (initial) {
      setForm({
        title: initial.title || '',
        description: initial.description || '',
        priority: initial.priority || 'medium',
        status: initial.status || 'todo',
        category: initial.category || 'General',
        dueDate: initial.dueDate ? initial.dueDate.slice(0, 10) : '',
        tags: (initial.tags || []).join(', '),
      });
    } else {
      setForm({ ...emptyForm, category: categories[0]?.name || 'General' });
    }
  }, [open, initial, categories]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const aiCall = async (kind, fn) => {
    setAiLoading(kind);
    try {
      const res = await fn();
      return res.result;
    } catch (e) {
      toast.error(e.message || 'AI request failed');
      return null;
    } finally {
      setAiLoading(null);
    }
  };

  const handleGenerateDescription = async () => {
    if (!form.title.trim()) { toast.warning('Enter a task title first'); return; }
    const r = await aiCall('desc', () => api.post('/ai/generate-description', { title: form.title }));
    if (r) {
      set('description', r.description);
      if (r.suggestedCategory) set('category', r.suggestedCategory);
      toast.success('Description generated — feel free to edit');
    }
  };

  const handleBreakdown = async () => {
    if (!form.title.trim()) { toast.warning('Enter a task title first'); return; }
    const r = await aiCall('breakdown', () => api.post('/ai/breakdown-task', { title: form.title, description: form.description }));
    if (r) {
      setBreakdown(r);
      toast.success('Task broken into subtasks');
    }
  };

  const handleSuggestPriority = async () => {
    if (!form.title.trim()) { toast.warning('Enter a task title first'); return; }
    const r = await aiCall('priority', () =>
      api.post('/ai/suggest-priority', { title: form.title, description: form.description, dueDate: form.dueDate || null })
    );
    if (r) {
      set('priority', r.priority);
      toast.success(`Suggested priority: ${r.priorityLabel}`);
    }
  };

  const createSubtasks = async () => {
    if (!breakdown) return;
    let created = 0;
    for (const s of breakdown.subtasks) {
      try {
        await api.post('/tasks', {
          title: `${form.title} — ${s.title}`,
          description: `Subtask ${s.order} of "${form.title}"`,
          priority: form.priority,
          status: 'todo',
          category: form.category || 'General',
          tags: [...new Set([...form.tags.split(',').map((t) => t.trim()).filter(Boolean), 'subtask'])],
        });
        created++;
      } catch { /* continue */ }
    }
    toast.success(`Created ${created} subtasks`);
    onClose();
    onSave?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        status: form.status,
        category: form.category || 'General',
        dueDate: form.dueDate || null,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10),
      };
      await onSave(payload, initial?.id || null);
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit Task' : 'New Task'} wide>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Title *</label>
          <input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Prepare quarterly report" autoFocus />
          {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="label !mb-0">Description</label>
            <button type="button" onClick={handleGenerateDescription} disabled={!!aiLoading}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 disabled:opacity-50 dark:text-brand-400">
              {aiLoading === 'desc' ? <Spinner className="h-3 w-3" /> : <Wand2 className="h-3 w-3" />} AI Write
            </button>
          </div>
          <textarea className="input min-h-[90px] resize-y" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Add details, context, or notes…" />
        </div>

        {breakdown && (
          <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4 dark:border-brand-800 dark:bg-brand-950/40 animate-fade-in">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-brand-700 dark:text-brand-300">
                <Sparkles className="mr-1 inline h-3.5 w-3.5" />AI Breakdown — {breakdown.estimatedEffort}
              </p>
              <button type="button" onClick={() => setBreakdown(null)} className="text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
            </div>
            <ol className="space-y-1">
              {breakdown.subtasks.map((s) => (
                <li key={s.order} className="flex gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-brand-500">{s.order}.</span> {s.title}
                </li>
              ))}
            </ol>
            <button type="button" onClick={createSubtasks} className="btn-secondary mt-3 !py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> Create {breakdown.subtasks.length} subtasks
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <label className="label">Priority</label>
            <div className="flex gap-1.5">
              <select className="input" value={form.priority} onChange={(e) => set('priority', e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
              <button type="button" onClick={handleSuggestPriority} disabled={!!aiLoading} title="AI suggest priority"
                className="btn-secondary !px-2.5" >
                {aiLoading === 'priority' ? <Spinner className="h-4 w-4" /> : <Gauge className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)}>
              {[...new Set(['General', ...categories.map((c) => c.name)])].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Due date</label>
            <input type="date" className="input" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
          </div>
        </div>

        <div>
          <label className="label">Tags <span className="normal-case text-slate-400">(comma separated)</span></label>
          <input className="input" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="work, urgent, q4" />
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <button type="button" onClick={handleBreakdown} disabled={!!aiLoading}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700 disabled:opacity-50 dark:text-brand-400">
            {aiLoading === 'breakdown' ? <Spinner className="h-3.5 w-3.5" /> : <ListTree className="h-3.5 w-3.5" />} Break into subtasks
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? <Spinner className="h-4 w-4" /> : null} {initial ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
