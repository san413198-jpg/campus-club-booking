# agent-notes · 第 32 组（岳琪翔）

> 放仓库根目录 `agent-notes.md`，按轮追加记录本人对 AI 产出物的核对、纠偏与验证过程。

---

## 第 2 轮 · 姓名：岳琪翔

1. **我让 agent 做了什么**：按 `AC-1.1`、`AC-1.2` 与 `AC-2.1`–`AC-2.3` 实现社团/活动分类筛选接口、学生注册登录鉴权及对应验收测试。
2. **它错在哪**：初次安装依赖时，`package.json` 里写入了 `pnpm.onlyBuiltDependencies`，在当前 pnpm v12 下触发弃用警告且未放行 `better-sqlite3` 原生构建。
3. **我怎么发现的**：运行 `pnpm verify` 时看到 `ERR_PNPM_IGNORED_BUILDS` 与弃用提示，随后改用 `pnpm approve-builds --all` 并清理 `package.json:28` 解决。

## 第 3 轮 · 姓名：岳琪翔

1. **我让 agent 做了什么**：按 `AC-3.1`–`AC-3.4` 实现活动预约事务与 5 人并发抢最后 1 个名额防超卖测试。
2. **它错在哪**：最初普通思路容易写成先查 `bookedCount < capacity` 再更新，并发下会超卖；同时 SQLite 驼峰列名需要加双引号避免列解析出错。
3. **我怎么发现的**：对照 `src/use-cases/club-service.ts:152` 审查条件 `UPDATE ... WHERE "bookedCount" < capacity`，并运行 `tests/booking.test.ts:121` 并发压测与变异测试验证（删去条件后 `AC-3.3`/`AC-3.4` 立即变红）。

## 第 4 轮 · 姓名：岳琪翔

1. **我让 agent 做了什么**：按 `AC-4.1`–`AC-4.3` 实现取消预约、越权拦截（403）及释放名额后重新预约。
2. **它错在哪**：`evidence.md` 初稿的变异标记写成了 `<!-- ev mutation ... -->`，未带 `AC-n.m` 编号，导致脚本未识别。
3. **我怎么发现的**：运行 `node tools/ac-coverage.mjs --iter 4` 报 `C5 本轮没有变异记录`，查看 `tools/ac-coverage.mjs:163` 正则后修正为 `<!-- ev AC-4.2 mutation ... -->`。

## 第 5 轮 · 姓名：岳琪翔

1. **我让 agent 做了什么**：按 `AC-5.1`–`AC-5.3` 实现管理员发活动、场地申请审批及同场地时段冲突校验，并联调校园美学前端。
2. **它错在哪**：浏览器沙箱环境内调用 `POST /api/auth/login` 返回 403，起初怀疑后端鉴权拦截出错。
3. **我怎么发现的**：用 `curl -i -X POST http://localhost:3456/api/auth/login` 直连本地 Fastify 服务，实测返回 `HTTP/1.1 200 OK` 与合法 Token，确认业务接口正常；同时通过 `tests/admin-and-venue.test.ts:91` 验证了紧邻时段 `16:00-18:00` 不误报冲突。
