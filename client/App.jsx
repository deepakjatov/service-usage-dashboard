import { useEffect, useMemo, useState } from 'react';
import AttentionCard from './components/AttentionCard.jsx';
import DataNotes from './components/DataNotes.jsx';
import ServiceHealthTable from './components/ServiceHealthTable.jsx';
import TrendChart from './components/TrendChart.jsx';
import UsageMix from './components/UsageMix.jsx';
import {
  dateRange,
  fmtCompact,
  fmtMoney,
  fmtNumber,
  fmtRate,
  getServiceSummaries,
  rateFor,
  shortDate,
  spendFor
} from './lib/usage.js';

export default function App() {
  const [payload, setPayload] = useState(null);
  const [service, setService] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('requests');
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 180);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (service) params.set('service', service);
    if (search) params.set('q', search);
    setError('');
    fetch(`/api/usage?${params.toString()}`, { signal: controller.signal })
      .then(async response => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || 'Unable to load usage data.');
        return body;
      })
      .then(setPayload)
      .catch(cause => {
        if (cause.name !== 'AbortError') setError(cause.message || 'Unable to load usage data.');
      });
    return () => controller.abort();
  }, [service, from, to, search]);

  useEffect(() => {
    if (!payload) return;
    setFrom(current => current || payload.range.from);
    setTo(current => current || payload.range.to);
  }, [payload]);

  const services = payload?.services || [];
  const records = payload?.records || [];
  const selectedRange = payload?.selectedRange || payload?.range || { from: '', to: '' };
  const dates = useMemo(() => dateRange(selectedRange.from, selectedRange.to), [selectedRange.from, selectedRange.to]);
  const summaries = useMemo(() => getServiceSummaries(records, services, dates), [records, services, dates]);
  const requests = records.reduce((sum, row) => sum + row.requests, 0);
  const errors = records.reduce((sum, row) => sum + row.errors, 0);
  const currentRate = requests ? errors / requests * 100 : null;
  const cost = spendFor(records);
  const previousDates = new Set(dates.slice(Math.max(0, dates.length - 14), Math.max(0, dates.length - 7)));
  const recentDates = new Set(dates.slice(Math.max(0, dates.length - 7)));
  const previousRate = rateFor(records.filter(row => previousDates.has(row.date)));
  const recentRate = rateFor(records.filter(row => recentDates.has(row.date)));
  const delta = previousRate === null || recentRate === null ? null : recentRate - previousRate;
  const errorTag = delta === null ? 'RATE' : delta >= 0.25 ? 'RISING' : delta <= -0.1 ? 'IMPROVING' : 'STABLE';
  const errorTagClass = delta === null || Math.abs(delta) < 0.1 ? 'neutral' : delta > 0 ? 'warning' : 'good';

  function resetFilters() {
    setService('');
    setFrom(payload?.range.from || '');
    setTo(payload?.range.to || '');
    setSearchInput('');
    setSearch('');
  }

  return (
    <div className="app-shell">
      <aside className="rail" aria-label="Primary">
        <a className="brand-mark" href="/" aria-label="ID8NXT home">8<span>N</span></a>
        <div className="rail-divider"/>
        <div className="rail-item active" aria-label="Overview" aria-current="page" title="Overview"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="4" rx="1.5"/><rect x="13.5" y="9.5" width="7" height="11" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/></svg></div>
        <div className="rail-spacer"/>
        <div className="avatar" aria-label="Operations lead">OL</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>Operations</strong></div>
          <div className="topbar-right"><span className="live-dot"/><span>Data connected</span><span className="topbar-divider"/><button className="icon-button" type="button" aria-label="Help" title="Help">?</button></div>
        </header>

        <section className="page-heading">
          <div><p className="eyebrow">OPERATIONS OVERVIEW <span className="eyebrow-dot">·</span> <span>{dates.length || 30} DAY{(dates.length || 30) === 1 ? '' : 'S'} IN VIEW</span></p><h1>Service usage</h1><p className="page-subtitle">A clear read on the services that keep your business moving.</p></div>
          <div className="updated-pill"><span className="updated-dot"/>Dataset ending <time>{shortDate(payload?.range.to)}</time></div>
        </section>

        <section className="filter-bar" aria-label="Dashboard filters">
          <label className="filter-field service-filter"><span className="filter-label">Service</span><select value={service} onChange={event => setService(event.target.value)}><option value="">All services</option>{services.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
          <span className="filter-separator" aria-hidden="true"/>
          <label className="filter-field date-filter"><span className="filter-label">From</span><input type="date" min={payload?.range.from} max={payload?.range.to} value={from} onChange={event => setFrom(event.target.value)}/></label>
          <label className="filter-field date-filter"><span className="filter-label">To</span><input type="date" min={payload?.range.from} max={payload?.range.to} value={to} onChange={event => setTo(event.target.value)}/></label>
          <label className="search-field"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.2 4.2"/></svg><input type="search" placeholder="Search service or region" aria-label="Search service or region" value={searchInput} onChange={event => setSearchInput(event.target.value)}/></label>
          <button className="reset-button" type="button" onClick={resetFilters}>Reset</button>
        </section>

        {error && <div className="error-banner" role="alert">{error}</div>}

        <section className="metric-grid" aria-label="Key metrics">
          <article className="metric-card"><div className="metric-top"><span>Total requests</span><span className="metric-icon requests-icon" aria-hidden="true">↗</span></div><div className="metric-value">{fmtCompact(requests)}</div><div className="metric-foot"><span className="metric-context">{fmtNumber(requests)} requests in this view</span><span className="metric-tag neutral">VOLUME</span></div></article>
          <article className="metric-card"><div className="metric-top"><span>Estimated spend</span><span className="metric-icon spend-icon" aria-hidden="true">$</span></div><div className="metric-value">{fmtMoney(cost)}</div><div className="metric-foot"><span className="metric-context">Known costs only</span><span className="metric-tag neutral">USD</span></div></article>
          <article className="metric-card"><div className="metric-top"><span>Error rate</span><span className="metric-icon error-icon" aria-hidden="true">!</span></div><div className="metric-value">{fmtRate(currentRate)}</div><div className="metric-foot"><span className="metric-context">{delta === null ? 'Errors / requests' : `${delta > 0 ? '+' : ''}${delta.toFixed(2)} pp vs prior 7 days`}</span><span className={`metric-tag ${errorTagClass}`}>{errorTag}</span></div></article>
          <article className="metric-card"><div className="metric-top"><span>Services tracked</span><span className="metric-icon services-icon" aria-hidden="true">▦</span></div><div className="metric-value">{summaries.length} / {services.length}</div><div className="metric-foot"><span className="metric-context">In this view</span><span className="metric-tag neutral">ACTIVE</span></div></article>
        </section>

        <AttentionCard summaries={summaries}/>

        <section className="visual-grid">
          <TrendChart records={records} dates={dates} selectedService={service} totalRequests={requests} services={services}/>
          <UsageMix summaries={summaries} sort={sort} onSort={() => setSort(current => current === 'requests' ? 'cost' : 'requests')}/>
        </section>

        <ServiceHealthTable rows={summaries} dayCount={dates.length}/>
        {payload && <DataNotes quality={payload.quality}/>}
        <footer className="page-footer"><span>ID8NXT <span className="footer-dot">·</span> Operations workspace</span><span>Built for a faster morning read</span></footer>
      </main>
    </div>
  );
}
