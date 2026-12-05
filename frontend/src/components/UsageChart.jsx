import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Activity } from 'lucide-react';
import { formatCompact } from '../utils';

const dateLabel = (value) => new Date(`${value}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-lg">
      <p className="text-xs text-slate-500">{dateLabel(label)}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{payload[0].value.toLocaleString()} requests</p>
    </div>
  );
}

export default function UsageChart({ data, service }) {
  return (
    <section className="panel min-w-0 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="section-title">Daily usage trend</h2>
          <p className="mt-1 text-sm text-slate-500">Requests per day{service ? ` · ${service}` : ' across all services'}</p>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700">
          <Activity size={14} /> Requests
        </div>
      </div>
      {data.length ? (
        <div className="h-64 w-full sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="#edf0f5" vertical={false} />
              <XAxis dataKey="date" tickFormatter={dateLabel} tickLine={false} axisLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} minTickGap={24} dy={10} />
              <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} width={48} />
              <Tooltip content={<ChartTooltip />} />
              <Line type="monotone" dataKey="requests" stroke="#4f46e5" strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-64 items-center justify-center text-sm text-slate-400">No usage records for this date range.</div>
      )}
    </section>
  );
}
