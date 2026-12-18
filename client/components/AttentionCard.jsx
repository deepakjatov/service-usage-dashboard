import { fmtRate } from '../lib/usage.js';

export default function AttentionCard({ summaries }) {
  const flagged = [...summaries].filter(row => row.direction === 'worsening').sort((a, b) => (b.delta || 0) - (a.delta || 0));
  const service = flagged[0];
  return (
    <section className={`attention-card ${service ? '' : 'attention-clear'}`} aria-live="polite">
      <div className="attention-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3.5 21 20H3L12 3.5Z"/><path d="M12 9v5M12 17.2h.01"/></svg></div>
      <div className="attention-copy">
        <p className="attention-kicker">{service ? 'NEEDS A LOOK' : 'HEALTH CHECK'}</p>
        <h2>{service ? `${service.label} is trending worse` : summaries.length ? 'No service is trending worse' : 'No service data in this view'}</h2>
        <p>{service ? `${service.reason}. Compare its recent seven-day performance with the seven days before.` : summaries.length ? 'No service crossed the error-rate or latency watch thresholds in the selected window.' : 'Change the filters to see service health.'}</p>
      </div>
      <div className="attention-stat">
        <span className="attention-stat-label">RECENT ERROR RATE</span>
        <strong>{service ? fmtRate(service.recentRate) : '—'}</strong>
        <span className="attention-stat-change">{service ? service.delta === null ? service.reason : `+${service.delta.toFixed(2)} percentage points` : 'No active watch'}</span>
      </div>
      <div className="attention-end"><span className="attention-chevron" aria-hidden="true">↗</span></div>
    </section>
  );
}
