import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((items) => [...items, { id, message, type }]);
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 3500);
  }, []);

  useEffect(() => {
    let active = true;
    api.settings.get().then(({ settings: value }) => {
      if (active) setSettings(value);
    }).catch((error) => {
      if (active) toast(`Could not load preferences: ${error.message}`, 'error');
    });
    return () => { active = false; };
  }, [toast]);

  useEffect(() => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', settings?.theme === 'dark' || (settings?.theme === 'system' && systemDark));
  }, [settings?.theme]);

  const updateSettings = useCallback(async (next) => {
    const { settings: saved } = await api.settings.update(next);
    setSettings(saved);
    return saved;
  }, []);
  const value = useMemo(() => ({ settings, setSettings, updateSettings, toast }), [settings, updateSettings, toast]);
  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="fixed right-4 top-4 z-[80] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((item) => (
          <div key={item.id} className={`fade-in rounded-xl border px-4 py-3 text-sm shadow-pop ${item.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200' : 'border-emerald-200 bg-white text-ink dark:border-emerald-900 dark:bg-[#1b2b21] dark:text-white'}`}>
            {item.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used within AppProvider');
  return value;
}
