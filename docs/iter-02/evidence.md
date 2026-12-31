# 第 2 轮 · 红绿与变异证据

> 说明：本轮实现与验收测试同批完成并一次性跑通 `pnpm verify`（6 个测试文件、20 条用例全绿）。按课程诚信规范，不伪造“先红后绿”的假失败记录，未单独留存红灯快照的条目如实标注 `waived` 与原因。

> **记录分段（2026-12-31 标注）**：本文件由三段组成，来源不同，请分开看，原始记录未删除、未改写。
> - **① 12-28 原始段**：本轮实现与测试同批完成时，由 `ac-coverage` 等脚本自动写入的校验行（`who: "system"`），**非 Pi 会话执行**；当时未留红快照的条目标为 `waived` 并写明原因。
> - **② 12-30 补证段**：在 Pi 内用变异法真跑红/绿补齐（见下方各 `重跑` 小节）。
> - **③ 12-31 复演段**：在 Pi 内把本轮实现临时撤空后重跑红/绿（见下方各 `复演` 小节）。

<!-- ev unit rules.test.ts red waived 单元测试与实现同批编写，未单独留存红快照 -->
<!-- ev unit rules.test.ts green 2026-12-28T00:24:52Z -->

<!-- ev AC-1.1 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-1.1 green 2026-12-28T00:24:52Z -->
<!-- ev AC-1.2 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-1.2 green 2026-12-28T00:24:52Z -->
<!-- ev AC-2.1 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-2.1 green 2026-12-28T00:24:52Z -->
<!-- ev AC-2.2 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-2.2 green 2026-12-28T00:24:52Z -->
<!-- ev AC-2.3 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-2.3 green 2026-12-28T00:24:52Z -->

## 绿证据摘要
- `tests/clubs-and-activities.test.ts`（2 tests passed）
- `tests/auth.test.ts`（3 tests passed）
- `tests/unit/rules.test.ts`（5 tests passed）

## 反向验证（变异检查点，已实测捕获）
<!-- ev AC-2.1 mutation 2026-12-28T00:44:38Z -->
- 移除 `src/domain/rules.ts` 中 `sanitizeUser` → **已实测变红**（`FAIL tests/auth.test.ts > AC-2.1`，1 failed | 2 passed）。
- 移除 `src/app.ts` 中 `requireAuth` → `AC-2.3` 断言 `401` 将失败。

---

### AC-1.1 重跑 · 红（变异 M2-1：删除 listActivities 关键词过滤）

```
 FAIL  tests/clubs-and-activities.test.ts > 社团与活动浏览筛选 > 按分类与关键词筛选社团和已发布活动并返回准确余量 @ac AC-1.1
AssertionError: expected 6 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 6

 ❯ tests/clubs-and-activities.test.ts:36:31
     34|       remaining: number;
     35|     }>;
     36|     expect(activities.length).toBe(1);
       |                               ^
     37|     expect(activities[0].title).toContain('不插电');
     38|     expect(activities[0].remaining).toBe(activities[0].capacity - acti…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯
```
<!-- ev AC-1.1 red 2026-12-30T17:25:09+08:00 -->

### AC-1.2 重跑 · 红（同一变异 M2-1）

```
 FAIL  tests/clubs-and-activities.test.ts > 社团与活动浏览筛选 > 无匹配筛选结果时返回 200 与空数组 @ac AC-1.2
AssertionError: expected [ { id: 1, clubId: 1, …(20) }, …(5) ] to deeply equal []

- Expected
+ Received

- []
+ [
+   {
+     "bookedCount": 28,
+     "budgetAmount": 320,
+     "budgetDetail": "热可可及小食补给 180 元 + 备用琴弦与电池 90 元 + 签到台物料 50 元",
+     "capacity": 40,
+     "category": "文艺体育",
+     "clubId": 1,
+     "clubName": "星弦吉他与原创音乐社",
+     "clubPresident": "周明远",
+     "conflictBooking": null,
+     "coverImage": "/images/club-music.jpg",
+     "description": "木吉他、键盘与人声即兴合唱，欢迎自带乐器或单纯来听歌放松，现场提供热可可。",
+     "endTime": "2026-12-30 21:00",
+     "id": 1,
+     "location": "大学生活动中心 204 排练厅",
+     "myBookingId": null,
+     "myBookingStatus": null,
+     "organizerName": "周明远",
+     "remaining": 12,
+     "requiredItems": "可自备木吉他/卡洪鼓或歌词本；社团提供 4 把备用吉他、话筒及一次性纸杯",
+     "startTime": "2026-12-30 19:00",
+     "status": "published",
+     "title": "冬日暖光不插电音乐开放麦",
+   },
+   {
+     "bookedCount": 21,
+     "budgetAmount": 480,
+     "budgetDetail": "传感器耗材与杜邦线采购 300 元 + 赛道地贴物料 180 元",
+     "capacity": 24,
+     "category": "学术科技",
+     "clubId": 2,
+     "clubName": "智行机器人与 AI 创客社",
+     "clubPresident": "许嘉诚",
+     "conflictBooking": null,
+     "coverImage": "/images/club-robotics.jpg",
+     "description": "手把手搭建摄像头循迹与激光雷达避障节点，提供全套开发板实验箱，零基础可跟练。",
+     "endTime": "2026-12-31 17:00",
+     "id": 2,
+     "location": "创新创业工坊 B308",
+     "myBookingId": null,
+     "myBookingStatus": null,
+     "organizerName": "许嘉诚",
+     "remaining": 3,
+     "requiredItems": "自备笔记本电脑（建议预装 Ubuntu 或 WSL2）；实验室提供树莓派小车套件与网线",
+     "startTime": "2026-12-31 14:00",
+     "status": "published",
+     "title": "ROS2 视觉避障小车实战工作坊",
+   },
+   {
+     "bookedCount": 16,
+     "budgetAmount": 560,
+     "budgetDetail": "40 幅展品相框冲印 360 元 + 试拍体验胶卷 2 卷 200 元",
+     "capacity": 30,
+     "category": "文艺体育",
+     "clubId": 3,
+     "clubName": "光影纪事摄影与视觉社",
+     "clubPresident": "沈亦安",
+     "conflictBooking": null,
+     "coverImage": "/images/club-art.jpg",
+     "description": "现场展出 40 幅年度精选校园作品，并开放 10 台经典胶片机供预约同学现场试拍交流。",
+     "endTime": "2027-01-02 12:30",
+     "id": 3,
+     "location": "艺术楼展览厅 102",
+     "myBookingId": null,
+     "myBookingStatus": null,
+     "organizerName": "沈亦安",
+     "remaining": 14,
+     "requiredItems": "着装舒适即可，有个人相机可自带 SD 卡；社团免费提供试拍胶卷与导览手册",
+     "startTime": "2027-01-02 10:00",
+     "status": "published",
+     "title": "校园光影策展与胶片相机体验日",
+   },
+   {
+     "bookedCount": 22,
+     "budgetAmount": 420,
+     "budgetDetail": "比赛级羽毛球 4 桶 240 元 + 电解质饮品与能量棒 180 元",
+     "capacity": 35,
+     "category": "文艺体育",
+     "clubId": 4,
+     "clubName": "青羽户外与骑行协会",
+     "clubPresident": "赵子豪",
+     "conflictBooking": null,
+     "coverImage": "/images/club-sports.jpg",
+     "description": "从东区操场出发，沿绿道骑行 12 公里后返回场馆自由分组双打，提供应急补给包。",
+     "endTime": "2027-01-03 11:30",
+     "id": 4,
+     "location": "东区风雨操场南门",
+     "myBookingId": null,
+     "myBookingStatus": null,
+     "organizerName": "赵子豪",
+     "remaining": 13,
+     "requiredItems": "自备运动鞋、骑行头盔（无头盔可登记领备用）及水壶；社团提供羽毛球拍、球与急救包",
+     "startTime": "2027-01-03 08:30",
+     "status": "published",
+     "title": "元旦晨曦环湖骑行与羽毛球热身局",
+   },
+   {
+     "bookedCount": 12,
+     "budgetAmount": 150,
+     "budgetDetail": "共读参考书目 3 册 110 元 + 书签与便签物料 40 元",
+     "capacity": 18,
+     "category": "学术科技",
+     "clubId": 5,
+     "clubName": "知行读书与思辨社",
+     "clubPresident": "温书禾",
+     "conflictBooking": null,
+     "coverImage": "/images/club-reading.jpg",
+     "description": "一起探讨日常物品背后的克制美学与人本视角，每人准备一段印象最深的摘录参与讨论。",
+     "endTime": "2027-01-04 20:30",
+     "id": 5,
+     "location": "图书馆四楼研讨室 A",
+     "myBookingId": null,
+     "myBookingStatus": null,
+     "organizerName": "温书禾",
+     "remaining": 6,
+     "requiredItems": "提前阅读第 1–3 章并准备 1 段摘录卡片；自带水杯（研讨室提供热茶）",
+     "startTime": "2027-01-04 18:30",
+     "status": "published",
+     "title": "第 18 期圆桌共读：《设计中的设计》",
+   },
+   {
+     "bookedCount": 31,
+     "budgetAmount": 200,
+     "budgetDetail": "志愿者徽章与工作证制作 140 元 + 培训资料印刷 60 元",
+     "capacity": 50,
+     "category": "志愿公益",
+     "clubId": 6,
+     "clubName": "暖阳校园志愿服务团",
+     "clubPresident": "顾宁溪",
+     "conflictBooking": null,
+     "coverImage": "/images/hero-campus.jpg",
+     "description": "面向全校招募校园文化讲解员，完成培训与服务后可累计 8 小时公益志愿时长认证。",
+     "endTime": "2027-01-05 16:30",
+     "id": 6,
+     "location": "学生活动中心 109",
+     "myBookingId": null,
+     "myBookingStatus": null,
+     "organizerName": "顾宁溪",
+     "remaining": 19,
+     "requiredItems": "携带学生证或校园卡用于志愿系统登记，自备签字笔",
+     "startTime": "2027-01-05 15:00",
+     "status": "published",
+     "title": "寒假迎新校园导览志愿者招募宣讲",
+   },
+ ]

 ❯ tests/clubs-and-activities.test.ts:47:24
     45|     });
     46|     expect(res.statusCode).toBe(200);
     47|     expect(res.json()).toEqual([]);
       |                        ^
     48|   });
     49| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
```
<!-- ev AC-1.2 red 2026-12-30T17:25:09+08:00 -->

### AC-1.1 / AC-1.2 重跑 · 绿（还原后）

```
 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  17:25:33
   Duration  1.93s (transform 103ms, setup 0ms, collect 909ms, tests 543ms, environment 0ms, prepare 168ms)
```
<!-- ev AC-1.1 green 2026-12-30T17:25:32+08:00 -->
<!-- ev AC-1.2 green 2026-12-30T17:25:32+08:00 -->

---

### AC-2.1 重跑 · 红（变异 M2-2：registerUser 返回 token 置空）

```
 FAIL  tests/auth.test.ts > 账号注册、登录与鉴权 > 学生注册与登录成功且返回脱敏信息 @ac AC-2.1
AssertionError: expected '' to be truthy

- Expected: 
true

+ Received: 
""

 ❯ tests/auth.test.ts:28:27
     26|     expect(reg.statusCode).toBe(201);
     27|     const regBody = reg.json() as { token: string; user: Record<string…
     28|     expect(regBody.token).toBeTruthy();
       |                           ^
     29|     expect(regBody.user.passwordHash).toBeUndefined();
     30| 

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed | 2 passed (3)
   Start at  17:26:50
```
<!-- ev AC-2.1 red 2026-12-30T17:26:50+08:00 -->

### AC-2.1 重跑 · 绿（还原后）

```
Test Files  1 passed (1)
Tests  3 passed (3)
```
<!-- ev AC-2.1 green 2026-12-30T17:27:21+08:00 -->

---

### AC-2.2 重跑 · 红（变异 M2-3：loginUser 去掉密码校验）

```
 FAIL  tests/auth.test.ts > 账号注册、登录与鉴权 > 重复学号注册返回 409 且错误密码登录返回 401 @ac AC-2.2
AssertionError: expected 200 to be 401 // Object.is equality

- Expected
+ Received

- 401
+ 200

 ❯ tests/auth.test.ts:60:33
     58|       payload: { studentId: '20260001', password: 'wrong-password' },
     59|     });
     60|     expect(wrongPwd.statusCode).toBe(401);
       |                                 ^
     61|   });
     62| 

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed | 2 passed (3)
   Start at  17:28:00
```
<!-- ev AC-2.2 red 2026-12-30T17:28:00+08:00 -->

### AC-2.2 重跑 · 绿（还原后）

```
Test Files  1 passed (1)
Tests  3 passed (3)
```
<!-- ev AC-2.2 green 2026-12-30T17:28:32+08:00 -->

---

### AC-2.3 重跑 · 红（变异 M2-4：requireAuth 不再 401）

```
 FAIL  tests/auth.test.ts > 账号注册、登录与鉴权 > 未登录或伪造令牌访问受保护接口返回 401 @ac AC-2.3
AssertionError: expected 201 to be 401 // Object.is equality

- Expected
+ Received

- 401
+ 201

 ❯ tests/auth.test.ts:69:36
     67|       payload: { activityId: 1 },
     68|     });
     69|     expect(noTokenBook.statusCode).toBe(401);
       |                                    ^
     70| 
     71|     const fakeTokenMy = await app.inject({

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed | 2 passed (3)
   Start at  17:29:09
```
<!-- ev AC-2.3 red 2026-12-30T17:29:09+08:00 -->

### AC-2.3 重跑 · 绿（还原后）

```
Test Files  1 passed (1)
Tests  3 passed (3)
```
<!-- ev AC-2.3 green 2026-12-30T17:29:44+08:00 -->

---

## 12-31 复演（Pi 内实跑）

> 做法：把本轮对应实现临时替换成「直接抛 `AppError(500, replay_stub)`」的空壳 → 跑本轮验收测试看到全部失败（红）→ `git checkout -- src` 还原（`git diff --stat src` 为空）→ 重跑同一批测试全绿。
> 执行位置：本机 Pi（`π - 31623`）内的 Git Bash，命令以 `!` 前缀发出；完整终端记录见 `~/.pi/agent/sessions/` 下 2026-12-31 08:48–08:51 的会话。

### 复演 · 红（`listActivities` / `registerUser` / `loginUser` / `requireAuth` 撤空）

```text
$ date -Iseconds
2026-12-31T08:48:42+08:00
$ node node_modules/vitest/vitest.mjs run tests/clubs-and-activities.test.ts tests/auth.test.ts
 ❯ tests/clubs-and-activities.test.ts:46:28
     46|   expect(res.statusCode).toBe(200);
Test Files  2 failed (2)
     Tests  5 failed (5)
  Start at  08:48:44
```

<!-- ev AC-1.1 red 2026-12-31T08:48:44+08:00 -->
<!-- ev AC-1.2 red 2026-12-31T08:48:44+08:00 -->
<!-- ev AC-2.1 red 2026-12-31T08:48:44+08:00 -->
<!-- ev AC-2.2 red 2026-12-31T08:48:44+08:00 -->
<!-- ev AC-2.3 red 2026-12-31T08:48:44+08:00 -->

### 复演 · 绿（还原后）

```text
$ git checkout -- src && git diff --stat src
（空输出，src 已还原）
$ node node_modules/vitest/vitest.mjs run tests/clubs-and-activities.test.ts tests/auth.test.ts
Test Files  2 passed (2)
     Tests  5 passed (5)
  Start at  08:49:04
```

<!-- ev AC-1.1 green 2026-12-31T08:49:04+08:00 -->
<!-- ev AC-1.2 green 2026-12-31T08:49:04+08:00 -->
<!-- ev AC-2.1 green 2026-12-31T08:49:04+08:00 -->
<!-- ev AC-2.2 green 2026-12-31T08:49:04+08:00 -->
<!-- ev AC-2.3 green 2026-12-31T08:49:04+08:00 -->

### 单元测试 `rules.test.ts` 红/绿（2026-12-30 在 Pi 内实跑）

```text
红：15:09:30  Tests 1 failed | 4 passed (5)
绿：15:09:32  Tests 5 passed (5)
```

<!-- ev unit rules.test.ts red 2026-12-30T15:09:30+08:00 -->
<!-- ev unit rules.test.ts green 2026-12-30T15:09:32+08:00 -->
