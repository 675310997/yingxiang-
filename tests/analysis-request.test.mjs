import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnalyzeHandler } from '../lib/analysis-request.mjs';

const image = 'data:image/jpeg;base64,/9j/';
const origin = 'https://app.example';
const request = (key, { from = origin, body = { image, consent: true } } = {}) =>
  new Request(origin + '/api/analyze', {
    method: 'POST',
    headers: {
      Origin: from,
      'Content-Type': 'application/json',
      'CF-Connecting-IP': '192.0.2.1',
      ...(key && { Authorization: 'Bearer ' + key }),
    },
    body: JSON.stringify(body),
  });

const fixture = (fetcher) => {
  const counts = new Map();
  const db = { prepare: () => ({ bind: (key, max) => ({ first: async () => {
    const count = counts.get(key) || 0;
    if (count >= max) return null;
    counts.set(key, count + 1);
    return { count: count + 1 };
  } }) }) };
  return { handler: createAnalyzeHandler({ db, fetcher, now: () => new Date('2026-12-05') }), counts };
};

test('missing, malformed or body-only key does not use any server secret or touch the quota', async () => {
  const before = process.env.DEEPSEEK_API_KEY;
  process.env.DEEPSEEK_API_KEY = 'owner-test-placeholder';
  try {
    const { handler, counts } = fixture(async () => assert.fail('unexpected upstream call'));
    for (const req of [
      request(),
      request('not-a-key'),
      request(null, { body: { image, consent: true, apiKey: 'sk-test-fixture' } }),
    ]) {
      const res = await handler(req);
      assert.equal(res.status, 401);
      assert.equal(res.headers.get('cache-control'), 'no-store');
    }
    assert.equal(counts.size, 0);
  } finally {
    if (before === undefined) delete process.env.DEEPSEEK_API_KEY;
    else process.env.DEEPSEEK_API_KEY = before;
  }
});

test('cross-origin and unconsented requests never send key or photo', async () => {
  const { handler, counts } = fixture(async () => assert.fail('unexpected upstream call'));
  assert.equal((await handler(request('sk-test-fixture', { from: 'https://elsewhere.example' }))).status, 403);
  assert.equal((await handler(request('sk-test-fixture', { body: { image } }))).status, 400);
  assert.equal(counts.size, 0);
});

test('only forwards the visitor key to the fixed DeepSeek endpoint; no key in responses or rate buckets', async () => {
  const key = 'sk-test-fixture';
  const { handler, counts } = fixture(async (url, req) => {
    assert.equal(url, 'https://api.deepseek.com/chat/completions');
    assert.equal(req.headers.Authorization, 'Bearer ' + key);
    assert.equal(req.redirect, 'error');
    assert.equal(JSON.parse(req.body).messages[1].content[1].image_url.url, image);
    assert.ok(!req.body.includes(key));
    return new Response('raw provider error: ' + key, { status: 401 });
  });
  const res = await handler(request(key));
  assert.equal(res.status, 401);
  assert.match((await res.clone().json()).error, /你的 DeepSeek API 密钥无效/);
  assert.ok(!(await res.text()).includes(key));
  assert.ok([...counts.keys()].every((bucket) => !bucket.includes(key) && !bucket.includes('192.0.2.1')));
});

test('network rate limit holds even when visitors change keys', async () => {
  let sent = 0;
  const { handler } = fixture(async () => {
    sent++;
    return Response.json({ choices: [{ message: { content: '{"valid":false,"message":"示例照片无脸"}' } }] });
  });
  for (let i = 0; i < 5; i++) assert.equal((await handler(request('sk-test-fixture-' + i))).status, 422);
  assert.equal((await handler(request('sk-test-fixture-6'))).status, 429);
  assert.equal(sent, 5);
});

test('unexpected errors cannot echo a request credential', async () => {
  const key = 'sk-test-fixture';
  const { handler } = fixture(async () => { throw new Error('分析 arbitrary upstream error ' + key); });
  const res = await handler(request(key));
  assert.equal(res.status, 502);
  assert.ok(!(await res.text()).includes(key));
});
