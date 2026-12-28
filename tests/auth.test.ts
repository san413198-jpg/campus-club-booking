import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

describe('账号注册、登录与鉴权', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeEach(async () => {
    app = await createApp(':memory:', { seed: true });
  });

  afterEach(async () => {
    await app.close();
  });

  it('学生注册与登录成功且返回脱敏信息 @ac AC-2.1', async () => {
    const reg = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        studentId: '20269901',
        name: '林小鹿',
        password: 'password123',
        department: '软件学院',
      },
    });
    expect(reg.statusCode).toBe(201);
    const regBody = reg.json() as { token: string; user: Record<string, unknown> };
    expect(regBody.token).toBeTruthy();
    expect(regBody.user.passwordHash).toBeUndefined();

    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { studentId: '20269901', password: 'password123' },
    });
    expect(login.statusCode).toBe(200);
    const loginBody = login.json() as { token: string; user: Record<string, unknown> };
    expect(loginBody.token).toBeTruthy();
    expect(loginBody.user.studentId).toBe('20269901');
    expect(loginBody.user.passwordHash).toBeUndefined();
  });

  it('重复学号注册返回 409 且错误密码登录返回 401 @ac AC-2.2', async () => {
    const dup = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        studentId: '20260001',
        name: '重复同学',
        password: 'password123',
      },
    });
    expect(dup.statusCode).toBe(409);

    const wrongPwd = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { studentId: '20260001', password: 'wrong-password' },
    });
    expect(wrongPwd.statusCode).toBe(401);
  });

  it('未登录或伪造令牌访问受保护接口返回 401 @ac AC-2.3', async () => {
    const noTokenBook = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: { activityId: 1 },
    });
    expect(noTokenBook.statusCode).toBe(401);

    const fakeTokenMy = await app.inject({
      method: 'GET',
      url: '/api/bookings/me',
      headers: { authorization: 'Bearer forged.token.value' },
    });
    expect(fakeTokenMy.statusCode).toBe(401);

    const noTokenCancel = await app.inject({
      method: 'POST',
      url: '/api/bookings/1/cancel',
    });
    expect(noTokenCancel.statusCode).toBe(401);
  });
});
