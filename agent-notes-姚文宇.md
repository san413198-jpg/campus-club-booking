# agent-notes · 姚文宇（第 32 组）

> 第 2–5 轮个人自述记录，按轮追加。

## 第 2 轮（2026-12-27）

1. **我让 agent 做了什么**：搭建「活动广场」与「精选社团」前端页面（`public/index.html`、`public/styles.css`），对接 `/api/clubs` 与 `/api/activities` 分类筛选。
2. **它错在哪**：最初搜索无结果时页面直接空白，没有重置筛选的按钮；且 Windows 快捷启动脚本 `一键启动.bat` 含 UTF-8 中文在 CMD 下乱码。
3. **我怎么发现的**：在浏览器输入不存在关键词测试 `AC-1.2` 时发现空状态缺少操作引导，在 `public/app.js:244` 补上「重置筛选」按钮；并把 `一键启动.bat:1` 改为纯 ASCII 解决乱码。

## 第 3 轮（2026-12-28）

1. **我让 agent 做了什么**：实现前端预约备注弹窗、余量进度条状态色（正常/紧张/已满）与 `better-sqlite3` 的 Windows Node 24 兼容验证。
2. **它错在哪**：`better-sqlite3@13.2.0` 移除了预编译包，导致在 Windows + Node 24 + Python 3.6.5 环境下 `node-gyp` 编译报错。
3. **我怎么发现的**：在本地终端运行 `pnpm install && pnpm start` 报 `SyntaxError: invalid syntax`（`node-gyp` 失败），排查后改为 `better-sqlite3@12.11.1`（`package.json:13`）提供预编译包。

## 第 4 轮（2026-12-28）

1. **我让 agent 做了什么**：完成「我的预约中心」票据式卡片渲染与取消/重新预约交互（`public/app.js:319`）。
2. **它错在哪**：取消或重约后只刷新了「我的预约」列表，Hero 区顶部统计的「有效预约数」没有同步更新。
3. **我怎么发现的**：在前端点取消预约后观察顶部统计数字仍显示旧值，于是在 `public/app.js:306` 与 `316` 的 `Promise.all` 中补充调用 `loadStats()` 同步刷新。

## 第 5 轮（2026-12-29）

1. **我让 agent 做了什么**：完善「场地预约」表单校验、「管理工作台」待审批队列以及 3 分钟答辩演示脚本（`docs/defense/demo-script.md`）。
2. **它错在哪**：普通学生登录后「管理工作台」导航按钮如果仅靠 CSS 隐藏而不做后端拦截仍有越权风险，同时场地审批后未即时刷新排期列表。
3. **我怎么发现的**：对照 `src/use-cases/club-service.ts:261` 与 `328` 确认后端有 `user.role !== 'admin'` 返回 403 拦截，并在 `public/app.js:439` 审批回调里补充 `await loadVenueRequests()` 即时刷新列表。
