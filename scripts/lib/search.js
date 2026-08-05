/**
 * DuckDuckGo search engine abstraction for job-hunt.
 *
 * Parses DDG's server-rendered HTML results page (html.duckduckgo.com).
 * Includes rate-limit detection and graceful degradation.
 */

import { withRetry } from './retry.js';

// ── DDG HTML parser ───────────────────────────────────────────

/**
 * Parse DDG HTML results page into structured array.
 * @param {string} html — raw HTML from html.duckduckgo.com
 * @param {number} [maxResults=10]
 * @returns {{title: string, url: string, snippet: string}[]}
 */
function parseDDGResults(html, maxResults = 10) {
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
        url: linkMatch[1].replace(/&amp;/g, '&'),
        snippet: snippetMatch
          ? snippetMatch[1].replace(/<\/?[^>]+>/g, '').trim()
          : '',
      });
    }
  }
  return results;
}

// ── Rate limit detection ──────────────────────────────────────

/**
 * Check if the response indicates DDG rate limiting.
 */
function isRateLimited(html) {
  if (!html) return false;
  return (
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
  const { maxResults = 10, maxRetries = 2 } = opts;

  const url = 'https://html.duckduckgo.com/html/';
  const body = new URLSearchParams({ q: query });

  let rateLimited = false;
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const resp = await withRetry(
        () =>
          fetch(url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'User-Agent':
                'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
            },
            body: body.toString(),
            signal: AbortSignal.timeout(15000),
          }),
        { maxRetries: 1, label: `ddg:${query.slice(0, 40)}` },
      );

      const html = await resp.text();

      if (isRateLimited(html)) {
        rateLimited = true;
        lastError = new Error('DuckDuckGo rate limited');
        if (attempt < maxRetries) {
          // Wait longer for rate limits
          await new Promise((r) =>
            setTimeout(r, 3000 * (attempt + 1)),
          );
          continue;
        }
        return { results: [], rateLimited: true, error: 'DDG rate limited' };
      }

      const results = parseDDGResults(html, maxResults);
      return { results, rateLimited: false, error: null };
    } catch (err) {
      lastError = err;
      // 403 = almost certainly rate limited
      if (err.status === 403 || err.statusCode === 403) {
        rateLimited = true;
        if (attempt < maxRetries) {
          await new Promise((r) =>
            setTimeout(r, 3000 * (attempt + 1)),
          );
          continue;
        }
        return { results: [], rateLimited: true, error: 'DDG returned 403' };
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
    queries.map((q) => ddgSearch(q, { maxResults, maxRetries: 1 })),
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

/**
 * Deduplicate results by normalized URL.
 * @param {object[]} results — array of {url, ...}
 * @returns {object[]}
 */
export function dedup(results) {
  const seen = new Set();
  const out = [];
  for (const r of results) {
    const key = r.url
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
