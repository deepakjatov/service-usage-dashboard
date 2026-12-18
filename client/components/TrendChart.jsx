import { useMemo } from 'react';
import { fmtCompact, fmtNumber, shortDate } from '../lib/usage.js';

export default function TrendChart({ records, dates, selectedService, totalRequests, services }) {
  const values = useMemo(() => {
    const byDay = new Map(dates.map(date => [date, 0]));
    const serviceDays = new Set();
    for (const row of records) {
      byDay.set(row.date, (byDay.get(row.date) || 0) + row.requests);
      if (row.service === selectedService) serviceDays.add(row.date);
    }
    return [...byDay.entries()].map(([date, value]) => ({
      date,
      value: selectedService && !serviceDays.has(date) ? null : value
    }));
  }, [records, dates, selectedService]);

  const valid = values.filter(point => point.value !== null).map(point => point.value);
  const legend = selectedService ? services.find(item => item.id === selectedService)?.label || selectedService : 'All services';
  const width = 760, height = 226, padL = 54, padR = 14, padT = 16, padB = 28;
  const max = Math.max(...valid) * 1.12 || 1;
  const x = index => padL + (values.length <= 1 ? 0 : index * (width - padL - padR) / (values.length - 1));
  const y = value => padT + (max - value) * (height - padT - padB) / max;
  const segments = [];
  let segment = [];
  values.forEach((point, index) => {
    if (point.value === null) {
      if (segment.length) segments.push(segment);
      segment = [];
    } else segment.push(`${x(index)},${y(point.value)}`);
  });
  if (segment.length) segments.push(segment);

  return (
    <article className="panel trend-panel">
      <div className="panel-heading">
        <div><p className="panel-eyebrow">ACTIVITY</p><h2>Request volume</h2></div>
        <div className="panel-meta"><span className="legend-dot"/><span>{legend}</span><span className="panel-meta-divider"/><span>{fmtCompact(totalRequests)} requests</span></div>
      </div>
      <div className="chart-wrap" role="img" aria-label={`Daily request volume for ${legend}`}>
        {valid.length ? (
          <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
            {[0, max / 2, max].map((tick, index) => <g key={index}><line className="chart-gridline" x1={padL} y1={y(tick)} x2={width - padR} y2={y(tick)}/><text className="chart-axis" x={padL - 10} y={y(tick) + 4} textAnchor="end">{fmtCompact(tick)}</text></g>)}
            <line className="chart-baseline" x1={padL} y1={height - padB} x2={width - padR} y2={height - padB}/>
            {segments.map((points, index) => <polyline key={index} className="chart-line" points={points.join(' ')}/>)}
            {values.map((point, index) => point.value === null ? null : <circle key={point.date} className="chart-point" cx={x(index)} cy={y(point.value)} r={index === values.length - 1 ? 4 : 2.3}><title>{shortDate(point.date)}: {fmtNumber(point.value)} requests</title></circle>)}
            {[0, Math.floor((values.length - 1) / 2), values.length - 1].filter((value, index, all) => all.indexOf(value) === index).map(index => <text key={index} className="chart-axis" x={x(index)} y={height - 4} textAnchor={index === 0 ? 'start' : index === values.length - 1 ? 'end' : 'middle'}>{shortDate(values[index].date)}</text>)}
          </svg>
        ) : <div className="chart-empty">No request data for these filters.</div>}
      </div>
      <div className="chart-footer"><span>{shortDate(dates[0])}</span><span className="chart-note">DAILY REQUESTS</span><span>{shortDate(dates.at(-1))}</span></div>
    </article>
  );
}
