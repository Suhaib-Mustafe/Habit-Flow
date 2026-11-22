import { useEffect, useState } from 'react';
import { Bell, CalendarDays, Clock3, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useResource } from '../hooks/useResource.js';
import { useApp } from '../context/AppContext.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import PageHeader from '../components/PageHeader.jsx';

const defaults = {
  theme: 'system', week_start: 6, date_format: 'DD/MM/YYYY',
  notifications_enabled: false, daily_summary_enabled: false, timezone: 'Africa/Mogadishu',
};

export default function Settings() {
  const { settings: appSettings, updateSettings, toast } = useApp();
  const resource = useResource(() => api.settings.get(), []);
  const [form, setForm] = useState(defaults);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  useEffect(() => {
    if (resource.data?.settings) setForm(resource.data.settings);
    else if (appSettings) setForm(appSettings);
  }, [resource.data, appSettings]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await updateSettings(form);
      toast('Your preferences have been saved.');
      resource.retry();
    } catch (error) {
      toast(error.message, 'error');
    } finally { setSaving(false); }
  }
  async function resetData() {
    if (!window.confirm('Reset all habits and custom categories? This permanently deletes their completion history.')) return;
    setResetting(true);
    try {
      await api.reset();
      toast('Your data has been reset and default categories restored.');
    } catch (error) {
      toast(error.message, 'error');
    } finally { setResetting(false); }
  }

  if (resource.loading) return <div className="fade-in"><PageHeader eyebrow="Preferences" title="Settings" /><LoadingState rows={4} /></div>;
  if (resource.error) return <div className="fade-in"><PageHeader eyebrow="Preferences" title="Settings" /><ErrorState message={resource.error} onRetry={resource.retry} /></div>;

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Make it yours" title="Settings" description="A few small preferences to make HabitFlow feel right." />
      <form onSubmit={save} className="space-y-5">
        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950"><Sun size={18} /></span><div><h2 className="text-sm font-semibold">Appearance</h2><p className="mt-1 text-xs text-muted">Choose the look that feels comfortable.</p></div></div>
          <div className="grid gap-2 sm:grid-cols-3">{[
            { value: 'light', label: 'Light', icon: Sun },
            { value: 'dark', label: 'Dark', icon: Moon },
            { value: 'system', label: 'System', icon: Clock3 },
          ].map(({ value, label, icon: Icon }) => <button key={value} type="button" onClick={() => setForm({ ...form, theme: value })} className={`flex items-center gap-3 rounded-xl border p-3.5 text-sm transition ${form.theme === value ? 'border-emerald-500 bg-emerald-50/50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300' : 'border-[#e8ede8] text-muted dark:border-[#344138]'}`}><Icon size={17} />{label}<span className={`ml-auto h-4 w-4 rounded-full border ${form.theme === value ? 'border-[5px] border-emerald-500' : 'border-[#c9d2cb]'}`} /></button>)}</div>
        </section>
        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-sky-50 p-2.5 text-sky-600 dark:bg-sky-950/40"><CalendarDays size={18} /></span><div><h2 className="text-sm font-semibold">Date & time</h2><p className="mt-1 text-xs text-muted">Keep your schedule in step with your local day.</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className="label">Week starts on</span><select className="field" value={form.week_start} onChange={(event) => setForm({ ...form, week_start: Number(event.target.value) })}><option value="0">Sunday</option><option value="1">Monday</option><option value="6">Saturday</option><option value="2">Tuesday</option><option value="3">Wednesday</option><option value="4">Thursday</option><option value="5">Friday</option></select></label>
            <label><span className="label">Date format</span><select className="field" value={form.date_format} onChange={(event) => setForm({ ...form, date_format: event.target.value })}><option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option></select></label>
            <label className="sm:col-span-2"><span className="label">Timezone</span><input className="field" required value={form.timezone} onChange={(event) => setForm({ ...form, timezone: event.target.value })} placeholder="Africa/Mogadishu" /><span className="mt-1 block text-[11px] text-muted">Use an IANA timezone, for example Africa/Mogadishu or America/New_York.</span></label>
          </div>
        </section>
        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-3"><span className="rounded-xl bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-950/40"><Bell size={18} /></span><div><h2 className="text-sm font-semibold">Reminders</h2><p className="mt-1 text-xs text-muted">Choose which notification preferences to keep.</p></div></div>
          <label className="flex items-center justify-between gap-4 border-b border-[#edf1ed] py-3 dark:border-[#29352e]"><span><span className="block text-sm font-medium">Habit notifications</span><span className="mt-1 block text-xs text-muted">Master switch for all individual habit reminders.</span></span><input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={form.notifications_enabled} onChange={(event) => setForm({ ...form, notifications_enabled: event.target.checked })} /></label>
          <label className="flex items-center justify-between gap-4 py-3"><span><span className="block text-sm font-medium">Daily summary</span><span className="mt-1 block text-xs text-muted">A gentle recap of your day.</span></span><input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={form.daily_summary_enabled} onChange={(event) => setForm({ ...form, daily_summary_enabled: event.target.checked })} /></label>
          <p className="text-[11px] text-muted">These preferences are saved to your account. Daily summary delivery is not configured.</p>
        </section>
        <div className="flex justify-end"><button className="btn-primary min-w-[145px]" disabled={saving}>{saving ? 'Saving…' : 'Save preferences'}</button></div>
      </form>
      <section className="mt-8 rounded-2xl border border-rose-200 bg-rose-50/60 p-5 dark:border-rose-900/70 dark:bg-rose-950/20 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center"><div className="flex-1"><div className="flex items-center gap-2 text-rose-700 dark:text-rose-300"><Trash2 size={16} /><h2 className="text-sm font-semibold">Reset data</h2></div><p className="mt-1.5 text-xs leading-5 text-rose-700/80 dark:text-rose-200/70">Delete all habits, schedules, and completion history, then restore the default categories. This cannot be undone.</p></div><button type="button" className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-300 px-3.5 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950" disabled={resetting} onClick={resetData}><RotateCcw size={14} />{resetting ? 'Resetting…' : 'Reset all data'}</button></div>
      </section>
    </div>
  );
}
