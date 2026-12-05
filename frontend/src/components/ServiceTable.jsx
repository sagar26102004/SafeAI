import { ArrowDownRight, ArrowRight, ArrowUpRight, Layers3 } from 'lucide-react';
import { formatNumber, formatPercent } from '../utils';

function Trend({ value }) {
  if (value === null) return <span className="text-slate-400">—</span>;
  if (Math.abs(value) < 0.005) return <span className="inline-flex items-center gap-1 text-slate-500"><ArrowRight size={15} /> Stable</span>;
  const positive = value > 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return <span className={`inline-flex items-center gap-1 font-medium ${positive ? 'text-emerald-600' : 'text-rose-600'}`}><Icon size={15} />{Math.abs(value * 100).toFixed(1)}%</span>;
}

export default function ServiceTable({ rows, totalUsage, query, onQueryChange }) {
  if (!rows.length) {
    return <div className="panel flex min-h-48 flex-col items-center justify-center px-5 text-center">
      <Layers3 size={22} className="text-slate-300" />
      <p className="mt-3 text-sm font-medium text-slate-700">No matching services</p>
      <p className="mt-1 text-xs text-slate-400">Try another service search or date range.</p>
      {query && <button onClick={() => onQueryChange('')} className="mt-3 text-sm font-medium text-indigo-600 hover:text-indigo-700">Clear search</button>}
    </div>;
  }
  return (
    <div className="panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              <th className="px-5 py-3.5">Service</th>
              <th className="px-5 py-3.5 text-right">Total usage</th>
              <th className="px-5 py-3.5 text-right">Avg. daily usage</th>
              <th className="px-5 py-3.5">Usage share</th>
              <th className="px-5 py-3.5">Trend</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const share = totalUsage ? row.totalRequests / totalUsage : 0;
              return <tr key={row.service} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
                <td className="px-5 py-4"><span className="font-medium text-slate-800">{row.service}</span></td>
                <td className="px-5 py-4 text-right font-medium tabular-nums text-slate-700">{formatNumber(row.totalRequests)}</td>
                <td className="px-5 py-4 text-right tabular-nums text-slate-600">{formatNumber(row.averageDailyUsage)}</td>
                <td className="px-5 py-4">
                  <div className="flex min-w-28 items-center gap-2.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.min(share * 100, 100)}%` }} /></div>
                    <span className="w-10 text-right text-xs tabular-nums text-slate-500">{formatPercent(share)}</span>
                  </div>
                </td>
                <td className="px-5 py-4 text-sm"><Trend value={row.trend} /></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
