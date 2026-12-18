import { shortDate } from '../lib/usage.js';

export default function DataNotes({ quality }) {
  const notes = [];
  if (quality.serviceNamesNormalized) notes.push(`Standardized ${quality.serviceNamesNormalized} service name${quality.serviceNamesNormalized === 1 ? '' : 's'} to lowercase so case variants filter together.`);
  if (quality.duplicateRowsRemoved) notes.push(`Removed ${quality.duplicateRowsRemoved} exact duplicate row${quality.duplicateRowsRemoved === 1 ? '' : 's'} to prevent double counting.`);
  if (quality.collisions.length) {
    const items = quality.collisions.map(item => `${item.serviceLabel} on ${shortDate(item.date)}`).join(', ');
    notes.push(`${quality.collisions.length} service/date group${quality.collisions.length === 1 ? '' : 's'} has multiple distinct source rows (${items}); all rows are included in request and error totals.`);
  }
  if (quality.missingLatency) notes.push(`${quality.missingLatency} row${quality.missingLatency === 1 ? '' : 's'} have no p95 latency; they are omitted from weighted latency averages.`);
  if (quality.invalidCosts) notes.push(`${quality.invalidCosts} negative or invalid cost value${quality.invalidCosts === 1 ? '' : 's'} are excluded from spend totals.`);
  if (quality.coverageGaps) notes.push(`${quality.coverageGaps} service/day combination${quality.coverageGaps === 1 ? '' : 's'} is missing; charts leave the gap visible when that service is selected.`);
  if (quality.droppedRows) notes.push(`${quality.droppedRows} malformed row${quality.droppedRows === 1 ? '' : 's'} were skipped because required fields were unusable.`);
  if (!notes.length) notes.push('No data quality issues were detected in the supplied file.');

  return (
    <details className="data-notes">
      <summary><span className="notes-mark">i</span><span>Data notes</span><span className="notes-count">{notes.length}</span><span className="summary-caret" aria-hidden="true">⌄</span></summary>
      <div className="notes-content"><ul>{notes.map((note, index) => <li key={index}>{note}</li>)}</ul></div>
    </details>
  );
}
