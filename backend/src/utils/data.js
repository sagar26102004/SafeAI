const fs = require('node:fs');
const path = require('node:path');

const DATA_FILE = path.resolve(__dirname, '../../../service-usage.json');
const CORE_NUMERIC_FIELDS = ['requests', 'errors'];

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function isNonNegativeFinite(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function cleanRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null;

  const { date, service, region, requests, errors, p95_ms: p95Ms, cost_usd: costUsd } = record;
  if (!isValidDate(date) || typeof service !== 'string' || !service.trim()
    || typeof region !== 'string' || !region.trim()) return null;

  if (!CORE_NUMERIC_FIELDS.every((field) => Number.isSafeInteger(record[field]) && record[field] >= 0)) return null;

  // Case and surrounding whitespace are formatting differences; canonicalize to lower case.
  const cleaned = {
    date,
    service: service.trim().toLowerCase(),
    region: region.trim(),
    requests,
    errors,
    p95_ms: isNonNegativeFinite(p95Ms) ? p95Ms : null,
    cost_usd: isNonNegativeFinite(costUsd) ? costUsd : null,
  };

  return cleaned;
}

function recordKey(record) {
  return JSON.stringify(record);
}

function cleanRecords(input) {
  if (!Array.isArray(input)) throw new TypeError('Usage data must be a JSON array.');
  const rows = [];
  const seen = new Set();
  const diagnostics = { invalidRows: 0, duplicateRows: 0, missingP95: 0, invalidCost: 0 };

  for (const raw of input) {
    const row = cleanRecord(raw);
    if (!row) {
      diagnostics.invalidRows += 1;
      continue;
    }
    if (raw.p95_ms == null || row.p95_ms === null) diagnostics.missingP95 += 1;
    if (row.cost_usd === null) diagnostics.invalidCost += 1;

    const key = recordKey(row);
    if (seen.has(key)) {
      diagnostics.duplicateRows += 1;
      continue;
    }
    seen.add(key);
    rows.push(row);
  }

  return { rows, diagnostics };
}

function loadUsageData(filePath = DATA_FILE) {
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    error.message = `Unable to read usage data: ${error.message}`;
    throw error;
  }
  return cleanRecords(parsed);
}

function filterRecords(rows, filters = {}) {
  const { service, startDate, endDate } = filters;
  const normalizedService = service?.trim().toLowerCase();
  return rows.filter((row) => (!normalizedService || row.service === normalizedService)
    && (!startDate || row.date >= startDate)
    && (!endDate || row.date <= endDate));
}

function round(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function sum(rows, field) {
  return rows.reduce((total, row) => total + (typeof row[field] === 'number' ? row[field] : 0), 0);
}

function summarize(rows, allDates = rows.map((row) => row.date)) {
  const dates = [...new Set(allDates)].sort();
  const totalRequests = sum(rows, 'requests');
  const totalErrors = sum(rows, 'errors');
  const totalCostUsd = round(sum(rows, 'cost_usd'));
  const daily = new Map();

  for (const row of rows) {
    if (!daily.has(row.date)) daily.set(row.date, { date: row.date, requests: 0, errors: 0, cost_usd: 0 });
    const day = daily.get(row.date);
    day.requests += row.requests;
    day.errors += row.errors;
    if (row.cost_usd !== null) day.cost_usd += row.cost_usd;
  }

  const dailyUsage = dates.map((date) => {
    const day = daily.get(date) || { date, requests: 0, errors: 0, cost_usd: 0 };
    return { ...day, cost_usd: round(day.cost_usd) };
  });
  return {
    recordCount: rows.length,
    dayCount: dates.length,
    totalRequests,
    totalErrors,
    errorRate: totalRequests ? round(totalErrors / totalRequests, 6) : 0,
    totalCostUsd,
    averageDailyUsage: dates.length ? round(totalRequests / dates.length, 2) : 0,
    dailyUsage,
  };
}

function serviceStatistics(rows, allDates = rows.map((row) => row.date)) {
  const dates = [...new Set(allDates)];
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.service)) groups.set(row.service, []);
    groups.get(row.service).push(row);
  }

  return [...groups.entries()].map(([service, group]) => {
    const totalRequests = sum(group, 'requests');
    const totalErrors = sum(group, 'errors');
    const latencyValues = group.map((row) => row.p95_ms).filter((value) => value !== null);
    return {
      service,
      recordCount: group.length,
      totalRequests,
      totalErrors,
      errorRate: totalRequests ? round(totalErrors / totalRequests, 6) : 0,
      totalCostUsd: round(sum(group, 'cost_usd')),
      averageDailyUsage: dates.length ? round(totalRequests / dates.length, 2) : 0,
      averageP95Ms: latencyValues.length
        ? round(latencyValues.reduce((total, value) => total + value, 0) / latencyValues.length, 2)
        : null,
      p95Observations: latencyValues.length,
    };
  }).sort((a, b) => a.service.localeCompare(b.service));
}

module.exports = {
  DATA_FILE,
  cleanRecord,
  cleanRecords,
  filterRecords,
  isValidDate,
  loadUsageData,
  round,
  serviceStatistics,
  summarize,
};
