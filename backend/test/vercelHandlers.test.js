const test = require('node:test');
const assert = require('node:assert/strict');

const handlers = {
  health: require('../../api/health'),
  usage: require('../../api/usage'),
  summary: require('../../api/usage/summary'),
  services: require('../../api/services'),
};

function invoke(handler, { method = 'GET', query = {} } = {}) {
  const res = {
    statusCode: 200,
    headers: {},
    status(code) { this.statusCode = code; return this; },
    setHeader(name, value) { this.headers[name] = value; },
    json(body) { this.body = body; return this; },
  };
  handler({ method, query }, res);
  return res;
}

test('Vercel function entrypoints serve the same API responses from the root dataset', () => {
  const health = invoke(handlers.health);
  assert.equal(health.body.success, true);
  assert.equal(health.body.data.status, 'ok');

  const usage = invoke(handlers.usage);
  assert.equal(usage.body.data.count, 240);

  const summary = invoke(handlers.summary, { query: { service: 'payments-api' } });
  assert.equal(summary.body.data.totalRequests, 3038973);

  const services = invoke(handlers.services);
  assert.equal(services.body.data.services.length, 8);
});

test('Vercel function entrypoints reject non-GET requests consistently', () => {
  const response = invoke(handlers.usage, { method: 'POST' });
  assert.equal(response.statusCode, 405);
  assert.equal(response.headers.Allow, 'GET');
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, 'METHOD_NOT_ALLOWED');
});
