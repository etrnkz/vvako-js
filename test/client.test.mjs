import test from 'node:test';
import assert from 'node:assert/strict';
import { VvakoClient, VvakoError } from '../src/index.js';

test('VvakoClient sends X-API-Key, Idempotency-Key, and polls Play Integrity', async () => {
  const calls = [];
  let pollCount = 0;
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith('/integrity/getToken')) {
      return new Response(JSON.stringify({ id: 'tsk_123', status: 'success' }), { status: 200 });
    }
    if (url.includes('/integrity/getStatus?id=tsk_123')) {
      pollCount++;
      const payload = pollCount < 2
        ? { id: 'tsk_123', status: 'processing' }
        : { id: 'tsk_123', status: 'done', token: 'integrity_jwt_token' };
      return new Response(JSON.stringify(payload), { status: 200 });
    }
    return new Response(JSON.stringify({ status: 'error', id: 'NOT_FOUND', message: 'Not found' }), { status: 404 });
  };

  const client = new VvakoClient({ apiKey: 'vvako_test_key', fetchImpl: mockFetch });
  const res = await client.solveIntegrity(
    { appName: 'org.telegram.messenger', nonce: 'dGVzdA==', appVersionCode: 50000, type: 'std', androidSdk: 35 },
    { idempotencyKey: 'idem-1', pollIntervalMs: 5, timeoutMs: 2000 }
  );

  assert.equal(res.token, 'integrity_jwt_token');
  assert.equal(JSON.parse(calls[0].init.body).androidSdk, 35);
  assert.equal(calls[0].init.headers['X-API-Key'], 'vvako_test_key');
  assert.equal(calls[0].init.headers['Idempotency-Key'], 'idem-1');
  assert.equal(pollCount, 2);
});

test('VvakoClient supports solveProviderIntegrity with registrarSessionId', async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith('/snapchat/integrity/getToken')) {
      return new Response(JSON.stringify({ id: 'tsk_reg_1', status: 'success' }), { status: 200 });
    }
    if (url.includes('/snapchat/integrity/getStatus?id=tsk_reg_1&registrarSessionId=sess_1')) {
      return new Response(JSON.stringify({ id: 'tsk_reg_1', status: 'done', token: 'bound_tok' }), { status: 200 });
    }
    return new Response(JSON.stringify({ status: 'error' }), { status: 404 });
  };

  const client = new VvakoClient({ apiKey: 'vvako_test_key', fetchImpl: mockFetch });
  const res = await client.solveProviderIntegrity(
    'snapchat',
    { registrarSessionId: 'sess_1', appName: 'snapchat', appVersionCode: 335872, nonce: 'dGVzdA==', type: 'classic' },
    { pollIntervalMs: 5, timeoutMs: 2000 }
  );
  assert.equal(res.token, 'bound_tok');
  assert.equal(calls.length, 2);
});

test('VvakoClient supports JSON v2 createTask and throws VvakoError on API error', async () => {
  const mockFetch = async (url, init) => {
    if (url.endsWith('/createTask')) {
      const body = JSON.parse(init.body);
      assert.equal(body.clientKey, 'vvako_test_key');
      return new Response(JSON.stringify({ errorId: 0, taskId: 'tsk_v2' }), { status: 200 });
    }
    return new Response(JSON.stringify({ errorId: 1, errorCode: 'ERROR_ZERO_BALANCE', errorDescription: 'Low balance' }), { status: 402 });
  };

  const client = new VvakoClient({ apiKey: 'vvako_test_key', fetchImpl: mockFetch });
  const created = await client.createTask({ type: 'TurnstileTaskProxyless', websiteURL: 'https://example.com', websiteKey: '0x4' });
  assert.equal(created.taskId, 'tsk_v2');

  await assert.rejects(
    () => client.getBalanceV2(),
    (err) => err instanceof VvakoError && err.code === 'ERROR_ZERO_BALANCE'
  );
});

test('VvakoClient supports getPushPushes, getEmailPrice, registrarStart, and getSupportedApps', async () => {
  const seen = [];
  const mockFetch = async (url) => {
    seen.push(url);
    return new Response(JSON.stringify({ status: 'success', ok: true }), { status: 200 });
  };
  const client = new VvakoClient({ apiKey: 'vvako_test_key', fetchImpl: mockFetch });
  await client.getPushPushes('tsk_p1');
  await client.getEmailPrice('tg', 'icloud');
  await client.registrarStart('whatsapp', { registrarSessionId: 'sess_1', appName: 'wa', appVersionCode: 264909300 });
  await client.getSupportedApps();

  assert.ok(seen[0].includes('/push/getPushes?id=tsk_p1'));
  assert.ok(seen[1].includes('/email/getPrice?appName=tg&type=icloud'));
  assert.ok(seen[2].includes('/whatsapp/registrar/start?'));
  assert.ok(seen[3].endsWith('/api/catalog/apps'));
});
