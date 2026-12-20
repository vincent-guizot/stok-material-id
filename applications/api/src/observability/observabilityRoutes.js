import { Router } from 'express';
import {
  sequelize,
  User,
  Product,
  Customer,
  Transaction,
  Purchase,
  Expense,
  ActivityLog,
} from '../models/index.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { APP_META } from '../constants/index.js';
import { buildPaginationMeta, parsePagination } from '../common/contract.js';

const router = Router();

router.get('/health', async (req, res) => {
  let dbStatus = 'up';
  try {
    await sequelize.query('SELECT 1');
  } catch {
    dbStatus = 'down';
  }

  res.status(dbStatus === 'up' ? 200 : 503).json({
    success: dbStatus === 'up',
    message: dbStatus === 'up' ? 'Service is healthy.' : 'Database connection degraded.',
    data: {
      status: dbStatus === 'up' ? 'online' : 'degraded',
      database: dbStatus,
      appName: APP_META.NAME,
      version: APP_META.VERSION,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

router.get('/version', (req, res) => {
  res.json({
    success: true,
    message: 'Application version retrieved.',
    data: {
      name: APP_META.NAME,
      version: APP_META.VERSION,
      nodeVersion: process.version,
      environment: process.env.NODE_ENV || 'development',
    },
  });
});

router.get('/public', (req, res) => {
  res.json({
    success: true,
    message: 'Public service metadata retrieved.',
    data: {
      appName: APP_META.NAME,
      version: APP_META.VERSION,
      description: APP_META.DESCRIPTION,
      docsUrl: '/api/docs',
      openApiUrl: '/api/docs.json',
      features: [
        'Multi-unit inventory conversion (3-tier)',
        'POS checkout with split payment & wholesale pricing',
        'Contractor credit ledger (Kasbon Mandor)',
        'Thermal 80mm & A5 delivery order printing',
      ],
    },
  });
});

router.get('/monitoring', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    let dbStatus = 'up';
    try {
      await sequelize.query('SELECT 1');
    } catch {
      dbStatus = 'down';
    }

    const [users, products, customers, transactions, purchases, expenses, activityLogs] =
      await Promise.all([
        User.count(),
        Product.count(),
        Customer.count(),
        Transaction.count(),
        Purchase.count(),
        Expense.count(),
        ActivityLog.count().catch(() => 0),
      ]);

    const mem = process.memoryUsage();
    res.json({
      success: true,
      message: 'System monitoring metrics retrieved.',
      data: {
        status: dbStatus === 'up' ? 'healthy' : 'degraded',
        uptimeSeconds: Math.round(process.uptime()),
        memory: {
          rssMb: Math.round((mem.rss / 1024 / 1024) * 100) / 100,
          heapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 100) / 100,
          heapTotalMb: Math.round((mem.heapTotal / 1024 / 1024) * 100) / 100,
        },
        database: {
          status: dbStatus,
          counts: {
            users,
            products,
            customers,
            transactions,
            purchases,
            expenses,
            activityLogs,
          },
        },
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/activities', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const { rows, count } = await ActivityLog.findAndCountAll({
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    res.json({
      success: true,
      message: 'Recent activity logs retrieved.',
      data: rows,
      meta: {
        pagination: buildPaginationMeta({ page, limit, total: count }),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
