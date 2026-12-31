import { describe, it, expect } from 'vitest';
import {
  calcRemainingSeats,
  computeRecommendationLevel,
  hashPassword,
  hasDateTimeOverlap,
  hasTimeOverlap,
  sanitizeUser,
  signToken,
  verifyPassword,
  verifyToken,
} from '../../src/domain/rules';

describe('领域纯规则单元测试', () => {
  it('密码哈希加盐且校验准确', () => {
    const hash = hashPassword('campus2026');
    expect(hash).not.toBe('campus2026');
    expect(verifyPassword('campus2026', hash)).toBe(true);
    expect(verifyPassword('wrongpass', hash)).toBe(false);
    expect(verifyPassword('campus2026', 'bad-format')).toBe(false);
  });

  it('Token 签名与篡改拦截', () => {
    const token = signToken({ sub: 7, studentId: '20260007', name: '测试同学', role: 'student' });
    const parsed = verifyToken(token);
    expect(parsed?.sub).toBe(7);
    expect(parsed?.role).toBe('student');
    expect(verifyToken(`${token}x`)).toBeNull();
    expect(verifyToken('invalid-token')).toBeNull();
  });

  it('剩余名额计算不出现负数', () => {
    expect(calcRemainingSeats(30, 12)).toBe(18);
    expect(calcRemainingSeats(10, 10)).toBe(0);
    expect(calcRemainingSeats(10, 12)).toBe(0);
  });

  it('场地时段重叠判定（含边界相接不重叠）', () => {
    expect(hasTimeOverlap('14:00', '16:00', '15:00', '17:00')).toBe(true);
    expect(hasTimeOverlap('14:00', '16:00', '14:00', '16:00')).toBe(true);
    expect(hasTimeOverlap('14:00', '16:00', '16:00', '18:00')).toBe(false);
    expect(hasTimeOverlap('09:00', '11:00', '14:00', '16:00')).toBe(false);
  });

  it('跨天完整日期时间重叠判定（含 T 分隔兼容）', () => {
    expect(hasDateTimeOverlap('2027-01-10 14:00', '2027-01-10 16:00', '2027-01-10T15:00', '2027-01-10T17:00')).toBe(true);
    expect(hasDateTimeOverlap('2027-01-10 14:00', '2027-01-10 16:00', '2027-01-10 16:00', '2027-01-10 18:00')).toBe(false);
    expect(hasDateTimeOverlap('2027-01-10 14:00', '2027-01-10 16:00', '2027-01-11 14:00', '2027-01-11 16:00')).toBe(false);
  });

  it('用户脱敏移除 passwordHash', () => {
    const safe = sanitizeUser({ id: 1, name: '张三', passwordHash: 'secret' });
    expect('passwordHash' in safe).toBe(false);
    expect(safe.name).toBe('张三');
  });

  it('演出筛选自动分级：推荐参加 / 可参加 / 不建议参加 / 观众免问卷', () => {
    expect(computeRecommendationLevel(false, 'general', [])).toBe('none');
    expect(computeRecommendationLevel(true, 'audience', [])).toBe('audience');
    expect(
      computeRecommendationLevel(true, 'performer', [
        { question: '是否有舞蹈基础？', matched: true },
        { question: '是否有演出经验？', matched: true },
      ]),
    ).toBe('recommended');
    expect(
      computeRecommendationLevel(true, 'performer', [
        { question: '是否有舞蹈基础？', matched: true },
        { question: '是否有演出经验？', matched: false },
      ]),
    ).toBe('acceptable');
    expect(
      computeRecommendationLevel(true, 'performer', [
        { question: '是否有舞蹈基础？', matched: false },
        { question: '是否有演出经验？', matched: false },
      ]),
    ).toBe('not_recommended');
  });
});
