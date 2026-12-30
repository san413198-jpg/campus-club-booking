import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import fastifyStatic from '@fastify/static';
import { ZodError } from 'zod';
import { createDataSource } from './infra/data-source';
import { seedDatabase } from './infra/seed';
import { AppError } from './domain/errors';
import { verifyToken, type AuthPayload } from './domain/rules';
import {
  createActivityApplicationSchema,
  createActivitySchema,
  createBookingSchema,
  createVenueRequestSchema,
  listFilterSchema,
  loginSchema,
  registerSchema,
  reviewActivityApplicationSchema,
  reviewBookingSchema,
  reviewVenueRequestSchema,
} from './domain/schemas';
import {
  bookActivity,
  cancelBooking,
  createActivity,
  createActivityApplication,
  createVenueRequest,
  getOverviewStats,
  getUserProfile,
  listActivities,
  listActivityApplications,
  listClubBookingsForReview,
  listClubs,
  listMyBookings,
  listVenueRequests,
  loginUser,
  registerUser,
  reviewActivityApplication,
  reviewBooking,
  reviewVenueRequest,
} from './use-cases/club-service';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function extractAuth(request: FastifyRequest): AuthPayload | null {
  const header = request.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token ? verifyToken(token) : null;
}

function requireAuth(request: FastifyRequest): AuthPayload {
  const user = extractAuth(request);
  if (!user) {
    throw new AppError(401, 'unauthorized', '请先登录学生或管理员账号');
  }
  return user;
}

export async function createApp(database = ':memory:', options?: { seed?: boolean }) {
  const ds = createDataSource(database);
  await ds.initialize();
  if (options?.seed !== false) {
    await seedDatabase(ds);
  }

  const app = Fastify({ logger: false });

  await app.register(fastifyStatic, {
    root: path.resolve(__dirname, '../public'),
    prefix: '/',
  });

  app.setErrorHandler((err, _request, reply: FastifyReply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({
        error: err.message,
        reason: err.reason,
      });
    }
    if (err instanceof ZodError) {
      return reply.status(400).send({
        error: err.issues[0]?.message ?? '请求参数校验失败',
        reason: 'validation_error',
      });
    }
    return reply.status(500).send({
      error: '服务器内部错误',
      reason: 'internal_error',
    });
  });

  app.get('/api/health', async () => ({ status: 'ok', service: 'campus-club-booking' }));

  app.get('/api/stats', async () => getOverviewStats(ds));

  app.get('/api/clubs', async (request) => {
    const filter = listFilterSchema.parse(request.query);
    return listClubs(ds, filter);
  });

  app.get('/api/activities', async (request) => {
    const filter = listFilterSchema.parse(request.query);
    const user = extractAuth(request);
    return listActivities(ds, filter, user?.sub);
  });

  app.post('/api/auth/register', async (request, reply) => {
    const input = registerSchema.parse(request.body);
    const result = await registerUser(ds, input);
    return reply.status(201).send(result);
  });

  app.post('/api/auth/login', async (request) => {
    const input = loginSchema.parse(request.body);
    return loginUser(ds, input);
  });

  app.get('/api/auth/me', async (request) => {
    const user = requireAuth(request);
    return getUserProfile(ds, user.sub);
  });

  app.post('/api/bookings', async (request, reply) => {
    const user = requireAuth(request);
    const input = createBookingSchema.parse(request.body);
    const result = await bookActivity(ds, user, input);
    return reply.status(201).send(result);
  });

  app.get('/api/bookings/me', async (request) => {
    const user = requireAuth(request);
    return listMyBookings(ds, user.sub);
  });

  app.get('/api/bookings/manage', async (request) => {
    const user = requireAuth(request);
    return listClubBookingsForReview(ds, user);
  });

  app.post('/api/bookings/:id/review', async (request) => {
    const user = requireAuth(request);
    const id = Number((request.params as { id: string }).id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'invalid_id', '报名编号无效');
    }
    const input = reviewBookingSchema.parse(request.body);
    return reviewBooking(ds, user, id, input);
  });

  app.post('/api/bookings/:id/cancel', async (request) => {
    const user = requireAuth(request);
    const id = Number((request.params as { id: string }).id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'invalid_id', '预约编号无效');
    }
    return cancelBooking(ds, user, id);
  });

  app.post('/api/activities', async (request, reply) => {
    const user = requireAuth(request);
    const input = createActivitySchema.parse(request.body);
    const created = await createActivity(ds, user, input);
    return reply.status(201).send(created);
  });

  app.get('/api/activity-applications', async () => listActivityApplications(ds));

  app.post('/api/activity-applications', async (request, reply) => {
    const user = requireAuth(request);
    if (user.role !== 'club_leader') {
      throw new AppError(403, 'forbidden', '仅社团负责人可提交活动发布申请（学生请在活动大厅选择活动报名）');
    }
    const input = createActivityApplicationSchema.parse(request.body);
    const created = await createActivityApplication(ds, user, input);
    return reply.status(201).send(created);
  });

  app.post('/api/activity-applications/:id/review', async (request) => {
    const user = requireAuth(request);
    const id = Number((request.params as { id: string }).id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'invalid_id', '活动申请编号无效');
    }
    const input = reviewActivityApplicationSchema.parse(request.body);
    return reviewActivityApplication(ds, user, id, input);
  });

  app.get('/api/venue-requests', async () => listVenueRequests(ds));

  app.post('/api/venue-requests', async (request, reply) => {
    const user = requireAuth(request);
    const input = createVenueRequestSchema.parse(request.body);
    const created = await createVenueRequest(ds, user, input);
    return reply.status(201).send(created);
  });

  app.post('/api/venue-requests/:id/review', async (request) => {
    const user = requireAuth(request);
    const id = Number((request.params as { id: string }).id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'invalid_id', '申请编号无效');
    }
    const input = reviewVenueRequestSchema.parse(request.body);
    return reviewVenueRequest(ds, user, id, input);
  });

  app.setNotFoundHandler((request, reply) => {
    if (request.url.startsWith('/api/')) {
      return reply.status(404).send({ error: '接口不存在', reason: 'not_found' });
    }
    return reply.sendFile('index.html');
  });

  app.addHook('onClose', async () => {
    if (ds.isInitialized) await ds.destroy();
  });

  return app;
}
