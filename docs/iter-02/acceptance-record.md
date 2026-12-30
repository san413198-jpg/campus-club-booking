# 验收记录 · 第 2 轮（迭代 1：社团/活动浏览筛选与账号鉴权）

| 验收标准 | 判定条件 | 负责人 | 证据（测试文件 / 命令输出） | 判定 | 验收员 |
|---|---|---|---|---|---|
| AC-1.1 | 按分类/关键词返回匹配社团与活动及准确 remaining | 姚文宇 | `tests/clubs-and-activities.test.ts:15`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-1.2 | 无匹配关键词返回 HTTP 200 与 `[]` | 岳琪翔 | `tests/clubs-and-activities.test.ts:41`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-2.1 | 注册返回 201、登录返回 200，含 token 且无 passwordHash | 姚文宇 | `tests/auth.test.ts:15`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-2.2 | 重复学号注册返回 409，错误密码登录返回 401 | 岳琪翔 | `tests/auth.test.ts:40`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-2.3 | 未登录或伪造 Token 访问受保护接口返回 401 | 岳琪翔 | `tests/auth.test.ts:61`（`pnpm verify` 通过） | 通过 | 待互验组 |
