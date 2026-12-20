import { DataTypes, Sequelize } from 'sequelize';

const DEFAULT_BRANCHES = [
  { id: 1, name: 'Depo Pusat Sentosa', address: 'Jl. Raya Gresik No. 123', type: 'Toko Utama & Gudang Pusat', status: 'Aktif' },
  { id: 2, name: 'Cabang Sentosa Surabaya', address: 'Jl. Raya Darmo Indah No. 8', type: 'Depo Material Barat', status: 'Aktif' },
  { id: 3, name: 'Cabang Sentosa Sidoarjo', address: 'Jl. Pahlawan No. 56', type: 'Depo Material Selatan', status: 'Dalam Persiapan' },
];

const DEFAULT_USERS_LIST = [
  { id: 1, name: 'Vincent G (Owner)', username: 'vincent', role: 'Admin (Bos)', status: 'Aktif', badge: '👑' },
  { id: 2, name: 'Dino (Kasir Depan)', username: 'dino', role: 'Kasir Toko', status: 'Aktif', badge: '🛒' },
  { id: 3, name: 'Dina (Staf Gudang)', username: 'dina', role: 'Staf Gudang', status: 'Aktif', badge: '📦' },
];

async function tableExists(queryInterface, tableName) {
  const tables = await queryInterface.showAllTables();
  return tables.map((t) => (typeof t === 'string' ? t : t.tableName)).includes(tableName);
}

export async function up({ queryInterface }) {
  const ts = {
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
  };

  if (!(await tableExists(queryInterface, 'brands'))) {
    await queryInterface.createTable('brands', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      name: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      origin: { type: DataTypes.STRING(255), allowNull: true },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'categories'))) {
    await queryInterface.createTable('categories', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      name: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      icon: { type: DataTypes.STRING(255), defaultValue: '📦' },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'customers'))) {
    await queryInterface.createTable('customers', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      name: { type: DataTypes.STRING(255), allowNull: false },
      phone: { type: DataTypes.STRING(255), allowNull: true },
      address: { type: DataTypes.TEXT, allowNull: true },
      creditLimit: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
      currentDebt: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
      termDays: { type: DataTypes.INTEGER, defaultValue: 14 },
      isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'users'))) {
    await queryInterface.createTable('users', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      name: { type: DataTypes.STRING(255), allowNull: false },
      username: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      password: { type: DataTypes.STRING(255), allowNull: false },
      role: { type: DataTypes.ENUM('admin', 'cashier', 'warehouse'), allowNull: false, defaultValue: 'cashier' },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'suppliers'))) {
    await queryInterface.createTable('suppliers', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      code: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(255), allowNull: false },
      category: { type: DataTypes.STRING(255), defaultValue: 'Umum' },
      contactPerson: { type: DataTypes.STRING(255), allowNull: true },
      phone: { type: DataTypes.STRING(255), allowNull: true },
      email: { type: DataTypes.STRING(255), allowNull: true },
      address: { type: DataTypes.TEXT, allowNull: true },
      paymentTerms: { type: DataTypes.STRING(255), defaultValue: 'Tempo 30 Hari' },
      status: { type: DataTypes.STRING(255), defaultValue: 'Aktif' },
      isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'settings'))) {
    await queryInterface.createTable('settings', {
      id: { type: DataTypes.STRING(255), primaryKey: true, allowNull: false, defaultValue: 'system_settings' },
      storeName: { type: DataTypes.STRING(255), defaultValue: 'Toko Sentosa' },
      storeAddress: { type: DataTypes.TEXT, defaultValue: 'Jl. Raya Gresik No. 123, Gresik, Jawa Timur 61111' },
      storePhone: { type: DataTypes.STRING(255), defaultValue: '031-1234567' },
      storeEmail: { type: DataTypes.STRING(255), defaultValue: 'tokosentosa@gmail.com' },
      logoUrl: { type: DataTypes.TEXT, allowNull: true },
      headerReceipt: {
        type: DataTypes.TEXT,
        defaultValue: 'TOKO SENTOSA\nToko Bangunan & Material Konstruksi\nJl. Raya Gresik No. 123\nTelp. 031-1234567',
      },
      footerReceipt: {
        type: DataTypes.TEXT,
        defaultValue: 'Terima kasih telah berbelanja\nBarang yang sudah dibeli tidak dapat ditukar/dikembalikan.',
      },
      showLogo: { type: DataTypes.BOOLEAN, defaultValue: true },
      showAddress: { type: DataTypes.BOOLEAN, defaultValue: true },
      showPhone: { type: DataTypes.BOOLEAN, defaultValue: true },
      showCashier: { type: DataTypes.BOOLEAN, defaultValue: true },
      showThanks: { type: DataTypes.BOOLEAN, defaultValue: true },
      autoPrint: { type: DataTypes.BOOLEAN, defaultValue: false },
      taxRate: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
      lowStockAlert: { type: DataTypes.STRING(255), defaultValue: '50' },
      emptyStockAlert: { type: DataTypes.STRING(255), defaultValue: '0' },
      allowMinusStock: { type: DataTypes.STRING(255), defaultValue: 'no' },
      showHppCashier: { type: DataTypes.STRING(255), defaultValue: 'no' },
      branches: { type: DataTypes.JSON, defaultValue: DEFAULT_BRANCHES },
      usersList: { type: DataTypes.JSON, defaultValue: DEFAULT_USERS_LIST },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'products'))) {
    await queryInterface.createTable('products', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      sku: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(255), allowNull: false },
      categoryId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      brandId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'brands', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      baseUnit: { type: DataTypes.STRING(255), allowNull: false },
      minStock: { type: DataTypes.DOUBLE, defaultValue: 0 },
      currentStockBase: { type: DataTypes.DOUBLE, defaultValue: 0 },
      isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'product_units'))) {
    await queryInterface.createTable('product_units', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      productId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      unitName: { type: DataTypes.STRING(255), allowNull: false },
      conversionFactor: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 1 },
      buyPrice: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
      sellPrice: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      level: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      isBase: { type: DataTypes.BOOLEAN, defaultValue: false },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'transactions'))) {
    await queryInterface.createTable('transactions', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      invoiceNumber: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      customerId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'customers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      cashierId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      transactionDate: { type: DataTypes.DATE, allowNull: true },
      subtotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      discount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
      taxRate: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
      taxAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      totalAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      cashReceived: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      changeAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      idempotencyKey: { type: DataTypes.STRING(64), allowNull: true, unique: true },
      paidAmount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
      debtAmount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
      paymentStatus: { type: DataTypes.ENUM('PAID', 'PARTIAL', 'UNPAID'), defaultValue: 'PAID' },
      dueDate: { type: DataTypes.DATEONLY, allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'transaction_items'))) {
    await queryInterface.createTable('transaction_items', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      transactionId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'transactions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      productId: { type: DataTypes.UUID, allowNull: false },
      unitId: { type: DataTypes.UUID, allowNull: true },
      productName: { type: DataTypes.STRING(255), allowNull: false },
      unitName: { type: DataTypes.STRING(255), allowNull: false },
      qty: { type: DataTypes.DOUBLE, allowNull: false },
      conversionFactor: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 1 },
      qtyBaseUnit: { type: DataTypes.DOUBLE, allowNull: false },
      unitPrice: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      subtotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'transaction_payments'))) {
    await queryInterface.createTable('transaction_payments', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      transactionId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'transactions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      paymentMethod: { type: DataTypes.ENUM('CASH', 'TRANSFER', 'QRIS', 'CARD', 'DEBT'), allowNull: false },
      amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      referenceNo: { type: DataTypes.STRING(255), allowNull: true },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'debt_payments'))) {
    await queryInterface.createTable('debt_payments', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      customerId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'customers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      transactionId: { type: DataTypes.UUID, allowNull: true },
      amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      paymentMethod: { type: DataTypes.ENUM('CASH', 'TRANSFER', 'QRIS'), defaultValue: 'CASH' },
      paymentDate: { type: DataTypes.DATE, allowNull: true },
      receivedBy: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      notes: { type: DataTypes.STRING(255), allowNull: true },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'stock_movements'))) {
    await queryInterface.createTable('stock_movements', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      productId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      type: {
        type: DataTypes.ENUM('SALE', 'IN', 'ADJUSTMENT', 'RETURN', 'OUT', 'TRANSFER', 'OPNAME'),
        allowNull: false,
      },
      qtyBaseUnit: { type: DataTypes.DOUBLE, allowNull: false },
      previousStock: { type: DataTypes.DOUBLE, defaultValue: 0 },
      newStock: { type: DataTypes.DOUBLE, defaultValue: 0 },
      notes: { type: DataTypes.STRING(255), allowNull: true },
      createdBy: { type: DataTypes.UUID, allowNull: true },
      ...ts,
    });
  }
}

export async function down({ queryInterface }) {
  const tables = [
    'stock_movements',
    'debt_payments',
    'transaction_payments',
    'transaction_items',
    'transactions',
    'product_units',
    'products',
    'settings',
    'suppliers',
    'users',
    'customers',
    'categories',
    'brands',
  ];
  for (const t of tables) {
    await queryInterface.dropTable(t, { cascade: true });
  }
}
