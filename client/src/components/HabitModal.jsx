import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { todayString } from '../utils/dates.js';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../api/client.js';
import { registerReminderDevice } from '../utils/reminders.js';

const weekDays = [
  { label: 'Sat', value: 6 }, { label: 'Sun', value: 0 }, { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 }, { label: 'Wed', value: 3 }, { label: 'Thu', value: 4 }, { label: 'Fri', value: 5 },
];
const palette = ['#10b981', '#6366f1', '#f59e0b', '#f97316', '#ec4899', '#0ea5e9', '#8b5cf6', '#14b8a6'];
const initialForm = {
  name: '', description: '', category_id: '', icon: 'sparkles', color: '#10b981',
  start_date: todayString(), target_minutes: '', reminder_time: '09:00', reminder_enabled: false, schedule_type: 'daily',
  weekdays: [0, 1, 2, 3, 4, 5, 6], duration_choice: 'forever', custom_duration_days: '',
};

export default function HabitModal({ habit, categories, categoriesLoading, categoriesError, onRetryCategories, onClose, onSave }) {
  const { settings, updateSettings } = useApp();
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [enablingReminder, setEnablingReminder] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!habit) {
      setForm({ ...initialForm, start_date: todayString() });
      return;
    }
    setForm({
      ...initialForm,
      ...habit,
      category_id: habit.category_id || '',
      start_date: habit.start_date || todayString(),
      target_minutes: habit.target_minutes || '',
      reminder_time: habit.reminder_time?.slice(0, 5) || '09:00',
      reminder_enabled: habit.reminder_enabled ?? Boolean(habit.reminder_time),
      schedule_type: habit.schedule_type || 'daily',
      weekdays: habit.weekdays || [0, 1, 2, 3, 4, 5, 6],
    });
  }, [habit]);

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  async function toggleReminder(enabled) {
    setError('');
    if (!enabled) {
      set('reminder_enabled', false);
      return;
    }
    setEnablingReminder(true);
    try {
      if (!('Notification' in window)) {
        throw new Error('Notifications are not supported by this browser.');
      }
      let permission = Notification.permission;
      if (permission === 'default') permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        throw new Error('Notifications are blocked. Allow them in your browser or Android settings to enable reminders.');
      }
      await registerReminderDevice();
      const currentSettings = settings || (await api.settings.get()).settings;
      if (!currentSettings.notifications_enabled) {
        await updateSettings({ ...currentSettings, notifications_enabled: true });
      }
      setForm((current) => ({
        ...current,
        reminder_enabled: true,
        reminder_time: current.reminder_time || '09:00',
      }));
    } catch (failure) {
      setError(failure.message || 'Could not enable notifications on this device.');
    } finally {
      setEnablingReminder(false);
    }
  }
  const toggleDay = (day) => setForm((current) => ({
    ...current,
    schedule_type: current.schedule_type === 'weekdays' ? 'custom' : current.schedule_type,
    weekdays: current.weekdays.includes(day)
      ? current.weekdays.filter((value) => value !== day)
      : [...current.weekdays, day].sort((a, b) => a - b),
  }));
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { duration_choice, custom_duration_days, ...habitFields } = form;
      if (form.reminder_enabled && !form.reminder_time) {
        throw new Error('Choose a reminder time or turn reminders off.');
      }
      const payload = {
        ...habitFields,
        category_id: form.category_id || null,
        target_minutes: form.target_minutes ? Number(form.target_minutes) : null,
        reminder_time: form.reminder_time || null,
        schedule_type: form.schedule_type,
      };
      if (!habit) {
        payload.duration_days = duration_choice === 'forever'
          ? null
          : duration_choice === 'custom'
            ? Number(custom_duration_days)
            : Number(duration_choice);
      }
      await onSave(payload);
    } catch (failure) {
      setError(failure.message || 'Could not save this habit.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#102018]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form onSubmit={submit} className="max-h-[94vh] w-full max-w-[610px] overflow-y-auto rounded-t-[26px] bg-white p-5 shadow-pop dark:bg-[#19231d] sm:rounded-[26px] sm:p-7">
        <div className="mb-6 flex items-start justify-between">
          <div><h2 className="text-xl font-semibold tracking-tight">{habit ? 'Edit habit' : 'Create a habit'}</h2><p className="mt-1 text-sm text-muted">Small steps, repeated with care.</p></div>
          <button type="button" className="rounded-lg p-2 text-muted hover:bg-[#f1f5f1] dark:hover:bg-[#25332a]" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="label">Habit name</span><input className="field" maxLength="120" autoFocus required value={form.name} onChange={(event) => set('name', event.target.value)} placeholder="e.g. Read for 20 minutes" /></label>
          <label className="sm:col-span-2"><span className="label">Description <span className="font-normal text-muted">(optional)</span></span><textarea className="field min-h-[76px] resize-y" value={form.description || ''} onChange={(event) => set('description', event.target.value)} placeholder="What does this habit mean to you?" /></label>
          <label><span className="label">Category</span><select className="field" value={form.category_id} onChange={(event) => set('category_id', event.target.value)}><option value="">{categoriesLoading ? 'Loading categories…' : 'No category'}</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{categoriesError && <span className="mt-1 flex items-center justify-between gap-2 text-[11px] text-rose-600"><span>{categoriesError}</span><button type="button" className="font-semibold underline" onClick={onRetryCategories}>Retry</button></span>}</label>
          <label><span className="label">Start date</span><input className="field" type="date" required value={form.start_date} onChange={(event) => set('start_date', event.target.value)} /></label>
          <label><span className="label">Daily target <span className="font-normal text-muted">(minutes)</span></span><input className="field" type="number" min="1" value={form.target_minutes} onChange={(event) => set('target_minutes', event.target.value)} placeholder="Optional" /></label>
          <fieldset className="sm:col-span-2 rounded-xl border border-[#e8ede8] p-3 dark:border-[#344138]">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={form.reminder_enabled} disabled={enablingReminder} onChange={(event) => toggleReminder(event.target.checked)} />
              Enable a reminder for this habit
            </label>
            <p className="mt-1 text-xs leading-5 text-muted">We’ll ask for notification permission only when you turn this on, so your device can show reminders while the app is closed. This also allows habit notifications in Settings.</p>
            {form.reminder_enabled && <label className="mt-3 block max-w-[220px]"><span className="label">Reminder time</span><input className="field" type="time" required value={form.reminder_time || ''} onChange={(event) => set('reminder_time', event.target.value)} /></label>}
          </fieldset>
          {!habit && <fieldset className="sm:col-span-2"><legend className="label">Habit duration</legend>
            <div className="flex flex-wrap gap-2">
              {[
                { label: '7 days', value: '7' },
                { label: '30 days', value: '30' },
                { label: 'Forever', value: 'forever' },
                { label: 'Custom', value: 'custom' },
              ].map((option) => <button
                key={option.value}
                type="button"
                aria-pressed={form.duration_choice === option.value}
                className={`min-h-11 rounded-lg px-3 py-2 text-xs font-medium ${form.duration_choice === option.value ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-[#f3f6f3] text-muted dark:bg-[#202c24]'}`}
                onClick={() => set('duration_choice', option.value)}
              >{option.label}</button>)}
            </div>
            {form.duration_choice === 'custom' && <label className="mt-3 block max-w-[220px]"><span className="label">Number of days</span><input className="field" type="number" min="1" step="1" required value={form.custom_duration_days} onChange={(event) => set('custom_duration_days', event.target.value)} placeholder="e.g. 14" /></label>}
            <p className="mt-2 text-xs text-muted">Duration counts calendar days, including the start date.</p>
          </fieldset>}
          <div className="sm:col-span-2"><span className="label">Color</span><div className="flex flex-wrap gap-2.5">{palette.map((color) => <button key={color} type="button" onClick={() => set('color', color)} className={`h-11 w-11 shrink-0 rounded-full ring-offset-2 transition dark:ring-offset-[#19231d] ${form.color === color ? 'ring-2 ring-ink dark:ring-white' : ''}`} style={{ backgroundColor: color }} aria-label={`Choose ${color}`} />)}</div></div>
          <fieldset className="sm:col-span-2"><legend className="label">Schedule</legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={`min-h-11 rounded-lg px-3 py-2 text-xs font-medium ${form.schedule_type === 'daily' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-[#f3f6f3] text-muted dark:bg-[#202c24]'}`} onClick={() => { set('schedule_type', 'daily'); set('weekdays', [0, 1, 2, 3, 4, 5, 6]); }}>Every day</button>
              <button type="button" className={`min-h-11 rounded-lg px-3 py-2 text-xs font-medium ${form.schedule_type !== 'daily' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-[#f3f6f3] text-muted dark:bg-[#202c24]'}`} onClick={() => { set('schedule_type', 'custom'); if (form.schedule_type === 'daily') set('weekdays', []); }}>Specific days</button>
              {form.schedule_type !== 'daily' && <div className="mt-2 flex w-full flex-wrap gap-2">{weekDays.map((day) => <button key={day.value} type="button" onClick={() => toggleDay(day.value)} className={`h-11 min-w-11 rounded-lg border px-2 text-xs font-semibold ${form.weekdays.includes(day.value) ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'border-[#e5ebe6] text-muted dark:border-[#344138]'}`}>{day.label}</button>)}</div>}
            </div>
          </fieldset>
          {error && <p className="sm:col-span-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-200">{error}</p>}
        </div>
        <div className="mt-7 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={saving || enablingReminder}>{saving ? 'Saving…' : habit ? 'Save changes' : 'Create habit'}</button></div>
      </form>
    </div>
  );
}
