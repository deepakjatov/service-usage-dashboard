import { fmtMoney, fmtMs, fmtNumber, fmtRate } from '../lib/usage.js';

export default function ServiceHealthTable({ rows, dayCount }) {
  const tableRows = [...rows].sort((a, b) => a.direction === b.direction ? b.requests - a.requests : a.direction === 'worsening' ? -1 : 1);
  return (
    <section className="panel health-panel">
      <div className="panel-heading health-heading">
        <div><p className="panel-eyebrow">SERVICE HEALTH</p><h2>Keep an eye on the details</h2></div>
        <span className="health-window">{dayCount} DAY{dayCount === 1 ? '' : 'S'} IN VIEW</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Service</th><th scope="col">Requests</th><th scope="col">Error rate</th><th scope="col">Weighted p95</th><th scope="col">7 day direction</th><th scope="col" className="align-right">Estimated cost</th></tr></thead>
          <tbody>{tableRows.map(row => {
            const rateClass = row.rate !== null && row.rate >= 1 ? 'rate-high' : '';
            const directionClass = row.direction === 'worsening' ? 'status-watch' : 'status-steady';
            const directionLabel = row.direction === 'worsening' ? 'Needs a look' : row.reason === 'Not enough history' ? 'Limited history' : 'Steady';
            return <tr key={row.id}>
              <td><span className="service-cell"><span className="service-avatar">{row.label.slice(0, 1)}</span><span><strong>{row.label}</strong><small>{row.rows[0]?.region || ''}</small></span></span></td>
              <td className="numeric-cell">{fmtNumber(row.requests)}</td>
              <td className={`numeric-cell ${rateClass}`}>{fmtRate(row.rate)}</td>
              <td className="numeric-cell">{fmtMs(row.latency)}</td>
              <td><span className={`status-pill ${directionClass}`}><span/>{directionLabel}</span></td>
              <td className="numeric-cell align-right">{fmtMoney(row.cost)}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      {!tableRows.length && <div className="empty-state"><span className="empty-icon">⌕</span><strong>No matching usage found</strong><span>Try another service, date range, or search term.</span></div>}
      <div className="table-footer"><span><span className="table-live-dot"/>Current view from <code>service-usage.json</code></span><span>{tableRows.length} service{tableRows.length === 1 ? '' : 's'}</span></div>
    </section>
  );
}
