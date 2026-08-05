# Job Hunt — 互联网大厂求职搜索 MCP

[![Version](https://img.shields.io/badge/version-2.0.0-blue)](https://github.com/tenltrist/job-hunt)
[![Stars](https://img.shields.io/github/stars/tenltrist/job-hunt)](https://github.com/tenltrist/job-hunt/stargazers)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![MCP](https://img.shields.io/badge/MCP-Compatible-purple)](https://claude.com/code)

Claude Code 求职搜索插件。多源并行搜索实习/校招岗位，覆盖 **实习僧直接抓取** + DDG 搜索聚合，支持 40+ 家互联网/游戏/AI/新能源公司。

> **English users**: scroll down for English documentation.

## ✨ v2.0 新功能

- 🌐 **实习僧直连抓取** — 直接解析 SSR HTML，获取实时结构化岗位数据
- 🏢 **40+ 家公司** — 覆盖互联网大厂、游戏、AI硬科技、新能源车企、电商消费
- 🔄 **指数退避重试** — DDG 限流自动等待恢复，不再直接挂掉
- 📅 **日期筛选** — `week` / `month` / `any`，只看最新岗位
- 🏷️ **职位分类** — 产品 / 运营 / 技术 / 设计 / 市场 / 金融
- 🛠️ **新工具** — `job_detail` 查看详细JD，`company_list` 列出所有公司

## 功能

| 功能 | 说明 |
|------|------|
| `job_search` MCP 工具 | 多源并行搜索，直连+DDG双通道，自动去重排序 |
| `job_detail` 工具 | 获取指定岗位链接的页面预览 |
| `company_list` 工具 | 列出支持的公司和校招直达链接 |
| `/job-hunt` skill | 求职搜索工作流指导 |

## 搜索策略

| 层级 | 目标 | 方式 |
|------|------|------|
| 🌐 L1 直连 | 实习僧 | HTTP GET 解析 SSR HTML，实时数据 |
| 🔍 L2 搜索 | 牛客网、BOSS直聘、公司官网 | DDG site: 搜索聚合 |
| 🔗 L3 直达 | 所有合作公司 | 生成校招/实习专区链接 |

## 支持的公司

<details>
<summary>🖥️ 互联网大厂 (18家)</summary>

腾讯 · 阿里巴巴 · 字节跳动 · 蚂蚁集团 · 美团 · 百度 · 京东 · 快手 · 拼多多 · 小红书 · 小米 · 网易 · 华为 · 携程 · 哔哩哔哩 · 滴滴 · 唯品会 · 得物

</details>

<details>
<summary>🎮 游戏 (8家)</summary>

米哈游 · 莉莉丝游戏 · 叠纸游戏 · 鹰角网络 · 网易游戏 · 完美世界 · 吉比特 · 搜狐畅游

</details>

<details>
<summary>🤖 AI & 硬科技 (6家)</summary>

科大讯飞 · 商汤科技 · 旷视科技 · 影石Insta360 · 大疆 · 戴尔

</details>

<details>
<summary>🚗 新能源 & 车 (4家)</summary>

小鹏汽车 · 理想汽车 · 蔚来 · 特斯拉

</details>

<details>
<summary>🛍️ 电商 & 消费 (2家)</summary>

SHEIN · 唯品会

</details>

## 安装

```
/plugin install tenltrist/job-hunt
```

Claude Code 会自动配置 MCP server。默认使用 Python 版本（需要 `duckduckgo_search`），JS 版本（零依赖）作为备选。

### 依赖

**Python 版（默认）:**
```bash
pip3 install duckduckgo_search
```

**Node.js 版（备选，零依赖）:**
- Node.js 18+ (built-in fetch)

### 手动切换版本

编辑 `.mcp.json`，修改 `command` 字段：
```json
{
  "mcpServers": {
    "job-search": {
      "type": "stdio",
      "command": "node",
      "args": ["${CLAUDE_PLUGIN_ROOT}/scripts/job-search-server.js"]
    }
  }
}
```

## 使用

在 Claude Code 中输入：

```
/job-hunt AI产品运营 --type 暑期实习 --companies 腾讯,字节,蚂蚁
```

或者直接说：

> 帮我搜腾讯 AI 产品运营的暑期实习

### 高级参数

| 参数 | 可选值 | 说明 |
|------|--------|------|
| `job_type` | 实习 / 校招 / 社招 / 暑期实习 / 日常实习 | 岗位类型 |
| `companies` | 公司名数组 | 限定公司范围 |
| `city` | 北京, 上海, 深圳, 杭州... | 城市筛选 |
| `date_filter` | week / month / any | 发布日期 |
| `job_category` | 产品 / 运营 / 技术 / 设计 / 市场 / 金融 | 职位类别 |
| `source` | auto / direct / ddg | 搜索来源 |
| `max_results` | 1-30 | 最大结果数 |

### 新工具示例

```
# 查看公司列表
company_list

# 按行业筛选
company_list --category gaming

# 查看岗位详情
job_detail --url https://www.shixiseng.com/intern/detail/xxx
```

## 已知限制

- **DuckDuckGo 限流**: 频繁请求会触发限流（通常几分钟到几小时自动恢复）。v2.0 添加了自动重试和降级链路。
- **BOSS直聘**: 严重反爬，无法直接抓取，只能通过 DDG 搜索发现。
- **牛客网**: 部分页面使用 JS 渲染，DDG 搜索的索引可能滞后。
- **JS-rendered 页面**: 实习僧以外的站点多数需要浏览器渲染，MCP stdio 进程无法执行 JavaScript。

## 开发

```bash
git clone https://github.com/tenltrist/job-hunt.git
cd job-hunt

# 测试 JS server
echo '{"jsonrpc":"2.0","id":1,"method":"initialize"}' | node scripts/job-search-server.js

# 测试 Python server
echo '{"jsonrpc":"2.0","id":1,"method":"initialize"}' | python3 scripts/job-search-server.py
```

## License

MIT

---

## English

A Claude Code MCP plugin for multi-source job/internship search targeting Chinese internet companies.

### Features

- 🌐 **Direct scraping** of 实习僧 (Shixiseng) SSR HTML for real-time structured data
- 🔍 **DDG aggregation** across 牛客网, BOSS直聘, and 40+ company career sites
- 🔄 **Exponential backoff retry** with rate-limit detection
- 📅 **Date filtering** (week/month/any)
- 🏷️ **Job category filtering** (product, operations, engineering, design, marketing, finance)

### Installation

```
/plugin install tenltrist/job-hunt
```

Requires Python 3.9+ with `duckduckgo_search`, or Node.js 18+ for the zero-dependency JS version.

### Usage

```
/job-hunt "AI Product Manager" --type internship --companies Tencent,ByteDance
```

### Supported Companies

**Big Tech (18):** Tencent, Alibaba, ByteDance, Ant Group, Meituan, Baidu, JD.com, Kuaishou, Pinduoduo, Xiaohongshu (RED), Xiaomi, NetEase, Huawei, Ctrip, Bilibili, Didi, Vipshop, Dewu

**Gaming (8):** miHoYo, Lilith Games, Papergames, Hypergryph, NetEase Games, Perfect World, Gbits, Changyou

**AI & HardTech (6):** iFlytek, SenseTime, Megvii, Insta360, DJI, Dell

**EV & Auto (4):** XPeng, Li Auto, NIO, Tesla

**E-commerce (2):** SHEIN, Vipshop

### License

MIT
