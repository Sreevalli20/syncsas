import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, LayoutGrid, List, ArrowUpDown } from 'lucide-react';
import api from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useCategories } from '../hooks/useResource.js';
import TaskCard from './TaskCard.jsx';
import TaskModal from './TaskModal.jsx';
import { EmptyState, PageHeader, Skeleton, ConfirmDialog } from './ui.jsx';

const SORTS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: 'dueDate', label: 'Due date ↑' },
  { value: '-dueDate', label: 'Due date ↓' },
  { value: 'priority', label: 'Priority' },
  { value: 'title', label: 'Title A–Z' },
];

export default function TaskManager({
  title,
  subtitle,
  fixedParams = {},       // e.g. { status: 'completed' } or { due: 'today' }
  showStatusFilter = true,
  emptyTitle = 'No tasks yet',
  emptyMessage = 'Tasks you create will appear here.',
}) {
  const [tasks, setTasks] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';
  const priority = searchParams.get('priority') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || '-createdAt';

  const { categories } = useCategories();
  const toast = useToast();

  const setParam = useCallback((key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value); else next.delete(key);
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '200', ...fixedParams });
      if (search) params.set('search', search);
      if (status && showStatusFilter) params.set('status', status);
      if (priority) params.set('priority', priority);
      if (category) params.set('category', category);
      params.set('sort', sort);
      const res = await api.get(`/tasks?${params}`);
      setTasks(res.tasks);
      setTotal(res.total);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, status, priority, category, sort, fixedParams, showStatusFilter, toast]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setModalOpen(true); };
  const openEdit = (task) => { setEditing(task); setModalOpen(true); };

  const handleSave = async (payload, id) => {
    if (id) {
      await api.put(`/tasks/${id}`, payload);
      toast.success('Task updated');
    } else {
      await api.post('/tasks', payload);
      toast.success('Task created');
    }
    load();
  };

  const handleToggle = async (task) => {
    const newStatus = task.status === 'completed' ? 'todo' : 'completed';
    try {
      await api.put(`/tasks/${task.id}`, { status: newStatus });
      load();
    } catch (e) { toast.error(e.message); }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/tasks/${deleting.id}`);
      toast.success('Task deleted');
      setDeleting(null);
      load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const categoryOptions = useMemo(
    () => [...new Set(['General', ...categories.map((c) => c.name), ...tasks.map((t) => t.category)])],
    [categories, tasks]
  );

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <button className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New Task
          </button>
        }
      />

      {/* Toolbar */}
      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <input
          className="input !w-48"
          placeholder="Search tasks…"
          value={search}
          onChange={(e) => setParam('search', e.target.value)}
        />
        {showStatusFilter && (
          <select className="input !w-auto" value={status} onChange={(e) => setParam('status', e.target.value)}>
            <option value="">All statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        )}
        <select className="input !w-auto" value={priority} onChange={(e) => setParam('priority', e.target.value)}>
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <select className="input !w-auto" value={category} onChange={(e) => setParam('category', e.target.value)}>
          <option value="">All categories</option>
          {categoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <select className="input !w-auto !pl-8 !py-2 text-xs" value={sort} onChange={(e) => setParam('sort', e.target.value)}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="flex rounded-xl border border-slate-200 p-0.5 dark:border-slate-700">
            <button onClick={() => setView('list')} className={`rounded-lg p-1.5 ${view === 'list' ? 'bg-brand-100 text-brand-600 dark:bg-brand-900/50' : 'text-slate-400'}`}><List className="h-4 w-4" /></button>
            <button onClick={() => setView('grid')} className={`rounded-lg p-1.5 ${view === 'grid' ? 'bg-brand-100 text-brand-600 dark:bg-brand-900/50' : 'text-slate-400'}`}><LayoutGrid className="h-4 w-4" /></button>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          message={search || status || priority || category ? 'No tasks match your filters. Try adjusting them.' : emptyMessage}
          action={!search && !status && !priority && !category ? (
            <button className="btn-primary" onClick={openCreate}><Plus className="h-4 w-4" /> Create your first task</button>
          ) : null}
        />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tasks.map((t) => <TaskCard key={t.id} task={t} view="grid" onToggle={handleToggle} onEdit={openEdit} onDelete={setDeleting} />)}
        </div>
      ) : (
        <div className="space-y-2.5">
          {tasks.map((t) => <TaskCard key={t.id} task={t} view="list" onToggle={handleToggle} onEdit={openEdit} onDelete={setDeleting} />)}
        </div>
      )}

      {!loading && total > 0 && (
        <p className="mt-4 text-center text-xs text-slate-400">{total} task{total === 1 ? '' : 's'}</p>
      )}

      <TaskModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        initial={editing}
        categories={categories}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete task?"
        message={`"${deleting?.title}" will be permanently deleted. This cannot be undone.`}
      />
    </div>
  );
}
