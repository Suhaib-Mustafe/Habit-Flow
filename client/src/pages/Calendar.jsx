import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, LayoutGrid, List } from 'lucide-react';
import { api } from '../api/client.js';
import { useResource } from '../hooks/useResource.js';
import { useApp } from '../context/AppContext.jsx';
import { formatDate, monthEnd, monthStart, parseDate, shiftDate, todayString } from '../utils/dates.js';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import PageHeader from '../components/PageHeader.jsx';
import HabitIcon from '../components/HabitIcon.jsx';

const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Calendar() {
  const { settings } = useApp();
  const today = todayString();
  const [selected, setSelected] = useState(today);
  const [mode, setMode] = useState('month');
  const weekStart = settings?.week_start ?? 6;
  const focusDate = mode === 'month' ? monthStart(selected) : selected;
  const range = useMemo(() => {
    if (mode === 'month') {
      const monthFirst = monthStart(focusDate);
      const offset = (parseDate(monthFirst).getDay() - weekStart + 7) % 7;
      const from = shiftDate(monthFirst, -offset);
      return { from, to: shiftDate(from, 41) };
    }
    const offset = (parseDate(focusDate).getDay() - weekStart + 7) % 7;
    const from = shiftDate(focusDate, -offset);
    return { from, to: shiftDate(from, 6) };
  }, [focusDate, mode, weekStart]);
  const resource = useResource(() => api.calendar(range.from, range.to), [range.from, range.to]);
  const days = resource.data?.days || [];
  const selectedDay = days.find((item) => item.date === selected);
  const dateCells = mode === 'month'
    ? Array.from({ length: 42 }, (_, index) => shiftDate(range.from, index))
    : Array.from({ length: 7 }, (_, index) => shiftDate(range.from, index));
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(parseDate(focusDate));
  const weekLabels = Array.from({ length: 7 }, (_, index) => dayLabels[(weekStart + index) % 7]);

  function navigate(amount) {
    const date = parseDate(selected);
    if (mode === 'month') date.setMonth(date.getMonth() + amount, 1);
    else date.setDate(date.getDate() + amount * 7);
    const next = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    setSelected(next);
  }

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Your rhythm" title="Calendar" description="See your consistency, including the days you chose to rest." action={<div className="flex gap-2"><button className="btn-secondary px-3" aria-label="Previous period" onClick={() => navigate(-1)}><ChevronLeft size={17} /></button><button className="btn-secondary px-3" onClick={() => setSelected(today)}>Today</button><button className="btn-secondary px-3" aria-label="Next period" onClick={() => navigate(1)}><ChevronRight size={17} /></button></div>} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,.8fr)]">
        <section className="card p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">{monthLabel}</h2>
            <div className="flex rounded-xl bg-[#f3f6f3] p-1 dark:bg-[#202c24]">
              <button onClick={() => setMode('month')} className={`min-h-11 rounded-lg px-3 py-1.5 text-xs font-medium ${mode === 'month' ? 'bg-white shadow-sm dark:bg-[#344138]' : 'text-muted'}`}><LayoutGrid className="mr-1 inline" size={13} /> Month</button>
              <button onClick={() => setMode('week')} className={`min-h-11 rounded-lg px-3 py-1.5 text-xs font-medium ${mode === 'week' ? 'bg-white shadow-sm dark:bg-[#344138]' : 'text-muted'}`}><List className="mr-1 inline" size={13} /> Week</button>
            </div>
          </div>
          {resource.loading ? <LoadingState rows={5} /> : resource.error ? <ErrorState message={resource.error} onRetry={resource.retry} /> : (
            <div className="grid grid-cols-7 gap-1">
              {weekLabels.map((label, index) => <div key={`${label}-${index}`} className="pb-2 text-center text-[10px] font-semibold uppercase tracking-wide text-muted">{label}</div>)}
              {dateCells.map((date) => {
                const day = days.find((item) => item.date === date);
                const inMonth = date.slice(0, 7) === focusDate.slice(0, 7);
                return <button key={date} onClick={() => setSelected(date)} className={`relative flex min-h-[58px] flex-col items-center rounded-xl border py-2 transition sm:min-h-[78px] ${selected === date ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40' : 'border-transparent hover:bg-[#f5f8f5] dark:hover:bg-[#202c24]'} ${mode === 'month' && !inMonth ? 'opacity-35' : ''}`}>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${date === today ? 'bg-emerald-600 font-semibold text-white' : 'font-medium'}`}>{Number(date.slice(-2))}</span>
                  <span className="mt-1 flex min-h-[8px] max-w-full items-center gap-[3px]">{day?.habits.slice(0, 4).map((habit) => <i key={habit.id} className={`h-1.5 w-1.5 rounded-full ${habit.completed ? 'opacity-100' : 'opacity-40'}`} style={{ backgroundColor: habit.color }} />)}</span>
                  {day?.isRestDay && date <= today && <span className="mt-0.5 text-[8px] text-muted">rest</span>}
                </button>;
              })}
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-4 border-t border-[#edf1ed] pt-4 text-[11px] text-muted dark:border-[#29352e]">
            <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-emerald-500" /> Completed</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-emerald-500 opacity-40" /> Scheduled</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full border border-[#aab5ad]" /> Rest day</span>
          </div>
        </section>
        <section className="card min-h-[300px] p-5 sm:p-6">
          {selectedDay ? <>
            <p className="text-xs font-semibold uppercase tracking-[.13em] text-emerald-600">{selectedDay.isRestDay ? 'A day to recharge' : `${selectedDay.completedIds.length} of ${selectedDay.habits.length} complete`}</p>
            <h2 className="mt-2 text-lg font-semibold">{formatDate(selected)}</h2>
            {selectedDay.isRestDay ? <EmptyState icon={CalendarDays} title="A gentle pause" description="There are no habits scheduled for this day." /> : (
              <div className="mt-5 space-y-3">
                {selectedDay.habits.map((habit) => {
                  const missed = selectedDay.missedIds.includes(habit.id);
                  return <div key={habit.id} className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: `${habit.color}18`, color: habit.color }}><HabitIcon name={habit.icon} size={16} /></span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{habit.name}</span>
                    <span className={`text-[10px] font-semibold ${habit.completed ? 'text-emerald-600' : missed ? 'text-rose-500' : 'text-muted'}`}>{habit.completed ? 'Done' : missed ? 'Missed' : 'Upcoming'}</span>
                  </div>;
                })}
              </div>
            )}
          </> : !resource.loading && !resource.error ? <EmptyState icon={CalendarDays} title="Choose a day" description="Select any date to see its habits and history." /> : null}
        </section>
      </div>
    </div>
  );
}
