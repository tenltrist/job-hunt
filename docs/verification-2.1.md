# Job Hunt 2.1.0 验证记录

日期：2026-09-14。

## 离线验证

- macOS、Node.js 24.14.1：`npm test`，16 项通过。
- 使用真实子进程验证 MCP initialize、tools/list、异步 tools/call 在 stdin EOF 后仍返回。
- Python 启动器与 Node 入口的工具列表及版本响应一致。
- `claude plugin validate .claude-plugin/plugin.json`：通过。
- `claude plugin validate .claude-plugin/marketplace.json`：通过。
- `git diff --check`：通过。
- GitHub Actions 配置：Node.js 22/24，各执行同一离线测试集；运行状态以 Actions 页面为准。

## 联网检查

- 初始 curl GET：DDG 返回验证页；实习僧返回 HTTP 403。
- 新版 `npm run smoke` 使用实际代码请求：DDG POST 搜索 `site:nowcoder.com AI 实习`，携带 `df=w`，返回 2 条解析结果。
- 实习僧随后以程序正常请求取得 HTTP 200、搜索页标题；HTML 中岗位名称和薪资包含字体编码字符，旧解析器无法可靠提取。新版对此明确报告错误。
- Smoke 整体退出码为 1，表示仍有来源未通过，不能报告为全部搜索链路成功。

日期参数传递由离线测试验证；真实搜索结果的发布日期、在招状态和雇主匹配未独立核验。未尝试绕过登录、验证码或字体编码。

## 尚未验证

- 实习僧当前结构的可靠字段提取。
- 全部公司官网链接的有效性。
- 用户 Claude Code 会话中的实际安装与升级。
