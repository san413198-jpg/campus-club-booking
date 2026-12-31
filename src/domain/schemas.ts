import { z } from 'zod';
import { normalizeDateTime } from './rules';

export const registerSchema = z.object({
  studentId: z.string().trim().min(4, '学号至少 4 位').max(32),
  name: z.string().trim().min(1, '请输入姓名').max(64),
  password: z.string().min(6, '密码至少 6 位').max(64),
  department: z.string().trim().min(1).max(64).optional().default('计算机学院'),
});

export const loginSchema = z.object({
  studentId: z.string().trim().min(1, '请输入学号').max(32),
  password: z.string().min(1, '请输入密码').max(64),
});

export const screeningAnswerSchema = z.object({
  question: z.string().trim().min(1).max(160),
  matched: z.boolean(),
});

export const createBookingSchema = z.object({
  activityId: z.number().int().positive('活动 ID 无效'),
  note: z.string().trim().max(200).optional().default(''),
  participantRole: z.enum(['general', 'performer', 'audience']).optional().default('general'),
  screeningAnswers: z.array(screeningAnswerSchema).max(10).optional().default([]),
});

export const createActivitySchema = z.object({
  clubId: z.number().int().positive('请选择社团'),
  title: z.string().trim().min(2, '标题至少 2 个字').max(128),
  description: z.string().trim().min(4, '请填写活动简介').max(1000),
  category: z.string().trim().min(1).max(32),
  location: z.string().trim().min(2, '请填写活动地点').max(128),
  startTime: z.string().trim().min(1, '请填写开始时间').max(32),
  endTime: z.string().trim().min(1, '请填写结束时间').max(32),
  capacity: z.number().int().min(1, '容量至少 1 人').max(500, '容量不超过 500 人'),
  coverImage: z.string().trim().optional().default('/images/hero-campus.jpg'),
  requiredItems: z.string().trim().max(500).optional().default(''),
  budgetAmount: z.number().int().min(0, '资金不能为负数').max(100000).optional().default(0),
  budgetDetail: z.string().trim().max(500).optional().default(''),
  organizerName: z.string().trim().max(64).optional(),
  enableRoleScreening: z.boolean().optional().default(false),
  screeningQuestions: z.array(z.string().trim().min(1).max(160)).max(10).optional().default([]),
});

const dateTimeRegex = /^\d{4}-\d{2}-\d{2}[ T]([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export const createActivityApplicationSchema = z
  .object({
    clubId: z.number().int().positive('请选择主办社团'),
    title: z.string().trim().min(2, '活动标题至少 2 个字').max(128),
    description: z.string().trim().min(2, '活动简介至少 2 个字').max(1000),
    category: z.string().trim().min(1, '请选择活动分类').max(32),
    location: z.string().trim().min(2, '请填写活动地点').max(128),
    startTime: z.string().trim().regex(dateTimeRegex, '开始时间格式需为 YYYY-MM-DD HH:mm'),
    endTime: z.string().trim().regex(dateTimeRegex, '结束时间格式需为 YYYY-MM-DD HH:mm'),
    capacity: z.number().int().min(1, '容量至少 1 人').max(500, '容量不超过 500 人'),
    coverImage: z.string().trim().optional().default('/images/hero-campus.jpg'),
    requiredItems: z.string().trim().min(2, '请说明活动需要携带的物品或物资准备').max(500),
    budgetAmount: z
      .number()
      .min(0, '申请资金不能为负数')
      .max(100000, '单次申请资金不超过 100000 元')
      .transform((v) => Math.round(v))
      .default(0),
    budgetDetail: z.string().trim().max(500).optional().default(''),
    enableRoleScreening: z.boolean().optional().default(false),
    screeningQuestions: z.array(z.string().trim().min(1).max(160)).max(10).optional().default([]),
  })
  .refine((v) => normalizeDateTime(v.startTime) < normalizeDateTime(v.endTime), {
    message: '结束时间必须晚于开始时间',
    path: ['endTime'],
  })
  .refine((v) => v.budgetAmount === 0 || v.budgetDetail.length >= 1, {
    message: '申请资金大于 0 时请说明资金用途明细',
    path: ['budgetDetail'],
  })
  .refine((v) => !v.enableRoleScreening || v.screeningQuestions.length >= 1, {
    message: '启用演出/表演筛选要求时，请至少设置 1 项筛选问题',
    path: ['screeningQuestions'],
  });

export const reviewActivityApplicationSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  reviewNote: z.string().trim().max(256).optional().default(''),
});

export const reviewBookingSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  reviewNote: z.string().trim().max(256).optional().default(''),
});

const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const createVenueRequestSchema = z
  .object({
    clubId: z.number().int().positive('请选择社团'),
    venueName: z.string().trim().min(2, '请填写场地名称').max(128),
    purpose: z.string().trim().min(2, '请填写使用事由').max(256),
    bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式需为 YYYY-MM-DD'),
    startTime: z.string().regex(hhmmRegex, '开始时间格式需为 HH:mm'),
    endTime: z.string().regex(hhmmRegex, '结束时间格式需为 HH:mm'),
    expectedCount: z.number().int().min(1, '预计人数至少 1 人').max(500),
  })
  .refine((v) => v.startTime < v.endTime, {
    message: '结束时间必须晚于开始时间',
    path: ['endTime'],
  });

export const reviewVenueRequestSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  reviewNote: z.string().trim().max(256).optional().default(''),
});

export const listFilterSchema = z.object({
  category: z.string().trim().max(32).optional(),
  q: z.string().trim().max(50).optional(),
});
