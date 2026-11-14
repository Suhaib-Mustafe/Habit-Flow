import { AlertCircle, LoaderCircle, RefreshCw } from 'lucide-react';

export function LoadingState({ rows = 4 }) {
  return (
    <div className="space-y-3" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="card h-[76px] animate-pulse bg-[#f0f3f0] dark:bg-[#202c24]" />
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-12 text-center">
      <span className="mb-3 rounded-full bg-rose-50 p-3 text-rose-600 dark:bg-rose-950/50"><AlertCircle size={21} /></span>
      <p className="font-semibold">We couldn’t load this right now</p>
      <p className="mt-1 max-w-md text-sm text-muted">{message}</p>
      <button className="btn-secondary mt-5" onClick={onRetry}><RefreshCw size={15} /> Try again</button>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
      {Icon && <span className="mb-4 rounded-2xl bg-emerald-50 p-3.5 text-emerald-600 dark:bg-emerald-950/50"><Icon size={22} /></span>}
      <p className="font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm leading-6 text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner() {
  return <LoaderCircle className="animate-spin" size={18} />;
}
