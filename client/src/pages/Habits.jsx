import { useState } from 'react';
import { Archive, CalendarDays, CirclePause, Clock3, Edit3, ListFilter, MoreHorizontal, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useResource } from '../hooks/useResource.js';
import { useApp } from '../context/AppContext.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import PageHeader from '../components/PageHeader.jsx';
import HabitModal from '../components/HabitModal.jsx';
import HabitIcon from '../components/HabitIcon.jsx';

export default function Habits() {
  const { toast } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('created');
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [menu, setMenu] = useState('');
  const habitsResource = useResource(() => api.habits.list({ search, category, status, sort }), [search, category, status, sort]);
  const categoriesResource = useResource(() => api.categories.list(), []);
  const habits = habitsResource.data?.habits || [];

  async function saveHabit(payload) {
    if (editing) await api.habits.update(editing.id, payload);
    else await api.habits.create(payload);
    setEditing(null);
    setCreating(false);
    habitsResource.retry();
    toast(editing ? 'Habit updated.' : 'Habit created.');
  }
  async function changeStatus(habit, nextStatus) {
    try {
      await api.habits.status(habit.id, nextStatus);
      habitsResource.retry();
      toast(nextStatus === 'paused' ? 'Habit paused.' : nextStatus === 'archived' ? 'Habit archived.' : 'Habit resumed.');
    } catch (error) { toast(error.message, 'error'); }
    setMenu('');
  }
  async function deleteHabit(habit) {
    if (!window.confirm(`Delete “${habit.name}”? This also deletes its completion history.`)) return;
    try {
      await api.habits.remove(habit.id);
      habitsResource.retry();
      toast('Habit deleted.');
    } catch (error) { toast(error.message, 'error'); }
  }

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Your routine" title="All habits" description="Make progress at a pace that feels sustainable." action={<button className="btn-primary" onClick={() => setCreating(true)}><Plus size={17} /> New habit</button>} />
      <div className="card mb-5 flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="relative min-w-[180px] flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} /><input className="field border-0 bg-transparent pl-9 focus:ring-0" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search habits..." /></div>
        <div className="flex flex-wrap gap-2">
          <select className="field w-auto min-w-[130px] py-2 text-xs" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{(categoriesResource.data?.categories || []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <select className="field w-auto min-w-[120px] py-2 text-xs" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All status</option><option value="active">Active</option><option value="paused">Paused</option><option value="archived">Archived</option></select>
          <select className="field w-auto min-w-[130px] py-2 text-xs" value={sort} onChange={(event) => setSort(event.target.value)}><option value="created">Recently added</option><option value="name">Name</option><option value="start_date">Start date</option><option value="status">Status</option></select>
        </div>
      </div>
      {categoriesResource.error && <p className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"><span>Categories could not be loaded: {categoriesResource.error}</span><button className="font-semibold underline" onClick={categoriesResource.retry}>Retry</button></p>}
      {habitsResource.loading ? <LoadingState rows={5} /> : habitsResource.error ? <ErrorState message={habitsResource.error} onRetry={habitsResource.retry} /> : habits.length ? (
        <div className="space-y-2.5">
          {habits.map((habit) => (
            <article key={habit.id} className="card relative flex items-center gap-3.5 p-4 sm:px-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${habit.color}18`, color: habit.color }}><HabitIcon name={habit.icon} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{habit.name}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted">{habit.category_name && <span>{habit.category_name}</span>}<span>{habit.schedule_type === 'daily' ? 'Every day' : `${habit.weekdays?.length || 0} days a week`}</span><span>{habit.duration_days ? `${habit.duration_days} ${habit.duration_days === 1 ? 'day' : 'days'}` : 'Forever'}</span>{habit.target_minutes && <span>{habit.target_minutes} min</span>}{habit.reminder_enabled && habit.reminder_time && <span className="inline-flex items-center gap-1"><Clock3 size={12} />{habit.reminder_time.slice(0, 5)}</span>}</p>
              </div>
              <span className={`hidden rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize sm:inline-flex ${!habit.duration_ended && habit.status === 'active' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-[#f1f3f1] text-muted dark:bg-[#263129]'}`}>{habit.duration_ended ? 'Ended' : habit.status}</span>
              <button className="min-h-11 min-w-11 rounded-lg p-2 text-muted hover:bg-[#f3f6f3] dark:hover:bg-[#25332a]" onClick={() => setMenu(menu === habit.id ? '' : habit.id)} aria-label="Habit actions"><MoreHorizontal size={18} /></button>
              {menu === habit.id && <div className="absolute right-4 top-[58px] z-10 w-44 rounded-xl border border-[#e7ece8] bg-white p-1.5 shadow-pop dark:border-[#344138] dark:bg-[#202c24]">
                <button className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[#f4f7f4] dark:hover:bg-[#29372e]" onClick={() => { setEditing(habit); setMenu(''); }}><Edit3 size={14} /> Edit habit</button>
                {habit.status === 'active' ? <button className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[#f4f7f4] dark:hover:bg-[#29372e]" onClick={() => changeStatus(habit, 'paused')}><CirclePause size={14} /> Pause</button> : <button className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[#f4f7f4] dark:hover:bg-[#29372e]" onClick={() => changeStatus(habit, 'active')}><CalendarDays size={14} /> Resume</button>}
                {habit.status !== 'archived' && <button className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[#f4f7f4] dark:hover:bg-[#29372e]" onClick={() => changeStatus(habit, 'archived')}><Archive size={14} /> Archive</button>}
                <button className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50" onClick={() => deleteHabit(habit)}><Trash2 size={14} /> Delete</button>
              </div>}
            </article>
          ))}
        </div>
      ) : <div className="card"><EmptyState icon={ListFilter} title="No habits found" description={search || category || status ? 'Try adjusting your filters, or create a new habit.' : 'Start with one small routine you would like to make part of your day.'} action={<button className="btn-primary" onClick={() => setCreating(true)}><Plus size={15} /> Create a habit</button>} /></div>}
      {(creating || editing) && <HabitModal
        habit={editing}
        categories={categoriesResource.data?.categories || []}
        categoriesLoading={categoriesResource.loading}
        categoriesError={categoriesResource.error}
        onRetryCategories={categoriesResource.retry}
        onClose={() => { setCreating(false); setEditing(null); }}
        onSave={saveHabit}
      />}
    </div>
  );
}
