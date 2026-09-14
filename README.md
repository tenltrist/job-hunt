# Job Hunt — 求职搜索 MCP

[![Tests](https://github.com/tenltrist/job-hunt/actions/workflows/test.yml/badge.svg)](https://github.com/tenltrist/job-hunt/actions/workflows/test.yml)
[![Version](https://img.shields.io/badge/version-2.1.0-blue)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

面向中国实习、校招、社招的信息发现工具，提供实习僧 HTML 抓取和 DuckDuckGo 搜索聚合。公司目录包含 **37 个条目、5 个行业**；目录与招聘链接不是合作关系，也不代表各官网已经接入可用数据接口。

**当前可用性（2026-09-14）**：新版 DDG 搜索实测返回 2 条搜索结果；不代表已核验岗位在招。实习僧请求曾遇到 HTTP 403，后续正常请求取得 HTML，但岗位名称和薪资使用字体编码，当前无法可靠提取。工具会明确报告此限制。

## 2.1 更新

- 默认使用 **Node.js 22+**，无需第三方 npm 或 Python 依赖。
- 旧 Python 入口改为 Node.js 兼容启动器，工具与参数保持一致。**从 2.0 的纯 Python 安装升级，必须先安装 Node.js。**
- `date_filter` 实际传入 DDG 的日期参数；不再用“年份关键词”冒充一周/一月筛选。
- `source: direct` 不再隐式调用 DDG；来源失败与无搜索结果明确区分。
- 修复 DDG 跳转链接、HTTP/验证页识别、重试超时，以及管道输入结束时异步请求丢失。
- 新增离线回归测试、Node 22/24 CI、MIT 许可证和标准插件目录。

## 安装

先确保 Claude Code 启动环境能找到 Node.js 22+：

```bash
node --version
```

在 Claude Code 中添加此仓库的 marketplace，再安装插件：

```text
/plugin marketplace add tenltrist/job-hunt
/plugin install job-hunt@tenltrist-job-hunt
```

已有该 marketplace 的用户：

```text
/plugin marketplace update tenltrist-job-hunt
/plugin update job-hunt@tenltrist-job-hunt
```

安装格式参考 [Claude Code 官方文档](https://code.claude.com/docs/en/discover-plugins)。本仓库通过 manifest 验证；本次未在用户的 Claude Code 会话中执行安装或升级。

其他支持 stdio 的 MCP 客户端可以手动配置：

```json
{
  "mcpServers": {
    "job-search": {
      "command": "node",
      "args": ["/absolute/path/to/job-hunt/scripts/job-search-server.js"]
    }
  }
}
```

## 使用

```text
/job-hunt:job-hunt 帮我找上海 AI 产品运营实习，优先最近一周的搜索结果
```

也可以让客户端调用 `job_search`：

```json
{
  "keyword": "AI产品运营",
  "job_type": "实习",
  "companies": ["腾讯", "字节跳动"],
  "city": "上海",
  "date_filter": "week",
  "source": "auto",
  "max_results": 10
}
```

| 参数 | 值 / 含义 |
|---|---|
| `keyword` | 必填，非空搜索词 |
| `job_type` | 实习（默认）/ 校招 / 社招 / 暑期实习 / 日常实习 |
| `companies` | 公司关键词数组，最多 20 项；用于搜索词和目录匹配，不是已核验雇主筛选 |
| `city` | 城市搜索条件；不保证搜索索引严格遵守 |
| `date_filter` | `any`（默认）、`week`、`month`；DDG 搜索时间范围，不是岗位发布日期验证 |
| `job_category` | 产品 / 运营 / 技术 / 设计 / 市场 / 金融，作为搜索关键词 |
| `source` | `auto`（默认）、`direct`、`ddg` |
| `max_results` | 1–30 的整数，默认 20 |

### 来源与日期语义

- `auto` + `any`：尝试实习僧直连，并进行 DDG 聚合搜索。
- `auto` + `week/month`：仅走带日期条件的 DDG，避免混入无法核验日期的直连条目。
- `direct`：仅请求实习僧，失败后不会调用 DDG。仅支持 `date_filter: any`。
- `ddg`：仅进行搜索引擎聚合。验证页、403/429 会报告受限，不尝试绕过验证。
- 请求已发送日期参数，不代表搜索引擎一定正确执行；结果的发布日期和在招状态仍须打开原网页确认。

### 其他工具

- `company_list`：查看行业计数；传 `category` 返回该行业的公司与招聘入口。行业：`big-tech`（16）、`gaming`（8）、`ai-hardtech`（6）、`ev-auto`（4）、`ecommerce`（3）。
- `job_detail`：传 `url` 获取 HTML 标题与最多 3,000 字符的文本预览；不执行页面 JavaScript，不保证取得完整 JD。

## 已知限制

招聘网站可随时改变结构、要求登录或限制访问。BOSS 直聘、牛客与公司官网通过搜索引擎发现，未实现专用 API。实习僧旧结构解析器有离线夹具测试；当前页面存在字体编码字段，工具会停止解析并报告限制，未实现此结构的可靠岗位提取。

公司链接为维护目录，不做全站实时有效性保证。搜索来源全部失败时会返回 MCP `isError`，部分失败时展示已有结果并附带错误。

## 开发与验证

```bash
git clone https://github.com/tenltrist/job-hunt.git
cd job-hunt
npm test       # 离线测试，无网络依赖；测试 Python 启动器需要 python3
npm run smoke # 少量真实网络请求，来源不可用时退出码为 1
```

详见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [验证记录](docs/verification-2.1.md)。测试通过不等于真实招聘源可用。

## English

Job Hunt is a Chinese job-discovery MCP plugin. **Node.js 22+ is required**, with no npm dependencies. The old Python entry point now launches the same Node server; Python-only installations must install Node before upgrading.

Install with `/plugin marketplace add tenltrist/job-hunt`, then `/plugin install job-hunt@tenltrist-job-hunt`. Tools: `job_search`, `company_list`, and `job_detail`. The directory has 37 company entries across five industries.

`week`/`month` are sent as DDG search-engine date constraints, not verified posting dates. `auto` skips direct results when a date constraint is set; `direct` supports only `any` and never falls back to DDG. Blocked requests are reported explicitly. On September 14, the updated DDG request returned two search results. Shixiseng returned HTTP 403 in an initial probe, then HTML with font-encoded job fields; reliable direct extraction remains unavailable. Search results are not verified active vacancies.

Run `npm test` for offline regressions and `npm run smoke` for a small live availability check. See [MIT License](LICENSE).
