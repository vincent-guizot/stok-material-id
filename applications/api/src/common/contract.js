import { randomUUID } from 'node:crypto';
import { ERROR_CODES, ERROR_CODE_BY_STATUS, PAGINATION_DEFAULTS } from '../constants/index.js';
import { ActivityLog } from '../models/index.js';

export function parsePagination(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || PAGINATION_DEFAULTS.PAGE);
  const rawLimit = parseInt(query.limit, 10) || PAGINATION_DEFAULTS.LIMIT;
  const limit = Math.min(PAGINATION_DEFAULTS.MAX_LIMIT, Math.max(1, rawLimit));
  return { page, limit, offset: (page - 1) * limit };
}

export function buildPaginationMeta({ page = 1, limit = 20, total = 0 }) {
  const safeLimit = Math.max(1, Number(limit) || 20);
  const safeTotal = Math.max(0, Number(total) || 0);
  const totalPages = safeTotal === 0 ? 1 : Math.ceil(safeTotal / safeLimit);
  const safePage = Math.max(1, Number(page) || 1);
  return {
    page: safePage,
    limit: safeLimit,
    total: safeTotal,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1,
  };
}

export function requestIdMiddleware(req, res, next) {
  const incoming = req.headers['x-request-id'];
  const requestId =
    typeof incoming === 'string' && incoming.trim() !== '' ? incoming.trim() : randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}

export function buildErrorEnvelope({ statusCode = 500, message, code, details = null, requestId }) {
  const resolvedCode = code || ERROR_CODE_BY_STATUS[statusCode] || ERROR_CODES.INTERNAL_ERROR;
  return {
    success: false,
    message: message || 'Terjadi kesalahan internal pada server.',
    data: null,
    meta: null,
    error: {
      code: resolvedCode,
      details,
    },
    requestId: requestId || randomUUID(),
  };
}

export function buildSuccessEnvelope({ message = 'Request processed successfully', data = null, meta = null, requestId }) {
  return {
    success: true,
    message,
    data,
    meta,
    error: null,
    requestId: requestId || randomUUID(),
  };
}

export function responseEnvelopeMiddleware(req, res, next) {
  const originalJson = res.json.bind(res);

  res.json = (body) => {
    // Allow raw OpenAPI JSON specification without envelope wrapping
    if (req.originalUrl?.startsWith('/api/docs.json') || req.path === '/docs.json') {
      return originalJson(body);
    }

    const requestId = req.requestId || randomUUID();
    const currentStatus = res.statusCode || 200;

    // Already conforms to 6-key envelope
    if (
      body &&
      typeof body === 'object' &&
      !Array.isArray(body) &&
      'success' in body &&
      'message' in body &&
      'data' in body &&
      'meta' in body &&
      'error' in body &&
      'requestId' in body
    ) {
      return originalJson({ ...body, requestId: body.requestId || requestId });
    }

    const isError =
      currentStatus >= 400 ||
      (body && typeof body === 'object' && !Array.isArray(body) && body.success === false);

    if (isError) {
      const msg =
        (body && typeof body === 'object' && body.message) ||
        'Permintaan tidak dapat diproses.';
      const rawError = body && typeof body === 'object' ? body.error : null;
      const details =
        (body && typeof body === 'object' && body.errors) ||
        (rawError && typeof rawError === 'object' && 'details' in rawError ? rawError.details : rawError) ||
        null;
      const code =
        (rawError && typeof rawError === 'object' && rawError.code) ||
        (currentStatus === 400 && details ? ERROR_CODES.VALIDATION_ERROR : undefined) ||
        ERROR_CODE_BY_STATUS[currentStatus] ||
        ERROR_CODES.INTERNAL_ERROR;

      return originalJson(
        buildErrorEnvelope({
          statusCode: currentStatus,
          message: msg,
          code,
          details,
          requestId,
        }),
      );
    }

    // Standardize DELETE 2xx to HTTP 200 with data: null
    if (req.method === 'DELETE' && currentStatus >= 200 && currentStatus < 300) {
      if (currentStatus === 204) res.status(200);
      const message =
        (body && typeof body === 'object' && body.message) || 'Resource deleted successfully.';
      return originalJson(
        buildSuccessEnvelope({
          message,
          data: null,
          meta: (body && typeof body === 'object' && body.meta) || null,
          requestId,
        }),
      );
    }

    let message = 'Request processed successfully';
    let data = body === undefined ? null : body;
    let meta = null;

    if (body && typeof body === 'object' && !Array.isArray(body)) {
      if ('success' in body) {
        message = body.message || message;
        data = 'data' in body ? body.data : null;
        meta = body.meta && typeof body.meta === 'object' ? { ...body.meta } : null;
      } else if ('data' in body && Object.keys(body).every((k) => ['data', 'message', 'meta'].includes(k))) {
        message = body.message || message;
        data = body.data;
        meta = body.meta && typeof body.meta === 'object' ? { ...body.meta } : null;
      }
    }

    // Enrich array responses with standard meta.pagination
    if (Array.isArray(data)) {
      const page = Math.max(1, parseInt(req.query?.page, 10) || 1);
      const total =
        (meta && typeof meta.total === 'number' ? meta.total : null) ??
        (meta && meta.pagination && typeof meta.pagination.total === 'number'
          ? meta.pagination.total
          : data.length);
      const limit = Math.max(
        1,
        parseInt(req.query?.limit, 10) ||
          (meta && typeof meta.limit === 'number' ? meta.limit : data.length || PAGINATION_DEFAULTS.LIMIT),
      );

      if (!meta || !meta.pagination) {
        meta = {
          ...(meta || {}),
          pagination: buildPaginationMeta({ page, limit, total }),
        };
      }
    }

    return originalJson(
      buildSuccessEnvelope({
        message,
        data,
        meta,
        requestId,
      }),
    );
  };

  next();
}

export function activityLoggerMiddleware(req, res, next) {
  const trackedMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  if (!trackedMethods.has(req.method)) return next();

  res.on('finish', () => {
    // Skip logging if DB pool is closed or route is docs
    if (req.originalUrl?.startsWith('/api/docs')) return;
    const segments = (req.originalUrl || '').split('?')[0].split('/').filter(Boolean);
    const resource = segments[2] || segments[1] || 'system';
    const resourceId = segments[3] && segments[3].length <= 120 ? segments[3] : null;
    const action = `${req.method}_${resource.toUpperCase()}`;

    ActivityLog.create({
      actorId: req.user?.id || null,
      actorEmail: req.user?.email || req.user?.username || null,
      actorRole: req.user?.role || null,
      action,
      resource,
      resourceId,
      method: req.method,
      path: (req.originalUrl || '').slice(0, 255),
      statusCode: res.statusCode || 200,
      requestId: req.requestId || null,
      details: null,
    }).catch(() => {
      // Ignore background audit write errors (e.g., during test teardown)
    });
  });

  next();
}
