import prisma from '../config/db.js';

const auditLogSelect = {
  id: true,
  userId: true,
  action: true,
  resource: true,
  resourceId: true,
  description: true,
  ipAddress: true,
  userAgent: true,
  metadata: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
    },
  },
};

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const createAuditLog = async ({
  userId = null,
  action,
  resource,
  resourceId = null,
  description = null,
  ipAddress = null,
  userAgent = null,
  metadata = null,
}) => {
  if (!action || !resource) {
    const err = new Error('Audit log action and resource are required.');
    err.statusCode = 400;
    throw err;
  }

  return prisma.auditLog.create({
    data: {
      userId,
      action: String(action),
      resource: String(resource),
      resourceId: resourceId == null ? null : String(resourceId),
      description: description == null ? null : String(description),
      ipAddress: ipAddress == null ? null : String(ipAddress),
      userAgent: userAgent == null ? null : String(userAgent),
      metadata: metadata ?? undefined,
    },
    select: auditLogSelect,
  });
};

export const listAuditLogs = async ({
  userId,
  action,
  resource,
  resourceId,
  from,
  to,
  page = 1,
  limit = 20,
} = {}) => {
  const safePage = Math.min(toInt(page, 1), 10000);
  const safeLimit = Math.min(toInt(limit, 20), 100);
  const skip = (safePage - 1) * safeLimit;

  const where = {};

  if (userId) where.userId = String(userId);
  if (action) where.action = { contains: String(action), mode: 'insensitive' };
  if (resource) where.resource = { contains: String(resource), mode: 'insensitive' };
  if (resourceId) where.resourceId = String(resourceId);

  if (from || to) {
    where.createdAt = {};
    if (from) {
      const fromDate = new Date(from);
      if (Number.isNaN(fromDate.getTime())) {
        const err = new Error('Invalid "from" date.');
        err.statusCode = 400;
        throw err;
      }
      where.createdAt.gte = fromDate;
    }
    if (to) {
      const toDate = new Date(to);
      if (Number.isNaN(toDate.getTime())) {
        const err = new Error('Invalid "to" date.');
        err.statusCode = 400;
        throw err;
      }
      where.createdAt.lte = toDate;
    }
  }

  const [total, logs] = await prisma.$transaction([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      select: auditLogSelect,
      orderBy: { createdAt: 'desc' },
      skip,
      take: safeLimit,
    }),
  ]);

  return {
    logs,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    },
  };
};
