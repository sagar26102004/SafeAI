import { AlertCircle, LoaderCircle } from 'lucide-react';

export function LoadingState() {
  return <div className="flex min-h-[65vh] items-center justify-center"><div className="flex items-center gap-3 text-sm text-slate-500"><LoaderCircle className="animate-spin text-indigo-600" size={19} />Loading service analytics…</div></div>;
}

export function ErrorState({ message, onRetry }) {
  return <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-5 text-center">
    <div className="rounded-full bg-rose-50 p-3 text-rose-600"><AlertCircle size={22} /></div>
    <h2 className="mt-4 text-lg font-semibold text-slate-900">Couldn’t load dashboard data</h2>
    <p className="mt-2 text-sm leading-6 text-slate-500">{message || 'Check that the Express API is running, then try again.'}</p>
    <button onClick={onRetry} className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">Try again</button>
  </div>;
}
