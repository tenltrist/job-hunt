# Contributing

## 本地开发

需要 Node.js 22+。无 npm 依赖；Python 兼容启动器测试需要 python3。

```bash
npm test
npm run smoke
```

`npm test` 使用离线 HTTP 夹具，覆盖 DDG 日期传递、受限响应、重试、去重、参数验证、来源路由、MCP 管道 EOF 和 Python 入口一致性。CI 在 Node 22/24 上执行。

`npm run smoke` 会访问实习僧与 DDG。失败可能来自网站限制或网络环境；不要将其解释为没有岗位，也不要绕过验证码。

## 文件

- `.mcp.json`：默认 Node 入口。
- `.claude-plugin/`：插件与 marketplace manifest。
- `scripts/job-search-server.js`：MCP 与搜索编排。
- `scripts/job-search-server.py`：旧配置兼容启动器，不维护第二份搜索逻辑。
- `scripts/lib/`：公司目录、HTTP 重试、DDG 与实习僧解析。
- `skills/job-hunt/SKILL.md`：客户端工作流。
- `tests/`：离线回归测试。

## 改动要求

新增公司只编辑 `scripts/lib/companies.js`，同时更新 README 的数量与分类。链接应来自官方招聘页面；不能把目录项称为可用数据接口。

更改来源或筛选行为时，补充有区分度的回归测试。日期参数测试只证明请求正确传递，不证明引擎遵守或岗位仍在招聘。HTML 夹具不得包含用户信息或凭据。

同步 package、plugin、marketplace 与 MCP server 的版本，在 CHANGELOG 中记录迁移要求。提交使用 `fix:`、`feat:`、`docs:` 等前缀。
