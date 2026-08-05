/**
 * Job Search MCP Server v2.0.0 — Zero dependencies (Node.js built-ins only)
 *
 * Multi-source parallel job/internship search with:
 *   - Direct scraping (实习僧)
 *   - DDG search aggregation (all other sources)
 *   - Retry + exponential backoff
 *   - 40+ company database
 *   - Date & category filtering
 *
 * Targets: 实习僧, 牛客网, BOSS直聘, 公司官网, general search.
 */

import readline from 'node:readline';
import {
  lookup as companyLookup,
  list as companyList,
  categories as companyCategories,
  count as companyCount,
  COMPANIES,
  JOB_SITES,
  dateSuffix,
  CATEGORY_KEYWORDS,
} from './lib/companies.js';
import { fetchWithRetry } from './lib/retry.js';
import { ddgSearch, multiSearch, dedup, sortByRelevance } from './lib/search.js';
import { hybridSearchShixiseng } from './lib/scrapers/shixiseng.js';

// ── JSON-RPC helpers ──────────────────────────────────────────

function rpcResult(id, result) {
  return JSON.stringify({ jsonrpc: '2.0', id, result });
}
function rpcError(id, code, message) {
  return JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } });
}
function respond(data) {
  process.stdout.write(data + '\n');
}

// ── Build search queries ──────────────────────────────────────

/**
 * Build targeted DDG search queries based on user params.
 */
function buildQueries({ keyword, job_type, companies, city, date_filter, job_category }) {
  const queries = [];
  const targetCompanies = companies || [];
  const year = dateSuffix(date_filter);
  const categoryKw = job_category
    ? (CATEGORY_KEYWORDS[job_category] || []).join(' ')
    : '';
  const fullKw = [keyword, categoryKw].filter(Boolean).join(' ');

  // 1. Company-specific queries
  for (const companyName of targetCompanies) {
    const co = companyLookup(companyName);
    if (co?.domain) {
      queries.push(
        `site:${co.domain} ${fullKw} ${job_type || '实习'} ${year}`,
      );
    }
    queries.push(`${companyName} ${fullKw} ${job_type || '实习'} ${year} 招聘`);
  }

  // 2. Job board queries
  if (targetCompanies.length === 0) {
    for (const [name, site] of Object.entries(JOB_SITES)) {
      queries.push(
        `site:${site.domain} ${fullKw} ${job_type || '实习'} ${city || ''} ${year}`,
      );
    }
  } else {
    // With specific companies, still check job boards
    const companyStr = targetCompanies.join(' ');
    queries.push(
      `site:shixiseng.com ${keyword} ${job_type || '实习'} ${companyStr} ${year}`,
    );
    queries.push(
      `site:nowcoder.com ${keyword} ${job_type || '实习'} ${companyStr} ${year}`,
    );
  }

  // 3. General search for broader coverage
  const companyStr = targetCompanies.length > 0
    ? targetCompanies.join(' ')
    : '互联网大厂';
  queries.push(
    `${companyStr} ${fullKw} ${job_type || '暑期实习'} ${year} 招聘`,
  );

  return queries;
}

// ── Source classification ─────────────────────────────────────

function classifySource(url) {
  for (const c of COMPANIES) {
    if (url.includes(c.domain)) return c.name;
  }
  for (const [name, site] of Object.entries(JOB_SITES)) {
    if (url.includes(site.domain)) return name;
  }
  return 'General';
}

// ── Core job search ───────────────────────────────────────────

async function jobSearch({
  keyword,
  job_type = '实习',
  companies = [],
  city = '',
  max_results = 20,
  date_filter = 'any',
  job_category = '',
  source = 'auto',
}) {
  const max = Math.min(max_results || 20, 30);
  const allResults = [];
  const meta = { sourcesUsed: [], errors: [], rateLimited: false };

  // ── L1: Direct scraping (实习僧) ──
  if (source === 'auto' || source === 'direct') {
    try {
      const sxResult = await hybridSearchShixiseng({
        keyword,
        jobType: job_type,
        city,
        maxResults: Math.ceil(max / 2),
      });
      if (sxResult.results.length > 0) {
        allResults.push(...sxResult.results);
        meta.sourcesUsed.push(sxResult.source);
      }
      if (sxResult.errors.length > 0) {
        meta.errors.push(...sxResult.errors);
      }
    } catch (err) {
      meta.errors.push(`实习僧: ${err.message}`);
    }
  }

  // ── L2: DDG multi-source search ──
  if (source === 'auto' || source === 'ddg') {
    const queries = buildQueries({
      keyword,
      job_type,
      companies,
      city,
      date_filter,
      job_category,
    });
    const perSource = Math.max(Math.ceil(max / queries.length), 3);

    try {
      const ddgResult = await multiSearch(queries, {
        maxResults: perSource,
      });
      meta.rateLimited = ddgResult.rateLimited;
      if (ddgResult.errors.length > 0) {
        meta.errors.push(...ddgResult.errors);
      }
      const tagged = ddgResult.results.map((r) => ({
        ...r,
        _source: `🔍 搜索`,
      }));
      allResults.push(...tagged);
    } catch (err) {
      meta.errors.push(`DDG search: ${err.message}`);
    }
  }

  // ── Dedup & sort ──
  let final = dedup(allResults);
  final = sortByRelevance(final);

  // ── L3: Generate direct links for matched companies ──
  const directLinks = [];
  for (const companyName of companies) {
    const co = companyLookup(companyName);
    if (co) {
      directLinks.push({
        company: co.name,
        careerUrl: co.careerUrl,
        internUrl: co.internUrl,
        category: co.category,
      });
    }
  }

  return {
    results: final.slice(0, max),
    meta: {
      ...meta,
      totalFound: allResults.length,
      returnedResults: Math.min(final.length, max),
      directLinks: directLinks.length > 0 ? directLinks : undefined,
    },
  };
}

// ── Job detail fetcher ────────────────────────────────────────

async function jobDetail(url) {
  if (!url || typeof url !== 'string') {
    throw new Error('Missing required parameter: url');
  }

  try {
    const resp = await fetchWithRetry(
      url,
      {},
      { maxRetries: 2, label: `detail:${url.slice(0, 50)}` },
    );
    const html = await resp.text();

    // Basic metadata extraction
    const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : '';

    // Try to find job description text
    const bodyText = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 3000);

    return {
      url,
      title,
      preview: bodyText,
    };
  } catch (err) {
    return {
      url,
      error: `Failed to fetch detail: ${err.message}`,
    };
  }
}

// ── Formatting ────────────────────────────────────────────────

function formatResults(results, meta, keyword) {
  if (results.length === 0) {
    let msg = `## 未找到相关岗位: ${keyword}\n\n`;
    if (meta.errors.length > 0) {
      msg += `搜索过程中遇到问题:\n`;
      for (const e of meta.errors) {
        msg += `- ${e}\n`;
      }
    }
    msg += `\n建议:\n`;
    msg += `- 尝试更宽泛的关键词\n`;
    msg += `- 使用 \`company_list\` 查看支持的公司\n`;
    msg += `- 直接访问公司校招官网: 腾讯 join.qq.com, 字节 jobs.bytedance.com\n`;
    return msg;
  }

  const lines = [
    `## 🔍 求职搜索结果: ${keyword}`,
    '',
    meta.sourcesUsed.length > 0
      ? `数据来源: ${meta.sourcesUsed.join(' + ')}  `
      : '',
    `找到 ${meta.totalFound} 条，展示 ${meta.returnedResults} 条`,
    meta.rateLimited ? '⚠️ DDG 受限，部分来源未能搜索' : '',
    '',
  ].filter(Boolean);

  // Group by source
  const bySource = {};
  for (const r of results) {
    const src = r._source || classifySource(r.url);
    if (!bySource[src]) bySource[src] = [];
    bySource[src].push(r);
  }

  for (const [source, items] of Object.entries(bySource)) {
    lines.push(`### ${source} (${items.length})`);
    for (const item of items) {
      lines.push(
        `- **[${item.title}](${item.url})**  `,
      );
      if (item.snippet) {
        lines.push(`  ${item.snippet}`);
      }
    }
    lines.push('');
  }

  // Direct links
  if (meta.directLinks && meta.directLinks.length > 0) {
    lines.push('### 🔗 公司校招直达链接');
    for (const link of meta.directLinks) {
      lines.push(
        `- **${link.company}**: [校招官网](${link.careerUrl}) | [实习专区](${link.internUrl})  `,
      );
    }
    lines.push('');
  }

  return lines.join('\n');
}

function formatDealias(companies) {
  const lines = [];
  for (const c of companies) {
    lines.push(
      `- **${c.name}** (${c.category}) — [校招](${c.careerUrl})`,
    );
  }
  return lines.join('\n');
}

// ── Tool definitions ──────────────────────────────────────────

const TOOLS = [
  {
    name: 'job_search',
    description:
      'Multi-source job/internship search with direct scraping and DDG aggregation. ' +
      'Searches 实习僧 (direct HTML parse), 牛客网, BOSS直聘, and 40+ company career sites in parallel. ' +
      'Results are deduplicated and sorted by relevance.',
    inputSchema: {
      type: 'object',
      properties: {
        keyword: {
          type: 'string',
          description:
            'Job keyword, e.g. "AI产品运营", "金融科技", "数据分析"',
        },
        job_type: {
          type: 'string',
          enum: ['实习', '校招', '社招', '暑期实习', '日常实习'],
          description: 'Job type filter (default: 实习)',
        },
        companies: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Target companies, e.g. ["腾讯", "字节跳动", "米哈游"]. Leave empty for all.',
        },
        city: {
          type: 'string',
          description: 'City filter, e.g. "深圳", "北京", "上海"',
        },
        max_results: {
          type: 'number',
          description: 'Maximum total results (default: 20, max: 30)',
        },
        date_filter: {
          type: 'string',
          enum: ['week', 'month', 'any'],
          description: 'Filter by posting recency (default: any)',
        },
        job_category: {
          type: 'string',
          enum: ['产品', '运营', '技术', '设计', '市场', '金融'],
          description: 'Job category to narrow search (default: none)',
        },
        source: {
          type: 'string',
          enum: ['auto', 'direct', 'ddg'],
          description: 'Search source: auto (try direct then DDG), direct (实习僧 only), ddg (search engines only)',
        },
      },
      required: ['keyword'],
    },
  },
  {
    name: 'job_detail',
    description:
      'Fetch and preview a specific job listing page. ' +
      'Returns the page title and a text preview (up to 3000 chars).',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'URL of the job listing to fetch',
        },
      },
      required: ['url'],
    },
  },
  {
    name: 'company_list',
    description:
      `List supported companies (${companyCount} total across 5 industries) with career page URLs. ` +
      'Filter by category: big-tech, gaming, ai-hardtech, ev-auto, ecommerce.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description: 'Category filter. Leave empty to list all categories with counts.',
        },
      },
    },
  },
];

const SERVER_INFO = { name: 'job-search', version: '2.0.0' };

// ── MCP handlers ──────────────────────────────────────────────

async function handleInitialize(id) {
  return rpcResult(id, {
    protocolVersion: '2024-11-05',
    capabilities: { tools: {} },
    serverInfo: SERVER_INFO,
  });
}

function handleToolsList(id) {
  return rpcResult(id, { tools: TOOLS });
}

async function handleToolsCall(id, params) {
  const { name, arguments: args } = params;

  switch (name) {
    case 'job_search': {
      const keyword = args?.keyword;
      if (!keyword || typeof keyword !== 'string') {
        return rpcError(id, -32602, 'Missing required parameter: keyword');
      }

      try {
        const { results, meta } = await jobSearch({
          keyword,
          job_type: args?.job_type || '实习',
          companies: args?.companies || [],
          city: args?.city || '',
          max_results: args?.max_results || 20,
          date_filter: args?.date_filter || 'any',
          job_category: args?.job_category || '',
          source: args?.source || 'auto',
        });

        const text = formatResults(results, meta, keyword);
        return rpcResult(id, {
          content: [{ type: 'text', text }],
        });
      } catch (e) {
        return rpcResult(id, {
          content: [
            {
              type: 'text',
              text: `## 搜索出错\n\n${e.message}\n\n请稍后重试或尝试更精确的关键词。`,
            },
          ],
        });
      }
    }

    case 'job_detail': {
      const { url } = args || {};
      if (!url) {
        return rpcError(id, -32602, 'Missing required parameter: url');
      }
      try {
        const detail = await jobDetail(url);
        const text = detail.error
          ? `## 获取失败\n\n${detail.error}`
          : `## ${detail.title}\n\n${detail.preview}\n\n🔗 ${detail.url}`;
        return rpcResult(id, { content: [{ type: 'text', text }] });
      } catch (e) {
        return rpcResult(id, {
          content: [
            { type: 'text', text: `## 获取失败\n\n${e.message}` },
          ],
        });
      }
    }

    case 'company_list': {
      const { category } = args || {};
      if (!category) {
        const cats = companyCategories();
        const text = [
          `## 支持的公司 (${companyCount} 家)`,
          '',
          ...cats.map(
            (c) =>
              `- **${c.category}**: ${c.count} 家 — 使用 \`company_list\` 的 \`category\` 参数查看详情`,
          ),
          '',
          '类别: `big-tech` `gaming` `ai-hardtech` `ev-auto` `ecommerce`',
        ].join('\n');
        return rpcResult(id, { content: [{ type: 'text', text }] });
      }
      const companies = companyList(category);
      if (companies.length === 0) {
        return rpcResult(id, {
          content: [
            {
              type: 'text',
              text: `未知类别: ${category}。可用类别: big-tech, gaming, ai-hardtech, ev-auto, ecommerce`,
            },
          ],
        });
      }
      const text = [
        `## ${category} 公司 (${companies.length} 家)`,
        '',
        formatDealias(companies),
      ].join('\n');
      return rpcResult(id, { content: [{ type: 'text', text }] });
    }

    default:
      return rpcError(id, -32601, `Unknown tool: ${name}`);
  }
}

// ── Main ──────────────────────────────────────────────────────

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
});

rl.on('line', async (line) => {
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return;
  }

  const { id, method, params } = msg;

  try {
    if (method === 'initialize') {
      respond(await handleInitialize(id));
    } else if (method === 'notifications/initialized') {
      // no response
    } else if (method === 'tools/list') {
      respond(handleToolsList(id));
    } else if (method === 'tools/call') {
      respond(await handleToolsCall(id, params));
    } else if (method === 'ping') {
      respond(rpcResult(id, {}));
    } else {
      respond(rpcError(id, -32601, `Method not found: ${method}`));
    }
  } catch (e) {
    respond(rpcError(id ?? null, -32603, e.message));
  }
});

rl.on('close', () => process.exit(0));
