/**
 * Section 10: Audit Logs & System Accountability
 * Base URL: /api/audit-logs
 * Owner: Oniwon Faith (#10)
 */

import * as auditLogService from '../services/audit-log-service.js';

// GET /api/audit-logs (Admin)
export const getAuditLogs = async (req, res, next) => {
  try {
    const { userId, action, resource, resourceId, from, to, page, limit } = req.query;

    const result = await auditLogService.listAuditLogs({
      userId,
      action,
      resource,
      resourceId,
      from,
      to,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: 'Audit logs retrieved successfully.',
      data: result.logs,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};
