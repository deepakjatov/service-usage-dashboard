import { fmtCompact, fmtMoney } from '../lib/usage.js';

export default function UsageMix({ summaries, sort, onSort }) {
  const rows = [...summaries].sort((a, b) => sort === 'cost' ? b.cost - a.cost : b.requests - a.requests);
  const total = rows.reduce((sum, row) => sum + (sort === 'cost' ? row.cost : row.requests), 0);
  const max = Math.max(1, ...rows.map(row => sort === 'cost' ? row.cost : row.requests));

  return (
    <article className="panel mix-panel">
      <div className="panel-heading">
        <div><p className="panel-eyebrow">DISTRIBUTION</p><h2>Usage by service</h2></div>
        <button className="text-button" type="button" onClick={onSort}>By {sort === 'cost' ? 'cost' : 'requests'} <span aria-hidden="true">⌄</span></button>
      </div>
      <div className="mix-list">
        {rows.length ? rows.slice(0, 8).map((row, index) => {
          const value = sort === 'cost' ? row.cost : row.requests;
          return <div className="mix-row" key={row.id}>
            <span className="mix-rank">{String(index + 1).padStart(2, '0')}</span>
            <span className="mix-name">{row.label}</span>
            <span className="mix-track"><span className={`mix-bar mix-color-${index % 4}`} style={{ width: `${Math.max(value ? 2 : 0, value / max * 100)}%` }}/></span>
            <span className="mix-value">{sort === 'cost' ? fmtMoney(value) : fmtCompact(value)}</span>
          </div>;
        }) : <div className="mix-empty">No services match these filters.</div>}
      </div>
      <div className="mix-footer"><span className="mix-caption">{sort === 'cost' ? 'KNOWN COSTS' : 'SHARE OF TOTAL REQUESTS'}</span><span>{sort === 'cost' ? fmtMoney(total) : `${fmtCompact(total)} requests`}</span></div>
    </article>
  );
}
