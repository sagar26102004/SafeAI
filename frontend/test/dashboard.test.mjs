import test from 'node:test';
import assert from 'node:assert/strict';
import { api, queryString } from '../src/api.mjs';
import { getInsights, trendForService } from '../src/utils.mjs';

test('frontend builds matching API query strings for combined service/date filters', () => {
  assert.equal(queryString({ service: 'payments-api', startDate: '2026-10-01', endDate: '2026-10-02' }), '?service=payments-api&startDate=2026-10-01&endDate=2026-10-02');
  assert.equal(queryString({}), '');
});

test('frontend API helper uses backend routes and reports API errors', async () => {
  const originalFetch = globalThis.fetch;
  const paths = [];
  globalThis.fetch = async (path) => {
    paths.push(path);
    return { ok: true, status: 200, json: async () => ({ success: true, data: {} }) };
  };
  try {
    await api.usage('?service=search');
    await api.summary('?startDate=2026-10-01');
    await api.services('');
    assert.deepEqual(paths, ['/api/usage?service=search', '/api/usage/summary?startDate=2026-10-01', '/api/services']);

    globalThis.fetch = async () => ({ ok: false, status: 400, json: async () => ({ success: false, error: { message: 'Invalid date' } }) });
    await assert.rejects(api.usage('?startDate=bad'), /Invalid date/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('service trend compares observed first and second halves', () => {
  const records = [100, 100, 60, 60].map((requests, index) => ({
    service: 'auth-api', date: `2026-10-0${index + 1}`, requests,
  }));
  assert.equal(trendForService('auth-api', records), -0.4);
  assert.equal(trendForService('missing-service', records), null);
});

test('insights only appear for real spike/decline thresholds and none are returned for empty data', () => {
  assert.deepEqual(getInsights([], []), []);
  const daily = [100, 100, 90, 90, 50, 50, 40, 40].map((requests, index) => ({
    date: `2026-10-${String(index + 1).padStart(2, '0')}`, requests,
  }));
  const insights = getInsights(daily, []);
  assert.ok(insights.some((insight) => insight.type === 'decline'));
  assert.ok(!insights.some((insight) => insight.type === 'spike'));
});
