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

describe('取消预约、名额释放与越权拦截', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeEach(async () => {
    app = await createApp(':memory:', { seed: true });
  });

  afterEach(async () => {
    await app.close();
  });

  it('本人取消预约后状态变为 cancelled 并释放名额 @ac AC-4.1', async () => {
    const token = await registerAndToken(app, '20263001');
    const bookRes = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${token}` },
      payload: { activityId: 3 },
    });
    const bookingId = (bookRes.json() as { booking: { id: number } }).booking.id;
    const afterBook = (bookRes.json() as { activity: { bookedCount: number } }).activity.bookedCount;

    const cancelRes = await app.inject({
      method: 'POST',
      url: `/api/bookings/${bookingId}/cancel`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(cancelRes.statusCode).toBe(200);
    const body = cancelRes.json() as { booking: { status: string }; activity: { bookedCount: number } };
    expect(body.booking.status).toBe('cancelled');
    expect(body.activity.bookedCount).toBe(afterBook - 1);
  });

  it('越权取消他人预约返回 403 且数据不变 @ac AC-4.2', async () => {
    const tokenA = await registerAndToken(app, '20263002');
    const tokenB = await registerAndToken(app, '20263003');
    const bookRes = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { activityId: 3 },
    });
    const bookingId = (bookRes.json() as { booking: { id: number } }).booking.id;
    const afterBook = (bookRes.json() as { activity: { bookedCount: number } }).activity.bookedCount;

    const hijack = await app.inject({
      method: 'POST',
      url: `/api/bookings/${bookingId}/cancel`,
      headers: { authorization: `Bearer ${tokenB}` },
    });
    expect(hijack.statusCode).toBe(403);

    const list = (await app.inject({ method: 'GET', url: '/api/activities' })).json() as Array<{
      id: number;
      bookedCount: number;
    }>;
    expect(list.find((a) => a.id === 3)?.bookedCount).toBe(afterBook);
  });

  it('取消预约释放的名额可被重新预约 @ac AC-4.3', async () => {
    const admin = await adminToken(app);
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/activities',
      headers: { authorization: `Bearer ${admin}` },
      payload: {
        clubId: 5,
        title: '名额释放重约测试场',
        description: '用于验证取消后再预约的状态转换',
        category: '学术科技',
        location: '图书馆研讨室 A',
        startTime: '2027-01-22 18:00',
        endTime: '2027-01-22 19:30',
        capacity: 1,
      },
    });
    const actId = (createRes.json() as { id: number }).id;

    const tokenA = await registerAndToken(app, '20263004');
    const first = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { activityId: actId },
    });
    const bookingId = (first.json() as { booking: { id: number } }).booking.id;

    await app.inject({
      method: 'POST',
      url: `/api/bookings/${bookingId}/cancel`,
      headers: { authorization: `Bearer ${tokenA}` },
    });

    const rebook = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { activityId: actId },
    });
    expect(rebook.statusCode).toBe(201);
    const body = rebook.json() as { booking: { status: string }; activity: { bookedCount: number } };
    expect(body.booking.status).toBe('confirmed');
    expect(body.activity.bookedCount).toBe(1);
  });
});
