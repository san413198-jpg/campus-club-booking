import type { DataSource } from 'typeorm';
import { User } from '../entities/User';
import { Club } from '../entities/Club';
import { Activity } from '../entities/Activity';
import { Booking } from '../entities/Booking';
import { VenueRequest } from '../entities/VenueRequest';
import { AppError } from '../domain/errors';
import {
  calcRemainingSeats,
  hashPassword,
  hasTimeOverlap,
  sanitizeUser,
  signToken,
  verifyPassword,
  type AuthPayload,
} from '../domain/rules';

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
  status: string;
  myBookingId: number | null;
  myBookingStatus: string | null;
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
    qb.andWhere('(act.title LIKE :kw OR act.description LIKE :kw OR act.location LIKE :kw)', { kw });
  }

  const activities = await qb.orderBy('act.startTime', 'ASC').getMany();
  if (activities.length === 0) return [];

  const clubs = await ds.getRepository(Club).find();
  const clubMap = new Map(clubs.map((c) => [c.id, c]));

  let myBookings = new Map<number, Booking>();
  if (currentUserId) {
    const rows = await ds.getRepository(Booking).find({ where: { userId: currentUserId } });
    myBookings = new Map(rows.map((b) => [b.activityId, b]));
  }

  return activities.map((act) => {
    const club = clubMap.get(act.clubId);
    const booking = myBookings.get(act.id);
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
      status: act.status,
      myBookingId: booking?.id ?? null,
      myBookingStatus: booking?.status ?? null,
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
  input: { activityId: number; note: string },
) {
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

    if (existing && existing.status === 'confirmed') {
      throw new AppError(409, 'duplicate_booking', '你已预约过该活动，请勿重复提交');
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

    let saved: Booking;
    if (existing) {
      existing.status = 'confirmed';
      existing.note = input.note;
      saved = await bookingRepo.save(existing);
    } else {
      saved = await bookingRepo.save(
        bookingRepo.create({
          activityId: activity.id,
          userId: user.sub,
          clubId: activity.clubId,
          status: 'confirmed',
          note: input.note,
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
  const actMap = new Map(activities.map((a) => [a.id, a]));
  const clubMap = new Map(clubs.map((c) => [c.id, c]));

  return bookings.map((b) => {
    const act = actMap.get(b.activityId);
    const club = clubMap.get(b.clubId);
    return {
      id: b.id,
      activityId: b.activityId,
      clubId: b.clubId,
      status: b.status,
      note: b.note,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
      activityTitle: act?.title ?? '已删除活动',
      activityLocation: act?.location ?? '',
      activityStartTime: act?.startTime ?? '',
      activityEndTime: act?.endTime ?? '',
      activityCover: act?.coverImage ?? '/images/hero-campus.jpg',
      clubName: club?.name ?? '校园社团',
      remaining: act ? calcRemainingSeats(act.capacity, act.bookedCount) : 0,
    };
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

    const cancelRes = await manager
      .createQueryBuilder()
      .update(Booking)
      .set({ status: 'cancelled' })
      .where('id = :id AND status = :status', { id: bookingId, status: 'confirmed' })
      .execute();

    if (!cancelRes.affected || cancelRes.affected === 0) {
      throw new AppError(409, 'already_cancelled', '该预约已取消');
    }

    await manager
      .createQueryBuilder()
      .update(Activity)
      .set({ bookedCount: () => 'CASE WHEN "bookedCount" > 0 THEN "bookedCount" - 1 ELSE 0 END' })
      .where('id = :id', { id: booking.activityId })
      .execute();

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
  },
) {
  if (user.role !== 'admin') {
    throw new AppError(403, 'forbidden', '仅社团管理员可发布新活动');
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
      startTime: input.startTime,
      endTime: input.endTime,
      capacity: input.capacity,
      bookedCount: 0,
      coverImage: input.coverImage || club.coverImage,
      status: 'published',
    }),
  );

  return {
    ...created,
    clubName: club.name,
    remaining: calcRemainingSeats(created.capacity, created.bookedCount),
  };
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
    applicantName: userMap.get(r.applicantId)?.name ?? '学生',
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
    throw new AppError(403, 'forbidden', '仅社团管理员可审批场地申请');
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
  const [clubCount, activityCount, bookingCount, pendingVenueCount] = await Promise.all([
    ds.getRepository(Club).count({ where: { status: 'active' } }),
    ds.getRepository(Activity).count({ where: { status: 'published' } }),
    ds.getRepository(Booking).count({ where: { status: 'confirmed' } }),
    ds.getRepository(VenueRequest).count({ where: { status: 'pending' } }),
  ]);
  return { clubCount, activityCount, bookingCount, pendingVenueCount };
}
