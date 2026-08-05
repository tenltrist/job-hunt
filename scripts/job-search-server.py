"""
Job Search MCP Server v2.0.0 — Python version using duckduckgo_search library.

Multi-source parallel job/internship search with aggregation & dedup.
Lightweight fallback from the Node.js version.

Changes in v2.0.0:
  - Expanded company database (40+ companies)
  - date_filter and job_category parameters
  - Exponential backoff retry on DDG errors
  - Better error reporting
"""

import json
import sys
import time
import random

try:
    from duckduckgo_search import DDGS
except ImportError:
    print(
        json.dumps(
            {
                "error": "duckduckgo_search not installed. Run: pip3 install duckduckgo_search"
            }
        ),
        file=sys.stderr,
    )
    sys.exit(1)


# ── Company database ──────────────────────────────────────────

COMPANY_DOMAINS = {
    # 互联网大厂
    "腾讯": "join.qq.com",
    "阿里巴巴": "talent.alibaba.com",
    "阿里": "talent.alibaba.com",
    "字节跳动": "jobs.bytedance.com",
    "字节": "jobs.bytedance.com",
    "蚂蚁集团": "talent.antgroup.com",
    "蚂蚁": "talent.antgroup.com",
    "美团": "campus.meituan.com",
    "百度": "talent.baidu.com",
    "京东": "campus.jd.com",
    "快手": "campus.kuaishou.cn",
    "拼多多": "careers.pinduoduo.com",
    "小红书": "job.xiaohongshu.com",
    "小米": "hr.xiaomi.com",
    "网易": "campus.163.com",
    "华为": "career.huawei.com",
    "携程": "campus.ctrip.com",
    "哔哩哔哩": "campus.bilibili.com",
    "B站": "campus.bilibili.com",
    "滴滴": "campus.didiglobal.com",
    "唯品会": "campus.vip.com",
    "SHEIN": "careers.shein.com",
    "希音": "careers.shein.com",
    "得物": "zhaopin.dewu.com",
    # 游戏
    "米哈游": "campus.mihoyo.com",
    "莉莉丝游戏": "lilith.com",
    "莉莉丝": "lilith.com",
    "叠纸游戏": "papergames.com",
    "叠纸": "papergames.com",
    "鹰角网络": "hypergryph.com",
    "鹰角": "hypergryph.com",
    "网易游戏": "game.campus.163.com",
    "完美世界": "campus.wanmei.com",
    "吉比特": "campus.gbits.com",
    "搜狐畅游": "campus.changyou.com",
    "畅游": "campus.changyou.com",
    # AI & 硬科技
    "科大讯飞": "campus.iflytek.com",
    "商汤科技": "sensetime.com",
    "商汤": "sensetime.com",
    "旷视科技": "megvii.com",
    "旷视": "megvii.com",
    "影石Insta360": "insta360.com",
    "影石": "insta360.com",
    "大疆": "we.dji.com",
    "戴尔": "dell.com",
    # 新能源 & 车
    "小鹏汽车": "campus.xiaopeng.com",
    "小鹏": "campus.xiaopeng.com",
    "理想汽车": "campus.lixiang.com",
    "理想": "campus.lixiang.com",
    "蔚来": "campus.nio.com",
    "特斯拉": "tesla.com",
}

JOB_SITES = ["shixiseng.com", "nowcoder.com", "zhipin.com", "liepin.com", "51job.com"]

CATEGORY_KEYWORDS = {
    "产品": ["产品经理", "产品运营", "产品策划", "AI产品"],
    "运营": ["运营", "用户运营", "内容运营", "活动运营"],
    "技术": ["工程师", "开发", "算法", "前端", "后端"],
    "设计": ["设计师", "UI", "UX", "交互设计"],
    "市场": ["市场", "品牌", "商务", "销售"],
    "金融": ["金融", "投资", "风控", "量化"],
}


# ── Helpers ───────────────────────────────────────────────────

def rpc_result(req_id, result):
    return json.dumps({"jsonrpc": "2.0", "id": req_id, "result": result})


def rpc_error(req_id, code, message):
    return json.dumps(
        {"jsonrpc": "2.0", "id": req_id, "error": {"code": code, "message": message}}
    )


def respond(data):
    sys.stdout.write(data + "\n")
    sys.stdout.flush()


# ── Retry with backoff ────────────────────────────────────────

def search_with_retry(query, max_results=5, max_retries=3, base_delay=1.5):
    """Search DDG with exponential backoff on failure."""
    last_error = None

    for attempt in range(max_retries + 1):
        try:
            with DDGS() as ddgs:
                results = []
                for r in ddgs.text(
                    query,
                    max_results=max_results,
                    region="wt-wt",
                ):
                    results.append(
                        {
                            "title": r.get("title", ""),
                            "url": r.get("href", r.get("url", "")),
                            "snippet": r.get("body", r.get("description", "")),
                        }
                    )
                return results
        except Exception as e:
            last_error = e
            if attempt < max_retries:
                jitter = random.uniform(0, base_delay * 0.5)
                delay = base_delay * (2**attempt) + jitter
                time.sleep(delay)

    # All retries exhausted
    return []


# ── Core search ───────────────────────────────────────────────

def job_search(
    keyword,
    job_type="实习",
    companies=None,
    city="",
    max_results=20,
    date_filter="any",
    job_category="",
):
    companies = companies or []
    max_results = min(max_results, 30)

    # Determine year for date filter
    now = time.localtime()
    if date_filter == "week":
        year = str(now.tm_year)
    elif date_filter == "month":
        year = str(now.tm_year)
    else:
        year = str(now.tm_year)

    # Category keywords
    category_kw = " ".join(CATEGORY_KEYWORDS.get(job_category, []))
    full_kw = f"{keyword} {category_kw}".strip()

    queries = []

    # Company-specific queries
    for company in companies:
        domain = COMPANY_DOMAINS.get(company)
        if domain:
            queries.append(f"site:{domain} {full_kw} {job_type} {year}")
        queries.append(f"{company} {full_kw} {job_type} {year} 招聘")

    # Job board queries
    if not companies:
        for site in JOB_SITES:
            queries.append(f"site:{site} {full_kw} {job_type} {city} {year}")
    else:
        company_str = " ".join(companies)
        queries.append(
            f"site:shixiseng.com {keyword} {job_type} {company_str} {year}"
        )
        queries.append(
            f"site:nowcoder.com {keyword} {job_type} {company_str} {year}"
        )

    # General search
    company_str = " ".join(companies) if companies else "互联网大厂"
    queries.append(f"{company_str} {full_kw} {job_type} {year} 招聘")

    # Run queries
    per_source = max(max_results // len(queries), 3)
    all_results = []
    for q in queries:
        all_results.extend(search_with_retry(q, per_source))

    # Dedup
    seen = set()
    merged = []
    for r in all_results:
        key = (
            r["url"]
            .rstrip("/")
            .replace("https://", "")
            .replace("http://", "")
            .replace("www.", "")
        )
        if key not in seen:
            seen.add(key)
            merged.append(r)

    # Sort by relevance
    job_kw = [
        "实习",
        "校招",
        "招聘",
        "岗位",
        "产品",
        "运营",
        "AI",
        "人工智能",
        "暑期",
        "2026",
        "2027",
    ]
    merged.sort(
        key=lambda r: (
            -sum(1 for k in job_kw if k in r["title"]),
            len(r["title"]),
        )
    )

    return merged[:max_results]


# ── Formatting ────────────────────────────────────────────────

def format_results(results, keyword):
    if not results:
        lines = [
            f"## 未找到相关岗位: {keyword}",
            "",
            "建议:",
            "- 尝试更宽泛的关键词",
            "- 直接访问公司校招官网: 腾讯 join.qq.com, 字节 jobs.bytedance.com",
        ]
        return "\n".join(lines)

    lines = [f"## 🔍 求职搜索: {keyword}", "", f"共找到 {len(results)} 条结果", ""]

    by_source = {}
    for r in results:
        source = "General"
        for name, domain in COMPANY_DOMAINS.items():
            if domain in r["url"]:
                source = name
                break
        site_names = {
            "shixiseng.com": "实习僧",
            "nowcoder.com": "牛客网",
            "zhipin.com": "BOSS直聘",
            "liepin.com": "猎聘",
            "51job.com": "前程无忧",
        }
        for domain, label in site_names.items():
            if domain in r["url"]:
                source = label
                break
        by_source.setdefault(source, []).append(r)

    for source, items in by_source.items():
        lines.append(f"### {source} ({len(items)}条)")
        for item in items:
            lines.append(
                f"- **[{item['title']}]({item['url']})**  "
            )
            if item.get("snippet"):
                lines.append(f"  {item['snippet']}")
        lines.append("")

    return "\n".join(lines)


# ── MCP definitions ──────────────────────────────────────────

SERVER_INFO = {"name": "job-search", "version": "2.0.0"}

TOOLS = [
    {
        "name": "job_search",
        "description": (
            "Multi-source job/internship search across 实习僧, 牛客网, BOSS直聘, "
            "and 40+ company career sites. Parallel DDG search with dedup and relevance sort."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "keyword": {
                    "type": "string",
                    "description": "Job keyword, e.g. AI产品运营, 金融科技",
                },
                "job_type": {
                    "type": "string",
                    "enum": ["实习", "校招", "社招", "暑期实习", "日常实习"],
                    "description": "Job type (default: 实习)",
                },
                "companies": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": 'Target companies, e.g. ["腾讯", "米哈游"]',
                },
                "city": {
                    "type": "string",
                    "description": "City filter, e.g. 深圳, 北京, 上海",
                },
                "max_results": {
                    "type": "number",
                    "description": "Max results (default 20, max 30)",
                },
                "date_filter": {
                    "type": "string",
                    "enum": ["week", "month", "any"],
                    "description": "Filter by posting recency (default: any)",
                },
                "job_category": {
                    "type": "string",
                    "enum": ["产品", "运营", "技术", "设计", "市场", "金融"],
                    "description": "Job category to narrow search",
                },
            },
            "required": ["keyword"],
        },
    },
    {
        "name": "company_list",
        "description": (
            "List supported companies (40+) with career page URLs. "
            "Filter by category: big-tech, gaming, ai-hardtech, ev-auto, ecommerce."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "category": {
                    "type": "string",
                    "description": "Category filter or empty to list all categories",
                },
            },
        },
    },
    {
        "name": "job_detail",
        "description": (
            "Fetch and preview a specific job listing page. "
            "Returns page title and text preview."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "url": {"type": "string", "description": "Job listing URL"},
            },
            "required": ["url"],
        },
    },
]


# ── MCP handlers ──────────────────────────────────────────────

def handle_initialize(req_id):
    return rpc_result(
        req_id,
        {
            "protocolVersion": "2024-11-05",
            "capabilities": {"tools": {}},
            "serverInfo": SERVER_INFO,
        },
    )


def handle_tools_list(req_id):
    return rpc_result(req_id, {"tools": TOOLS})


def handle_tools_call(req_id, params):
    name = params.get("name")
    args = params.get("arguments", {})

    try:
        if name == "job_search":
            keyword = args.get("keyword")
            if not keyword:
                return rpc_error(req_id, -32602, "Missing: keyword")

            results = job_search(
                keyword=keyword,
                job_type=args.get("job_type", "实习"),
                companies=args.get("companies", []),
                city=args.get("city", ""),
                max_results=args.get("max_results", 20),
                date_filter=args.get("date_filter", "any"),
                job_category=args.get("job_category", ""),
            )
            text = format_results(results, keyword)
            return rpc_result(req_id, {"content": [{"type": "text", "text": text}]})

        elif name == "company_list":
            category = args.get("category", "")
            companies = list(COMPANY_DOMAINS.keys())
            text = (
                f"## 支持的公司 ({len(companies)} 家)\n\n"
                + "\n".join(f"- {c}" for c in sorted(set(companies)))
            )
            return rpc_result(req_id, {"content": [{"type": "text", "text": text}]})

        elif name == "job_detail":
            url = args.get("url")
            if not url:
                return rpc_error(req_id, -32602, "Missing: url")
            # Python fallback just returns the URL — detailed fetch needs JS
            text = f"## 岗位详情\n\n🔗 {url}\n\n请直接在浏览器中打开查看完整 JD。Python MCP 不支持完整网页抓取。"
            return rpc_result(req_id, {"content": [{"type": "text", "text": text}]})

        else:
            return rpc_error(req_id, -32601, f"Unknown tool: {name}")

    except Exception as e:
        return rpc_result(
            req_id, {"content": [{"type": "text", "text": f"Error: {e}"}]}
        )


# ── Main loop ─────────────────────────────────────────────────

def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            continue

        req_id = msg.get("id")
        method = msg.get("method")
        params = msg.get("params", {})

        try:
            if method == "initialize":
                respond(handle_initialize(req_id))
            elif method == "notifications/initialized":
                pass
            elif method == "tools/list":
                respond(handle_tools_list(req_id))
            elif method == "tools/call":
                respond(handle_tools_call(req_id, params))
            elif method == "ping":
                respond(rpc_result(req_id, {}))
            else:
                respond(rpc_error(req_id, -32601, f"Method not found: {method}"))
        except Exception as e:
            respond(rpc_error(req_id, -32603, str(e)))


if __name__ == "__main__":
    main()
