import { useMemo } from 'react';
import { Activity, Flame, Trophy } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api/client.js';
import { useResource } from '../hooks/useResource.js';
import { todayString, shiftDate } from '../utils/dates.js';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import PageHeader from '../components/PageHeader.jsx';
import HabitIcon from '../components/HabitIcon.jsx';

function MetricCard({ label, value, suffix, icon: Icon, tone }) {
  return <article className="card p-5"><div className="flex items-center justify-between"><p className="text-xs font-medium text-muted">{label}</p><span className={`rounded-xl p-2 ${tone}`}><Icon size={16} /></span></div><p className="mt-4 text-[28px] font-semibold tracking-[-.04em]">{value}<span className="ml-1 text-sm font-medium text-muted">{suffix}</span></p></article>;
}

function TrendChart({ title, description, data, monthly = false }) {
  return <section className="card p-5 sm:p-6">
    <div className="mb-5"><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-xs text-muted">{description}</p></div>
    {data.length ? <div className="h-[225px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 12, left: -20, bottom: 0 }}>
          <defs><linearGradient id={monthly ? 'monthlyRate' : 'weeklyRate'} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.22} /><stop offset="100%" stopColor="#10b981" stopOpacity={0.01} /></linearGradient></defs>
          <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#e9eeea" />
          <XAxis dataKey="period" tickFormatter={(value) => monthly ? value.slice(2) : value.slice(5)} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#829087' }} />
          <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#829087' }} />
          <Tooltip formatter={(value) => [`${value}%`, 'Completion']} labelFormatter={(value) => monthly ? value : `Week of ${value}`} contentStyle={{ borderRadius: 12, border: '1px solid #e6ece7', fontSize: 12 }} />
          <Area type="monotone" dataKey="rate" stroke="#10b981" strokeWidth={2.5} fill={`url(#${monthly ? 'monthlyRate' : 'weeklyRate'})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div> : <EmptyState title="Not enough activity yet" description="Scheduled habit progress will appear here as you go." />}
  </section>;
}

export default function Statistics() {
  const today = todayString();
  const from = shiftDate(today, -179);
  const resource = useResource(() => api.stats(from, today), [from, today]);
  const stats = resource.data;
  const chartData = useMemo(() => stats?.weekly || [], [stats]);
  return (
    <div className="fade-in">
      <PageHeader eyebrow="Your progress" title="Statistics" description="Real progress, measured over the last six months." />
      {resource.loading ? <LoadingState rows={5} /> : resource.error ? <ErrorState message={resource.error} onRetry={resource.retry} /> : stats ? <>
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <MetricCard label="Completion rate" value={stats.completionRate} suffix="%" icon={Activity} tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950" />
          <MetricCard label="Current streak" value={stats.currentStreak} suffix={stats.currentStreak === 1 ? 'day' : 'days'} icon={Flame} tone="bg-orange-50 text-orange-500 dark:bg-orange-950/40" />
          <MetricCard label="Best streak" value={stats.bestStreak} suffix={stats.bestStreak === 1 ? 'day' : 'days'} icon={Trophy} tone="bg-amber-50 text-amber-600 dark:bg-amber-950/40" />
        </div>
        <div className="mb-5 grid gap-5 xl:grid-cols-2">
          <TrendChart title="Weekly consistency" description="Completed scheduled habits by week" data={chartData} />
          <TrendChart title="Monthly overview" description="Completion rate by month" data={stats.monthly} monthly />
        </div>
        <div className="grid gap-5 xl:grid-cols-2">
          <section className="card p-5 sm:p-6">
            <h2 className="text-sm font-semibold">Habit performance</h2>
            <p className="mt-1 text-xs text-muted">Completion rate by habit</p>
            {stats.habits.length ? <div className="mt-5 space-y-5">{stats.habits.map((habit) => <div key={habit.id}>
              <div className="mb-2 flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ backgroundColor: `${habit.color}18`, color: habit.color }}><HabitIcon name={habit.icon} size={15} /></span><span className="flex-1 truncate text-xs font-medium">{habit.name}</span><span className="text-xs font-semibold">{habit.rate}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#edf1ed] dark:bg-[#29352e]"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${habit.rate}%` }} /></div>
              <p className="mt-1 text-[10px] text-muted">{habit.completed} of {habit.scheduled} scheduled completions</p>
            </div>)}</div> : <EmptyState title="No habit records yet" description="Start a habit to see its performance here." />}
          </section>
          <section className="card p-5 sm:p-6">
            <h2 className="text-sm font-semibold">Consistency map</h2><p className="mt-1 text-xs text-muted">Daily progress over the last six months</p>
            {stats.heatmap.length ? <div className="mt-5 grid grid-cols-12 gap-1.5 sm:grid-cols-[repeat(15,minmax(0,1fr))]">{stats.heatmap.map((day) => {
              const strength = day.rate ? Math.max(0.2, day.rate / 100) : 0;
              return <div key={day.date} title={`${day.date}: ${day.completed}/${day.scheduled} completed${day.isRestDay ? ' · Rest day' : ''}`} className={`aspect-square rounded-[4px] ${day.isRestDay ? 'bg-[#f0f3f0] dark:bg-[#29352e]' : ''}`} style={!day.isRestDay ? { backgroundColor: `rgba(16, 185, 129, ${strength})` } : undefined} />;
            })}</div> : <EmptyState title="Your map is ready to grow" description="Daily activity will add color to this view." />}
            <div className="mt-4 flex items-center justify-end gap-1.5 text-[10px] text-muted"><span>Less</span>{[0.15, 0.35, 0.6, 0.85, 1].map((value) => <i key={value} className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: `rgba(16,185,129,${value})` }} />)}<span>More</span></div>
          </section>
        </div>
      </> : null}
    </div>
  );
}
