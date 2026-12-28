import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

async function registerAndToken(app: Awaited<ReturnType<typeof createApp>>, studentId: string) {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/register',
    payload: { studentId, name: `同学${studentId}`, password: 'password123' },
  });
  return (res.json() as { token: string }).token;
}

async function adminToken(app: Awaited<ReturnType<typeof createApp>>) {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { studentId: 'admin01', password: 'admin123' },
  });
  return (res.json() as { token: string }).token;
}

describe('活动预约核心闭环与并发防超卖', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeEach(async () => {
    app = await createApp(':memory:', { seed: true });
  });

  afterEach(async () => {
    await app.close();
  });

  it('正常预约有余量活动并使 bookedCount 加 1 @ac AC-3.1', async () => {
    const token = await registerAndToken(app, '20261001');
    const before = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
      id: number;
      bookedCount: number;
    }>;
    const target = before[1];

    const res = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${token}` },
      payload: { activityId: target.id, note: '准时参加' },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { booking: { status: string }; activity: { bookedCount: number } };
    expect(body.booking.status).toBe('confirmed');
    expect(body.activity.bookedCount).toBe(target.bookedCount + 1);
  });

  it('同一学生重复预约同一活动返回 409 且名额不重复增加 @ac AC-3.2', async () => {
    const token = await registerAndToken(app, '20261002');
    const first = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${token}` },
      payload: { activityId: 2 },
    });
    expect(first.statusCode).toBe(201);
    const countAfterFirst = (first.json() as { activity: { bookedCount: number } }).activity.bookedCount;

    const second = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${token}` },
      payload: { activityId: 2 },
    });
    expect(second.statusCode).toBe(409);

    const list = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
      id: number;
      bookedCount: number;
    }>;
    expect(list.find((a) => a.id === 2)?.bookedCount).toBe(countAfterFirst);
  });

  it('活动名额已满时拒绝预约返回 409 且不超卖 @ac AC-3.3', async () => {
    const admin = await adminToken(app);
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/activities',
      headers: { authorization: `Bearer ${admin}` },
      payload: {
        clubId: 1,
        title: '单席位吉他私享课',
        description: '仅限 1 名同学预约的一对一体验课',
        category: '文艺体育',
        location: '活动中心 204',
        startTime: '2027-01-20 14:00',
        endTime: '2027-01-20 15:00',
        capacity: 1,
      },
    });
    const actId = (createRes.json() as { id: number }).id;

    const tokenA = await registerAndToken(app, '20261003');
    const tokenB = await registerAndToken(app, '20261004');

    const resA = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { activityId: actId },
    });
    expect(resA.statusCode).toBe(201);

    const resB = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${tokenB}` },
      payload: { activityId: actId },
    });
    expect(resB.statusCode).toBe(409);

    const list = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
      id: number;
      bookedCount: number;
    }>;
    expect(list.find((a) => a.id === actId)?.bookedCount).toBe(1);
  });

  it('5 名学生并发争抢最后 1 个名额仅 1 人成功且不超卖 @ac AC-3.4', async () => {
    const admin = await adminToken(app);
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/activities',
      headers: { authorization: `Bearer ${admin}` },
      payload: {
        clubId: 2,
        title: '并发压测机器人体验席',
        description: '仅开放最后 1 个名额验证并发原子保护',
        category: '学术科技',
        location: '工坊 B308',
        startTime: '2027-01-21 14:00',
        endTime: '2027-01-21 16:00',
        capacity: 1,
      },
    });
    const actId = (createRes.json() as { id: number }).id;

    const tokens = await Promise.all(
      ['20262001', '20262002', '20262003', '20262004', '20262005'].map((id) =>
        registerAndToken(app, id),
      ),
    );

    const results = await Promise.all(
      tokens.map((token) =>
        app.inject({
          method: 'POST',
          url: '/api/bookings',
          headers: { authorization: `Bearer ${token}` },
          payload: { activityId: actId },
        }),
      ),
    );

    const okCount = results.filter((r) => r.statusCode === 201).length;
    const conflictCount = results.filter((r) => r.statusCode === 409).length;
    expect(okCount).toBe(1);
    expect(conflictCount).toBe(4);

    const list = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
      id: number;
      bookedCount: number;
    }>;
    expect(list.find((a) => a.id === actId)?.bookedCount).toBe(1);
  });
});
