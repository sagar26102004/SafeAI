import { Search, SlidersHorizontal } from 'lucide-react';

export default function Filters({ service, services, search, onServiceChange, onSearchChange }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div>
        <h2 className="section-title">Service performance</h2>
        <p className="mt-1 text-sm text-slate-500">Compare request volume and share across services.</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="filter-control">
          <SlidersHorizontal size={15} className="shrink-0 text-slate-400" />
          <span className="sr-only">Filter by service</span>
          <select value={service} onChange={(event) => onServiceChange(event.target.value)} aria-label="Filter by service" className="w-full bg-transparent text-sm text-slate-700 outline-none">
            <option value="">All services</option>
            {services.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="filter-control sm:w-56">
          <Search size={16} className="shrink-0 text-slate-400" />
          <span className="sr-only">Search services</span>
          <input value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search services" className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400" />
        </label>
      </div>
    </div>
  );
}
