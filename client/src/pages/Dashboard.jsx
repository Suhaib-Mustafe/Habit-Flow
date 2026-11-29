import { useState } from 'react';
import { ArrowUpRight, Check, CircleCheck, Clock3, Plus, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useResource } from '../hooks/useResource.js';
import { useApp } from '../context/AppContext.jsx';
import { formatDate, greeting, todayString } from '../utils/dates.js';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ProgressRing from '../components/ProgressRing.jsx';
import HabitModal from '../components/HabitModal.jsx';
import HabitIcon from '../components/HabitIcon.jsx';

export default function Dashboard() {
  const { toast } = useApp();
  const todayResource = useResource(() => api.today(), []);
  const categoriesResource = useResource(() => api.categories.list(), []);
  const [creating, setCreating] = useState(false);
  const [pendingId, setPendingId] = useState('');
  const data = todayResource.data;

  async function toggleCompletion(habit) {
    const previous = data;
    const completed = !habit.completed;
    setPendingId(habit.id);
    todayResource.setData((current) => {
      if (!current) return current;
      const habits = current.habits.map((item) => item.id === habit.id ? { ...item, completed } : item);
      const completedCount = habits.filter((item) => item.completed).length;
      return {
        ...current,
        habits,
        totals: {
          total: habits.length,
          completed: completedCount,
          remaining: habits.length - completedCount,
          percentage: habits.length ? Math.round((completedCount / habits.length) * 100) : 0,
        },
      };
    });
    try {
      await api.habits.complete(habit.id, data.date, completed);
      toast(completed ? 'Habit completed. Nicely done!' : 'Completion undone.');
    } catch (error) {
      todayResource.setData(previous);
      toast(error.message, 'error');
    } finally {
      setPendingId('');
    }
  }

  async function saveHabit(payload) {
    await api.habits.create(payload);
    setCreating(false);
    todayResource.retry();
    toast('Your new habit is ready.');
  }

  return (
    <div className="fade-in">
      <PageHeader
        eyebrow={formatDate(data?.date || todayString(), { month: 'long', year: 'numeric' })}
        title={`${greeting()}, Suhaib`}
        description="A little progress, repeated consistently, adds up."
        action={<button className="btn-primary" onClick={() => setCreating(true)}><Plus size={17} /> Add habit</button>}
      />
      {todayResource.loading ? <LoadingState rows={3} /> : todayResource.error ? <ErrorState message={todayResource.error} onRetry={todayResource.retry} /> : (
        <>
          <section className="card mb-6 flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex items-start gap-4">
              <span className="rounded-2xl bg-emerald-50 p-3.5 text-emerald-600 dark:bg-emerald-950/50"><Sparkles size={21} /></span>
              <div>
                <p className="text-sm font-semibold">Today's overview</p>
                <p className="mt-1 text-sm leading-6 text-muted">{data?.totals.total ? `${data.totals.completed} of ${data.totals.total} habits completed. Keep your rhythm.` : 'No habits scheduled for today. Make room for a little breathing space.'}</p>
                <div className="mt-4 flex flex-wrap gap-5 text-xs text-muted">
                  <span><b className="mr-1 text-ink dark:text-white">{data?.totals.total || 0}</b> scheduled</span>
                  <span><b className="mr-1 text-emerald-600">{data?.totals.completed || 0}</b> completed</span>
                  <span><b className="mr-1 text-ink dark:text-white">{data?.totals.remaining || 0}</b> remaining</span>
                </div>
              </div>
            </div>
            <ProgressRing percentage={data?.totals.percentage || 0} />
          </section>

          <div className="mb-3 flex items-center justify-between">
            <div><h2 className="text-base font-semibold">Today's habits</h2><p className="mt-0.5 text-xs text-muted">{data?.date ? formatDate(data.date) : ''}</p></div>
            <Link to="/habits" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400">All habits <ArrowUpRight size={14} /></Link>
          </div>
          {data?.habits.length ? (
            <div className="space-y-2.5">
              {data.habits.map((habit) => (
                <article key={habit.id} className={`card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5 hover:shadow-card sm:px-5 ${habit.completed ? 'opacity-75' : ''}`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${habit.color}18`, color: habit.color }}><HabitIcon name={habit.icon} size={19} /></span>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-semibold ${habit.completed ? 'text-muted line-through' : ''}`}>{habit.name}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      {habit.category_name && <span>{habit.category_name}</span>}
                      {habit.target_minutes && <span>{habit.target_minutes} min</span>}
                      {habit.reminder_enabled && habit.reminder_time && <span className="inline-flex items-center gap-1"><Clock3 size={12} />{habit.reminder_time.slice(0, 5)}</span>}
                    </p>
                  </div>
                  <button disabled={pendingId === habit.id} onClick={() => toggleCompletion(habit)} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition ${habit.completed ? 'border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600' : 'border-[#dfe7e0] text-transparent hover:border-emerald-500 hover:text-emerald-500 dark:border-[#344138]'}`} aria-label={habit.completed ? `Undo ${habit.name}` : `Complete ${habit.name}`}>
                    {habit.completed ? <Check size={17} /> : <CircleCheck size={19} />}
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="card">
              <EmptyState icon={CircleCheck} title="You're off today!" description="Enjoy your rest. Consistency also means knowing when to rest." action={<button className="btn-secondary" onClick={() => setCreating(true)}><Plus size={15} /> Create a habit</button>} />
            </div>
          )}
        </>
      )}
      {creating && <HabitModal
        categories={categoriesResource.data?.categories || []}
        categoriesLoading={categoriesResource.loading}
        categoriesError={categoriesResource.error}
        onRetryCategories={categoriesResource.retry}
        onClose={() => setCreating(false)}
        onSave={saveHabit}
      />}
    </div>
  );
}
