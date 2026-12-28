import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

async function login(app: Awaited<ReturnType<typeof createApp>>, studentId: string, password: string) {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { studentId, password },
  });
  return res.json() as { token: string; user: { id: number; role: string } };
}

describe('管理员发布活动与场地预约审批', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeEach(async () => {
    app = await createApp(':memory:', { seed: true });
  });

  afterEach(async () => {
    await app.close();
  });

  it('管理员发布新活动学生端立即可见，非管理员返回 403 @ac AC-5.1', async () => {
    const admin = await login(app, 'admin01', 'admin123');
    const student = await login(app, '20260001', '123456');

    const payload = {
      clubId: 1,
      title: '春日草坪音乐分享会',
      description: '全校师生自由参与的户外音乐派对',
      category: '文艺体育',
      location: '中心草坪西侧',
      startTime: '2027-03-20 16:00',
      endTime: '2027-03-20 18:00',
      capacity: 60,
    };

    const denied = await app.inject({
      method: 'POST',
      url: '/api/activities',
      headers: { authorization: `Bearer ${student.token}` },
      payload,
    });
    expect(denied.statusCode).toBe(403);

    const ok = await app.inject({
      method: 'POST',
      url: '/api/activities',
      headers: { authorization: `Bearer ${admin.token}` },
      payload,
    });
    expect(ok.statusCode).toBe(201);

    const list = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
      title: string;
    }>;
    expect(list.some((a) => a.title === '春日草坪音乐分享会')).toBe(true);
  });

  it('场地申请提交与管理员审批记录 reviewerId @ac AC-5.2', async () => {
    const student = await login(app, '20260001', '123456');
    const admin = await login(app, 'admin01', 'admin123');

    const reqRes = await app.inject({
      method: 'POST',
      url: '/api/venue-requests',
      headers: { authorization: `Bearer ${student.token}` },
      payload: {
        clubId: 2,
        venueName: '创新创业工坊 B308',
        purpose: '算法竞赛赛前集训',
        bookingDate: '2027-01-12',
        startTime: '09:00',
        endTime: '11:30',
        expectedCount: 25,
      },
    });
    expect(reqRes.statusCode).toBe(201);
    const reqId = (reqRes.json() as { id: number }).id;

    const reviewRes = await app.inject({
      method: 'POST',
      url: `/api/venue-requests/${reqId}/review`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { decision: 'approved', reviewNote: '准予使用' },
    });
    expect(reviewRes.statusCode).toBe(200);
    const reviewed = reviewRes.json() as { status: string; reviewerId: number };
    expect(reviewed.status).toBe('approved');
    expect(reviewed.reviewerId).toBe(admin.user.id);
  });

  it('同场地同日期时段重叠的申请返回 409 冲突 @ac AC-5.3', async () => {
    const student = await login(app, '20260001', '123456');
    // Seed 中已有一条 approved：大学生活动中心 302 @ 2027-01-08 14:00-16:00
    const conflictRes = await app.inject({
      method: 'POST',
      url: '/api/venue-requests',
      headers: { authorization: `Bearer ${student.token}` },
      payload: {
        clubId: 3,
        venueName: '大学生活动中心 302',
        purpose: '与已批准时段重叠的排练',
        bookingDate: '2027-01-08',
        startTime: '15:00',
        endTime: '17:00',
        expectedCount: 20,
      },
    });
    expect(conflictRes.statusCode).toBe(409);

    // 相接不重叠（16:00-18:00）应正常提交
    const nonConflict = await app.inject({
      method: 'POST',
      url: '/api/venue-requests',
      headers: { authorization: `Bearer ${student.token}` },
      payload: {
        clubId: 3,
        venueName: '大学生活动中心 302',
        purpose: '紧邻后续时段正常借用',
        bookingDate: '2027-01-08',
        startTime: '16:00',
        endTime: '18:00',
        expectedCount: 20,
      },
    });
    expect(nonConflict.statusCode).toBe(201);
  });
});
