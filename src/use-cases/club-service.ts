import type { DataSource } from 'typeorm';
import { User } from '../entities/User';
import { Club } from '../entities/Club';
import { Activity } from '../entities/Activity';
import { Booking } from '../entities/Booking';
import { VenueRequest } from '../entities/VenueRequest';
import { ActivityApplication } from '../entities/ActivityApplication';
import { AppError } from '../domain/errors';
import {
  calcRemainingSeats,
  computeRecommendationLevel,
  hashPassword,
  hasDateTimeOverlap,
  hasTimeOverlap,
  normalizeDateTime,
  parseScreeningAnswers,
  parseScreeningQuestions,
  sanitizeUser,
  signToken,
  verifyPassword,
  type AuthPayload,
  type ParticipantRole,
  type ScreeningAnswer,
} from '../domain/rules';

export interface ActivityConflictInfo {
  bookingId: number;
  activityId: number;
  activityTitle: string;
  startTime: string;
  endTime: string;
}

export interface ActivityView {
  id: number;
  clubId: number;
  clubName: string;
  clubPresident: string;
  title: string;
  description: string;
  category: string;
  location: string;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
  remaining: number;
  coverImage: string;
  requiredItems: string;
  budgetAmount: number;
  budgetDetail: string;
  organizerName: string;
  enableRoleScreening: boolean;
  screeningQuestions: string[];
  status: string;
  myBookingId: number | null;
  myBookingStatus: string | null;
  myBookingApprovalStatus: string | null;
  conflictBooking: ActivityConflictInfo | null;
}

export async function listClubs(
  ds: DataSource,
  filter: { category?: string; q?: string },
): Promise<Club[]> {
  const qb = ds.getRepository(Club).createQueryBuilder('club').where('club.status = :st', { st: 'active' });
  if (filter.category && filter.category !== '全部') {
    qb.andWhere('club.category = :cat', { cat: filter.category });
  }
  if (filter.q && filter.q.trim().length > 0) {
    const kw = `%${filter.q.trim()}%`;
    qb.andWhere('(club.name LIKE :kw OR club.description LIKE :kw OR club.location LIKE :kw)', { kw });
  }
  return qb.orderBy('club.id', 'ASC').getMany();
}

export async function listActivities(
  ds: DataSource,
  filter: { category?: string; q?: string },
  currentUserId?: number,
): Promise<ActivityView[]> {
  const qb = ds
    .getRepository(Activity)
    .createQueryBuilder('act')
    .where('act.status = :st', { st: 'published' });

  if (filter.category && filter.category !== '全部') {
    qb.andWhere('act.category = :cat', { cat: filter.category });
  }
  if (filter.q && filter.q.trim().length > 0) {
    const kw = `%${filter.q.trim()}%`;
    qb.andWhere(
      '(act.title LIKE :kw OR act.description LIKE :kw OR act.location LIKE :kw OR act.requiredItems LIKE :kw)',
      { kw },
    );
  }

  const activities = await qb.orderBy('act.startTime', 'ASC').getMany();
  if (activities.length === 0) return [];

  const clubs = await ds.getRepository(Club).find();
  const clubMap = new Map(clubs.map((c) => [c.id, c]));

  let myBookings = new Map<number, Booking>();
  let activeBookedActivities: Array<{ bookingId: number; activity: Activity }> = [];
  if (currentUserId) {
    const rows = await ds.getRepository(Booking).find({ where: { userId: currentUserId } });
    myBookings = new Map(rows.map((b) => [b.activityId, b]));
    const activeRows = rows.filter((b) => b.status === 'confirmed' && b.approvalStatus !== 'rejected');
    if (activeRows.length > 0) {
      const allActs = await ds.getRepository(Activity).find();
      const allActMap = new Map(allActs.map((a) => [a.id, a]));
      activeBookedActivities = activeRows
        .map((b) => {
          const act = allActMap.get(b.activityId);
          return act ? { bookingId: b.id, activity: act } : null;
        })
        .filter((x): x is { bookingId: number; activity: Activity } => x !== null);
    }
  }

  return activities.map((act) => {
    const club = clubMap.get(act.clubId);
    const booking = myBookings.get(act.id);
    const hasActiveBooking = Boolean(booking && booking.status === 'confirmed' && booking.approvalStatus !== 'rejected');

    let conflictBooking: ActivityConflictInfo | null = null;
    if (!hasActiveBooking) {
      const hit = activeBookedActivities.find(
        (item) =>
          item.activity.id !== act.id &&
          hasDateTimeOverlap(act.startTime, act.endTime, item.activity.startTime, item.activity.endTime),
      );
      if (hit) {
        conflictBooking = {
          bookingId: hit.bookingId,
          activityId: hit.activity.id,
          activityTitle: hit.activity.title,
          startTime: hit.activity.startTime,
          endTime: hit.activity.endTime,
        };
      }
    }

    return {
      id: act.id,
      clubId: act.clubId,
      clubName: club?.name ?? '校园社团',
      clubPresident: club?.presidentName ?? '社团负责人',
      title: act.title,
      description: act.description,
      category: act.category,
      location: act.location,
      startTime: act.startTime,
      endTime: act.endTime,
      capacity: act.capacity,
      bookedCount: act.bookedCount,
      remaining: calcRemainingSeats(act.capacity, act.bookedCount),
      coverImage: act.coverImage,
      requiredItems: act.requiredItems || '',
      budgetAmount: act.budgetAmount ?? 0,
      budgetDetail: act.budgetDetail || '',
      organizerName: act.organizerName || club?.presidentName || '社团负责人',
      enableRoleScreening: Boolean(act.enableRoleScreening),
      screeningQuestions: parseScreeningQuestions(act.screeningQuestionsJson),
      status: act.status,
      myBookingId: booking?.id ?? null,
      myBookingStatus: booking?.status ?? null,
      myBookingApprovalStatus: booking?.approvalStatus ?? null,
      conflictBooking,
    };
  });
}

export async function registerUser(
  ds: DataSource,
  input: { studentId: string; name: string; password: string; department: string },
) {
  const userRepo = ds.getRepository(User);
  const exists = await userRepo.findOne({ where: { studentId: input.studentId } });
  if (exists) {
    throw new AppError(409, 'duplicate_student_id', '该学号已注册，请直接登录');
  }

  const user = await userRepo.save(
    userRepo.create({
      studentId: input.studentId,
      name: input.name,
      passwordHash: hashPassword(input.password),
      role: 'student',
      department: input.department,
    }),
  );

  const token = signToken({
    sub: user.id,
    studentId: user.studentId,
    name: user.name,
    role: user.role,
  });

  return { token, user: sanitizeUser(user) };
}

export async function loginUser(
  ds: DataSource,
  input: { studentId: string; password: string },
) {
  const user = await ds.getRepository(User).findOne({ where: { studentId: input.studentId } });
  if (!user || !verifyPassword(input.password, user.passwordHash)) {
    throw new AppError(401, 'invalid_credentials', '学号或密码错误');
  }

  const token = signToken({
    sub: user.id,
    studentId: user.studentId,
    name: user.name,
    role: user.role,
  });

  return { token, user: sanitizeUser(user) };
}

export async function getUserProfile(ds: DataSource, userId: number) {
  const user = await ds.getRepository(User).findOne({ where: { id: userId } });
  if (!user) throw new AppError(404, 'user_not_found', '用户不存在');
  return sanitizeUser(user);
}

export async function bookActivity(
  ds: DataSource,
  user: AuthPayload,
  input: {
    activityId: number;
    note: string;
    participantRole?: ParticipantRole;
    screeningAnswers?: ScreeningAnswer[];
  },
) {
  if (user.role !== 'student') {
    throw new AppError(403, 'forbidden', '仅学生账号可申请参加活动，社团负责人与学校管理员不可报名');
  }

  return ds.transaction(async (manager) => {
    const actRepo = manager.getRepository(Activity);
    const bookingRepo = manager.getRepository(Booking);

    const activity = await actRepo.findOne({ where: { id: input.activityId } });
    if (!activity || activity.status !== 'published') {
      throw new AppError(404, 'activity_not_found', '活动不存在或已下架');
    }

    const existing = await bookingRepo.findOne({
      where: { activityId: input.activityId, userId: user.sub },
    });

    if (existing && existing.status === 'confirmed' && existing.approvalStatus !== 'rejected') {
      throw new AppError(409, 'duplicate_booking', '你已申请参加该活动，请勿重复提交');
    }

    // 个人日程时间冲突校验：不能同时报名时间重叠的两场有效活动
    const activeBookings = await bookingRepo.find({
      where: { userId: user.sub, status: 'confirmed' },
    });
    for (const booked of activeBookings) {
      if (booked.activityId === activity.id) continue;
      if (booked.approvalStatus === 'rejected') continue;
      const otherAct = await actRepo.findOne({ where: { id: booked.activityId } });
      if (
        otherAct &&
        otherAct.status === 'published' &&
        hasDateTimeOverlap(activity.startTime, activity.endTime, otherAct.startTime, otherAct.endTime)
      ) {
        throw new AppError(
          409,
          'booking_time_conflict',
          `时间冲突：你已申请或参加同时段活动「${otherAct.title}」（${otherAct.startTime} - ${otherAct.endTime.slice(-5)}）`,
        );
      }
    }

    const enableScreening = Boolean(activity.enableRoleScreening);
    const questions = parseScreeningQuestions(activity.screeningQuestionsJson);
    let participantRole: ParticipantRole = 'general';
    let normalizedAnswers: ScreeningAnswer[] = [];

    if (enableScreening) {
      participantRole =
        input.participantRole === 'performer' || (input.screeningAnswers && input.screeningAnswers.length > 0)
          ? 'performer'
          : 'audience';
      if (participantRole === 'performer') {
        const answerMap = new Map(
          (input.screeningAnswers || []).map((a) => [a.question.trim(), Boolean(a.matched)]),
        );
        normalizedAnswers =
          questions.length > 0
            ? questions.map((q) => ({ question: q, matched: answerMap.get(q) ?? false }))
            : (input.screeningAnswers || []).map((a) => ({
                question: a.question.trim(),
                matched: Boolean(a.matched),
              }));

        if (normalizedAnswers.length > 0 && normalizedAnswers.every((a) => !a.matched)) {
          throw new AppError(
            400,
            'screening_not_met',
            '您当前不符合社团发布的任何筛选条件，暂不可报名上台演出（可改选「当观众 / 凑人数」参加）',
          );
        }
      }
    }

    const updateRes = await manager
      .createQueryBuilder()
      .update(Activity)
      .set({ bookedCount: () => '"bookedCount" + 1' })
      .where('id = :id AND status = :status AND "bookedCount" < capacity', {
        id: input.activityId,
        status: 'published',
      })
      .execute();

    if (!updateRes.affected || updateRes.affected === 0) {
      throw new AppError(409, 'activity_full', '活动名额已满，请选择其他场次');
    }

    const recommendationLevel = computeRecommendationLevel(enableScreening, participantRole, normalizedAnswers);
    const screeningAnswersJson = JSON.stringify(normalizedAnswers);

    let saved: Booking;
    if (existing) {
      existing.status = 'confirmed';
      existing.approvalStatus = 'pending';
      existing.reviewerId = null;
      existing.reviewNote = '';
      existing.note = input.note;
      existing.participantRole = participantRole;
      existing.screeningAnswersJson = screeningAnswersJson;
      existing.recommendationLevel = recommendationLevel;
      saved = await bookingRepo.save(existing);
    } else {
      saved = await bookingRepo.save(
        bookingRepo.create({
          activityId: activity.id,
          userId: user.sub,
          clubId: activity.clubId,
          status: 'confirmed',
          approvalStatus: 'pending',
          reviewerId: null,
          reviewNote: '',
          note: input.note,
          participantRole,
          screeningAnswersJson,
          recommendationLevel,
        }),
      );
    }

    const refreshed = await actRepo.findOneOrFail({ where: { id: activity.id } });
    return {
      booking: saved,
      activity: {
        id: refreshed.id,
        bookedCount: refreshed.bookedCount,
        capacity: refreshed.capacity,
        remaining: calcRemainingSeats(refreshed.capacity, refreshed.bookedCount),
      },
    };
  });
}

export async function listMyBookings(ds: DataSource, userId: number) {
  const bookings = await ds
    .getRepository(Booking)
    .find({ where: { userId }, order: { updatedAt: 'DESC' } });
  if (bookings.length === 0) return [];

  const activities = await ds.getRepository(Activity).find();
  const clubs = await ds.getRepository(Club).find();
  const users = await ds.getRepository(User).find();
  const actMap = new Map(activities.map((a) => [a.id, a]));
  const clubMap = new Map(clubs.map((c) => [c.id, c]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  return bookings.map((b) => {
    const act = actMap.get(b.activityId);
    const club = clubMap.get(b.clubId);
    return {
      id: b.id,
      activityId: b.activityId,
      clubId: b.clubId,
      status: b.status,
      approvalStatus: b.approvalStatus ?? 'pending',
      reviewNote: b.reviewNote ?? '',
      reviewerName: b.reviewerId ? userMap.get(b.reviewerId)?.name ?? '社团负责人' : null,
      note: b.note,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
      activityTitle: act?.title ?? '已删除活动',
      activityLocation: act?.location ?? '',
      activityStartTime: act?.startTime ?? '',
      activityEndTime: act?.endTime ?? '',
      activityCover: act?.coverImage ?? '/images/hero-campus.jpg',
      requiredItems: act?.requiredItems ?? '',
      budgetAmount: act?.budgetAmount ?? 0,
      organizerName: act?.organizerName ?? club?.presidentName ?? '社团负责人',
      clubName: club?.name ?? '校园社团',
      remaining: act ? calcRemainingSeats(act.capacity, act.bookedCount) : 0,
      participantRole: b.participantRole || 'general',
      screeningAnswers: parseScreeningAnswers(b.screeningAnswersJson),
      recommendationLevel: b.recommendationLevel || 'none',
    };
  });
}

export async function listClubBookingsForReview(ds: DataSource, user: AuthPayload) {
  if (user.role !== 'club_leader') {
    throw new AppError(403, 'forbidden', '仅社团负责人可查看并审核学生报名申请');
  }

  const bookings = await ds
    .getRepository(Booking)
    .find({ where: { status: 'confirmed' }, order: { updatedAt: 'DESC', id: 'DESC' } });
  if (bookings.length === 0) return [];

  const [activities, clubs, users] = await Promise.all([
    ds.getRepository(Activity).find(),
    ds.getRepository(Club).find(),
    ds.getRepository(User).find(),
  ]);
  const actMap = new Map(activities.map((a) => [a.id, a]));
  const clubMap = new Map(clubs.map((c) => [c.id, c]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  return bookings.map((b) => {
    const act = actMap.get(b.activityId);
    const club = clubMap.get(b.clubId);
    const stu = userMap.get(b.userId);
    return {
      id: b.id,
      activityId: b.activityId,
      clubId: b.clubId,
      clubName: club?.name ?? '校园社团',
      activityTitle: act?.title ?? '活动',
      activityStartTime: act?.startTime ?? '',
      activityEndTime: act?.endTime ?? '',
      activityLocation: act?.location ?? '',
      enableRoleScreening: Boolean(act?.enableRoleScreening),
      studentName: stu?.name ?? '同学',
      studentId: stu?.studentId ?? '',
      department: stu?.department ?? '',
      note: b.note,
      participantRole: b.participantRole || 'general',
      screeningAnswers: parseScreeningAnswers(b.screeningAnswersJson),
      recommendationLevel: b.recommendationLevel || 'none',
      approvalStatus: b.approvalStatus ?? 'pending',
      reviewNote: b.reviewNote ?? '',
      reviewerName: b.reviewerId ? userMap.get(b.reviewerId)?.name ?? '社团负责人' : null,
      createdAt: b.createdAt,
    };
  });
}

export async function reviewBooking(
  ds: DataSource,
  user: AuthPayload,
  bookingId: number,
  input: { decision: 'approved' | 'rejected'; reviewNote: string },
) {
  if (user.role !== 'club_leader') {
    throw new AppError(403, 'forbidden', '仅社团负责人可审核学生的活动报名申请');
  }

  return ds.transaction(async (manager) => {
    const bookingRepo = manager.getRepository(Booking);
    const booking = await bookingRepo.findOne({ where: { id: bookingId } });
    if (!booking) {
      throw new AppError(404, 'booking_not_found', '报名记录不存在');
    }
    if (booking.status !== 'confirmed') {
      throw new AppError(409, 'booking_cancelled', '该学生已取消报名，无需审核');
    }
    if (booking.approvalStatus !== 'pending') {
      throw new AppError(409, 'already_reviewed', '该学生报名已审核，请勿重复操作');
    }

    booking.approvalStatus = input.decision;
    booking.reviewerId = user.sub;
    booking.reviewNote =
      input.reviewNote ||
      (input.decision === 'approved' ? '社团负责人已确认名额，请按时携所需物品参加' : '名额或条件不符，已退回申请');

    if (input.decision === 'rejected') {
      await manager
        .createQueryBuilder()
        .update(Activity)
        .set({ bookedCount: () => 'CASE WHEN "bookedCount" > 0 THEN "bookedCount" - 1 ELSE 0 END' })
        .where('id = :id', { id: booking.activityId })
        .execute();
    }

    const saved = await bookingRepo.save(booking);
    return { booking: saved };
  });
}

export async function cancelBooking(ds: DataSource, user: AuthPayload, bookingId: number) {
  return ds.transaction(async (manager) => {
    const bookingRepo = manager.getRepository(Booking);
    const booking = await bookingRepo.findOne({ where: { id: bookingId } });
    if (!booking) {
      throw new AppError(404, 'booking_not_found', '预约记录不存在');
    }
    if (booking.userId !== user.sub && user.role !== 'admin') {
      throw new AppError(403, 'forbidden', '无权取消他人的预约记录');
    }
    if (booking.status !== 'confirmed') {
      throw new AppError(409, 'already_cancelled', '该预约已取消');
    }

    const wasRejected = booking.approvalStatus === 'rejected';
    const cancelRes = await manager
      .createQueryBuilder()
      .update(Booking)
      .set({ status: 'cancelled' })
      .where('id = :id AND status = :status', { id: bookingId, status: 'confirmed' })
      .execute();

    if (!cancelRes.affected || cancelRes.affected === 0) {
      throw new AppError(409, 'already_cancelled', '该预约已取消');
    }

    if (!wasRejected) {
      await manager
        .createQueryBuilder()
        .update(Activity)
        .set({ bookedCount: () => 'CASE WHEN "bookedCount" > 0 THEN "bookedCount" - 1 ELSE 0 END' })
        .where('id = :id', { id: booking.activityId })
        .execute();
    }

    const updatedBooking = await bookingRepo.findOneOrFail({ where: { id: bookingId } });
    const updatedActivity = await manager.getRepository(Activity).findOne({
      where: { id: booking.activityId },
    });

    return {
      booking: updatedBooking,
      activity: updatedActivity
        ? {
            id: updatedActivity.id,
            bookedCount: updatedActivity.bookedCount,
            capacity: updatedActivity.capacity,
            remaining: calcRemainingSeats(updatedActivity.capacity, updatedActivity.bookedCount),
          }
        : null,
    };
  });
}

export async function createActivity(
  ds: DataSource,
  user: AuthPayload,
  input: {
    clubId: number;
    title: string;
    description: string;
    category: string;
    location: string;
    startTime: string;
    endTime: string;
    capacity: number;
    coverImage: string;
    requiredItems?: string;
    budgetAmount?: number;
    budgetDetail?: string;
    organizerName?: string;
  },
) {
  if (user.role !== 'admin') {
    throw new AppError(403, 'forbidden', '仅学校管理员可直接发布活动，社团负责人请提交活动申请等待学校审批');
  }

  const club = await ds.getRepository(Club).findOne({ where: { id: input.clubId } });
  if (!club) {
    throw new AppError(404, 'club_not_found', '所选社团不存在');
  }

  const actRepo = ds.getRepository(Activity);
  const created = await actRepo.save(
    actRepo.create({
      clubId: input.clubId,
      title: input.title,
      description: input.description,
      category: input.category,
      location: input.location,
      startTime: normalizeDateTime(input.startTime),
      endTime: normalizeDateTime(input.endTime),
      capacity: input.capacity,
      bookedCount: 0,
      coverImage: input.coverImage || club.coverImage,
      requiredItems: input.requiredItems ?? '',
      budgetAmount: input.budgetAmount ?? 0,
      budgetDetail: input.budgetDetail ?? '',
      organizerName: input.organizerName || user.name || club.presidentName,
      status: 'published',
    }),
  );

  return {
    ...created,
    clubName: club.name,
    remaining: calcRemainingSeats(created.capacity, created.bookedCount),
  };
}

export async function listActivityApplications(ds: DataSource) {
  const rows = await ds
    .getRepository(ActivityApplication)
    .find({ order: { createdAt: 'DESC', id: 'DESC' } });
  const clubs = await ds.getRepository(Club).find();
  const users = await ds.getRepository(User).find();
  const clubMap = new Map(clubs.map((c) => [c.id, c]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  return rows.map((r) => ({
    ...r,
    clubName: clubMap.get(r.clubId)?.name ?? '校园社团',
    applicantName: userMap.get(r.applicantId)?.name ?? '社团负责人',
    applicantStudentId: userMap.get(r.applicantId)?.studentId ?? '',
    reviewerName: r.reviewerId ? userMap.get(r.reviewerId)?.name ?? '学校管理员' : null,
  }));
}

export async function createActivityApplication(
  ds: DataSource,
  user: AuthPayload,
  input: {
    clubId: number;
    title: string;
    description: string;
    category: string;
    location: string;
    startTime: string;
    endTime: string;
    capacity: number;
    coverImage: string;
    requiredItems: string;
    budgetAmount: number;
    budgetDetail: string;
    enableRoleScreening?: boolean;
    screeningQuestions?: string[];
  },
) {
  if (user.role !== 'club_leader') {
    throw new AppError(403, 'forbidden', '仅社团负责人可提交活动发布申请（学生请在活动大厅选择活动报名）');
  }

  const club = await ds.getRepository(Club).findOne({ where: { id: input.clubId } });
  if (!club) {
    throw new AppError(404, 'club_not_found', '所选社团不存在');
  }

  const startTime = normalizeDateTime(input.startTime);
  const endTime = normalizeDateTime(input.endTime);
  const bookingDate = startTime.slice(0, 10);
  const startHHMM = startTime.slice(11, 16);
  const endHHMM = endTime.slice(11, 16);

  const sameLocationActs = await ds.getRepository(Activity).find({
    where: { location: input.location, status: 'published' },
  });
  const conflictAct = sameLocationActs.find((a) =>
    hasDateTimeOverlap(startTime, endTime, a.startTime, a.endTime),
  );
  if (conflictAct) {
    throw new AppError(
      409,
      'activity_location_conflict',
      `该场地在 ${conflictAct.startTime} - ${conflictAct.endTime.slice(-5)} 已有已上架活动「${conflictAct.title}」`,
    );
  }

  const approvedVenues = await ds.getRepository(VenueRequest).find({
    where: { venueName: input.location, bookingDate, status: 'approved' },
  });
  const conflictVenue = approvedVenues.find((v) =>
    hasTimeOverlap(startHHMM, endHHMM, v.startTime, v.endTime),
  );
  if (conflictVenue) {
    throw new AppError(
      409,
      'venue_time_conflict',
      `该场地在 ${bookingDate} ${conflictVenue.startTime}-${conflictVenue.endTime} 已被批准占用（${conflictVenue.purpose}）`,
    );
  }

  const enableRoleScreening = Boolean(input.enableRoleScreening);
  const screeningQuestions = enableRoleScreening
    ? (input.screeningQuestions ?? []).map((q) => q.trim()).filter(Boolean)
    : [];

  const repo = ds.getRepository(ActivityApplication);
  const saved = await repo.save(
    repo.create({
      clubId: input.clubId,
      applicantId: user.sub,
      applicantRole: user.role,
      title: input.title,
      description: input.description,
      category: input.category,
      location: input.location,
      startTime,
      endTime,
      capacity: input.capacity,
      coverImage: input.coverImage || club.coverImage,
      requiredItems: input.requiredItems,
      budgetAmount: input.budgetAmount,
      budgetDetail: input.budgetDetail,
      enableRoleScreening,
      screeningQuestionsJson: JSON.stringify(screeningQuestions),
      status: 'pending',
      reviewerId: null,
      reviewNote: '',
      publishedActivityId: null,
    }),
  );

  return {
    ...saved,
    enableRoleScreening: Boolean(saved.enableRoleScreening),
    screeningQuestions,
    clubName: club.name,
    applicantName: user.name,
  };
}

export async function reviewActivityApplication(
  ds: DataSource,
  user: AuthPayload,
  applicationId: number,
  input: { decision: 'approved' | 'rejected'; reviewNote: string },
) {
  if (user.role !== 'admin') {
    throw new AppError(403, 'forbidden', '仅学校管理员可审批社团提交的活动申请');
  }

  return ds.transaction(async (manager) => {
    const appRepo = manager.getRepository(ActivityApplication);
    const actRepo = manager.getRepository(Activity);
    const venueRepo = manager.getRepository(VenueRequest);
    const clubRepo = manager.getRepository(Club);
    const userRepo = manager.getRepository(User);

    const application = await appRepo.findOne({ where: { id: applicationId } });
    if (!application) {
      throw new AppError(404, 'application_not_found', '活动申请不存在');
    }
    if (application.status !== 'pending') {
      throw new AppError(409, 'already_reviewed', '该活动申请已完成审批，请勿重复操作');
    }

    let createdActivity: Activity | null = null;
    let createdVenue: VenueRequest | null = null;

    if (input.decision === 'approved') {
      const bookingDate = application.startTime.slice(0, 10);
      const startHHMM = application.startTime.slice(11, 16);
      const endHHMM = application.endTime.slice(11, 16);

      const sameLocationActs = await actRepo.find({
        where: { location: application.location, status: 'published' },
      });
      const conflictAct = sameLocationActs.find((a) =>
        hasDateTimeOverlap(application.startTime, application.endTime, a.startTime, a.endTime),
      );
      if (conflictAct) {
        throw new AppError(
          409,
          'activity_location_conflict',
          `批准失败：该场地与已发布活动「${conflictAct.title}」（${conflictAct.startTime}）时间冲突`,
        );
      }

      const approvedVenues = await venueRepo.find({
        where: { venueName: application.location, bookingDate, status: 'approved' },
      });
      const conflictVenue = approvedVenues.find((v) =>
        hasTimeOverlap(startHHMM, endHHMM, v.startTime, v.endTime),
      );
      if (conflictVenue) {
        throw new AppError(
          409,
          'venue_time_conflict',
          `批准失败：该场地在 ${bookingDate} ${conflictVenue.startTime}-${conflictVenue.endTime} 已被占用`,
        );
      }

      const club = await clubRepo.findOne({ where: { id: application.clubId } });
      const applicant = await userRepo.findOne({ where: { id: application.applicantId } });

      createdActivity = await actRepo.save(
        actRepo.create({
          clubId: application.clubId,
          title: application.title,
          description: application.description,
          category: application.category,
          location: application.location,
          startTime: application.startTime,
          endTime: application.endTime,
          capacity: application.capacity,
          bookedCount: 0,
          coverImage: application.coverImage || club?.coverImage || '/images/hero-campus.jpg',
          requiredItems: application.requiredItems,
          budgetAmount: application.budgetAmount,
          budgetDetail: application.budgetDetail,
          organizerName: applicant?.name || club?.presidentName || '社团负责人',
          enableRoleScreening: Boolean(application.enableRoleScreening),
          screeningQuestionsJson: application.screeningQuestionsJson || '[]',
          status: 'published',
        }),
      );

      // 同步锁定时段场地，避免活动与场地重复冲突
      createdVenue = await venueRepo.save(
        venueRepo.create({
          clubId: application.clubId,
          applicantId: application.applicantId,
          venueName: application.location,
          purpose: `活动场地：${application.title}`,
          bookingDate,
          startTime: startHHMM,
          endTime: endHHMM,
          expectedCount: application.capacity,
          status: 'approved',
          reviewerId: user.sub,
          reviewNote: '随活动方案审批同步核准场地',
        }),
      );

      application.publishedActivityId = createdActivity.id;
    }

    application.status = input.decision;
    application.reviewerId = user.sub;
    application.reviewNote =
      input.reviewNote ||
      (input.decision === 'approved' ? '学校管理员审批通过，场地已锁定并上架活动大厅' : '活动方案、场地或预算需调整');

    const savedApp = await appRepo.save(application);
    return {
      application: savedApp,
      activity: createdActivity,
      venueRequest: createdVenue,
    };
  });
}

export async function listVenueRequests(ds: DataSource) {
  const rows = await ds
    .getRepository(VenueRequest)
    .find({ order: { createdAt: 'DESC', id: 'DESC' } });
  const clubs = await ds.getRepository(Club).find();
  const users = await ds.getRepository(User).find();
  const clubMap = new Map(clubs.map((c) => [c.id, c]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  return rows.map((r) => ({
    ...r,
    clubName: clubMap.get(r.clubId)?.name ?? '校园社团',
    applicantName: userMap.get(r.applicantId)?.name ?? '社团负责人',
    reviewerName: r.reviewerId ? userMap.get(r.reviewerId)?.name ?? '管理员' : null,
  }));
}

export async function createVenueRequest(
  ds: DataSource,
  user: AuthPayload,
  input: {
    clubId: number;
    venueName: string;
    purpose: string;
    bookingDate: string;
    startTime: string;
    endTime: string;
    expectedCount: number;
  },
) {
  const club = await ds.getRepository(Club).findOne({ where: { id: input.clubId } });
  if (!club) throw new AppError(404, 'club_not_found', '所选社团不存在');

  const repo = ds.getRepository(VenueRequest);
  const approvedSameDay = await repo.find({
    where: {
      venueName: input.venueName,
      bookingDate: input.bookingDate,
      status: 'approved',
    },
  });

  const conflict = approvedSameDay.find((r) =>
    hasTimeOverlap(input.startTime, input.endTime, r.startTime, r.endTime),
  );
  if (conflict) {
    throw new AppError(
      409,
      'venue_time_conflict',
      `该场地在 ${input.bookingDate} ${conflict.startTime}-${conflict.endTime} 已被批准借用`,
    );
  }

  return repo.save(
    repo.create({
      clubId: input.clubId,
      applicantId: user.sub,
      venueName: input.venueName,
      purpose: input.purpose,
      bookingDate: input.bookingDate,
      startTime: input.startTime,
      endTime: input.endTime,
      expectedCount: input.expectedCount,
      status: 'pending',
      reviewerId: null,
      reviewNote: '',
    }),
  );
}

export async function reviewVenueRequest(
  ds: DataSource,
  user: AuthPayload,
  requestId: number,
  input: { decision: 'approved' | 'rejected'; reviewNote: string },
) {
  if (user.role !== 'admin') {
    throw new AppError(403, 'forbidden', '仅学校管理员可审批场地申请');
  }

  return ds.transaction(async (manager) => {
    const repo = manager.getRepository(VenueRequest);
    const req = await repo.findOne({ where: { id: requestId } });
    if (!req) throw new AppError(404, 'venue_request_not_found', '场地申请不存在');

    if (input.decision === 'approved') {
      const approvedSameDay = await repo.find({
        where: {
          venueName: req.venueName,
          bookingDate: req.bookingDate,
          status: 'approved',
        },
      });
      const conflict = approvedSameDay.find(
        (r) =>
          r.id !== req.id &&
          hasTimeOverlap(req.startTime, req.endTime, r.startTime, r.endTime),
      );
      if (conflict) {
        throw new AppError(
          409,
          'venue_time_conflict',
          `批准失败：与已批准时段 ${conflict.startTime}-${conflict.endTime} 冲突`,
        );
      }
    }

    req.status = input.decision;
    req.reviewerId = user.sub;
    req.reviewNote = input.reviewNote || (input.decision === 'approved' ? '审批通过' : '暂不符合借用要求');
    return repo.save(req);
  });
}

export async function getOverviewStats(ds: DataSource) {
  const [clubCount, activityCount, bookingCount, pendingVenueCount, pendingActivityCount, pendingBookingCount] =
    await Promise.all([
      ds.getRepository(Club).count({ where: { status: 'active' } }),
      ds.getRepository(Activity).count({ where: { status: 'published' } }),
      ds.getRepository(Booking).count({ where: { status: 'confirmed' } }),
      ds.getRepository(VenueRequest).count({ where: { status: 'pending' } }),
      ds.getRepository(ActivityApplication).count({ where: { status: 'pending' } }),
      ds.getRepository(Booking).count({ where: { status: 'confirmed', approvalStatus: 'pending' } }),
    ]);
  return {
    clubCount,
    activityCount,
    bookingCount,
    pendingVenueCount,
    pendingActivityCount,
    pendingBookingCount,
  };
}
