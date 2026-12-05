import { Activity, CalendarDays } from 'lucide-react';

export default function Header({ startDate, endDate, onDateChange }) {
  return (
    <header className="flex flex-col justify-between gap-5 border-b border-slate-200/80 px-5 py-5 sm:px-8 lg:flex-row lg:items-center lg:px-10">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
          <Activity size={20} strokeWidth={2.3} />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">Operations analytics</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Service Usage Overview</h1>
          <p className="mt-1 text-sm text-slate-500">Monitor traffic patterns and service performance across your platform.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
        <CalendarDays size={17} className="text-slate-400" />
        <label className="sr-only" htmlFor="start-date">Start date</label>
        <input id="start-date" type="date" value={startDate} max={endDate || undefined} onChange={(event) => onDateChange('startDate', event.target.value)} className="date-input" />
        <span className="text-xs text-slate-400">to</span>
        <label className="sr-only" htmlFor="end-date">End date</label>
        <input id="end-date" type="date" value={endDate} min={startDate || undefined} onChange={(event) => onDateChange('endDate', event.target.value)} className="date-input" />
      </div>
    </header>
  );
}
