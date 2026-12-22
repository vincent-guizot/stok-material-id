import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';

function isPlaceholderUrl(raw) {
  return /<[^>]+>|ep-xxx|your[_-]neon|user:password@host/i.test(raw);
}

export function parseValidPgUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || isPlaceholderUrl(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (!/^postgres(ql)?:$/i.test(parsed.protocol) || !parsed.hostname) return null;
    return { url: trimmed, parsed };
  } catch {
    return null;
  }
}

export function pickValidPgUrl(...candidates) {
  for (const candidate of candidates) {
    const hit = parseValidPgUrl(candidate);
    if (hit) return hit;
  }
  return null;
}

function isNeonHost(urlStr, host = '') {
  return /\.neon\.tech/i.test(String(host || '')) || /\.neon\.tech/i.test(String(urlStr || ''));
}

function shouldUseSsl(urlStr, envSource = process.env) {
  if (envSource.DB_SSL === 'true') return true;
  if (envSource.DB_SSL === 'false') return false;
  if (!urlStr) return false;
  return /neon\.tech|sslmode=require/i.test(urlStr) || !/(localhost|127\.0\.0\.1|@db:)/i.test(urlStr);
}

export function resolveDatabaseTarget(customDbName, envSource = process.env) {
  const testMode = envSource.NODE_ENV === 'test';
  const defaultDb =
    customDbName ||
    (testMode
      ? envSource.DB_NAME_TEST || 'stokmaterial_test_db'
      : envSource.DB_NAME || 'stokmaterial_db');

  // Prioritas: NEON_DIRECT_URL / NEON_DATABASE_URL -> DIRECT_URL / DATABASE_URL -> fallback otomatis ke PostgreSQL lokal
  const picked = testMode
    ? pickValidPgUrl(envSource.TEST_DATABASE_URL)
    : pickValidPgUrl(
        envSource.NEON_DIRECT_URL,
        envSource.NEON_DATABASE_URL,
        envSource.DIRECT_URL,
        envSource.DATABASE_URL,
      );

  if (picked) {
    const { url: urlStr, parsed } = picked;
    const dbFromUrl = parsed.pathname.replace(/^\//, '');
    const host = parsed.hostname || 'localhost';
    return {
      url: urlStr,
      host,
      port: parsed.port ? parseInt(parsed.port, 10) : 5432,
      user: decodeURIComponent(parsed.username || envSource.DB_USER || 'postgres'),
      password: decodeURIComponent(parsed.password || envSource.DB_PASS || 'admin'),
      database: customDbName || decodeURIComponent(dbFromUrl) || defaultDb,
      ssl: shouldUseSsl(urlStr, envSource),
      isNeon: isNeonHost(urlStr, host),
    };
  }

  return {
    url: '',
    host: envSource.DB_HOST || 'localhost',
    port: parseInt(envSource.DB_PORT || '1000', 10),
    user: envSource.DB_USER || 'postgres',
    password: envSource.DB_PASS !== undefined ? envSource.DB_PASS : 'admin',
    database: defaultDb,
    ssl: envSource.DB_SSL === 'true',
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
