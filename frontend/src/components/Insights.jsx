import { Activity, ArrowDownRight, ArrowUpRight, Lightbulb } from 'lucide-react';

const iconByType = { spike: ArrowUpRight, decline: ArrowDownRight, service: Activity };

export default function Insights({ insights }) {
  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex items-center gap-2.5">
        <div className="rounded-lg bg-amber-50 p-2 text-amber-600"><Lightbulb size={18} /></div>
        <div><h2 className="section-title">Automated insights</h2><p className="text-xs text-slate-400">Based on the selected data</p></div>
      </div>
      {insights.length ? <ul className="mt-4 divide-y divide-slate-100">
        {insights.map((insight) => {
          const Icon = iconByType[insight.type] || Activity;
          return <li key={insight.title} className="flex gap-3 py-3 first:pt-0 last:pb-0">
            <Icon size={17} className={`mt-0.5 shrink-0 ${insight.type === 'decline' ? 'text-rose-500' : 'text-indigo-500'}`} />
            <div><p className="text-sm font-medium text-slate-800">{insight.title}</p><p className="mt-0.5 text-xs leading-5 text-slate-500">{insight.detail}</p></div>
          </li>;
        })}
      </ul> : <div className="mt-5 rounded-lg bg-slate-50 px-3.5 py-3 text-sm text-slate-500">No notable spikes or declines detected in this selection.</div>}
    </section>
  );
}
