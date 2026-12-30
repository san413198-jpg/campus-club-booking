import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

async function login(app: Awaited<ReturnType<typeof createApp>>, studentId: string, password: string) {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { studentId, password },
  });
  expect(res.statusCode).toBe(200);
  return res.json() as { token: string; user: { id: number; role: string } };
}

describe('三方严格分权、活动申请审批与个人日程防冲突', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeEach(async () => {
    app = await createApp(':memory:', { seed: true });
  });

  afterEach(async () => {
    await app.close();
  });

  it('学生预约活动大厅两场时间重叠的活动会被 409 拦截，取消后可重新预约', async () => {
    const admin = await login(app, 'admin01', 'admin123');
    const student = await login(app, '20260002', '123456');

    const actA = await app.inject({
      method: 'POST',
      url: '/api/activities',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: {
        clubId: 1,
        title: '吉他指弹进阶班',
        description: '学习指弹基础编配',
        category: '文艺体育',
        location: '活动中心 204',
        startTime: '2027-02-10 14:00',
        endTime: '2027-02-10 16:00',
        capacity: 20,
        requiredItems: '自备木吉他',
        budgetAmount: 100,
        budgetDetail: '琴谱印刷 100 元',
      },
    });
    expect(actA.statusCode).toBe(201);
    const idA = (actA.json() as { id: number }).id;

    // 时段与 A 重叠（15:00-16:00）
    const actB = await app.inject({
      method: 'POST',
      url: '/api/activities',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: {
        clubId: 2,
        title: '开源硬件焊接坊',
        description: '制作简易蓝牙音箱',
        category: '学术科技',
        location: '工坊 B308',
        startTime: '2027-02-10 15:00',
        endTime: '2027-02-10 16:00',
        capacity: 20,
      },
    });
    expect(actB.statusCode).toBe(201);
    const idB = (actB.json() as { id: number }).id;

    // 时段紧邻不重叠（16:00-17:30）
    const actC = await app.inject({
      method: 'POST',
      url: '/api/activities',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: {
        clubId: 5,
        title: '傍晚读书沙龙',
        description: '自由交流近期阅读笔记',
        category: '学术科技',
        location: '图书馆研讨室 A',
        startTime: '2027-02-10 16:00',
        endTime: '2027-02-10 17:30',
        capacity: 20,
      },
    });
    expect(actC.statusCode).toBe(201);
    const idC = (actC.json() as { id: number }).id;

    const bookA = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: idA },
    });
    expect(bookA.statusCode).toBe(201);
    const bookingAId = (bookA.json() as { booking: { id: number } }).booking.id;

    // 预约大厅接口应标记出 B 与已预约活动 A 冲突
    const hallList = (
      await app.inject({
        method: 'GET',
        url: '/api/activities',
        headers: { authorization: `Bearer ${student.token}` },
      })
    ).json() as Array<{ id: number; conflictBooking: { activityTitle: string } | null }>;
    expect(hallList.find((x) => x.id === idB)?.conflictBooking?.activityTitle).toBe('吉他指弹进阶班');
    expect(hallList.find((x) => x.id === idC)?.conflictBooking).toBeNull();

    // 预约重叠活动 B 返回 409
    const bookB = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: idB },
    });
    expect(bookB.statusCode).toBe(409);
    expect((bookB.json() as { reason: string }).reason).toBe('booking_time_conflict');

    // 预约紧邻不重叠活动 C 应成功
    const bookC = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: idC },
    });
    expect(bookC.statusCode).toBe(201);

    // 取消 A 后再预约 B 应成功
    const cancelA = await app.inject({
      method: 'POST',
      url: `/api/bookings/${bookingAId}/cancel`,
      headers: { authorization: `Bearer ${student.token}` },
    });
    expect(cancelA.statusCode).toBe(200);

    const bookBAfterCancel = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: idB },
    });
    expect(bookBAfterCancel.statusCode).toBe(201);
  });

  it('严格三方分权：学生仅能参加活动、社团负责人仅能发布与查看活动、学校管理员仅能审批活动', async () => {
    const leader = await login(app, 'leader01', '123456');
    const student = await login(app, '20260001', '123456');
    const admin = await login(app, 'admin01', 'admin123');

    // 学生不能提交活动发布申请 -> 403
    const studentApplyDenied = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${student.token}` },
      payload: {
        clubId: 2,
        title: '学生越权发起活动',
        description: '测试权限拦截',
        category: '学术科技',
        location: '工坊 B308',
        startTime: '2027-02-22 19:00',
        endTime: '2027-02-22 21:00',
        capacity: 30,
        requiredItems: '自备电脑',
        budgetAmount: 100,
        budgetDetail: '茶歇补给',
      },
    });
    expect(studentApplyDenied.statusCode).toBe(403);

    // 管理员不能提交活动申请 -> 403
    const adminApplyDenied = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: {
        clubId: 1,
        title: '管理员越权走申请流程',
        description: '测试权限拦截',
        category: '文艺体育',
        location: '活动中心 204',
        startTime: '2027-02-23 19:00',
        endTime: '2027-02-23 21:00',
        capacity: 30,
        requiredItems: '无需额外自备物品',
        budgetAmount: 0,
        budgetDetail: '',
      },
    });
    expect(adminApplyDenied.statusCode).toBe(403);

    // 社团负责人与管理员不能作为学生报名参加活动 -> 403
    const leaderBookDenied = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${leader.token}` },
      payload: { activityId: 2 },
    });
    expect(leaderBookDenied.statusCode).toBe(403);

    const adminBookDenied = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { activityId: 2 },
    });
    expect(adminBookDenied.statusCode).toBe(403);

    // 社团负责人提交缺少经费明细的申请 -> 400
    const invalidRes = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${leader.token}` },
      payload: {
        clubId: 1,
        title: '缺少明细的申请',
        description: '测试表单校验',
        category: '文艺体育',
        location: '大学生活动中心 204',
        startTime: '2027-02-20 18:00',
        endTime: '2027-02-20 20:00',
        capacity: 30,
        requiredItems: '自备乐器',
        budgetAmount: 500,
        budgetDetail: '',
      },
    });
    expect(invalidRes.statusCode).toBe(400);

    // 社团负责人提交完整活动申请（携带物品 + 申请资金）
    const leaderApply = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${leader.token}` },
      payload: {
        clubId: 1,
        title: '春季民谣作词沙龙',
        description: '交流旋律编写与歌词韵脚技巧',
        category: '文艺体育',
        location: '大学生活动中心 204 排练厅',
        startTime: '2027-02-20 18:00',
        endTime: '2027-02-20 20:00',
        capacity: 35,
        requiredItems: '自备笔记本与中性笔；社团提供吉他与音响',
        budgetAmount: 260,
        budgetDetail: '宣传海报 80 元 + 饮水补给 120 元 + 音响耗材 60 元',
      },
    });
    expect(leaderApply.statusCode).toBe(201);
    const appId = (leaderApply.json() as { id: number }).id;

    // 审批前活动大厅不可见
    const beforeActs = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
      title: string;
    }>;
    expect(beforeActs.some((a) => a.title === '春季民谣作词沙龙')).toBe(false);

    // 社团负责人与学生均不能审批 -> 403
    const leaderReviewDenied = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${appId}/review`,
      headers: { authorization: `Bearer ${leader.token}` },
      payload: { decision: 'approved', reviewNote: '尝试自批' },
    });
    expect(leaderReviewDenied.statusCode).toBe(403);

    const studentReviewDenied = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${appId}/review`,
      headers: { authorization: `Bearer ${student.token}` },
      payload: { decision: 'approved', reviewNote: '学生尝试审批' },
    });
    expect(studentReviewDenied.statusCode).toBe(403);

    // 学校管理员批准并自动上架活动大厅
    const approveRes = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${appId}/review`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { decision: 'approved', reviewNote: '预算合理，准予上架' },
    });
    expect(approveRes.statusCode).toBe(200);
    const approvedBody = approveRes.json() as {
      application: { status: string; publishedActivityId: number };
      activity: { id: number; requiredItems: string; budgetAmount: number };
    };
    expect(approvedBody.application.status).toBe('approved');
    expect(approvedBody.activity.requiredItems).toContain('自备笔记本');
    expect(approvedBody.activity.budgetAmount).toBe(260);

    // 学生可在活动大厅看到并预约刚上架的活动
    const afterActs = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
      id: number;
      title: string;
      budgetAmount: number;
    }>;
    const found = afterActs.find((a) => a.title === '春季民谣作词沙龙');
    expect(found).toBeDefined();

    const studentBookOk = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: found!.id },
    });
    expect(studentBookOk.statusCode).toBe(201);

    // 社团负责人第二条申请被学校管理员驳回，不上架大厅
    const secondApply = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${leader.token}` },
      payload: {
        clubId: 1,
        title: '草坪夜间激光秀',
        description: '大型灯光演练',
        category: '文艺体育',
        location: '东区操场',
        startTime: '2027-02-25 19:00',
        endTime: '2027-02-25 21:00',
        capacity: 50,
        requiredItems: '注意保暖',
        budgetAmount: 1500,
        budgetDetail: '灯光租赁费用',
      },
    });
    expect(secondApply.statusCode).toBe(201);
    const secondId = (secondApply.json() as { id: number }).id;

    const rejectRes = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${secondId}/review`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { decision: 'rejected', reviewNote: '夜间大型灯光需补充安全预案' },
    });
    expect(rejectRes.statusCode).toBe(200);
    const afterRejectActs = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
      title: string;
    }>;
    expect(afterRejectActs.some((a) => a.title === '草坪夜间激光秀')).toBe(false);
  });
});
