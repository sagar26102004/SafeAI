const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { cleanRecords } = require('../src/utils/data');

const fixture = cleanRecords([
  { date: '2026-10-01', service: 'auth-api', region: 'ap-south-1', requests: 10, errors: 1, p95_ms: 9, cost_usd: 2 },
  { date: '2026-10-02', service: 'payments-api', region: 'ap-south-1', requests: 20, errors: 2, p95_ms: null, cost_usd: 4 },
]).rows;

async function withServer(run, dataProvider = () => ({ rows: fixture, diagnostics: {} })) {
  const app = createApp({ controller: require('../src/controllers/usageController').createUsageController(dataProvider) });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('health and data endpoints use the common success envelope', async () => {
  await withServer(async (base) => {
    for (const path of ['/api/health', '/api/usage', '/api/usage/summary', '/api/services']) {
      const response = await fetch(base + path);
      const body = await response.json();
      assert.equal(response.status, 200);
      assert.equal(body.success, true);
      assert.ok(body.data);
    }
  });
});

test('filters usage and service stats; invalid filters and unknown routes return JSON errors', async () => {
  await withServer(async (base) => {
    const filtered = await (await fetch(`${base}/api/usage?service=AUTH-API&startDate=2026-10-01`)).json();
    assert.equal(filtered.data.count, 1);
    const services = await (await fetch(`${base}/api/services?service=payments-api`)).json();
    assert.equal(services.data.services.length, 1);
    const bad = await fetch(`${base}/api/usage?startDate=2026-02-30`);
    assert.equal(bad.status, 400);
    assert.equal((await bad.json()).success, false);
    const missing = await fetch(`${base}/api/nope`);
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).error.code, 'NOT_FOUND');
  });
});

test('data read failures return a generic JSON error without exposing internal paths', async () => {
  const originalError = console.error;
  console.error = () => {};
  try {
    await withServer(async (base) => {
      const response = await fetch(`${base}/api/usage`);
      const body = await response.json();
      assert.equal(response.status, 500);
      assert.deepEqual(body, {
        success: false,
        error: { code: 'DATA_READ_ERROR', message: 'Usage data could not be loaded.' },
      });
    }, () => { throw new Error('E:\\private\\service-usage.json'); });
  } finally {
    console.error = originalError;
  }
});

test('malformed JSON uses a client error response with the standard JSON envelope', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/usage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{invalid',
    });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      success: false,
      error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' },
    });
  });
});
