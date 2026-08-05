/**
 * Company database for job-hunt MCP server.
 *
 * Each entry: name, aliases (for fuzzy matching), career domain, campus/intern
 * path, industry category, and whether the site supports direct scraping.
 *
 * Categories:
 *   big-tech     — 互联网大厂
 *   gaming       — 游戏
 *   ai-hardtech  — AI & 硬科技
 *   ev-auto      — 新能源 & 车
 *   ecommerce    — 电商 & 消费
 */

const COMPANIES = [
  // ── 互联网大厂 ──────────────────────────────────────────────
  {
    name: '腾讯',
    aliases: ['Tencent', 'tencent'],
    domain: 'join.qq.com',
    careerUrl: 'https://join.qq.com/post.html',
    internUrl: 'https://join.qq.com/post.html?query=实习',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '阿里巴巴',
    aliases: ['阿里', 'Alibaba', 'alibaba'],
    domain: 'talent.alibaba.com',
    careerUrl: 'https://talent.alibaba.com/campus/',
    internUrl: 'https://talent.alibaba.com/campus/search?type=intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '字节跳动',
    aliases: ['字节', 'ByteDance', 'bytedance'],
    domain: 'jobs.bytedance.com',
    careerUrl: 'https://jobs.bytedance.com/campus',
    internUrl: 'https://jobs.bytedance.com/campus/position?type=intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '蚂蚁集团',
    aliases: ['蚂蚁', 'Ant Group', 'antgroup'],
    domain: 'talent.antgroup.com',
    careerUrl: 'https://talent.antgroup.com/campus',
    internUrl: 'https://talent.antgroup.com/campus?type=intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '美团',
    aliases: ['Meituan', 'meituan'],
    domain: 'campus.meituan.com',
    careerUrl: 'https://campus.meituan.com/',
    internUrl: 'https://campus.meituan.com/internship',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '百度',
    aliases: ['Baidu', 'baidu'],
    domain: 'talent.baidu.com',
    careerUrl: 'https://talent.baidu.com/jobs/list',
    internUrl: 'https://talent.baidu.com/jobs/list?recruitType=INTERN',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '京东',
    aliases: ['JD', 'jd'],
    domain: 'campus.jd.com',
    careerUrl: 'https://campus.jd.com/',
    internUrl: 'https://campus.jd.com/home#/intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '快手',
    aliases: ['Kuaishou', 'kuaishou'],
    domain: 'campus.kuaishou.cn',
    careerUrl: 'https://campus.kuaishou.cn/',
    internUrl: 'https://campus.kuaishou.cn/recruit/campus',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '拼多多',
    aliases: ['Pinduoduo', 'pdd'],
    domain: 'careers.pinduoduo.com',
    careerUrl: 'https://careers.pinduoduo.com/campus',
    internUrl: 'https://careers.pinduoduo.com/campus/intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '小红书',
    aliases: ['RED', 'Xiaohongshu', 'xiaohongshu'],
    domain: 'job.xiaohongshu.com',
    careerUrl: 'https://job.xiaohongshu.com/campus',
    internUrl: 'https://job.xiaohongshu.com/campus?type=intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '小米',
    aliases: ['Xiaomi', 'xiaomi'],
    domain: 'hr.xiaomi.com',
    careerUrl: 'https://hr.xiaomi.com/campus',
    internUrl: 'https://hr.xiaomi.com/campus?type=intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '网易',
    aliases: ['NetEase', 'netease', '163'],
    domain: 'campus.163.com',
    careerUrl: 'https://campus.163.com/',
    internUrl: 'https://campus.163.com/#/intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '华为',
    aliases: ['Huawei', 'huawei'],
    domain: 'career.huawei.com',
    careerUrl: 'https://career.huawei.com/',
    internUrl: 'https://career.huawei.com/reccampportal/campus4_index.html',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '携程',
    aliases: ['Trip.com', 'Ctrip', 'ctrip'],
    domain: 'campus.ctrip.com',
    careerUrl: 'https://campus.ctrip.com/',
    internUrl: 'https://campus.ctrip.com/#/intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '哔哩哔哩',
    aliases: ['B站', 'Bilibili', 'bilibili'],
    domain: 'campus.bilibili.com',
    careerUrl: 'https://campus.bilibili.com/',
    internUrl: 'https://campus.bilibili.com/intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '滴滴',
    aliases: ['Didi', 'didi'],
    domain: 'campus.didiglobal.com',
    careerUrl: 'https://campus.didiglobal.com/',
    internUrl: 'https://campus.didiglobal.com/intern',
    category: 'big-tech',
    scrapable: false,
  },
  {
    name: '唯品会',
    aliases: ['VIP', 'Vipshop', 'vipshop'],
    domain: 'campus.vip.com',
    careerUrl: 'https://campus.vip.com/',
    internUrl: 'https://campus.vip.com/campus/intern',
    category: 'ecommerce',
    scrapable: false,
  },
  {
    name: 'SHEIN',
    aliases: ['shein', '希音'],
    domain: 'careers.shein.com',
    careerUrl: 'https://careers.shein.com/',
    internUrl: 'https://careers.shein.com/campus',
    category: 'ecommerce',
    scrapable: false,
  },
  {
    name: '得物',
    aliases: ['Dewu', 'dewu', 'Poizon'],
    domain: 'zhaopin.dewu.com',
    careerUrl: 'https://zhaopin.dewu.com/',
    internUrl: 'https://zhaopin.dewu.com/campus',
    category: 'ecommerce',
    scrapable: false,
  },

  // ── 游戏 ────────────────────────────────────────────────────
  {
    name: '米哈游',
    aliases: ['miHoYo', 'mihoyo'],
    domain: 'campus.mihoyo.com',
    careerUrl: 'https://campus.mihoyo.com/',
    internUrl: 'https://campus.mihoyo.com/#/position?type=intern',
    category: 'gaming',
    scrapable: false,
  },
  {
    name: '莉莉丝游戏',
    aliases: ['莉莉丝', 'Lilith', 'Lilith Games'],
    domain: 'lilith.com',
    careerUrl: 'https://lilith.com/cn/campus',
    internUrl: 'https://lilith.com/cn/campus?type=intern',
    category: 'gaming',
    scrapable: false,
  },
  {
    name: '叠纸游戏',
    aliases: ['叠纸', 'Papergames', 'papergames'],
    domain: 'papergames.com',
    careerUrl: 'https://papergames.com/campus',
    internUrl: 'https://papergames.com/campus?type=intern',
    category: 'gaming',
    scrapable: false,
  },
  {
    name: '鹰角网络',
    aliases: ['鹰角', 'Hypergryph', 'hypergryph'],
    domain: 'hypergryph.com',
    careerUrl: 'https://hypergryph.com/campus',
    internUrl: 'https://hypergryph.com/campus?type=intern',
    category: 'gaming',
    scrapable: false,
  },
  {
    name: '网易游戏',
    aliases: ['NetEase Games', 'neteasegames'],
    domain: 'game.campus.163.com',
    careerUrl: 'https://game.campus.163.com/',
    internUrl: 'https://game.campus.163.com/intern',
    category: 'gaming',
    scrapable: false,
  },
  {
    name: '完美世界',
    aliases: ['Perfect World', 'wanmei'],
    domain: 'campus.wanmei.com',
    careerUrl: 'https://campus.wanmei.com/',
    internUrl: 'https://campus.wanmei.com/intern',
    category: 'gaming',
    scrapable: false,
  },
  {
    name: '吉比特',
    aliases: ['Gbits', 'gbits'],
    domain: 'campus.gbits.com',
    careerUrl: 'https://campus.gbits.com/',
    internUrl: 'https://campus.gbits.com/intern',
    category: 'gaming',
    scrapable: false,
  },
  {
    name: '搜狐畅游',
    aliases: ['畅游', 'Changyou'],
    domain: 'campus.changyou.com',
    careerUrl: 'https://campus.changyou.com/',
    internUrl: 'https://campus.changyou.com/intern',
    category: 'gaming',
    scrapable: false,
  },

  // ── AI & 硬科技 ──────────────────────────────────────────────
  {
    name: '科大讯飞',
    aliases: ['iFlytek', 'iflytek'],
    domain: 'campus.iflytek.com',
    careerUrl: 'https://campus.iflytek.com/',
    internUrl: 'https://campus.iflytek.com/intern',
    category: 'ai-hardtech',
    scrapable: false,
  },
  {
    name: '商汤科技',
    aliases: ['商汤', 'SenseTime', 'sensetime'],
    domain: 'sensetime.com',
    careerUrl: 'https://www.sensetime.com/campus',
    internUrl: 'https://www.sensetime.com/campus?type=intern',
    category: 'ai-hardtech',
    scrapable: false,
  },
  {
    name: '旷视科技',
    aliases: ['旷视', 'Megvii', 'megvii'],
    domain: 'megvii.com',
    careerUrl: 'https://www.megvii.com/campus/',
    internUrl: 'https://www.megvii.com/campus/?type=intern',
    category: 'ai-hardtech',
    scrapable: false,
  },
  {
    name: '影石Insta360',
    aliases: ['影石', 'Insta360', 'insta360'],
    domain: 'insta360.com',
    careerUrl: 'https://www.insta360.com/campus',
    internUrl: 'https://www.insta360.com/campus?type=intern',
    category: 'ai-hardtech',
    scrapable: false,
  },
  {
    name: '大疆',
    aliases: ['DJI', 'dji'],
    domain: 'we.dji.com',
    careerUrl: 'https://we.dji.com/campus',
    internUrl: 'https://we.dji.com/campus?type=intern',
    category: 'ai-hardtech',
    scrapable: false,
  },
  {
    name: '戴尔',
    aliases: ['Dell', 'dell'],
    domain: 'dell.com',
    careerUrl: 'https://jobs.dell.com/zh-cn/students',
    internUrl: 'https://jobs.dell.com/zh-cn/students',
    category: 'ai-hardtech',
    scrapable: false,
  },

  // ── 新能源 & 车 ──────────────────────────────────────────────
  {
    name: '小鹏汽车',
    aliases: ['小鹏', 'XPeng', 'xpeng'],
    domain: 'campus.xiaopeng.com',
    careerUrl: 'https://campus.xiaopeng.com/',
    internUrl: 'https://campus.xiaopeng.com/intern',
    category: 'ev-auto',
    scrapable: false,
  },
  {
    name: '理想汽车',
    aliases: ['理想', 'Li Auto', 'liauto'],
    domain: 'campus.lixiang.com',
    careerUrl: 'https://campus.lixiang.com/',
    internUrl: 'https://campus.lixiang.com/intern',
    category: 'ev-auto',
    scrapable: false,
  },
  {
    name: '蔚来',
    aliases: ['NIO', 'nio'],
    domain: 'campus.nio.com',
    careerUrl: 'https://campus.nio.com/',
    internUrl: 'https://campus.nio.com/intern',
    category: 'ev-auto',
    scrapable: false,
  },
  {
    name: '特斯拉',
    aliases: ['Tesla', 'tesla'],
    domain: 'tesla.com',
    careerUrl: 'https://www.tesla.com/careers/search/?type=3',
    internUrl: 'https://www.tesla.com/careers/search/?type=4',
    category: 'ev-auto',
    scrapable: false,
  },
];

// ── Fast lookup maps ──────────────────────────────────────────

/** name -> company record (for exact match) */
const byName = Object.fromEntries(COMPANIES.map((c) => [c.name, c]));

/** alias -> company record (for fuzzy match, lowercase) */
const byAlias = {};
for (const c of COMPANIES) {
  for (const alias of c.aliases) {
    byAlias[alias.toLowerCase()] = c;
  }
  // also index lowercase name
  byAlias[c.name.toLowerCase()] = c;
}

// ── Public API ────────────────────────────────────────────────

/**
 * Look up a company by name or alias (case-insensitive).
 * @param {string} query
 * @returns {object|undefined}
 */
export function lookup(query) {
  if (!query) return undefined;
  const q = query.trim();
  // exact match on display name
  if (byName[q]) return byName[q];
  // case-insensitive alias match
  const lower = q.toLowerCase();
  if (byAlias[lower]) return byAlias[lower];
  // substring match on aliases
  for (const [alias, company] of Object.entries(byAlias)) {
    if (alias.includes(lower) || lower.includes(alias)) return company;
  }
  return undefined;
}

/**
 * Return all companies matching a category filter.
 * @param {string} [category] — one of big-tech|gaming|ai-hardtech|ev-auto|ecommerce
 * @returns {object[]}
 */
export function list(category) {
  if (!category) return COMPANIES;
  return COMPANIES.filter((c) => c.category === category);
}

/**
 * Return category names with counts.
 * @returns {{category: string, count: number}[]}
 */
export function categories() {
  const map = {};
  for (const c of COMPANIES) {
    map[c.category] = (map[c.category] || 0) + 1;
  }
  return Object.entries(map).map(([category, count]) => ({ category, count }));
}

/**
 * All company count.
 */
export const count = COMPANIES.length;

// Re-export for convenience
export { COMPANIES };

// ── Job board sites ───────────────────────────────────────────

export const JOB_SITES = {
  '实习僧': { domain: 'shixiseng.com', url: 'https://www.shixiseng.com' },
  '牛客网': { domain: 'nowcoder.com', url: 'https://www.nowcoder.com/recommend/campus' },
  'BOSS直聘': { domain: 'zhipin.com', url: 'https://www.zhipin.com' },
  '猎聘': { domain: 'liepin.com', url: 'https://www.liepin.com' },
  '前程无忧': { domain: '51job.com', url: 'https://www.51job.com' },
};

// ── Date filter utility ───────────────────────────────────────

/**
 * Generate a date-filtered search suffix for DDG queries.
 * @param {'week'|'month'|'any'} filter
 * @returns {string}
 */
export function dateSuffix(filter) {
  const now = new Date();
  if (filter === 'week') {
    const d = new Date(now.getTime() - 7 * 86400000);
    const y = d.getFullYear();
    return `${y}`;
  }
  if (filter === 'month') {
    const d = new Date(now.getTime() - 30 * 86400000);
    const y = d.getFullYear();
    return `${y}`;
  }
  // 'any' or unknown — use current year
  return `${now.getFullYear()}`;
}

/**
 * Job category keywords for query enhancement.
 */
export const CATEGORY_KEYWORDS = {
  '产品': ['产品经理', '产品运营', '产品策划', 'AI产品'],
  '运营': ['运营', '用户运营', '内容运营', '活动运营', '新媒体运营'],
  '技术': ['工程师', '开发', '算法', '前端', '后端', '测试'],
  '设计': ['设计师', 'UI', 'UX', '交互设计', '视觉设计'],
  '市场': ['市场', '品牌', '商务', '销售', '渠道'],
  '金融': ['金融', '投资', '风控', '量化', '金融科技'],
};
