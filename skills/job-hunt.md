---
name: job-hunt
description: Fast multi-source job/internship search for Chinese internet companies
---

# Job Hunt — 互联网大厂求职搜索 v2.0

Multi-source job/internship search with direct scraping and DDG aggregation.
Searches 实习僧 (direct HTML parse), 牛客网, BOSS直聘, and 40+ company career sites in parallel.

## Workflow

### Step 1: Understand what the user wants
- **Keyword**: e.g. AI产品运营, 金融科技, 商业分析
- **Job type**: 暑期实习 (default), 校招, 社招, 日常实习
- **Companies**: 腾讯, 字节跳动, 米哈游, 莉莉丝... (default: all 40+)
- **City**: 深圳, 北京, 上海, 杭州... (optional)
- **Date filter**: week / month / any (新增!)
- **Job category**: 产品 / 运营 / 技术 / 设计 / 市场 / 金融 (新增!)

### Step 2: Multi-pronged search

**A) Direct scraping (L1 priority)**
The MCP server now directly scrapes 实习僧 search result pages:
```
/job-hunt AI产品 --source direct
```
This bypasses DDG entirely for 实习僧 and gets real-time structured data.

**B) WebSearch (MCP) for DDG aggregation**
Use the `web_search` MCP tool with targeted queries:
- `site:shixiseng.com {keyword} {job_type} {year}`
- `site:nowcoder.com {company} {keyword}`
- `{company} {keyword} {job_type} {year} 招聘`

**C) Company career pages — direct URLs**
Open in browser:
- 腾讯: https://join.qq.com/post.html
- 字节: https://jobs.bytedance.com/campus
- 蚂蚁: https://talent.antgroup.com/campus
- 阿里: https://talent.alibaba.com/campus/
- 美团: https://campus.meituan.com/internship
- 百度: https://talent.baidu.com/jobs/list?recruitType=INTERN
- 米哈游: https://campus.mihoyo.com/
- 莉莉丝: https://lilith.com/cn/campus

### Step 3: Aggregate and present

Format results as a table with source indicators:

| 公司 | 岗位 | 来源 | 链接 | 备注 |
|------|------|------|------|------|
| 腾讯 | AI产品经理培训生 | 🔍 搜索 | link | 8月启动 |
| ... | ... | ... | ... | ... |

- 🌐 = direct scrape (实习僧)
- 🔍 = DDG search result

### Step 4: Offer additional help
- "需要看某个岗位的详细 JD 吗？使用 `job_detail` 工具"
- "要帮你打开投递页面吗？"
- "需要查看支持的公司列表吗？使用 `company_list` 工具"
- "需要内推码吗？我可以搜一下"

## New in v2.0

- 🌐 **直接抓取** 实习僧页面（实时数据，不依赖搜索引擎）
- 🏢 **40+ 家公司** 覆盖互联网、游戏、AI、新能源、电商
- 🔄 **自动重试** 指数退避，DDG 限流自动恢复
- 📅 **日期筛选** 最近一周 / 一个月 / 不限
- 🏷️ **职位分类** 产品/运营/技术/设计/市场/金融
- 🛠️ **新工具** `job_detail` 获取详细JD, `company_list` 列出所有公司

## Tips

- `source: direct` 跳过 DDG 直接爬实习僧，更快更准
- `date_filter: week` 只看最新发布的岗位
- `job_category: 产品` 配合关键词可精准过滤
- 腾讯 AI产品经理培训生 是独立项目 — 8月在 join.qq.com 关注
- 蚂蚁不限投递次数 — 鼓励多投
- 关注岗位是否支持 转正 (return offer)
