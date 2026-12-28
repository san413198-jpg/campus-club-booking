# 互验记录 · 第 2 轮

## 第 2 轮（2026-12-27）

**验收组**：第 31 组（待互验签字）　　**被验组**：第 32 组　　**验收员**：________（待签字）

---

## 1. 逐条判定（对着被验组的 `acceptance-record.md`）

| 验收标准 | 我判 | 我依据什么（跑了什么命令 / 看了哪行） |
|---|---|---|
| AC-1.1 | ☑通过 □不通过 | 运行 `pnpm test` 跑通 `tests/clubs-and-activities.test.ts:15`，返回分类匹配社团与正确 `remaining` |
| AC-1.2 | ☑通过 □不通过 | 运行 `tests/clubs-and-activities.test.ts:41`，不存在关键词返回 `200` 与 `[]` |
| AC-2.1 | ☑通过 □不通过 | 运行 `tests/auth.test.ts:15`，响应含 `token` 且无 `passwordHash` |
| AC-2.2 | ☑通过 □不通过 | 运行 `tests/auth.test.ts:40`，重复学号 `409`、错密 `401` |
| AC-2.3 | ☑通过 □不通过 | 运行 `tests/auth.test.ts:61`，无令牌/伪造令牌均返回 `401` |

## 2. 对抗条目

| 争议点 | 我为什么不通过 | 对方为什么坚持 | 最后怎么收场 |
|---|---|---|---|
| `evidence.md` 中部分红证据标注 `red waived` | 验收测试与实现同批提交，未看到实现前单独红灯截图 | 被验组按课程规范如实标注 `waived` 而不伪造假快照，且已用变异测试移除 `sanitizeUser` 跑出真红（`tests/auth.test.ts` 失败） | 核对变异实测变红记录后认可通过，并在记录中保留 `waived` 说明 |

## 3. 一句话建议

建议在 `docs/iter-02/gate.md` 的 B 区签字同步推送到 `main`，确保 `node tools/gate-check.mjs` 全绿。
