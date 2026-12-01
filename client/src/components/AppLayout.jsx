import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, CalendarDays, ChevronDown, FolderKanban, LayoutDashboard, ListChecks, Menu, Moon, Settings as SettingsIcon, Sparkles, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

const navigation = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/habits', label: 'All Habits', icon: ListChecks },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/statistics', label: 'Statistics', icon: BarChart3 },
  { to: '/coach', label: 'AI Coach', icon: Sparkles },
  { to: '/categories', label: 'Categories', icon: FolderKanban },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

export default function AppLayout() {
  const { settings, updateSettings, toast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDark = settings?.theme === 'dark';

  async function toggleTheme() {
    const next = { ...(settings || {}), theme: isDark ? 'light' : 'dark' };
    try { await updateSettings(next); }
    catch (error) { toast(error.message, 'error'); }
  }

  return (
    <div className="min-h-screen bg-[#f7f9f7] dark:bg-[#111915]">
      {mobileOpen && <button className="fixed inset-0 z-30 bg-black/35 md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-[#e9eeea] bg-white px-4 py-5 transition-transform dark:border-[#29352e] dark:bg-[#17211b] md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="mb-10 flex items-center justify-between px-2">
          <NavLink to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white"><span className="text-lg font-bold">h</span></span>
            <span className="text-[17px] font-semibold tracking-[-.04em]">Habit<span className="text-emerald-600">Flow</span></span>
          </NavLink>
          <button className="h-11 w-11 rounded-lg p-0 text-muted md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.15em] text-[#9aa69e]">Workspace</p>
        <nav className="space-y-1">
          {navigation.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${isActive ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : 'text-[#68766e] hover:bg-[#f5f7f5] hover:text-ink dark:text-[#a5b3aa] dark:hover:bg-[#202c24] dark:hover:text-white'}`}><Icon size={17} strokeWidth={1.8} /><span className="flex-1">{label}</span></NavLink>)}
        </nav>
        <div className="mt-auto">
          <div className="mb-3 rounded-xl bg-[#f7f9f7] p-3 dark:bg-[#202c24]">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">A gentle reminder</p>
            <p className="mt-1 text-xs leading-5 text-[#59675f] dark:text-[#bac6be]">Showing up matters more than showing off.</p>
          </div>
          <button onClick={toggleTheme} className="mb-3 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#68766e] hover:bg-[#f5f7f5] dark:text-[#a5b3aa] dark:hover:bg-[#202c24]"><span className="text-emerald-600">{isDark ? <Sun size={16} /> : <Moon size={16} />}</span>{isDark ? 'Light appearance' : 'Dark appearance'}<ChevronDown className="ml-auto rotate-[-90deg]" size={13} /></button>
          <div className="flex items-center gap-3 border-t border-[#edf1ed] px-2 pt-4 dark:border-[#29352e]">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dcefe5] text-xs font-bold text-emerald-700">S</span>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">Suhaib Mustaphe</p><p className="mt-0.5 truncate text-[10px] text-muted">demo@habitflow.app</p></div>
          </div>
        </div>
      </aside>
      <div className="min-h-screen md:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-14 items-center border-b border-[#e9eeea]/80 bg-[#f7f9f7]/90 px-4 backdrop-blur dark:border-[#29352e] dark:bg-[#111915]/90 md:hidden">
          <button className="h-11 w-11 rounded-lg p-0 text-muted" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={19} /></button>
          <span className="ml-3 text-sm font-semibold">Habit<span className="text-emerald-600">Flow</span></span>
        </header>
        <main className="mx-auto max-w-[1250px] px-4 py-6 sm:px-7 sm:py-9 lg:px-10"><Outlet /></main>
      </div>
    </div>
  );
}
