import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext.jsx';
import AppLayout from './components/AppLayout.jsx';
import { LoadingState } from './components/States.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Habits = lazy(() => import('./pages/Habits.jsx'));
const Categories = lazy(() => import('./pages/Categories.jsx'));
const Calendar = lazy(() => import('./pages/Calendar.jsx'));
const Statistics = lazy(() => import('./pages/Statistics.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const Coach = lazy(() => import('./pages/Coach.jsx'));

function RoutedApp() {
  return <Suspense fallback={<div className="p-8"><LoadingState rows={3} /></div>}><Routes><Route element={<AppLayout />}>
      <Route path="/" element={<Dashboard />} />
      <Route path="/habits" element={<Habits />} />
      <Route path="/categories" element={<Categories />} />
      <Route path="/calendar" element={<Calendar />} />
      <Route path="/statistics" element={<Statistics />} />
      <Route path="/coach" element={<Coach />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route></Routes></Suspense>;
}

export default function App() {
  return <AppProvider><RoutedApp /></AppProvider>;
}
