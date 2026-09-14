# Changelog

## 2.1.0 — 2026-09-14

### Migration
- Node.js 22+ is now the default and required runtime. The Python entry point is a compatibility launcher, no longer an independent implementation.

### Fixed
- Pass DDG week/month filters to the engine; stop adding the year as a fake date filter.
- Keep direct-only requests on Shixiseng; dated auto searches omit unverified direct listings.
- Report HTTP 403/429, challenge pages and partial failures; do not call source failure “no jobs”.
- Resolve DDG destination URLs before deduplication; refresh retry timeouts per attempt.
- Drain asynchronous MCP calls after stdin EOF; validate search parameters before requests.
- Correct company count to 37, remove unsupported documentation claims, fix plugin skill layout and installation instructions.

### Added
- Offline regression suite, Node 22/24 CI, live smoke command, marketplace manifest and MIT LICENSE.

### Live availability
- Updated DDG transport returned two live search results. Shixiseng returned 403 in an initial probe, then font-encoded HTML that cannot be reliably parsed; this is explicitly reported. Active vacancies were not independently verified.

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] — 2026-08-04

### Added
- 🌐 **Direct scraping of 实习僧 (Shixiseng)** — real-time SSR HTML parsing for structured job listings (`lib/scrapers/shixiseng.js`)
- 🔄 **Exponential backoff retry engine** — automatic retry with jitter on 5xx, 429, and network errors (`lib/retry.js`)
- 📅 **`date_filter` parameter** — filter jobs by posting recency (week / month / any)
- 🏷️ **`job_category` parameter** — filter by job category (产品/运营/技术/设计/市场/金融)
- 🎯 **`source` parameter** — choose between direct scraping, DDG search, or auto (default)
- 🛠️ **`job_detail` tool** — fetch and preview a specific job listing page
- 🏢 **`company_list` tool** — list all 40+ supported companies with career URLs
- 🗂️ **Structured company database** — categorized by industry with aliases for fuzzy matching (`lib/companies.js`)
- 🔗 **Direct career page links** — auto-generated for matched companies in search results
- 🌐 **Source indicators** — each result tagged with 🌐直连 or 🔍搜索
- **Expanded company coverage** from 19 → 40+ companies across 5 industries
- **New companies**: 米哈游, 莉莉丝游戏, 叠纸游戏, 鹰角网络, 网易游戏, 完美世界, 吉比特, 搜狐畅游, 科大讯飞, 商汤科技, 旷视科技, 影石Insta360, 大疆, 戴尔, 小鹏汽车, 理想汽车, 蔚来, 特斯拉, 唯品会, SHEIN, 得物
- **Issue templates** for bug reports and feature requests
- **CONTRIBUTING.md** with bilingual development guide
- **Bilingual README** (中文 + English)
- Enhanced `.gitignore`

### Changed
- **Architecture**: modularized JS server with `lib/` modules (companies, retry, search, scrapers)
- **Python server**: synchronized company database, added date_filter/job_category params, added retry with backoff
- **Skill definition**: updated workflow to reflect new capabilities
- **Search engine**: extracted DDG logic into reusable `lib/search.js` with rate-limit detection
- **Tool schema**: expanded `job_search` with new optional parameters
- **Error handling**: structured error responses with actionable suggestions

### Fixed
- DDG rate limiting no longer causes silent failures — automatic retry + fallback chain
- Company name matching now handles aliases and partial matches
- URL deduplication normalized for `www.` and trailing slash variants

## [1.0.0] — 2026-05-07

### Added
- Initial release
- `job_search` MCP tool with multi-source DDG search
- Python and Node.js MCP server implementations
- Support for 19 companies and 5 job boards
- `/job-hunt` Claude Code skill
- Claude Code plugin manifest
