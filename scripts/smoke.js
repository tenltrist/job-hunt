import { ddgSearch } from './lib/search.js';
import { searchShixiseng } from './lib/scrapers/shixiseng.js';

const results = await Promise.all([
  ddgSearch('site:nowcoder.com AI 实习', { maxResults: 2, maxRetries: 0, dateFilter: 'week' }),
  searchShixiseng({ keyword: 'AI', maxResults: 2 }),
]);
for (const [i, result] of results.entries()) {
  console.log(JSON.stringify({ source: i === 0 ? 'ddg' : 'shixiseng', count: result.results.length, error: result.error, rateLimited: result.rateLimited ?? false }));
}
if (results.some((r) => r.error)) process.exitCode = 1;
