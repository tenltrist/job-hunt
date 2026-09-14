import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { ddgSearch, multiSearch, dedup } from '../scripts/lib/search.js';
import { fetchWithRetry } from '../scripts/lib/retry.js';
import { jobSearch, handleToolsCall, formatResults } from '../scripts/job-search-server.js';

const html = '<div class="result__body"><a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2Fjob">AI 实习</a><a class="result__snippet">Description</a></div>' + ' '.repeat(300);

for (const [dateFilter, df] of [['week', 'w'], ['month', 'm'], ['any', null]]) {
  test(`DDG forwards ${dateFilter} to engine, resolves destination URL`, async (t) => {
    const bodies = [];
    t.mock.method(globalThis, 'fetch', async (url, opts) => {
      bodies.push(new URLSearchParams(opts.body));
      return new Response(html);
    });
    const out = await multiSearch(['AI 实习', '数据分析'], { dateFilter });
    assert.equal(out.results[0].url, 'https://example.com/job');
    assert.deepEqual(bodies.map((b) => b.get('df')), [df, df]);
    assert.equal(bodies[0].get('q'), 'AI 实习');
  });
}

test('challenge is failure, stops without retrying or pretending zero jobs', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return new Response('<form class="anomaly-modal">challenge</form>' + ' '.repeat(300)); });
  const result = await ddgSearch('AI');
  assert.equal(result.rateLimited, true);
  assert.ok(result.error);
  assert.equal(calls, 1);
});

for (const status of [403, 429]) {
  test(`HTTP ${status} is reported as a blocked source`, async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response('blocked', { status }));
    const result = await ddgSearch('AI');
    assert.equal(result.rateLimited, true);
    assert.match(result.error, new RegExp(String(status)));
  });
}

test('fetch retries 503 with a fresh timeout and stops at 403', async (t) => {
  const signals = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    signals.push(opts.signal);
    return new Response('', { status: signals.length === 1 ? 503 : 200 });
  });
  await fetchWithRetry('https://example.com', {}, { baseDelay: 0, jitter: 0 });
  assert.equal(signals.length, 2);
  assert.notEqual(signals[0], signals[1]);
  let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response('', { status: 403 }); };
  await assert.rejects(fetchWithRetry('https://example.com'), /403/);
  assert.equal(calls, 1);
});

test('direct mode never contacts DDG when scraper fails', async (t) => {
  const urls = [];
  t.mock.method(globalThis, 'fetch', async (url) => { urls.push(url); return new Response('forbidden', { status: 403 }); });
  const out = await jobSearch({ keyword: 'AI', source: 'direct' });
  assert.equal(urls.length, 1);
  assert.match(urls[0], /shixiseng/);
  assert.match(formatResults(out.results, out.meta, 'AI'), /搜索未完成/);
  const rpc = JSON.parse(await handleToolsCall(1, { name: 'job_search', arguments: { keyword: 'AI', source: 'direct' } }));
  assert.equal(rpc.result.isError, true);
});

test('auto recency skips unverified direct listings and forwards df', async (t) => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => { requests.push([url, new URLSearchParams(opts.body)]); return new Response(html); });
  const out = await jobSearch({ keyword: 'AI', date_filter: 'week' });
  assert.ok(requests.length);
  assert.ok(requests.every(([url, body]) => url.includes('duckduckgo') && body.get('df') === 'w'));
  assert.match(formatResults(out.results, out.meta, 'AI'), /不等于岗位发布日期/);
});

test('invalid arguments reject before network access', async (t) => {
  t.mock.method(globalThis, 'fetch', () => { throw new Error('must not fetch'); });
  for (const args of [{ max_results: 0 }, { max_results: -1 }, { max_results: 1.2 }, { max_results: 31 }, { source: 'bad' }, { date_filter: 'bad' }, { companies: '腾讯' }, { keyword: ' ' }, { source: 'direct', date_filter: 'week' }]) {
    const out = JSON.parse(await handleToolsCall(1, { name: 'job_search', arguments: { keyword: 'AI', ...args } }));
    assert.equal(out.error?.code, -32602, JSON.stringify(args));
  }
});

test('redirect and canonical URLs deduplicate', () => {
  assert.equal(dedup([{url:'https://duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2Fjob'}, {url:'https://example.com/job/'}]).length, 1);
});

test('MCP processes pending async request after stdin EOF and ignores notifications', () => {
  const requests = [
    {jsonrpc:'2.0', id:1, method:'initialize'},
    {jsonrpc:'2.0', method:'notifications/initialized'},
    {jsonrpc:'2.0', id:2, method:'tools/list'},
    {jsonrpc:'2.0', id:3, method:'tools/call', params:{name:'job_search', arguments:{keyword:'AI', source:'direct'}}},
  ].map((v) => JSON.stringify(v)).join('\n') + '\n';
  const out = spawnSync(process.execPath, ['--import', './tests/fixtures/mock-fetch.js', 'scripts/job-search-server.js'], {input: requests, encoding:'utf8', timeout:5000});
  assert.equal(out.status, 0, out.stderr);
  const messages = out.stdout.trim().split('\n').map(JSON.parse);
  assert.deepEqual(messages.map((m) => m.id), [1,2,3]);
  assert.equal(messages[1].result.tools.length, 3);
  assert.match(messages[2].result.content[0].text, /AI实习/);
});

test('Python compatibility launcher exposes same tools/version as Node', () => {
  const input = JSON.stringify({jsonrpc:'2.0', id:1, method:'initialize'}) + '\n' + JSON.stringify({jsonrpc:'2.0', id:2, method:'tools/list'}) + '\n';
  const node = spawnSync(process.execPath, ['scripts/job-search-server.js'], {input, encoding:'utf8', timeout:5000});
  const py = spawnSync('python3', ['scripts/job-search-server.py'], {input, encoding:'utf8', timeout:5000});
  assert.equal(py.status, 0, py.stderr);
  assert.equal(py.stdout, node.stdout);
});

test('default entry point and manifests agree on version', () => {
  const read = (p) => JSON.parse(readFileSync(p));
  assert.equal(read('.mcp.json').mcpServers['job-search'].command, 'node');
  assert.equal(read('package.json').version, read('.claude-plugin/plugin.json').version);
});

test('unknown HTML is a parse failure, genuine no-results page is not', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<html>Unexpected page</html>' + ' '.repeat(300)));
  assert.match((await ddgSearch('AI')).error, /not a recognized/);
  globalThis.fetch = async () => new Response('<div class="no-results">No results found</div>' + ' '.repeat(300));
  assert.equal((await ddgSearch('AI')).error, null);
});

test('font-encoded Shixiseng fields are reported rather than fabricated', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<div class="intern-wrap intern-item">&#xe6c7;</div>' + ' '.repeat(600)));
  const out = await jobSearch({keyword:'AI', source:'direct'});
  assert.equal(out.results.length, 0);
  assert.match(out.meta.errors[0], /字体编码/);
});
