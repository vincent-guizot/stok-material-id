import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';
const rawCloudUrl = isTest
  ? process.env.TEST_DATABASE_URL || ''
  : process.env.DIRECT_URL || process.env.DATABASE_URL || process.env.NEON_DATABASE_URL || '';

function isNeonHost(urlStr) {
  return /\.neon\.tech/i.test(String(urlStr || ''));
}

function shouldUseSsl(urlStr) {
  if (process.env.DB_SSL === 'true') return true;
  if (process.env.DB_SSL === 'false') return false;
  if (!urlStr) return false;
  return /neon\.tech|sslmode=require/i.test(urlStr) || !/(localhost|127\.0\.0\.1|@db:)/i.test(urlStr);
}

export function resolveDatabaseTarget(customDbName) {
  const defaultDb = customDbName || (isTest ? process.env.DB_NAME_TEST || 'stokmaterial_test_db' : process.env.DB_NAME || 'stokmaterial_db');
  const urlStr = String(rawCloudUrl || '').trim();

  if (urlStr) {
    try {
      const parsed = new URL(urlStr);
      const dbFromUrl = parsed.pathname.replace(/^\//, '');
      return {
        url: urlStr,
        host: parsed.hostname || 'localhost',
        port: parsed.port ? parseInt(parsed.port, 10) : 5432,
        user: decodeURIComponent(parsed.username || process.env.DB_USER || 'postgres'),
        password: decodeURIComponent(parsed.password || process.env.DB_PASS || 'admin'),
        database: customDbName || dbFromUrl || defaultDb,
        ssl: shouldUseSsl(urlStr),
        isNeon: isNeonHost(urlStr),
      };
    } catch {
      // Fallback to discrete DB_* variables if URL is malformed
    }
  }

  return {
    url: '',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '1000', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASS !== undefined ? process.env.DB_PASS : 'admin',
    database: defaultDb,
    ssl: process.env.DB_SSL === 'true',
    isNeon: false,
  };
}

// Helper untuk memastikan database lokal sudah dibuat (otomatis skip pada Neon)
export async function ensureDatabaseExists(customDbName) {
  const target = resolveDatabaseTarget(customDbName);
  if (process.env.SKIP_DB_CREATE === 'true' || target.isNeon) {
    console.log('[Database] db:create dilewati (Neon cloud atau SKIP_DB_CREATE=true).');
    return;
  }

  const client = new pg.Client({
    host: target.host,
    port: target.port,
    user: target.user,
    password: target.password,
    database: 'postgres',
    ...(target.ssl ? { ssl: { require: true, rejectUnauthorized: false } } : {}),
  });

  try {
    await client.connect();
    const checkRes = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [target.database]);
    if (checkRes.rowCount === 0) {
      await client.query(`CREATE DATABASE "${target.database.replace(/"/g, '""')}"`);
      console.log(`[Database] Database '${target.database}' berhasil dibuat di ${target.host}:${target.port}.`);
    }
  } catch (err) {
    console.warn(`[Database] Catatan: Tidak dapat memverifikasi database '${target.database}': ${err.message}`);
  } finally {
    try {
      await client.end();
    } catch (_) {}
  }
}

const resolved = resolveDatabaseTarget();

const sequelize = new Sequelize(resolved.database, resolved.user, resolved.password, {
  host: resolved.host,
  port: resolved.port,
  dialect: 'postgres',
  logging: false,
  ...(resolved.ssl ? { dialectOptions: { ssl: { require: true, rejectUnauthorized: false } } } : {}),
  pool: {
    max: isTest ? 5 : 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
});

if (!isTest) {
  if (resolved.isNeon) {
    console.log('[Database] Menggunakan koneksi Cloud: Neon PostgreSQL 17 (SSL aktif).');
  } else {
    console.log(
      `[Database] Menggunakan PostgreSQL: postgres://${resolved.user}:****@${resolved.host}:${resolved.port}/${resolved.database}`,
    );
  }
}

export default sequelize;
