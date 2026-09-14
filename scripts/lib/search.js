/**
 * DuckDuckGo search engine abstraction for job-hunt.
 *
 * Parses DDG's server-rendered HTML results page (html.duckduckgo.com).
 * Includes rate-limit detection and graceful degradation.
 */

import { fetchWithRetry } from './retry.js';

// ── DDG HTML parser ───────────────────────────────────────────

/**
 * Parse DDG HTML results page into structured array.
 * @param {string} html — raw HTML from html.duckduckgo.com
 * @param {number} [maxResults=10]
 * @returns {{title: string, url: string, snippet: string}[]}
 */
export function parseDDGResults(html, maxResults = 10) {
  const results = [];
  const linkRe =
    /<a[^>]*class="result__a"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  const snippetRe = /<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;

  // Split on result body containers
  const blocks = html
    .split(/<div[^>]*class="[^"]*result__body[^"]*"[^>]*>/i)
    .slice(1);

  for (const block of blocks) {
    if (results.length >= maxResults) break;
    linkRe.lastIndex = 0;
    snippetRe.lastIndex = 0;
    const linkMatch = linkRe.exec(block);
    const snippetMatch = snippetRe.exec(block);
    if (linkMatch) {
      results.push({
        title: linkMatch[2].replace(/<\/?[^>]+>/g, '').trim(),
        url: unwrapURL(linkMatch[1]),
        snippet: snippetMatch
          ? snippetMatch[1].replace(/<\/?[^>]+>/g, '').trim()
          : '',
      });
    }
  }
  return results.filter((r) => /^https?:\/\//.test(r.url));
}

// ── Rate limit detection ──────────────────────────────────────

/**
 * Check if the response indicates DDG rate limiting.
 */
export function isRateLimited(html) {
  if (!html) return false;
  return (
    /anomaly\.js|anomaly-modal|captcha|challenge-form/i.test(html) ||
    html.includes('Too many requests') ||
    html.includes('rate limit') ||
    html.includes('ratelimit') ||
    html.length < 200 // suspiciously short
  );
}

// ── Main search function ──────────────────────────────────────

/**
 * Search DuckDuckGo and return structured results.
 *
 * @param {string} query — search query
 * @param {object} [opts]
 * @param {number} [opts.maxResults=10]
 * @param {number} [opts.maxRetries=2] — internal retries for DDG
 * @returns {Promise<{results: {title:string, url:string, snippet:string}[], rateLimited: boolean, error: string|null}>}
 */
export async function ddgSearch(query, opts = {}) {
  const { maxResults = 10, maxRetries = 1, dateFilter = 'any' } = opts;
  if (!['week', 'month', 'any'].includes(dateFilter)) throw new Error('Invalid dateFilter');

  const url = 'https://html.duckduckgo.com/html/';
  const body = new URLSearchParams({ q: query });
  if (dateFilter !== 'any') body.set('df', { week: 'w', month: 'm' }[dateFilter]);

  let rateLimited = false;
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const resp = await fetchWithRetry(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      }, { maxRetries: 0 });

      const html = await resp.text();

      if (isRateLimited(html)) {
        rateLimited = true;
        lastError = new Error('DuckDuckGo rate limited');
        return { results: [], rateLimited: true, error: 'DDG rate limited' };
      }

      const results = parseDDGResults(html, maxResults);
      if (!results.length && !/no-results|No results found/i.test(html)) {
        return { results: [], rateLimited: false, error: 'DDG response was not a recognized results page' };
      }
      return { results, rateLimited: false, error: null };
    } catch (err) {
      lastError = err;
      // 403 = almost certainly rate limited
      if ([403, 429].includes(err.status || err.statusCode)) {
        rateLimited = true;
        return { results: [], rateLimited: true, error: `DDG returned ${err.status || err.statusCode}` };
      }
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
    }
  }

  return {
    results: [],
    rateLimited,
    error: lastError?.message || 'Unknown search error',
  };
}

/**
 * Multi-query search — runs multiple DDG queries in parallel.
 *
 * @param {string[]} queries
 * @param {object} [opts]
 * @returns {Promise<{results: object[], rateLimited: boolean, errors: string[]}>}
 */
export async function multiSearch(queries, opts = {}) {
  const maxResults = opts.maxResults || 5;

  const outcomes = await Promise.all(
    queries.map((q) => ddgSearch(q, { ...opts, maxResults, maxRetries: 1 })),
  );

  const allResults = [];
  let rateLimited = false;
  const errors = [];

  for (const outcome of outcomes) {
    allResults.push(...outcome.results);
    if (outcome.rateLimited) rateLimited = true;
    if (outcome.error) errors.push(outcome.error);
  }

  return { results: allResults, rateLimited, errors };
}

export function unwrapURL(value) {
  try {
    const url = new URL(value.replace(/&amp;/g, '&'), 'https://duckduckgo.com');
    const target = /(^|\.)duckduckgo\.com$/.test(url.hostname) && url.pathname === '/l/'
      ? new URL(url.searchParams.get('uddg') || url.href) : url;
    return ['http:', 'https:'].includes(target.protocol) ? target.href : '';
  } catch { return ''; }
}

/**
 * Deduplicate results by normalized URL.
 * @param {object[]} results — array of {url, ...}
 * @returns {object[]}
 */
export function dedup(results) {
  const seen = new Set();
  const out = [];
  for (const r of results) {
    const key = unwrapURL(r.url)
      .replace(/\/$/, '')
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '');
    if (!seen.has(key)) {
      seen.add(key);
      out.push(r);
    }
  }
  return out;
}

/**
 * Sort results by job relevance.
 * Higher score = more job-related keywords in title.
 */
export function sortByRelevance(results) {
  const jobKeywords = [
    '实习',
    '校招',
    '招聘',
    '岗位',
    '产品',
    '运营',
    'AI',
    '人工智能',
    '暑期',
    '管培',
    '培训生',
    '2026',
    '2027',
    '应届',
  ];

  return [...results].sort((a, b) => {
    const aScore = jobKeywords.filter((k) => a.title.includes(k)).length;
    const bScore = jobKeywords.filter((k) => b.title.includes(k)).length;
    if (bScore !== aScore) return bScore - aScore;
    // Shorter titles tend to be more focused
    return a.title.length - b.title.length;
  });
}
