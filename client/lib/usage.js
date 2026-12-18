const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const compactFormat = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const currencyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export const fmtNumber = value => numberFormat.format(Math.round(value || 0));
export const fmtCompact = value => compactFormat.format(value || 0);
export const fmtMoney = value => currencyFormat.format(value || 0);
export const fmtRate = value => value === null || !Number.isFinite(value) ? '—' : `${value.toFixed(2)}%`;
export const fmtMs = value => value === null || !Number.isFinite(value) ? '—' : `${Math.round(value)} ms`;

export function rateFor(rows) {
  const requests = rows.reduce((sum, row) => sum + row.requests, 0);
  const errors = rows.reduce((sum, row) => sum + row.errors, 0);
  return requests ? errors / requests * 100 : null;
}

export function latencyFor(rows) {
  const valid = rows.filter(row => row.p95Ms !== null && row.requests > 0);
  const weight = valid.reduce((sum, row) => sum + row.requests, 0);
  return weight ? valid.reduce((sum, row) => sum + row.p95Ms * row.requests, 0) / weight : null;
}

export function spendFor(rows) {
  return rows.reduce((sum, row) => sum + (row.costUsd === null ? 0 : row.costUsd), 0);
}

export function dateRange(from, to) {
  const dates = [];
  if (!from || !to) return dates;
  for (let cursor = new Date(`${from}T00:00:00Z`), end = new Date(`${to}T00:00:00Z`); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    dates.push(cursor.toISOString().slice(0, 10));
  }
  return dates;
}

export function shortDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
}

export function getServiceSummaries(records, services, dates) {
  const previousDates = new Set(dates.slice(Math.max(0, dates.length - 14), Math.max(0, dates.length - 7)));
  const recentDates = new Set(dates.slice(Math.max(0, dates.length - 7)));
  return services.map(service => {
    const rows = records.filter(row => row.service === service.id);
    const previous = rows.filter(row => previousDates.has(row.date));
    const recent = rows.filter(row => recentDates.has(row.date));
    const previousRate = rateFor(previous);
    const recentRate = rateFor(recent);
    const previousLatency = latencyFor(previous);
    const recentLatency = latencyFor(recent);
    const enoughWindow = previousDates.size === 7 && recentDates.size === 7;
    const errorWorse = enoughWindow && previousRate !== null && recentRate !== null && recentRate >= 0.75 && recentRate - previousRate >= 0.25;
    const latencyWorse = enoughWindow && previousLatency !== null && recentLatency !== null && recentLatency >= 500 && recentLatency >= previousLatency * 1.35;
    const direction = errorWorse || latencyWorse ? 'worsening' : 'steady';
    let reason = 'Within normal range';
    if (errorWorse && latencyWorse) reason = 'Error rate and latency rising';
    else if (errorWorse) reason = 'Error rate rising';
    else if (latencyWorse) reason = 'Latency rising';
    else if (!enoughWindow || previousRate === null || recentRate === null) reason = 'Not enough history';
    return {
      ...service,
      rows,
      requests: rows.reduce((sum, row) => sum + row.requests, 0),
      errors: rows.reduce((sum, row) => sum + row.errors, 0),
      rate: rateFor(rows),
      latency: latencyFor(rows),
      cost: spendFor(rows),
      recentRate,
      previousRate,
      direction,
      reason,
      delta: previousRate === null || recentRate === null ? null : recentRate - previousRate
    };
  }).filter(summary => summary.rows.length > 0);
}
