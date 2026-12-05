export default function KpiCard({ label, value, hint, icon: Icon, tone = 'indigo' }) {
  const iconTone = tone === 'amber'
    ? 'bg-amber-50 text-amber-600'
    : tone === 'emerald' ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600';
  return (
    <article className="panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</p>
        </div>
        <div className={`rounded-lg p-2.5 ${iconTone}`}><Icon size={19} /></div>
      </div>
      {hint && <p className="mt-3 text-xs text-slate-400">{hint}</p>}
    </article>
  );
}
