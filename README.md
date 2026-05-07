# Job Hunt — 互联网大厂求职搜索 MCP

Claude Code 求职搜索插件。多源并行搜索实习/校招岗位，覆盖实习僧、牛客网、BOSS直聘及各大厂官网。

## 功能

| 功能 | 说明 |
|------|------|
| `job_search` MCP 工具 | 多源并行搜索，自动去重排序 |
| `/job-hunt` skill | 求职搜索工作流指导 |

## 支持的搜索源

- 实习僧 (shixiseng.com)
- 牛客网 (nowcoder.com)
- BOSS直聘 (zhipin.com)
- 腾讯、阿里、字节、蚂蚁、美团、百度等公司官网

## 安装

```
/plugin install tenltrist/job-hunt
```

## 使用

在 Claude Code 中输入：

```
/job-hunt AI产品运营 --type 暑期实习 --companies 腾讯,字节,蚂蚁
```

或者直接让我搜索：「帮我搜腾讯 AI 产品运营的暑期实习」

## 要求

- Python 3.9+
- `pip3 install duckduckgo_search`

## 已知限制

DuckDuckGo 频繁请求会触发限流。遇到时限流会自动恢复（通常几分钟到几小时）。skill 内置了直接链接回退方案。

## License

MIT
