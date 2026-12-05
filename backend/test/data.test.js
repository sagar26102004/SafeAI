const test = require('node:test');
const assert = require('node:assert/strict');
const {
  cleanRecords, filterRecords, isValidDate, loadUsageData, serviceStatistics, summarize,
} = require('../src/utils/data');

const fixture = [
  { date: '2026-10-01', service: 'payments-api', region: 'ap-south-1', requests: 100, errors: 2, p95_ms: 20, cost_usd: 3.5 },
  { date: '2026-10-01', service: 'payments-api', region: 'ap-south-1', requests: 100, errors: 2, p95_ms: 20, cost_usd: 3.5 },
  { date: '2026-10-02', service: 'Payments-API', region: 'ap-south-1', requests: 200, errors: 4, p95_ms: null, cost_usd: -1 },
  { date: '2026-02-30', service: 'bad-date', region: 'us-east-1', requests: 1, errors: 0, p95_ms: 1, cost_usd: 1 },
  { date: '2026-10-02', service: 'bad-number', region: 'us-east-1', requests: -1, errors: 0, p95_ms: 1, cost_usd: 1 },
];

test('validates dates strictly and cleans invalid rows, null latency, negative cost, and duplicates', () => {
  assert.equal(isValidDate('2026-10-01'), true);
  assert.equal(isValidDate('2026-02-30'), false);
  const { rows, diagnostics } = cleanRecords(fixture);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((row) => row.service), ['payments-api', 'payments-api']);
  assert.equal(rows[1].p95_ms, null);
  assert.equal(rows[1].cost_usd, null);
  assert.deepEqual(diagnostics, { invalidRows: 2, duplicateRows: 1, missingP95: 1, invalidCost: 1 });
});

test('filters canonical service and inclusive date bounds', () => {
  const { rows } = cleanRecords(fixture);
  assert.equal(filterRecords(rows, { service: 'PAYMENTS-API', startDate: '2026-10-02' }).length, 1);
});

test('summaries count distinct dataset days and ignore unavailable cost values', () => {
  const { rows } = cleanRecords(fixture);
  const result = summarize(rows, ['2026-10-01', '2026-10-02']);
  assert.equal(result.totalRequests, 300);
  assert.equal(result.totalErrors, 6);
  assert.equal(result.errorRate, 0.02);
  assert.equal(result.totalCostUsd, 3.5);
  assert.equal(result.averageDailyUsage, 150);
  assert.equal(result.dailyUsage[1].requests, 200);
});

test('service stats average across selected calendar days and available latency readings', () => {
  const { rows } = cleanRecords(fixture);
  const [stats] = serviceStatistics(rows, ['2026-10-01', '2026-10-02']);
  assert.equal(stats.totalRequests, 300);
  assert.equal(stats.averageDailyUsage, 150);
  assert.equal(stats.averageP95Ms, 20);
  assert.equal(stats.p95Observations, 1);
});

test('loads the supplied dataset and preserves its verified quality and usage totals', () => {
  const { rows, diagnostics } = loadUsageData();
  const result = summarize(rows);
  assert.equal(rows.length, 240);
  assert.deepEqual(diagnostics, { invalidRows: 0, duplicateRows: 1, missingP95: 2, invalidCost: 1 });
  assert.equal(result.dayCount, 30);
  assert.equal(result.totalRequests, 44817354);
  assert.equal(result.averageDailyUsage, 1493911.8);
  assert.equal(new Set(rows.map((row) => row.service)).size, 8);
  assert.equal(rows.some((row) => row.service === 'Payments-API'), false);
});
