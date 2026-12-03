import { createAuditLog } from '../services/audit-log-service.js';


export const auditLog = (options = {}) => {
  const config = typeof options === 'string' ? { action: options } : options;

  return (req, res, next) => {
    res.on('finish', () => {
      const action = typeof config.action === 'function' ? config.action(req, res) : config.action;
      const resource =
        typeof config.resource === 'function'
          ? config.resource(req, res)
          : config.resource || req.baseUrl?.replace('/api/', '') || 'unknown';

      if (!action) return;

      const resourceId =
        typeof config.getResourceId === 'function'
          ? config.getResourceId(req, res)
          : config.resourceId ?? req.params?.id ?? null;

      const description =
        typeof config.getDescription === 'function'
          ? config.getDescription(req, res)
          : config.description ?? `${req.method} ${req.originalUrl} -> ${res.statusCode}`;

      const metadata =
        typeof config.getMetadata === 'function' ? config.getMetadata(req, res) : config.metadata ?? null;

      Promise.resolve(
        createAuditLog({
          userId: req.user?.id ?? null,
          action,
          resource,
          resourceId,
          description,
          ipAddress: req.ip,
          userAgent: req.get?.('user-agent') ?? null,
          metadata: {
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            ...(metadata && typeof metadata === 'object' ? metadata : {}),
          },
        }),
      ).catch((error) => {
        console.error('Failed to write audit log:', error.message);
      });
    });

    next();
  };
};

export default auditLog;
