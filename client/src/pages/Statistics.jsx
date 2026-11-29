import { useMemo, useState } from 'react';
import {
  Activity, CalendarDays, Check, CircleX, Flame, Lightbulb, Minus,
  Target, TrendingDown, TrendingUp, Trophy,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api/client.js';
import { useApp } from '../context/AppContext.jsx';
import { useResource } from '../hooks/useResource.js';
import { formatDate, shiftDate, shiftMonth, todayString } from '../utils/dates.js';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import PageHeader from '../components/PageHeader.jsx';
import HabitIcon from '../components/HabitIcon.jsx';

const ranges = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '3m', label: 'Last 3 months' },
  { value: '6m', label: 'Last 6 months' },
  { value: '12m', label: 'Last 12 months' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom range' },
];

function getRangeStart(range, today) {
  if (range === '7') return shiftDate(today, -6);
  if (range === '30') return shiftDate(today, -29);
  if (range === '3m') return shiftDate(shiftMonth(today, -3), 1);
  if (range === '6m') return shiftDate(shiftMonth(today, -6), 1);
  if (range === '12m') return shiftDate(shiftMonth(today, -12), 1);
  return today;
}

function formatChange(change, label) {
  if (change == null) return `${label} comparison needs more history.`;
  if (change === 0) return `No change from ${label}.`;
  return `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)} percentage points from ${label}.`;
}

function TrendText({ direction, change }) {
  const Icon = direction === 'improving' ? TrendingUp : direction === 'declining' ? TrendingDown : Minus;
  const color = direction === 'improving' ? 'text-emerald-600 dark:text-emerald-400' : direction === 'declining' ? 'text-amber-600 dark:text-amber-400' : 'text-muted';
  return <span className={`inline-flex items-center gap-1 text-[11px] font-medium capitalize ${color}`}><Icon size={13} />{direction}{change != null ? ` ${change > 0 ? '+' : ''}${change} pp` : ''}</span>;
}

function MetricCard({ label, value, suffix, description, icon: Icon, tone }) {
  return (
    <article className="card min-w-0 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted">{label}</p>
        <span className={`shrink-0 rounded-xl p-2 ${tone}`}><Icon size={16} /></span>
      </div>
      <p className="mt-4 truncate text-[26px] font-semibold tracking-[-.04em]">{value}<span className="ml-1 text-sm font-medium text-muted">{suffix}</span></p>
      <p className="mt-1 text-[11px] leading-4 text-muted">{description}</p>
    </article>
  );
}

function ProgressChart({ data, monthly = false }) {
  const chartData = data.slice(monthly ? -12 : -10);
  return (
    <div>
      {chartData.length ? <div className="h-[210px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 12, left: -20, bottom: 0 }}>
            <defs><linearGradient id={monthly ? 'monthlyProgress' : 'weeklyProgress'} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.22} /><stop offset="100%" stopColor="#10b981" stopOpacity={0.01} /></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#e9eeea" />
            <XAxis dataKey="period" tickFormatter={(value) => monthly ? value.slice(2) : value.slice(5)} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#829087' }} />
            <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#829087' }} />
            <Tooltip formatter={(value) => [`${value}%`, 'Completion']} labelFormatter={(value) => monthly ? value : `Week of ${value}`} contentStyle={{ borderRadius: 12, border: '1px solid #e6ece7', fontSize: 12 }} />
            <Area type="monotone" dataKey="rate" stroke="#10b981" strokeWidth={2.5} fill={`url(#${monthly ? 'monthlyProgress' : 'weeklyProgress'})`} />
          </AreaChart>
        </ResponsiveContainer>
      </div> : <EmptyState title="Not enough activity yet" description="Progress will appear as scheduled habits come due." />}
    </div>
  );
}

function getInsights(stats) {
  const insights = [];
  const sampledHabits = stats.habits.filter((habit) => habit.scheduled >= 3);
  const strongest = [...sampledHabits].sort((a, b) => b.rate - a.rate)[0];
  const weakest = [...sampledHabits].sort((a, b) => a.rate - b.rate)[0];
  if (strongest && strongest.rate >= 80) {
    insights.push(`${strongest.name} is your strongest habit at ${strongest.rate}% across ${strongest.scheduled} scheduled days. Keep building on that routine.`);
  }
  if (weakest && weakest.rate < 70 && weakest.id !== strongest?.id) {
    insights.push(`${weakest.name} is your biggest opportunity at ${weakest.rate}%. Try making the next scheduled session smaller and easier to start.`);
  }
  const missedWeekday = stats.patterns.highestMissedDays.find((day) => day.scheduled >= 3 && day.missed >= 2);
  if (missedWeekday) {
    insights.push(`You missed ${missedWeekday.missed} scheduled habits on ${missedWeekday.day}s in this range. Consider whether that day needs a lighter routine.`);
  }
  if (stats.comparison.current.scheduled >= 3 && stats.comparison.previous.scheduled >= 3 && stats.comparison.change !== 0) {
    insights.push(`Your completion rate is ${stats.comparison.change > 0 ? 'up' : 'down'} ${Math.abs(stats.comparison.change)} percentage points compared with the previous matching period.`);
  }
  if (!insights.length) {
    return ['A little more scheduled history will reveal useful patterns. Keep logging the habits that are due.'];
  }
  return insights.slice(0, 3);
}

export default function Statistics() {
  const { settings } = useApp();
  const today = todayString(settings?.timezone);
  const [range, setRange] = useState('30');
  const [customFrom, setCustomFrom] = useState(getRangeStart('30', today));
  const [customTo, setCustomTo] = useState(today);
  const [selectedHabit, setSelectedHabit] = useState(null);
  const from = range === 'all' ? '' : range === 'custom' ? customFrom : getRangeStart(range, today);
  const to = range === 'custom' ? customTo : today;
  const validCustomRange = range !== 'custom' || (customFrom && customTo && customFrom <= customTo);
  const resource = useResource(
    () => validCustomRange ? api.stats(from, to, range === 'all') : Promise.resolve(null),
    [from, to, range, validCustomRange],
  );
  const stats = resource.data;
  const insights = useMemo(() => stats ? getInsights(stats) : [], [stats]);
  const dailyRows = stats?.heatmap.slice(-7) || [];
  const missedHabits = stats?.habits.filter((habit) => habit.missed > 0).sort((a, b) => b.missed - a.missed) || [];
  const currentWeek = stats?.weeklySummary.current;
  const currentMonth = stats?.monthlySummary.current;
  const filterAction = (
    <label className="flex items-center gap-2">
      <span className="sr-only">Statistics date range</span>
      <CalendarDays size={15} className="text-muted" />
      <select className="field w-auto min-w-[145px] py-2 text-xs" value={range} onChange={(event) => setRange(event.target.value)}>
        {ranges.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
    </label>
  );

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Your progress" title="Statistics" description="A clear picture of what’s working and where to focus next." action={filterAction} />
      {range === 'custom' && <div className="mb-5 flex flex-wrap items-end gap-3">
        <label><span className="label">From</span><input className="field w-auto" type="date" max={today} value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} /></label>
        <label><span className="label">To</span><input className="field w-auto" type="date" max={today} value={customTo} onChange={(event) => setCustomTo(event.target.value)} /></label>
        {!validCustomRange && <p className="pb-2 text-xs text-rose-600">Choose a start date before the end date.</p>}
      </div>}
      {resource.loading ? <LoadingState rows={5} /> : resource.error ? <ErrorState message={resource.error} onRetry={resource.retry} /> : !validCustomRange ? null : stats ? <>
        <section className="mb-5">
          <div className="mb-3"><h2 className="text-sm font-semibold">How you’re doing</h2><p className="mt-1 text-xs text-muted">Scheduled occurrences only; today is not counted as missed until the day is over.</p></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
            <MetricCard label="Completion rate" value={stats.completionRate} suffix="%" description="Completed out of all scheduled occurrences." icon={Activity} tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950" />
            <MetricCard label="Completed" value={stats.totals.completed} suffix="" description="Habit sessions completed in this range." icon={Check} tone="bg-sky-50 text-sky-600 dark:bg-sky-950/40" />
            <MetricCard label="Missed" value={stats.totals.missed} suffix="" description="Past scheduled sessions left incomplete." icon={CircleX} tone="bg-rose-50 text-rose-600 dark:bg-rose-950/40" />
            <MetricCard label="Current streak" value={stats.currentStreak} suffix={stats.currentStreak === 1 ? 'day' : 'days'} description="Consecutive days all due habits were done." icon={Flame} tone="bg-orange-50 text-orange-500 dark:bg-orange-950/40" />
            <MetricCard label="Best streak" value={stats.bestStreak} suffix={stats.bestStreak === 1 ? 'day' : 'days'} description="Your longest run of fully completed days." icon={Trophy} tone="bg-amber-50 text-amber-600 dark:bg-amber-950/40" />
            <MetricCard label="Active habits" value={stats.activeHabits} suffix="" description="Paused and archived habits are excluded." icon={Target} tone="bg-violet-50 text-violet-600 dark:bg-violet-950/40" />
          </div>
        </section>

        <section className="card mb-5 p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div><h2 className="text-sm font-semibold">Daily progress</h2><p className="mt-1 text-xs text-muted">Completed versus scheduled habits for recent days in this range.</p></div>
            <span className="text-xs text-muted">Past scheduled misses only</span>
          </div>
          {dailyRows.length ? <div className="space-y-3">
            {dailyRows.map((day) => {
              const successful = day.scheduled > 0 && day.completed === day.scheduled;
              const unsuccessful = day.missed > 0;
              return <div key={day.date} className="grid grid-cols-[minmax(90px,1fr)_auto] items-center gap-x-3 gap-y-2 sm:grid-cols-[minmax(135px,1fr)_2fr_auto]">
                <span className="truncate text-xs font-medium">{formatDate(day.date, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                <div className={`h-2 overflow-hidden rounded-full sm:col-start-2 ${day.scheduled ? 'bg-[#edf1ed] dark:bg-[#29352e]' : 'bg-[#f5f6f5] dark:bg-[#202a23]'}`}>
                  {day.scheduled > 0 && <div className={`h-full rounded-full ${successful ? 'bg-emerald-500' : unsuccessful ? 'bg-amber-500' : 'bg-emerald-400'}`} style={{ width: `${day.rate}%` }} />}
                </div>
                <span className={`text-right text-[11px] font-medium ${unsuccessful ? 'text-amber-700 dark:text-amber-300' : successful ? 'text-emerald-700 dark:text-emerald-300' : 'text-muted'}`}>
                  {day.scheduled ? `${day.completed}/${day.scheduled} · ${day.rate}%` : 'No habits due'}
                </span>
              </div>;
            })}
          </div> : <EmptyState title="No scheduled habits in this range" description="Try another date range or start an active habit." />}
          <div className="mt-4 flex flex-wrap gap-4 text-[10px] text-muted"><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-emerald-500" />All completed</span><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-amber-500" />Missed scheduled habits</span></div>
        </section>

        <div className="mb-5 grid gap-5 xl:grid-cols-2">
          <section className="card p-5 sm:p-6">
            <div className="mb-4"><h2 className="text-sm font-semibold">Weekly progress</h2><p className="mt-1 text-xs text-muted">Completion rate by week within your selected range.</p></div>
            {currentWeek ? <>
              <p className="text-2xl font-semibold tracking-tight">{currentWeek.rate}% <span className="text-sm font-medium text-muted">for week of {formatDate(currentWeek.period, { month: 'short', day: 'numeric' })}</span></p>
              <p className="mt-1 text-xs text-muted">{currentWeek.completed} completed out of {currentWeek.scheduled} scheduled · {formatChange(stats.weeklySummary.change, 'the previous week')}</p>
            </> : <p className="text-sm text-muted">Not enough scheduled history for a weekly comparison.</p>}
            <div className="mt-5"><ProgressChart data={stats.weekly} /></div>
          </section>
          <section className="card p-5 sm:p-6">
            <div className="mb-4"><h2 className="text-sm font-semibold">Monthly progress</h2><p className="mt-1 text-xs text-muted">Completion rate and scheduled sessions by month.</p></div>
            {currentMonth ? <>
              <p className="text-2xl font-semibold tracking-tight">{currentMonth.rate}% <span className="text-sm font-medium text-muted">for {formatDate(`${currentMonth.period}-01`, { month: 'long', year: 'numeric' })}</span></p>
              <p className="mt-1 text-xs text-muted">{currentMonth.completed} completed · {currentMonth.missed} missed · {formatChange(stats.monthlySummary.change, 'the previous month')}</p>
            </> : <p className="text-sm text-muted">No monthly activity in this range yet.</p>}
            <div className="mt-5"><ProgressChart data={stats.monthly} monthly /></div>
          </section>
        </div>

        <div className="mb-5 grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
          <section className="card p-5 sm:p-6">
            <div className="mb-4"><h2 className="text-sm font-semibold">Habit analysis</h2><p className="mt-1 text-xs text-muted">Select a habit to see its schedule history and personal streaks.</p></div>
            {stats.habits.length ? <div className="space-y-2">
              {stats.habits.map((habit) => <div key={habit.id} className="rounded-xl border border-[#edf1ed] p-3 dark:border-[#29352e]">
                <button type="button" className="flex min-h-11 w-full items-center gap-2.5 text-left" aria-expanded={selectedHabit === habit.id} onClick={() => setSelectedHabit(selectedHabit === habit.id ? null : habit.id)}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${habit.color}18`, color: habit.color }}><HabitIcon name={habit.icon} size={15} /></span>
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">{habit.name}</span>
                  <span className="text-xs font-semibold">{habit.scheduled ? `${habit.rate}%` : '—'}</span>
                  <span className="hidden text-[10px] text-muted sm:inline">{habit.completed}/{habit.scheduled}</span>
                  <span className="text-muted">{selectedHabit === habit.id ? '−' : '+'}</span>
                </button>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#edf1ed] dark:bg-[#29352e]"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${habit.rate}%` }} /></div>
                {selectedHabit === habit.id && <div className="mt-3 border-t border-[#edf1ed] pt-3 dark:border-[#29352e]">
                  <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <p><span className="block text-muted">Completed / due</span><strong className="mt-1 block">{habit.completed} / {habit.scheduled}</strong></p>
                    <p><span className="block text-muted">Missed</span><strong className="mt-1 block">{habit.missed} scheduled</strong></p>
                    <p><span className="block text-muted">Current streak</span><strong className="mt-1 block">{habit.currentStreak} days</strong></p>
                    <p><span className="block text-muted">Best streak</span><strong className="mt-1 block">{habit.bestStreak} days</strong></p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><TrendText direction={habit.trend} change={habit.trendChange} /><span className="text-[10px] text-muted">Trend compares the first and second half of this range.</span></div>
                  {habit.occurrences.length ? <div className="mt-3">
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted">Recent scheduled history</p>
                    <div className="flex flex-wrap gap-1.5">{habit.occurrences.slice(-14).map((occurrence) => <span key={occurrence.date} title={`${formatDate(occurrence.date)}: ${occurrence.completed ? 'completed' : occurrence.date < stats.today ? 'missed' : 'still due'}`} className={`rounded-md px-2 py-1 text-[10px] ${occurrence.completed ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : occurrence.date < stats.today ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{formatDate(occurrence.date, { month: 'short', day: 'numeric' })} {occurrence.completed ? '✓' : occurrence.date < stats.today ? '·' : '…'}</span>)}</div>
                  </div> : <p className="mt-3 text-xs text-muted">No scheduled occurrences for this habit in the selected range.</p>}
                </div>}
              </div>)}
            </div> : <EmptyState title="No active habits to analyze" description="Paused and archived habits are not included in the active progress view." />}
          </section>

          <div className="space-y-5">
            <section className="card p-5 sm:p-6">
              <div className="mb-4"><h2 className="text-sm font-semibold">Consistency patterns</h2><p className="mt-1 text-xs text-muted">Patterns appear only after at least three scheduled occurrences.</p></div>
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-[11px] text-muted">Best weekday</p><p className="mt-1 text-sm font-semibold">{stats.patterns.bestWeekday?.day || 'Not enough data'}</p>{stats.patterns.bestWeekday && <p className="text-[10px] text-muted">{stats.patterns.bestWeekday.rate}% completion</p>}</div>
                <div><p className="text-[11px] text-muted">Hardest weekday</p><p className="mt-1 text-sm font-semibold">{stats.patterns.worstWeekday?.day || 'Not enough data'}</p>{stats.patterns.worstWeekday && <p className="text-[10px] text-muted">{stats.patterns.worstWeekday.rate}% completion</p>}</div>
                <div><p className="text-[11px] text-muted">Most consistent habit</p><p className="mt-1 truncate text-sm font-semibold">{stats.patterns.mostConsistentHabit?.name || 'Not enough data'}</p>{stats.patterns.mostConsistentHabit && <p className="text-[10px] text-muted">{stats.patterns.mostConsistentHabit.rate}% completion</p>}</div>
                <div><p className="text-[11px] text-muted">Needs more support</p><p className="mt-1 truncate text-sm font-semibold">{stats.patterns.leastConsistentHabit?.name || 'Not enough data'}</p>{stats.patterns.leastConsistentHabit && <p className="text-[10px] text-muted">{stats.patterns.leastConsistentHabit.rate}% completion</p>}</div>
              </div>
              {stats.patterns.highestMissedDates.length > 0 && <div className="mt-4 border-t border-[#edf1ed] pt-3 dark:border-[#29352e]"><p className="mb-2 text-[11px] font-medium">Dates with the most missed habits</p><div className="flex flex-wrap gap-2">{stats.patterns.highestMissedDates.map((day) => <span key={day.date} className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{formatDate(day.date, { month: 'short', day: 'numeric' })} · {day.missed} missed</span>)}</div></div>}
            </section>

            <section className="card p-5 sm:p-6">
              <div className="mb-4"><h2 className="text-sm font-semibold">Missed habits</h2><p className="mt-1 text-xs text-muted">Past scheduled occurrences only; unscheduled and future days are left out.</p></div>
              {missedHabits.length ? <div className="space-y-3">
                {missedHabits.map((habit) => <div key={habit.id} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${habit.color}18`, color: habit.color }}><HabitIcon name={habit.icon} size={14} /></span>
                  <div className="min-w-0 flex-1"><div className="flex items-baseline justify-between gap-2"><p className="truncate text-xs font-medium">{habit.name}</p><span className="shrink-0 text-[10px] text-muted">{habit.missed} missed · {habit.rate}%</span></div>
                    <p className="mt-1 text-[10px] leading-4 text-muted">Recent missed: {habit.missedDates.length ? habit.missedDates.map((date) => formatDate(date, { month: 'short', day: 'numeric' })).join(', ') : 'None in this range'}. A smaller next step may make this easier to return to.</p>
                  </div>
                </div>)}
              </div> : <EmptyState title="No missed habits in this range" description="Your scheduled habits are on track. Keep going at a pace that works for you." />}
            </section>
          </div>
        </div>

        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2"><span className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-950/40"><Lightbulb size={16} /></span><div><h2 className="text-sm font-semibold">Your next best step</h2><p className="mt-1 text-xs text-muted">Insights based only on your scheduled habit history in this range.</p></div></div>
          <ul className="space-y-2.5">{insights.map((insight) => <li key={insight} className="flex gap-2.5 text-xs leading-5 text-muted"><span className="mt-1 text-emerald-600">•</span><span>{insight}</span></li>)}</ul>
        </section>
      </> : null}
    </div>
  );
}
