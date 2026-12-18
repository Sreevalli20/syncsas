import { useState } from 'react';
import { Plus, Pencil, Trash2, Tags } from 'lucide-react';
import api from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useCategories } from '../hooks/useResource.js';
import { PageHeader, Modal, Spinner, EmptyState, ConfirmDialog, Skeleton } from '../components/ui.jsx';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#64748b'];

export default function CategoriesPage() {
  const { categories, loading, refresh } = useCategories();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const toast = useToast();

  const openCreate = () => { setEditing(null); setName(''); setColor(COLORS[0]); setModalOpen(true); };
  const openEdit = (c) => { setEditing(c); setName(c.name); setColor(c.color || COLORS[0]); setModalOpen(true); };

  const save = async (e) => {
    e.preventDefault();
    if (!name.trim()) { toast.warning('Name is required'); return; }
    setSaving(true);
    try {
      if (editing) await api.put(`/categories/${editing.id}`, { name: name.trim(), color });
      else await api.post('/categories', { name: name.trim(), color });
      toast.success(editing ? 'Category updated' : 'Category created');
      setModalOpen(false);
      refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/categories/${deleting.id}`);
      toast.success('Category deleted — tasks moved to General');
      setDeleting(null);
      refresh();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Categories"
        subtitle="Organize your tasks into categories"
        actions={<button className="btn-primary" onClick={openCreate}><Plus className="h-4 w-4" /> New Category</button>}
      />

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState icon={Tags} title="No categories" message="Create categories to organize your tasks by project, area, or priority." action={<button className="btn-primary" onClick={openCreate}><Plus className="h-4 w-4" /> Create category</button>} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <div key={c.id} className="card group flex items-center gap-3 p-4 transition-shadow hover:shadow-card-hover">
              <div className="h-10 w-10 shrink-0 rounded-xl" style={{ backgroundColor: c.color || '#6366f1' }} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{c.name}</p>
                <p className="text-xs text-slate-400">Category</p>
              </div>
              <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button onClick={() => openEdit(c)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setDeleting(c)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'New Category'}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Work, Personal, Study" autoFocus />
          </div>
          <div>
            <label className="label">Color</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button type="button" key={c} onClick={() => setColor(c)}
                  className={`h-8 w-8 rounded-lg transition-transform ${color === c ? 'ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-slate-900 scale-110' : 'hover:scale-105'}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : null} Save</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={deleteLoading}
        title="Delete category?"
        message={`"${deleting?.name}" will be deleted. Tasks in this category will be moved to "General".`}
      />
    </div>
  );
}
