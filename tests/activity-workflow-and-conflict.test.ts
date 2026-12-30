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

describe('两级审批流（学生→社团负责人→学校管理员）、物资经费与个人日程防冲突', () => {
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

    const hallList = (
      await app.inject({
        method: 'GET',
        url: '/api/activities',
        headers: { authorization: `Bearer ${student.token}` },
      })
    ).json() as Array<{ id: number; conflictBooking: { activityTitle: string } | null }>;
    expect(hallList.find((x) => x.id === idB)?.conflictBooking?.activityTitle).toBe('吉他指弹进阶班');
    expect(hallList.find((x) => x.id === idC)?.conflictBooking).toBeNull();

    const bookB = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: idB },
    });
    expect(bookB.statusCode).toBe(409);
    expect((bookB.json() as { reason: string }).reason).toBe('booking_time_conflict');

    const bookC = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: idC },
    });
    expect(bookC.statusCode).toBe(201);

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

  it('两级审批：学生申请需先由社团负责人通过，再由学校管理员终审；社团负责人申请由学校管理员审批', async () => {
    const leader = await login(app, 'leader01', '123456');
    const student = await login(app, '20260001', '123456');
    const admin = await login(app, 'admin01', 'admin123');

    // 管理员仅审批，不能发起活动申请 -> 403
    const adminApplyDenied = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: {
        clubId: 1,
        title: '管理员越权发起申请',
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

    // 1. 学生提交活动申请 -> 状态为 pending_leader（待社团负责人审核）
    const stuApply = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${student.token}` },
      payload: {
        clubId: 2,
        title: '开源模型本地部署沙龙',
        description: '学生发起的技术分享活动',
        category: '学术科技',
        location: '创新创业工坊 B308',
        startTime: '2027-02-18 18:30',
        endTime: '2027-02-18 20:30',
        capacity: 30,
        requiredItems: '自备笔记本电脑与电源线',
        budgetAmount: 180,
        budgetDetail: '茶歇饮水 100 元 + 贴纸物料 80 元',
      },
    });
    expect(stuApply.statusCode).toBe(201);
    const stuApp = stuApply.json() as { id: number; status: string };
    expect(stuApp.status).toBe('pending_leader');

    // 学生自己无权审批 -> 403
    const stuSelfApprove = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${stuApp.id}/review`,
      headers: { authorization: `Bearer ${student.token}` },
      payload: { decision: 'approved', reviewNote: '自批' },
    });
    expect(stuSelfApprove.statusCode).toBe(403);

    // 学校管理员跳过社团负责人直接终审学生申请 -> 409
    const adminSkipLeader = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${stuApp.id}/review`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { decision: 'approved', reviewNote: '跳过初审' },
    });
    expect(adminSkipLeader.statusCode).toBe(409);

    // 社团负责人初审通过 -> 变为 pending_admin（仍未上架，待学校终审）
    const leaderPass = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${stuApp.id}/review`,
      headers: { authorization: `Bearer ${leader.token}` },
      payload: { decision: 'approved', reviewNote: '技术主题契合社团，报请学校终审' },
    });
    expect(leaderPass.statusCode).toBe(200);
    expect((leaderPass.json() as { application: { status: string } }).application.status).toBe('pending_admin');

    // 此时尚未上架大厅，且社团负责人不能再终审 pending_admin -> 403
    const leaderFinalDenied = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${stuApp.id}/review`,
      headers: { authorization: `Bearer ${leader.token}` },
      payload: { decision: 'approved', reviewNote: '尝试终审' },
    });
    expect(leaderFinalDenied.statusCode).toBe(403);

    // 学校管理员终审通过 -> 正式上架大厅
    const adminFinalPass = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${stuApp.id}/review`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { decision: 'approved', reviewNote: '校方终审通过，上架大厅' },
    });
    expect(adminFinalPass.statusCode).toBe(200);
    expect((adminFinalPass.json() as { application: { status: string } }).application.status).toBe('approved');

    // 2. 社团负责人直接提交活动申请 -> 状态直接为 pending_admin（待学校管理员通过）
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
    const leaderApp = leaderApply.json() as { id: number; status: string };
    expect(leaderApp.status).toBe('pending_admin');

    // 学校管理员批准上架，学生可在大厅看到并预约
    const adminApproveLeader = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${leaderApp.id}/review`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { decision: 'approved', reviewNote: '经费与物资合理，准予上架' },
    });
    expect(adminApproveLeader.statusCode).toBe(200);

    const hallActs = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
      id: number;
      title: string;
    }>;
    expect(hallActs.some((a) => a.title === '开源模型本地部署沙龙')).toBe(true);
    const leaderCreated = hallActs.find((a) => a.title === '春季民谣作词沙龙');
    expect(leaderCreated).toBeDefined();

    const studentBookOk = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: leaderCreated!.id },
    });
    expect(studentBookOk.statusCode).toBe(201);
  });
});
