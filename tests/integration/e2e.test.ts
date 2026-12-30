import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../../src/app';

type App = Awaited<ReturnType<typeof createApp>>;

async function registerAndToken(app: App, studentId: string, password = 'password123') {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/register',
    payload: { studentId, name: `同学${studentId}`, password, department: '计算机学院' },
  });
  expect(res.statusCode).toBe(201);
  return (res.json() as { token: string }).token;
}

async function adminToken(app: App) {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { studentId: 'admin01', password: 'admin123' },
  });
  expect(res.statusCode).toBe(200);
  return (res.json() as { token: string }).token;
}

async function createActivityByAdmin(
  app: App,
  admin: string,
  payload: { title: string; capacity: number; startTime: string; endTime: string; location: string },
) {
  const res = await app.inject({
    method: 'POST',
    url: '/api/activities',
    headers: { authorization: `Bearer ${admin}` },
    payload: {
      clubId: 1,
      title: payload.title,
      description: '端到端整合轮（迭代 5 / docs/iter-06）组合链路验收用例',
      category: '学术科技',
      location: payload.location,
      startTime: payload.startTime,
      endTime: payload.endTime,
      capacity: payload.capacity,
    },
  });
  expect(res.statusCode).toBe(201);
  return (res.json() as { id: number }).id;
}

async function activitiesSnapshot(app: App) {
  const rows = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
    id: number;
    bookedCount: number;
    capacity: number;
    remaining: number;
  }>;
  return rows;
}

describe('端到端整合链路（第 5 轮 · 迭代 5 · docs/iter-06）', () => {
  let app: App;

  beforeEach(async () => {
    app = await createApp(':memory:', { seed: true });
  });

  afterEach(async () => {
    await app.close();
  });

  it('AC-3.1 学生注册登录→预约未满活动→管理员审批场地申请，预约名单与活动余量均不变 @ac AC-3.1', async () => {
    const student = await registerAndToken(app, '20263010');
    const admin = await adminToken(app);
    const activityId = await createActivityByAdmin(app, admin, {
      title: '整合链路验证场',
      capacity: 10,
      startTime: '2027-01-15 19:00',
      endTime: '2027-01-15 21:00',
      location: '大学生活动中心 201',
    });

    const bookRes = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student}` },
      payload: { activityId, note: '整合轮用例' },
    });
    expect(bookRes.statusCode).toBe(201);
    const booked = bookRes.json() as {
      booking: { status: string };
      activity: { bookedCount: number; remaining: number };
    };
    expect(booked.booking.status).toBe('confirmed');
    expect(booked.activity.bookedCount).toBe(1);
    expect(booked.activity.remaining).toBe(9);

    // 管理员审批一条 pending 场地申请（AC-5.2），不应影响活动预约数据
    const beforeReview = (await app.inject({ method: 'GET', url: '/api/venue-requests' })).json() as Array<{
      id: number;
      status: string;
    }>;
    const pending = beforeReview.find((r) => r.status === 'pending');
    expect(pending).toBeDefined();
    const reviewRes = await app.inject({
      method: 'POST',
      url: `/api/venue-requests/${pending!.id}/review`,
      headers: { authorization: `Bearer ${admin}` },
      payload: { decision: 'approved', reviewNote: '整合轮审批通过' },
    });
    expect(reviewRes.statusCode).toBe(200);
    const reviewed = reviewRes.json() as { status: string; reviewerId: number };
    expect(reviewed.status).toBe('approved');
    expect(reviewed.reviewerId).toBeGreaterThan(0);

    // 预约名单：仍为 1 条且状态 confirmed
    const mine = (await app.inject({
      method: 'GET',
      url: '/api/bookings/me',
      headers: { authorization: `Bearer ${student}` },
    })).json() as Array<{ activityId: number; status: string }>;
    const mineOnActivity = mine.filter((b) => b.activityId === activityId);
    expect(mineOnActivity).toHaveLength(1);
    expect(mineOnActivity[0].status).toBe('confirmed');

    // 余量不变
    const acts = await activitiesSnapshot(app);
    const act = acts.find((a) => a.id === activityId);
    expect(act).toBeDefined();
    expect(act!.bookedCount).toBe(1);
    expect(act!.capacity).toBe(10);
    expect(act!.remaining).toBe(9);
  });

  it('AC-4.3 取消已通过预约→余量回补 +1→同一学生重新预约成功 @ac AC-4.3', async () => {
    const student = await registerAndToken(app, '20263011');
    const admin = await adminToken(app);
    const activityId = await createActivityByAdmin(app, admin, {
      title: '取消后重约验证场',
      capacity: 1,
      startTime: '2027-01-16 18:00',
      endTime: '2027-01-16 19:30',
      location: '图书馆研讨室 B',
    });

    const bookRes = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student}` },
      payload: { activityId },
    });
    expect(bookRes.statusCode).toBe(201);
    const bookingId = (bookRes.json() as { booking: { id: number } }).booking.id;

    const cancelRes = await app.inject({
      method: 'POST',
      url: `/api/bookings/${bookingId}/cancel`,
      headers: { authorization: `Bearer ${student}` },
    });
    expect(cancelRes.statusCode).toBe(200);
    const cancelled = cancelRes.json() as {
      booking: { status: string };
      activity: { bookedCount: number; remaining: number };
    };
    expect(cancelled.booking.status).toBe('cancelled');
    expect(cancelled.activity.bookedCount).toBe(0);
    expect(cancelled.activity.remaining).toBe(1);

    const rebookRes = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student}` },
      payload: { activityId },
    });
    expect(rebookRes.statusCode).toBe(201);
    const rebooked = rebookRes.json() as {
      booking: { status: string; id: number };
      activity: { bookedCount: number; remaining: number };
    };
    expect(rebooked.booking.status).toBe('confirmed');
    expect(rebooked.activity.bookedCount).toBe(1);
    expect(rebooked.activity.remaining).toBe(0);

    const mine = (await app.inject({
      method: 'GET',
      url: '/api/bookings/me',
      headers: { authorization: `Bearer ${student}` },
    })).json() as Array<{ activityId: number; status: string }>;
    expect(mine.filter((b) => b.activityId === activityId)).toHaveLength(1);
  });

  it('AC-5.3 同场地重叠时段申请被拒，活动余量与预约记录均不变 @ac AC-5.3', async () => {
    const student = await registerAndToken(app, '20260003');
    const bookedActivityId = 3;
    const bookRes = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student}` },
      payload: { activityId: bookedActivityId },
    });
    expect(bookRes.statusCode).toBe(201);

    const actsBefore = await activitiesSnapshot(app);
    const mineBefore = (await app.inject({
      method: 'GET',
      url: '/api/bookings/me',
      headers: { authorization: `Bearer ${student}` },
    })).json() as Array<{ id: number; status: string }>;

    // 种子数据中「大学生活动中心 302」在 2027-01-08 14:00-16:00 已有 approved 申请
    const conflictRes = await app.inject({
      method: 'POST',
      url: '/api/venue-requests',
      headers: { authorization: `Bearer ${student}` },
      payload: {
        clubId: 1,
        venueName: '大学生活动中心 302',
        purpose: '重叠时段冲突验证',
        bookingDate: '2027-01-08',
        startTime: '15:00',
        endTime: '17:00',
        expectedCount: 20,
      },
    });
    expect(conflictRes.statusCode).toBe(409);
    expect((conflictRes.json() as { reason: string }).reason).toBe('venue_time_conflict');

    // 紧邻接续时段（16:00 起）不误判，正常受理
    const adjacentRes = await app.inject({
      method: 'POST',
      url: '/api/venue-requests',
      headers: { authorization: `Bearer ${student}` },
      payload: {
        clubId: 1,
        venueName: '大学生活动中心 302',
        purpose: '紧邻接续时段验证',
        bookingDate: '2027-01-08',
        startTime: '16:00',
        endTime: '18:00',
        expectedCount: 20,
      },
    });
    expect(adjacentRes.statusCode).toBe(201);

    // 审批路径：同日同场地先各自受理两条 pending，逐条批准时第二条应因重叠被拒
    const admin = await adminToken(app);
    const firstReq = await app.inject({
      method: 'POST',
      url: '/api/venue-requests',
      headers: { authorization: `Bearer ${student}` },
      payload: {
        clubId: 1,
        venueName: '大学生活动中心 302',
        purpose: '审批冲突验证 A',
        bookingDate: '2027-01-09',
        startTime: '14:00',
        endTime: '16:00',
        expectedCount: 20,
      },
    });
    expect(firstReq.statusCode).toBe(201);
    const firstReqId = (firstReq.json() as { id: number }).id;

    const secondReq = await app.inject({
      method: 'POST',
      url: '/api/venue-requests',
      headers: { authorization: `Bearer ${student}` },
      payload: {
        clubId: 1,
        venueName: '大学生活动中心 302',
        purpose: '审批冲突验证 B',
        bookingDate: '2027-01-09',
        startTime: '15:00',
        endTime: '17:00',
        expectedCount: 20,
      },
    });
    expect(secondReq.statusCode).toBe(201);
    const secondReqId = (secondReq.json() as { id: number }).id;

    const approveFirst = await app.inject({
      method: 'POST',
      url: `/api/venue-requests/${firstReqId}/review`,
      headers: { authorization: `Bearer ${admin}` },
      payload: { decision: 'approved', reviewNote: '先批准 A 占用 14:00-16:00' },
    });
    expect(approveFirst.statusCode).toBe(200);

    const approveSecond = await app.inject({
      method: 'POST',
      url: `/api/venue-requests/${secondReqId}/review`,
      headers: { authorization: `Bearer ${admin}` },
      payload: { decision: 'approved', reviewNote: '尝试批准与 A 重叠的 B' },
    });
    expect(approveSecond.statusCode).toBe(409);
    expect((approveSecond.json() as { reason: string }).reason).toBe('venue_time_conflict');

    // 被拒的重叠申请不得写入任何记录
    const requests = (await app.inject({ method: 'GET', url: '/api/venue-requests' })).json() as Array<{
      purpose: string;
      startTime: string;
    }>;
    expect(requests.some((r) => r.purpose === '重叠时段冲突验证')).toBe(false);

    // 第二条申请状态仍为 pending
    const afterApprove = (await app.inject({ method: 'GET', url: '/api/venue-requests' })).json() as Array<{
      id: number;
      status: string;
    }>;
    expect(afterApprove.find((r) => r.id === secondReqId)?.status).toBe('pending');

    // 活动余量与预约记录均不变
    const actsAfter = await activitiesSnapshot(app);
    expect(actsAfter.find((a) => a.id === bookedActivityId)?.bookedCount).toBe(
      actsBefore.find((a) => a.id === bookedActivityId)?.bookedCount,
    );
    const mineAfter = (await app.inject({
      method: 'GET',
      url: '/api/bookings/me',
      headers: { authorization: `Bearer ${student}` },
    })).json() as Array<{ id: number; status: string }>;
    expect(mineAfter).toEqual(mineBefore);
  });
});
