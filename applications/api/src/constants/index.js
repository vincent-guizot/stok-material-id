export const APP_META = {
  NAME: process.env.APP_NAME || 'StokMaterial.id API',
  VERSION: process.env.APP_VERSION || '1.1.0',
  DESCRIPTION: 'Sistem POS & Manajemen Stok Multi-Satuan Toko Bangunan',
};

export const ROLES = {
  ADMIN: 'admin',
  CASHIER: 'cashier',
  WAREHOUSE: 'warehouse',
};

export const ALL_ROLES = Object.values(ROLES);
export const ADMIN_ROLES = [ROLES.ADMIN];

export const DEFAULT_SEED_PASSWORD = '123';

export const DEFAULT_SEED_USERS = [
  {
    name: 'Vincent G (Owner)',
    username: 'vincent',
    email: 'vincent@owner.com',
    password: DEFAULT_SEED_PASSWORD,
    role: ROLES.ADMIN,
  },
  {
    name: 'Admin Toko',
    username: 'admin',
    email: 'admin@mail.com',
    password: DEFAULT_SEED_PASSWORD,
    role: ROLES.ADMIN,
  },
  {
    name: 'QA Test Admin',
    username: 'tests',
    email: 'tests@mail.com',
    password: DEFAULT_SEED_PASSWORD,
    role: ROLES.ADMIN,
  },
  {
    name: 'Dino (Kasir Depan)',
    username: 'dino',
    email: 'dino@mail.com',
    password: DEFAULT_SEED_PASSWORD,
    role: ROLES.CASHIER,
  },
  {
    name: 'Dina (Staf Gudang)',
    username: 'dina',
    email: 'dina@mail.com',
    password: DEFAULT_SEED_PASSWORD,
    role: ROLES.WAREHOUSE,
  },
];

export const ERROR_CODES = {
  BAD_REQUEST: 'BAD_REQUEST',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  UNPROCESSABLE: 'UNPROCESSABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
};

export const ERROR_CODE_BY_STATUS = {
  400: ERROR_CODES.BAD_REQUEST,
  401: ERROR_CODES.UNAUTHORIZED,
  403: ERROR_CODES.FORBIDDEN,
  404: ERROR_CODES.NOT_FOUND,
  409: ERROR_CODES.CONFLICT,
  422: ERROR_CODES.UNPROCESSABLE,
  500: ERROR_CODES.INTERNAL_ERROR,
};

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 100,
};
