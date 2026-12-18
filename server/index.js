const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'service-usage.json');
const PORT = Number(process.env.PORT) || 4174;
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

function dateIsValid(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function labelFor(service) {
  const labels = {
    'auth-api': 'Auth API',
    'payments-api': 'Payments API',
    search: 'Search',
    notifications: 'Notifications',
    reports: 'Reports',
    'media-resize': 'Media Resize',
    ledger: 'Ledger',
    'web-gateway': 'Web Gateway'
  };
  return labels[service] || service.split('-').map(part => part[0]?.toUpperCase() + part.slice(1)).join(' ');
}

function loadDataset() {
  const input = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (!Array.isArray(input)) throw new Error('Expected service-usage.json to contain an array.');

  const seen = new Set();
  const records = [];
  const quality = {
    rawRows: input.length,
    droppedRows: 0,
    duplicateRowsRemoved: 0,
    serviceNamesNormalized: 0,
    missingLatency: 0,
    invalidCosts: 0
  };

  for (const source of input) {
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      quality.droppedRows += 1;
      continue;
    }
    const date = String(source.date ?? '').trim();
    const rawService = String(source.service ?? '').trim();
    const service = rawService.toLowerCase().replace(/\s+/g, '-');
    const region = String(source.region ?? '').trim().toLowerCase();
    const requests = finiteNumber(source.requests);
    const errors = finiteNumber(source.errors);
    if (!dateIsValid(date) || !service || !region || requests === null || errors === null || requests < 0 || errors < 0) {
      quality.droppedRows += 1;
      continue;
    }
    if (rawService !== service) quality.serviceNamesNormalized += 1;

    const p95 = finiteNumber(source.p95_ms);
    const rawCost = finiteNumber(source.cost_usd);
    const cost = rawCost !== null && rawCost >= 0 ? rawCost : null;
    const issues = [];
    if (p95 === null || p95 < 0) {
      quality.missingLatency += 1;
      issues.push('missing_latency');
    }
    if (cost === null) {
      quality.invalidCosts += 1;
      issues.push('invalid_cost');
    }

    const record = {
      date,
      service,
      serviceLabel: labelFor(service),
      region,
      requests,
      errors,
      p95Ms: p95 !== null && p95 >= 0 ? p95 : null,
      costUsd: cost,
      rawService,
      rawCostUsd: rawCost,
      issues
    };
    const fingerprint = JSON.stringify([date, service, region, requests, errors, record.p95Ms, rawCost]);
    if (seen.has(fingerprint)) {
      quality.duplicateRowsRemoved += 1;
      continue;
    }
    seen.add(fingerprint);
    records.push(record);
  }

  records.sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service) || a.region.localeCompare(b.region));
  const dates = [...new Set(records.map(record => record.date))].sort();
  const services = [...new Set(records.map(record => record.service))].sort().map(id => ({ id, label: labelFor(id) }));
  const dayServiceCounts = new Map();
  for (const record of records) {
    const key = `${record.date}|${record.service}`;
    dayServiceCounts.set(key, (dayServiceCounts.get(key) || 0) + 1);
  }
  const collisions = [...dayServiceCounts.entries()].filter(([, count]) => count > 1).map(([key, count]) => {
    const [date, service] = key.split('|');
    return { date, service, serviceLabel: labelFor(service), count };
  });
  const expected = dates.length * services.length;
  const present = new Set(dayServiceCounts.keys()).size;
  const coverageGaps = Math.max(0, expected - present);

  return {
    records,
    services,
    quality: { ...quality, coverageGaps, collisions },
    range: dates.length ? { from: dates[0], to: dates[dates.length - 1] } : { from: '', to: '' }
  };
}

const dataset = loadDataset();

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

function handleApi(url, response) {
  if (url.pathname === '/api/services') {
    sendJson(response, 200, { services: dataset.services, range: dataset.range });
    return;
  }
  if (url.pathname !== '/api/usage') {
    sendJson(response, 404, { error: 'API route not found.' });
    return;
  }

  const from = url.searchParams.get('from') || dataset.range.from;
  const to = url.searchParams.get('to') || dataset.range.to;
  if (!dateIsValid(from) || !dateIsValid(to) || from > to) {
    sendJson(response, 400, { error: 'Choose valid dates with the start on or before the end.' });
    return;
  }
  const service = (url.searchParams.get('service') || '').trim().toLowerCase();
  const query = (url.searchParams.get('q') || '').trim().toLowerCase();
  const records = dataset.records.filter(record => {
    if (record.date < from || record.date > to) return false;
    if (service && record.service !== service) return false;
    if (query && !record.serviceLabel.toLowerCase().includes(query) && !record.region.includes(query) && !record.service.includes(query)) return false;
    return true;
  });
  sendJson(response, 200, {
    records,
    services: dataset.services,
    range: dataset.range,
    selectedRange: { from, to },
    quality: dataset.quality
  });
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/')) {
    handleApi(url, response);
    return;
  }
  response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Service Usage API is listening at http://127.0.0.1:${PORT}`);
});
