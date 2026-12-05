import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, BarChart3, CalendarRange, Server, TrendingUp,
} from 'lucide-react';
import { api, queryString } from './api.mjs';
import { formatCompact, formatNumber, getInsights, trendForService } from './utils.mjs';
import Header from './components/Header';
import KpiCard from './components/KpiCard';
import UsageChart from './components/UsageChart';
import Filters from './components/Filters';
import ServiceTable from './components/ServiceTable';
import Insights from './components/Insights';
import { ErrorState, LoadingState } from './components/StatePanel';

function aggregateDaily(records) {
  const days = new Map();
  for (const record of records) {
    if (!days.has(record.date)) days.set(record.date, { date: record.date, requests: 0 });
    days.get(record.date).requests += record.requests;
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function percentChange(first, last) {
  if (!first || first === last) return first === last && first ? 0 : null;
  return (last - first) / first;
}

export default function App() {
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [initialized, setInitialized] = useState(false);
  const [service, setService] = useState('');
  const [search, setSearch] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.usage('', controller.signal).then(({ records }) => {
      if (!records.length) {
        setInitialized(true);
        setLoading(false);
        return;
      }
      const dates = records.map((row) => row.date).sort();
      setDateRange({ startDate: dates[0], endDate: dates.at(-1) });
      setInitialized(true);
    }).catch((cause) => {
      if (cause.name !== 'AbortError') {
        setError(cause.message);
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    if (!initialized) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const dateQuery = queryString(dateRange);
    const filteredQuery = queryString({ ...dateRange, service });
    Promise.all([
      api.usage(filteredQuery, controller.signal),
      api.summary(filteredQuery, controller.signal),
      api.services(dateQuery, controller.signal),
    ]).then(([usage, summary, serviceData]) => {
      setDashboard({ records: usage.records, summary, services: serviceData.services });
      setLoading(false);
    }).catch((cause) => {
      if (cause.name !== 'AbortError') {
        setError(cause.message);
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [initialized, dateRange, service, reload]);

  const onDateChange = useCallback((field, value) => {
    setDateRange((current) => ({ ...current, [field]: value }));
  }, []);

  const dailyUsage = useMemo(() => aggregateDaily(dashboard?.records || []), [dashboard]);
  const services = useMemo(() => {
    if (!dashboard) return [];
    return dashboard.services
      .filter((item) => !service || item.service === service)
      .map((item) => ({ ...item, trend: trendForService(item.service, dashboard.records) }));
  }, [dashboard, service]);
  const visibleServices = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return services.filter((item) => item.service.includes(normalized));
  }, [services, search]);
  const options = dashboard?.services.map((item) => item.service) || [];
  const insights = useMemo(() => getInsights(dailyUsage, services), [dailyUsage, services]);

  if (loading && !dashboard) return <LoadingState />;
  if (error && !dashboard) return <ErrorState message={error} onRetry={() => { setInitialized(false); setReload((value) => value + 1); }} />;

  const summary = dashboard?.summary;
  const busiest = [...services].sort((a, b) => b.totalRequests - a.totalRequests)[0];
  const usageChange = dailyUsage.length > 1 ? percentChange(dailyUsage[0].requests, dailyUsage.at(-1).requests) : null;
  const totalUsageAllServices = dashboard?.services.reduce((total, item) => total + item.totalRequests, 0) || 0;

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <Header startDate={dateRange.startDate} endDate={dateRange.endDate} onDateChange={onDateChange} />
      <main className="mx-auto max-w-[1500px] space-y-6 px-5 py-6 sm:px-8 sm:py-8 lg:px-10">
        {error && <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error} Showing the last loaded data.</span><button onClick={() => setReload((value) => value + 1)} className="shrink-0 font-medium underline">Retry</button></div>}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Total usage" value={formatCompact(summary?.totalRequests)} hint={`${formatNumber(summary?.totalErrors)} errors recorded`} icon={Activity} />
          <KpiCard label="Average daily usage" value={formatNumber(summary?.averageDailyUsage)} hint={`Across ${summary?.dayCount || 0} observed days`} icon={CalendarRange} tone="emerald" />
          <KpiCard label="Most used service" value={busiest?.service || '—'} hint={busiest ? `${formatCompact(busiest.totalRequests)} total requests` : 'No service data'} icon={Server} tone="amber" />
          <KpiCard label="Usage change" value={usageChange === null ? '—' : `${usageChange > 0 ? '+' : ''}${(usageChange * 100).toFixed(1)}%`} hint={dailyUsage.length > 1 ? 'First vs. last day with recorded usage' : 'Requires at least two recorded days'} icon={TrendingUp} tone={usageChange !== null && usageChange < 0 ? 'amber' : 'indigo'} />
        </section>

        {loading && dashboard && <div className="flex items-center gap-2 text-xs text-slate-400"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" />Updating selected range…</div>}
        {summary?.recordCount === 0 ? (
          <div className="panel flex min-h-56 flex-col items-center justify-center px-6 text-center"><BarChart3 size={26} className="text-slate-300" /><h2 className="mt-3 font-medium text-slate-700">No usage for this selection</h2><p className="mt-1 text-sm text-slate-400">Adjust the date range or select another service.</p></div>
        ) : (
          <>
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.8fr)]">
              <UsageChart data={dailyUsage} service={service} />
              <Insights insights={insights} />
            </div>
            <section className="space-y-4">
              <Filters service={service} services={options} search={search} onServiceChange={setService} onSearchChange={setSearch} />
              <ServiceTable rows={visibleServices} totalUsage={totalUsageAllServices} query={search} onQueryChange={setSearch} />
            </section>
          </>
        )}
        <footer className="pb-2 text-center text-xs text-slate-400">Usage totals are calculated from cleaned service records. Unavailable values are omitted.</footer>
      </main>
    </div>
  );
}
