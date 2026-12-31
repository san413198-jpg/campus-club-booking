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

describe('三方职责闭环、学生报名审核、社团发布审核与个人日程防冲突', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeEach(async () => {
    app = await createApp(':memory:', { seed: true });
  });

  afterEach(async () => {
    await app.close();
  });

  it('学生在大厅申请参加活动时，时间重叠会被 409 拦截，社团拒绝或本人取消后释放时段', async () => {
    const admin = await login(app, 'admin01', 'admin123');
    const leader = await login(app, 'leader01', '123456');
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
    const bookingAId = (bookA.json() as { booking: { id: number; approvalStatus: string } }).booking.id;
    expect((bookA.json() as { booking: { approvalStatus: string } }).booking.approvalStatus).toBe('pending');

    // 大厅接口标出 B 与已申请活动 A 时间冲突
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

    // 紧邻不重叠活动 C 正常提交
    const bookC = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: idC },
    });
    expect(bookC.statusCode).toBe(201);

    // 社团负责人拒绝学生对 A 的报名 -> 名额退回、时段释放，学生随后可申请 B
    const rejectA = await app.inject({
      method: 'POST',
      url: `/api/bookings/${bookingAId}/review`,
      headers: { authorization: `Bearer ${leader.token}` },
      payload: { decision: 'rejected', reviewNote: '本场需具备指弹基础，建议先报入门班' },
    });
    expect(rejectA.statusCode).toBe(200);
    expect((rejectA.json() as { booking: { approvalStatus: string } }).booking.approvalStatus).toBe('rejected');

    const bookBAfterReject = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: idB },
    });
    expect(bookBAfterReject.statusCode).toBe(201);
  });

  it('逻辑闭环：学生仅报名由社团负责人审核；社团负责人发布活动直接由学校管理员审批上架', async () => {
    const leader = await login(app, 'leader01', '123456');
    const student = await login(app, '20260001', '123456');
    const admin = await login(app, 'admin01', 'admin123');

    // 学生与管理员不能提交「发布活动申请」-> 403
    const stuPublishDenied = await app.inject({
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
    expect(stuPublishDenied.statusCode).toBe(403);

    const adminPublishDenied = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: {
        clubId: 1,
        title: '管理员越权发起活动',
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
    expect(adminPublishDenied.statusCode).toBe(403);

    // 与已批准场地（大学生活动中心 302 @ 2027-01-08 14:00-16:00）重叠的活动申请会被 409 拦截
    const venueConflictApp = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${leader.token}` },
      payload: {
        clubId: 1,
        title: '与已占用场地冲突的活动',
        description: '验证活动与场地合并校验',
        category: '文艺体育',
        location: '大学生活动中心 302',
        startTime: '2027-01-08 15:00',
        endTime: '2027-01-08 17:00',
        capacity: 30,
        requiredItems: '自备吉他',
        budgetAmount: 100,
        budgetDetail: '矿泉水补给',
      },
    });
    expect(venueConflictApp.statusCode).toBe(409);

    // 社团负责人发布活动（活动 + 场地 + 物品 + 资金一起申请）-> 直接进入待学校管理员审批（pending）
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
    const appId = (leaderApply.json() as { id: number; status: string }).id;
    expect((leaderApply.json() as { status: string }).status).toBe('pending');

    // 社团负责人不能自审自己的活动申请 -> 403
    const leaderSelfReview = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${appId}/review`,
      headers: { authorization: `Bearer ${leader.token}` },
      payload: { decision: 'approved', reviewNote: '尝试自批' },
    });
    expect(leaderSelfReview.statusCode).toBe(403);

    // 学校管理员审批通过 -> 正式上架大厅并同步锁定场地
    const adminApprove = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${appId}/review`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { decision: 'approved', reviewNote: '经费与物资合理，准予上架' },
    });
    expect(adminApprove.statusCode).toBe(200);
    const approvedData = adminApprove.json() as {
      activity: { id: number };
      venueRequest: { venueName: string; status: string };
    };
    const createdId = approvedData.activity.id;
    expect(approvedData.venueRequest.venueName).toBe('大学生活动中心 204 排练厅');
    expect(approvedData.venueRequest.status).toBe('approved');

    // 学生在活动大厅申请参加该活动 -> 状态为待社团负责人审核（pending）
    const stuJoin = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${student.token}` },
      payload: { activityId: createdId, note: '想学习作词' },
    });
    expect(stuJoin.statusCode).toBe(201);
    const bookingId = (stuJoin.json() as { booking: { id: number; approvalStatus: string } }).booking.id;
    expect((stuJoin.json() as { booking: { approvalStatus: string } }).booking.approvalStatus).toBe('pending');

    // 学校管理员与学生无权审核学生报名 -> 403
    const adminReviewBookingDenied = await app.inject({
      method: 'POST',
      url: `/api/bookings/${bookingId}/review`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { decision: 'approved', reviewNote: '越权' },
    });
    expect(adminReviewBookingDenied.statusCode).toBe(403);

    // 社团负责人审核通过学生报名 -> 变为 approved
    const leaderApproveBooking = await app.inject({
      method: 'POST',
      url: `/api/bookings/${bookingId}/review`,
      headers: { authorization: `Bearer ${leader.token}` },
      payload: { decision: 'approved', reviewNote: '欢迎参加，记得带笔记本' },
    });
    expect(leaderApproveBooking.statusCode).toBe(200);
    expect((leaderApproveBooking.json() as { booking: { approvalStatus: string } }).booking.approvalStatus).toBe(
      'approved',
    );

    // 社团负责人用简短简介（2字）、带秒数时间（HH:mm:ss）、0元经费不填明细也可正常提交
    const minimalLeaderApply = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${leader.token}` },
      payload: {
        clubId: 1,
        title: '桌游夜',
        description: '聚会',
        category: '文艺体育',
        location: '大学生活动中心 101',
        startTime: '2027-02-28 19:00:00',
        endTime: '2027-02-28 21:00:00',
        capacity: 20,
        requiredItems: '无需',
        budgetAmount: 0,
        budgetDetail: '',
      },
    });
    expect(minimalLeaderApply.statusCode).toBe(201);
    expect((minimalLeaderApply.json() as { startTime: string }).startTime).toBe('2027-02-28 19:00');
  });

  it('演出筛选问卷：观众免填问卷，演出人员按基础与经验自动分级（推荐参加/可参加/不建议参加）且无基础也可报名', async () => {
    const leader = await login(app, 'leader01', '123456');
    const admin = await login(app, 'admin01', 'admin123');
    const stuAudience = await login(app, '20260001', '123456');
    const stuRecommended = await login(app, '20260002', '123456');
    const stuAcceptable = await login(app, '20260013', '123456');
    const stuNotRec = await login(app, '20260014', '123456');

    const applyRes = await app.inject({
      method: 'POST',
      url: '/api/activity-applications',
      headers: { authorization: `Bearer ${leader.token}` },
      payload: {
        clubId: 1,
        title: '春季校园音乐舞蹈晚会',
        description: '招募上台演出人员与现场观众，演出需填写基础问卷，观众直接参加。',
        category: '文艺体育',
        location: '大学生活动中心大礼堂',
        startTime: '2027-03-05 19:00',
        endTime: '2027-03-05 21:30',
        capacity: 120,
        requiredItems: '演出人员自备服装与道具；观众免带物品',
        budgetAmount: 500,
        budgetDetail: '舞台灯光音响 500 元',
        enableRoleScreening: true,
        screeningQuestions: ['是否有舞蹈基础？', '是否有相关舞台演出经验？'],
      },
    });
    expect(applyRes.statusCode).toBe(201);
    const appId = (applyRes.json() as { id: number }).id;

    const approveRes = await app.inject({
      method: 'POST',
      url: `/api/activity-applications/${appId}/review`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { decision: 'approved', reviewNote: '准予举办' },
    });
    expect(approveRes.statusCode).toBe(200);
    const actId = (approveRes.json() as { activity: { id: number; enableRoleScreening: boolean } }).activity.id;
    expect((approveRes.json() as { activity: { enableRoleScreening: boolean } }).activity.enableRoleScreening).toBe(true);

    // 1. 观众/凑人数：无需填问卷，直接报名
    const bAud = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${stuAudience.token}` },
      payload: { activityId: actId, participantRole: 'audience', note: '当观众加油' },
    });
    expect(bAud.statusCode).toBe(201);
    expect((bAud.json() as { booking: { recommendationLevel: string } }).booking.recommendationLevel).toBe('audience');

    // 2. 上台演出（两项全符合）-> recommended
    const bRec = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${stuRecommended.token}` },
      payload: {
        activityId: actId,
        participantRole: 'performer',
        screeningAnswers: [
          { question: '是否有舞蹈基础？', matched: true },
          { question: '是否有相关舞台演出经验？', matched: true },
        ],
      },
    });
    expect(bRec.statusCode).toBe(201);
    expect((bRec.json() as { booking: { recommendationLevel: string } }).booking.recommendationLevel).toBe('recommended');

    // 3. 上台演出（仅一项符合）-> acceptable
    const bAcc = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${stuAcceptable.token}` },
      payload: {
        activityId: actId,
        participantRole: 'performer',
        screeningAnswers: [
          { question: '是否有舞蹈基础？', matched: true },
          { question: '是否有相关舞台演出经验？', matched: false },
        ],
      },
    });
    expect(bAcc.statusCode).toBe(201);
    expect((bAcc.json() as { booking: { recommendationLevel: string } }).booking.recommendationLevel).toBe('acceptable');

    // 4. 上台演出（无基础也无经验）-> 仍可报名成功，但分级为 not_recommended
    const bNotRec = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      headers: { authorization: `Bearer ${stuNotRec.token}` },
      payload: {
        activityId: actId,
        participantRole: 'performer',
        screeningAnswers: [
          { question: '是否有舞蹈基础？', matched: false },
          { question: '是否有相关舞台演出经验？', matched: false },
        ],
      },
    });
    expect(bNotRec.statusCode).toBe(201);
    expect((bNotRec.json() as { booking: { recommendationLevel: string } }).booking.recommendationLevel).toBe('not_recommended');

    // 5. 社团负责人端可看到全部 4 条报名及对应分级
    const mgrRes = await app.inject({
      method: 'GET',
      url: '/api/bookings/manage',
      headers: { authorization: `Bearer ${leader.token}` },
    });
    expect(mgrRes.statusCode).toBe(200);
    const managed = (mgrRes.json() as Array<{ activityId: number; recommendationLevel: string }>).filter(
      (b) => b.activityId === actId,
    );
    expect(managed.map((m) => m.recommendationLevel).sort()).toEqual([
      'acceptable',
      'audience',
      'not_recommended',
      'recommended',
    ]);
  });
});
