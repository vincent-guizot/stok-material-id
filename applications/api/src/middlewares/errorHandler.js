import { ERROR_CODES, ERROR_CODE_BY_STATUS } from '../constants/index.js';
import { buildErrorEnvelope } from '../common/contract.js';

export const errorHandler = (err, req, res, next) => {
  if (process.env.NODE_ENV !== 'test') {
    console.error('[Error Handler]', err);
  }

  // Sequelize Unique Constraint Error
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json(
      buildErrorEnvelope({
        statusCode: 409,
        message: 'Data sudah ada (duplikat). Harap gunakan nilai lain.',
        code: ERROR_CODES.CONFLICT,
        details: (err.errors || []).map((e) => ({ field: e.path, message: e.message })),
        requestId: req.requestId,
      }),
    );
  }

  // Sequelize Validation Error
  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json(
      buildErrorEnvelope({
        statusCode: 400,
        message: 'Validasi data gagal.',
        code: ERROR_CODES.VALIDATION_ERROR,
        details: (err.errors || []).map((e) => ({ field: e.path, message: e.message })),
        requestId: req.requestId,
      }),
    );
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json(
    buildErrorEnvelope({
      statusCode,
      message: err.message || 'Terjadi kesalahan internal pada server.',
      code: err.code || ERROR_CODE_BY_STATUS[statusCode] || ERROR_CODES.INTERNAL_ERROR,
      details: err.details || null,
      requestId: req.requestId,
    }),
  );
};
