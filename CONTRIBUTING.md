# Contributing to Job-Hunt

Thanks for your interest in contributing! 🎉

## 项目结构 / Project Structure

```
job-hunt/
├── .claude-plugin/plugin.json    # Claude Code plugin manifest
├── .github/ISSUE_TEMPLATE/       # Issue templates
├── .mcp.json                     # MCP server configuration
├── scripts/
│   ├── job-search-server.js      # Node.js MCP server (main)
│   ├── job-search-server.py      # Python MCP server (fallback)
│   └── lib/                      # JS library modules
│       ├── companies.js          # Company database
│       ├── retry.js              # Retry engine
│       ├── search.js             # DDG search abstraction
│       └── scrapers/
│           └── shixiseng.js      # 实习僧 direct scraper
├── skills/job-hunt.md            # Claude Code skill definition
├── README.md                     # Bilingual documentation
├── CHANGELOG.md
└── CONTRIBUTING.md               # This file
```

## 本地开发 / Local Development

```bash
# Clone
git clone https://github.com/tenltrist/job-hunt.git
cd job-hunt

# JS Server (zero deps, Node.js 18+)
echo '{"jsonrpc":"2.0","id":1,"method":"initialize"}' | node scripts/job-search-server.js
echo '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' | node scripts/job-search-server.js

# Python Server (requires duckduckgo_search)
pip3 install duckduckgo_search
echo '{"jsonrpc":"2.0","id":1,"method":"initialize"}' | python3 scripts/job-search-server.py
```

### Testing a search

```bash
echo '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"job_search","arguments":{"keyword":"AI产品","job_type":"暑期实习","max_results":5}}}' | node scripts/job-search-server.js
```

## 提交规范 / Commit Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` — New feature (minor version bump)
- `fix:` — Bug fix (patch bump)
- `docs:` — Documentation only
- `refactor:` — Code change that neither fixes a bug nor adds a feature
- `chore:` — Maintenance tasks

### Examples
```
feat: add BOSS直聘 direct scraper
fix: handle DDG rate limit 429 gracefully
docs: update README with new company list
```

## 添加新公司 / Adding a Company

Edit `scripts/lib/companies.js`:

```js
{
  name: '公司名',
  aliases: ['英文名', '缩写'],
  domain: 'careers.company.com',
  careerUrl: 'https://careers.company.com/campus',
  internUrl: 'https://careers.company.com/campus/intern',
  category: 'big-tech',  // big-tech | gaming | ai-hardtech | ev-auto | ecommerce
  scrapable: false,
}
```

Then sync to `scripts/job-search-server.py` `COMPANY_DOMAINS` dict.

## 报告问题 / Reporting Issues

Use the issue templates:
- **Bug Report**: Something not working as expected
- **Feature Request**: New company, new job board, new feature idea

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
