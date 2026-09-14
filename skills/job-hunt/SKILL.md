---
name: job-hunt
description: 搜索中国实习、校招和社招信息，聚合岗位链接并明确来源与验证状态。
---

# 求职搜索

1. 从用户要求提取 keyword、job_type、companies、city、date_filter、job_category。缺省 job_type 为实习、date_filter 为 any，不猜测用户的资格或经历。
2. 调用本插件的 `job_search` MCP 工具。`source: auto` 为默认；`direct` 仅访问实习僧且只支持 `date_filter: any`。
3. `week/month` 仅约束搜索引擎时间范围，不保证岗位发布日期。公司、城市和类别是搜索条件，不是已核验的匹配属性。
4. 结果用公司、岗位、来源、链接、待核验事项呈现。无法从原文确认的字段标为未知；不得把“来源受限”写成“没有岗位”。
5. 需要详情时调用 `job_detail`。它只能提取 HTML 文本预览，不执行页面 JavaScript，不能保证取得完整 JD。
6. 需要招聘入口时调用 `company_list`，通过返回的行业查询公司。公司目录不是已验证的在招岗位。

来源受限时说明具体错误，保留可用结果与招聘入口供用户查看。不绕过登录或验证，不擅自投递或联系招聘人员。不沿用未经核验的截止日期、投递次数限制或内推规则。
