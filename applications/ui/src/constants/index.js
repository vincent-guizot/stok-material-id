export const APP_META = {
  NAME: 'StokMaterial.id',
  VERSION: '1.1.0',
  TAGLINE: 'Sistem Kasir & Manajemen Stok Multi-Satuan Toko Bangunan',
};

export const ROLES = {
  ADMIN: 'admin',
  CASHIER: 'cashier',
  WAREHOUSE: 'warehouse',
};

export const DEFAULT_DEMO_ACCOUNTS = [
  { label: 'Owner (Admin)', email: 'vincent@owner.com', username: 'vincent', password: '123', role: ROLES.ADMIN },
  { label: 'Admin Toko', email: 'admin@mail.com', username: 'admin', password: '123', role: ROLES.ADMIN },
  { label: 'QA Admin', email: 'tests@mail.com', username: 'tests', password: '123', role: ROLES.ADMIN },
  { label: 'Kasir (Dino)', email: 'dino@mail.com', username: 'dino', password: '123', role: ROLES.CASHIER },
  { label: 'Gudang (Dina)', email: 'dina@mail.com', username: 'dina', password: '123', role: ROLES.WAREHOUSE },
];
