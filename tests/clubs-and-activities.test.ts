import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

describe('社团与活动浏览筛选', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeEach(async () => {
    app = await createApp(':memory:', { seed: true });
  });

  afterEach(async () => {
    await app.close();
  });

  it('按分类与关键词筛选社团和已发布活动并返回准确余量 @ac AC-1.1', async () => {
    const clubRes = await app.inject({
      method: 'GET',
      url: '/api/clubs?category=' + encodeURIComponent('学术科技'),
    });
    expect(clubRes.statusCode).toBe(200);
    const clubs = clubRes.json() as Array<{ category: string; name: string }>;
    expect(clubs.length).toBeGreaterThan(0);
    expect(clubs.every((c) => c.category === '学术科技')).toBe(true);

    const actRes = await app.inject({
      method: 'GET',
      url: '/api/activities?q=' + encodeURIComponent('吉他'),
    });
    expect(actRes.statusCode).toBe(200);
    const activities = actRes.json() as Array<{
      title: string;
      capacity: number;
      bookedCount: number;
      remaining: number;
    }>;
    expect(activities.length).toBe(1);
    expect(activities[0].title).toContain('不插电');
    expect(activities[0].remaining).toBe(activities[0].capacity - activities[0].bookedCount);
  });

  it('无匹配筛选结果时返回 200 与空数组 @ac AC-1.2', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/activities?q=' + encodeURIComponent('不存在的社团XYZ'),
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([]);
  });
});
