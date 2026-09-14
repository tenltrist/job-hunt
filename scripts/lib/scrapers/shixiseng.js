/**
 * 实习僧 (shixiseng.com) direct scraper.
 *
 * 实习僧 serves SSR HTML for search result pages, making them
 * parseable without a headless browser. This module fetches and
 * extracts structured job listings.
 *
 * Reports failures; source routing is handled by the MCP server.
 */

import { fetchWithRetry } from '../retry.js';

// ── Constants ─────────────────────────────────────────────────

const BASE_URL = 'https://www.shixiseng.com';
const SEARCH_URL = `${BASE_URL}/interns`;

// ── HTML parsing ──────────────────────────────────────────────

/**
 * Extract text content from an HTML snippet, stripping tags.
 */
function stripTags(html) {
  return html.replace(/<\/?[^>]+>/g, '').trim();
}

/**
 * Parse a single intern-card block from the HTML.
 * @param {string} block — raw HTML of one .intern-wrap.intern-item
 * @returns {{title: string, company: string, salary: string, location: string, duration: string, labels: string[], url: string}|null}
 */
function parseInternCard(block) {
  try {
    // Job title + link
    const titleMatch = block.match(
      /<a[^>]*href="(\/intern\/detail\/[^"]*)"[^>]*class="[^"]*intern-detail__job[^"]*"[^>]*>([\s\S]*?)<\/a>/i,
    );
    if (!titleMatch) return null;

    const url = BASE_URL + titleMatch[1];
    const title = stripTags(titleMatch[2]);

    // Company
    const companyMatch = block.match(
      /<a[^>]*class="[^"]*intern-detail__company[^"]*"[^>]*>([\s\S]*?)<\/a>/i,
    );
    const company = companyMatch ? stripTags(companyMatch[1]) : '';

    // Salary
    const salaryMatch = block.match(
      /<!-- salary -->([\s\S]*?)<!-- \/salary -->/i,
    );
    let salary = '';
    if (salaryMatch) {
      salary = stripTags(salaryMatch[1]);
    } else {
      // fallback: look for ¥ pattern
      const altSalary = block.match(/[¥￥]\s*[\d]+[kK]?\s*[-–~]\s*[¥￥]?\s*[\d]+[kK]?/);
      if (altSalary) salary = altSalary[0];
    }

    // Location, duration, education — often in <span> tags with specific classes
    const metaMatches = block.match(
      /<span[^>]*class="[^"]*intern-label[^"]*"[^>]*>([\s\S]*?)<\/span>/gi,
    );
    const labels = metaMatches ? metaMatches.map((m) => stripTags(m)) : [];

    let location = '';
    let duration = '';
    for (const label of labels) {
      if (/[省市州区]$/.test(label) || /北京|上海|广州|深圳|杭州|成都|武汉|南京|苏州/.test(label)) {
        location = label;
      } else if (/天|周|个月/.test(label) || /\d+天/.test(label)) {
        duration = label;
      }
    }

    return { title, company, salary, location, duration, labels, url };
  } catch {
    return null;
  }
}

/**
 * Parse the full search results page HTML.
 * @param {string} html
 * @returns {object[]}
 */
function parseSearchResults(html) {
  // Split on intern-item blocks
  const blocks = html.split(
    /<div[^>]*class="[^"]*intern-wrap[^"]*intern-item[^"]*"[^>]*>/i,
  );

  if (blocks.length <= 1) return []; // no results

  const results = [];
  for (let i = 1; i < blocks.length; i++) {
    const parsed = parseInternCard(blocks[i]);
    if (parsed) results.push(parsed);
  }
  return results;
}

// ── Public API ────────────────────────────────────────────────

/**
 * Search 实习僧 directly.
 *
 * @param {object} params
 * @param {string} params.keyword — job keyword
 * @param {string} [params.jobType='intern'] — intern / graduate / daily
 * @param {string} [params.city=''] — city filter
 * @param {number} [params.maxResults=20]
 * @returns {Promise<{results: object[], source: string, error: string|null}>}
 */
export async function searchShixiseng(params = {}) {
  const { keyword, jobType = 'intern', city = '', maxResults = 20 } = params;

  const queryParams = new URLSearchParams();
  queryParams.set('keyword', keyword);
  queryParams.set('type', jobType === '校招' ? 'campus' : 'intern');
  if (city) queryParams.set('city', city);

  const url = `${SEARCH_URL}?${queryParams.toString()}`;

  try {
    const resp = await fetchWithRetry(url, {}, { maxRetries: 2, label: 'shixiseng' });
    const html = await resp.text();

    if (!html || html.length < 500) {
      return {
        results: [],
        source: 'shixiseng',
        error: 'Empty or too-short response from 实习僧',
      };
    }

    if (/&#x[e-f][0-9a-f]{3};?/i.test(html)) {
      return { results: [], source: 'shixiseng', error: '实习僧页面包含字体编码字段，无法可靠读取岗位名称和薪资；请用 DDG 搜索或浏览器查看。' };
    }
    const results = parseSearchResults(html).slice(0, maxResults);

    if (results.length === 0) {
      return {
        results: [],
        source: 'shixiseng',
        error: 'No results parsed — structure may have changed',
      };
    }

    // Convert to unified format
    const formatted = results.map((r) => ({
      title: r.title,
      url: r.url,
      snippet: [
        r.company && `🏢 ${r.company}`,
        r.salary && `💰 ${r.salary}`,
        r.location && `📍 ${r.location}`,
        r.duration && `📅 ${r.duration}`,
      ]
        .filter(Boolean)
        .join(' | '),
      _source: '🌐 实习僧直连',
      _company: r.company,
      _salary: r.salary,
      _location: r.location,
      _labels: r.labels,
    }));

    return { results: formatted, source: 'shixiseng', error: null };
  } catch (err) {
    return {
      results: [],
      source: 'shixiseng',
      error: `实习僧 scrape failed: ${err.message}`,
    };
  }
}
