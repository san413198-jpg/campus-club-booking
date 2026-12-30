# agent-notes . 第 32 组（岳琪翔、姚文宇）

> 放仓库根目录 `agent-notes.md`，2 人组每人各写各轮自述并署名，按轮追加。

---

## 第 2 轮 · 姓名：岳琪翔

1. **我让 agent 做了什么**：按 `AC-1.1`、`AC-1.2` 与 `AC-2.1`–`AC-2.3` 实现社团/活动分类筛选接口、学生注册登录鉴权及对应验收测试。
2. **它错在哪**：初次安装依赖时，`package.json` 里写入了 `pnpm.onlyBuiltDependencies`，在当前 pnpm v12 下触发弃用警告且未放行 `better-sqlite3` 原生构建。
3. **我怎么发现的**：运行 `pnpm verify` 时看到 `ERR_PNPM_IGNORED_BUILDS` 与弃用提示，随后改用 `pnpm approve-builds --all` 并清理 `package.json:28` 解决。

## 第 2 轮 · 姓名：姚文宇

1. **我让 agent 做了什么**：搭建「活动广场」与「精选社团」前端页面（`public/index.html`、`public/styles.css`），对接 `/api/clubs` 与 `/api/activities` 分类筛选。
2. **它错在哪**：最初搜索无结果时页面直接空白，没有重置筛选的按钮；且 Windows 快捷启动脚本 `一键启动.bat` 含 UTF-8 中文在 CMD 下乱码。
3. **我怎么发现的**：在浏览器输入不存在关键词测试 `AC-1.2` 时发现空状态缺少操作引导，在 `public/app.js:244` 补上「重置筛选」按钮；并把 `一键启动.bat:1` 改为纯 ASCII 解决乱码。

## 第 3 轮 · 姓名：岳琪翔

1. **我让 agent 做了什么**：按 `AC-3.1`–`AC-3.4` 实现活动预约事务与 5 人并发抢最后 1 个名额防超卖测试。
2. **它错在哪**：最初普通思路容易写成先查 `bookedCount < capacity` 再更新，并发下会超卖；同时 SQLite 驼峰列名需要加双引号避免列解析出错。
3. **我怎么发现的**：对照 `src/use-cases/club-service.ts:152` 审查条件 `UPDATE ... WHERE "bookedCount" < capacity`，并运行 `tests/booking.test.ts:121` 并发压测与变异测试验证（删去条件后 `AC-3.3`/`AC-3.4` 立即变红）。

## 第 3 轮 · 姓名：姚文宇

1. **我让 agent 做了什么**：实现前端预约备注弹窗、余量进度条状态色（正常/紧张/已满）与 `better-sqlite3` 的 Windows Node 24 兼容验证。
2. **它错在哪**：`better-sqlite3@13.2.0` 移除了预编译包，导致在 Windows + Node 24 + Python 3.6.5 环境下 `node-gyp` 编译报错。
3. **我怎么发现的**：在本地终端运行 `pnpm install && pnpm start` 报 `SyntaxError: invalid syntax`（`node-gyp` 失败），排查后改为 `better-sqlite3@12.11.1`（`package.json:13`）提供预编译包。

## 第 4 轮 · 姓名：岳琪翔

1. **我让 agent 做了什么**：按 `AC-4.1`–`AC-4.3` 实现取消预约、越权拦截（403）及释放名额后重新预约。
2. **它错在哪**：`evidence.md` 初稿的变异标记写成了 `<!-- ev mutation ... -->`，未带 `AC-n.m` 编号，导致脚本未识别。
3. **我怎么发现的**：运行 `node tools/ac-coverage.mjs --iter 4` 报 `C5 本轮没有变异记录`，查看 `tools/ac-coverage.mjs:163` 正则后修正为 `<!-- ev AC-4.2 mutation ... -->`。

## 第 4 轮 · 姓名：姚文宇

1. **我让 agent 做了什么**：完成「我的预约中心」票据式卡片渲染与取消/重新预约交互（`public/app.js:319`）。
2. **它错在哪**：取消或重约后只刷新了「我的预约」列表，Hero 区顶部统计的「有效预约数」没有同步更新。
3. **我怎么发现的**：在前端点取消预约后观察顶部统计数字仍显示旧值，于是在 `public/app.js:306` 与 `316` 的 `Promise.all` 中补充调用 `loadStats()` 同步刷新。

## 第 5 轮 · 姓名：岳琪翔

1. **我让 agent 做了什么**：按 `AC-5.1`–`AC-5.3` 实现管理员发活动、场地申请审批及同场地时段冲突校验。
2. **它错在哪**：浏览器沙箱环境内调用 `POST /api/auth/login` 返回 403，起初怀疑后端鉴权拦截出错。
3. **我怎么发现的**：用 `curl -i -X POST http://localhost:3456/api/auth/login` 直连本地 Fastify 服务，实测返回 `HTTP/1.1 200 OK` 与合法 Token，确认业务接口正常；同时通过 `tests/admin-and-venue.test.ts:91` 验证了紧邻时段 `16:00-18:00` 不误报冲突。

## 第 5 轮 · 姓名：姚文宇

1. **我让 agent 做了什么**：完善「场地预约」表单校验、「管理工作台」待审批队列以及 3 分钟答辩演示脚本（`docs/defense/demo-script.md`）。
2. **它错在哪**：普通学生登录后「管理工作台」导航按钮如果仅靠 CSS 隐藏而不做后端拦截仍有越权风险，同时场地审批后未即时刷新排期列表。
3. **我怎么发现的**：对照 `src/use-cases/club-service.ts:261` 与 `328` 确认后端有 `user.role !== 'admin'` 返回 403 拦截，并在 `public/app.js:439` 审批回调里补充 `await loadVenueRequests()` 即时刷新列表。
