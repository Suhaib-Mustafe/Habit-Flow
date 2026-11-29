import { useState } from 'react';
import { FolderOpen, MoreHorizontal, Plus, Tag, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useResource } from '../hooks/useResource.js';
import { useApp } from '../context/AppContext.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import PageHeader from '../components/PageHeader.jsx';
import HabitIcon from '../components/HabitIcon.jsx';

const colors = ['#10b981', '#6366f1', '#f59e0b', '#f97316', '#ec4899', '#0ea5e9', '#8b5cf6', '#14b8a6'];

export default function Categories() {
  const { toast } = useApp();
  const resource = useResource(() => api.categories.list(), []);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const categories = resource.data?.categories || [];

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    try {
      if (form.id) await api.categories.update(form.id, form);
      else await api.categories.create(form);
      setForm(null);
      resource.retry();
      toast(form.id ? 'Category updated.' : 'Category created.');
    } catch (error) {
      toast(error.message, 'error');
    } finally { setSaving(false); }
  }
  async function remove(category) {
    if (!window.confirm(`Delete “${category.name}”? Habits in this category will become uncategorized.`)) return;
    try {
      await api.categories.remove(category.id);
      resource.retry();
      toast('Category deleted.');
    } catch (error) { toast(error.message, 'error'); }
  }

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Organize" title="Categories" description="Group routines by the parts of life they support." action={<button className="btn-primary" onClick={() => setForm({ name: '', color: colors[0], icon: 'circle' })}><Plus size={17} /> New category</button>} />
      {resource.loading ? <LoadingState rows={4} /> : resource.error ? <ErrorState message={resource.error} onRetry={resource.retry} /> : categories.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => <article key={category.id} className="card group flex items-center gap-3.5 p-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ color: category.color, backgroundColor: `${category.color}18` }}><HabitIcon name={category.icon} size={19} /></span>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{category.name}</p><p className="mt-1 text-xs text-muted">{category.is_default ? 'Default category' : 'Custom category'}</p></div>
            {!category.is_default && <div className="flex gap-1 opacity-70 transition group-hover:opacity-100">
              <button className="min-h-11 min-w-11 rounded-lg p-2 text-muted hover:bg-[#f1f5f1] dark:hover:bg-[#25332a]" onClick={() => setForm({ ...category })} aria-label={`Edit ${category.name}`}><MoreHorizontal size={17} /></button>
              <button className="min-h-11 min-w-11 rounded-lg p-2 text-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50" onClick={() => remove(category)} aria-label={`Delete ${category.name}`}><Trash2 size={16} /></button>
            </div>}
          </article>)}
        </div>
      ) : <div className="card"><EmptyState icon={FolderOpen} title="Your categories will appear here" description="Create a few categories to bring shape to your routines." /></div>}
      {form && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102018]/45 p-4 backdrop-blur-[2px]" onMouseDown={(event) => event.target === event.currentTarget && setForm(null)}>
        <form className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-pop dark:bg-[#19231d]" onSubmit={save}>
          <h2 className="text-lg font-semibold">{form.id ? 'Edit category' : 'New category'}</h2>
          <label className="mt-5 block"><span className="label">Name</span><input className="field" autoFocus required maxLength="60" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Creative time" /></label>
          <div className="mt-4"><span className="label">Color</span><div className="flex flex-wrap gap-2">{colors.map((color) => <button key={color} type="button" onClick={() => setForm({ ...form, color })} className={`h-11 w-11 shrink-0 rounded-full ${form.color === color ? 'ring-2 ring-ink ring-offset-2 dark:ring-white dark:ring-offset-[#19231d]' : ''}`} style={{ backgroundColor: color }} aria-label={`Choose ${color}`} />)}</div></div>
          <label className="mt-4 block"><span className="label">Icon</span><select className="field" value={form.icon} onChange={(event) => setForm({ ...form, icon: event.target.value })}><option value="circle">Circle</option><option value="book-open">Reading</option><option value="code">Code</option><option value="dumbbell">Fitness</option><option value="heart-pulse">Health</option><option value="sparkles">Sparkles</option></select></label>
          <div className="mt-6 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save category'}</button></div>
        </form>
      </div>}
    </div>
  );
}
