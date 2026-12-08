import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/diagnostic.js';

const validLead = {
  first_name: 'Test Founder', work_email: 'founder@example.com', phone: '+355000000',
  company: 'Example Company', website: 'https://example.com', country: 'AL', sector: 'b2b',
  digital_stage: 'brochure', leaks: ['conversion', 'measurement'], primary_goal: 'export-demand',
  monthly_qualified_volume: '10-15 estimate', context: 'The current system loses attribution and follow-up ownership after qualified enquiries arrive.',
  consent: 'yes', locale: 'en', source_path: '/regional-growth-diagnostic/', referrer: '',
  utm_source: 'meta', utm_medium: 'paid-social', utm_campaign: 'balkan-growth',
  started_at: new Date(Date.now() - 10000).toISOString(), website_confirm: '',
};

function request(payload) {
  return new Request('https://qctstudio.com/api/diagnostic', {
    method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://qctstudio.com' },
    body: JSON.stringify(payload),
  });
}

function databaseCapture() {
  const capture = { sql: '', values: [] };
  return {
    capture,
    db: {
      prepare(sql) {
        capture.sql = sql;
        return { bind(...values) { capture.values = values; return { async run() { return { success: true }; } }; } };
      },
    },
  };
}

test('stores a validated diagnostic lead', async () => {
  const { db, capture } = databaseCapture();
  const response = await onRequestPost({ request: request(validLead), env: { LEADS_DB: db }, waitUntil() {} });
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(body.ok, true);
  assert.match(capture.sql, /INSERT INTO diagnostic_leads/);
  assert.equal(capture.values[2], 'Test Founder');
  assert.equal(capture.values[3], 'founder@example.com');
  assert.equal(capture.values[7], 'AL');
});

test('rejects incomplete submissions with field names', async () => {
  const { db } = databaseCapture();
  const response = await onRequestPost({ request: request({ ...validLead, work_email: 'invalid', context: 'short' }), env: { LEADS_DB: db }, waitUntil() {} });
  const body = await response.json();
  assert.equal(response.status, 422);
  assert.deepEqual(body.fields.sort(), ['context', 'work_email']);
});

test('silently accepts honeypot submissions without storage', async () => {
  const response = await onRequestPost({ request: request({ ...validLead, website_confirm: 'spam' }), env: {}, waitUntil() {} });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
});

test('fails safely when production storage is not configured', async () => {
  const response = await onRequestPost({ request: request(validLead), env: {}, waitUntil() {} });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, 'lead_storage_not_configured');
});

for (const locale of ['ro', 'bg']) {
  test(`stores diagnostic leads from the ${locale} form`, async () => {
    const { db, capture } = databaseCapture();
    const response = await onRequestPost({
      request: request({ ...validLead, locale, source_path: `/${locale}/regional-growth-diagnostic/` }),
      env: { LEADS_DB: db }, waitUntil() {},
    });
    assert.equal(response.status, 201);
    assert.equal(capture.values[15], locale);
  });
}

function observeWebhook(t, fetchImpl, env = { LEAD_WEBHOOK_URL: 'https://crm.invalid/lead', LEAD_WEBHOOK_SECRET: 'test-secret' }) {
  const { db, capture } = databaseCapture();
  const fetch = t.mock.method(globalThis, 'fetch', fetchImpl);
  const events = [];
  const observe = (event) => events.push(event);
  t.mock.method(console, 'info', observe);
  t.mock.method(console, 'warn', observe);
  return {
    fetch,
    events,
    capture,
    async submit() {
      const background = [];
      const response = await onRequestPost({
        request: request(validLead), env: { LEADS_DB: db, ...env },
        waitUntil(task) { background.push(task); },
      });
      assert.equal(response.status, 201);
      assert.deepEqual(await response.json(), { ok: true, id: capture.values[0] });
      await Promise.all(background);
    },
  };
}

test('persists a lead when no CRM webhook is configured, without making a network call', async (t) => {
  const probe = observeWebhook(t, () => { throw new Error('unexpected fetch'); }, {});
  await probe.submit();
  assert.equal(probe.fetch.mock.callCount(), 0);
  assert.deepEqual(probe.events, [{ event: 'diagnostic.crm_forward', outcome: 'not_configured' }]);
});

test('preserves the CRM event on successful optional delivery', async (t) => {
  const probe = observeWebhook(t, (url, options) => {
    assert.equal(url, 'https://crm.invalid/lead');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.authorization, 'Bearer test-secret');
    assert.equal(options.redirect, 'manual');
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(JSON.parse(options.body).event, 'qct.diagnostic.submitted');
    assert.equal(JSON.parse(options.body).lead.work_email, validLead.work_email);
    return new Response(null, { status: 204 });
  });
  await probe.submit();
  assert.equal(probe.fetch.mock.callCount(), 1);
  assert.deepEqual(probe.events, [{ event: 'diagnostic.crm_forward', outcome: 'delivered' }]);
});

test('preserves the stored lead and logs only an HTTP status for a CRM rejection', async (t) => {
  const probe = observeWebhook(t, () => new Response('unexpected contact details', { status: 502 }));
  await probe.submit();
  assert.deepEqual(probe.events, [{ event: 'diagnostic.crm_forward', outcome: 'http_error', status: 502 }]);
});

test('preserves the stored lead and suppresses raw network errors', async (t) => {
  const probe = observeWebhook(t, async () => { throw new Error('private backend URL and payload'); });
  await probe.submit();
  assert.deepEqual(probe.events, [{ event: 'diagnostic.crm_forward', outcome: 'network_error' }]);
});

test('bounds CRM request time without failing the stored lead', async (t) => {
  const realTimeout = AbortSignal.timeout.bind(AbortSignal);
  const timeout = t.mock.method(AbortSignal, 'timeout', () => realTimeout(1));
  const probe = observeWebhook(t, async (_url, options) => {
    const signal = options.signal;
    assert.ok(signal instanceof AbortSignal);
    return new Promise((_, reject) => {
      // Keep the local test process alive while the unref'ed timeout expires.
      const keepAlive = setTimeout(() => reject(new Error('abort not delivered')), 1_000);
      signal.addEventListener('abort', () => {
        clearTimeout(keepAlive);
        reject(signal.reason);
      }, { once: true });
    });
  });
  await probe.submit();
  assert.equal(timeout.mock.callCount(), 1);
  assert.deepEqual(timeout.mock.calls[0].arguments, [5_000]);
  assert.deepEqual(probe.events, [{ event: 'diagnostic.crm_forward', outcome: 'timeout' }]);
});
