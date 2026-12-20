import { DataTypes, Sequelize } from 'sequelize';

async function tableExists(queryInterface, tableName) {
  const tables = await queryInterface.showAllTables();
  return tables.map((t) => (typeof t === 'string' ? t : t.tableName)).includes(tableName);
}

async function ensureColumn(queryInterface, tableName, columnName, spec) {
  const cols = await queryInterface.describeTable(tableName);
  if (!cols[columnName]) {
    await queryInterface.addColumn(tableName, columnName, spec);
  }
}

async function ensureIndex(queryInterface, tableName, fields, options) {
  const indexes = await queryInterface.showIndex(tableName);
  if (!indexes.some((i) => i.name === options.name)) {
    await queryInterface.addIndex(tableName, fields, options);
  }
}

export async function up({ queryInterface }) {
  const ts = {
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
  };

  if (!(await tableExists(queryInterface, 'purchases'))) {
    await queryInterface.createTable('purchases', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      number: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      supplierId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'suppliers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      purchaseDate: { type: DataTypes.DATEONLY, allowNull: false },
      paymentTerm: { type: DataTypes.STRING(255), allowNull: true },
      dueDate: { type: DataTypes.DATEONLY, allowNull: true },
      status: { type: DataTypes.STRING(255), allowNull: false, defaultValue: 'Diterima Lengkap' },
      paymentStatus: { type: DataTypes.STRING(255), allowNull: false, defaultValue: 'LUNAS' },
      totalAmount: { type: DataTypes.DECIMAL(14, 2), allowNull: false, defaultValue: 0 },
      paidAmount: { type: DataTypes.DECIMAL(14, 2), allowNull: false, defaultValue: 0 },
      paidAt: { type: DataTypes.DATEONLY, allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
      createdBy: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      ...ts,
    });
  }
  await ensureIndex(queryInterface, 'purchases', ['purchaseDate'], { name: 'purchases_date_idx' });
  await ensureIndex(queryInterface, 'purchases', ['supplierId'], { name: 'purchases_supplier_idx' });

  if (!(await tableExists(queryInterface, 'purchase_items'))) {
    await queryInterface.createTable('purchase_items', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      purchaseId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'purchases', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      productId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      unitId: { type: DataTypes.UUID, allowNull: false },
      productName: { type: DataTypes.STRING(255), allowNull: false },
      unitName: { type: DataTypes.STRING(255), allowNull: false },
      qty: { type: DataTypes.DOUBLE, allowNull: false },
      conversionFactor: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 1 },
      qtyBaseUnit: { type: DataTypes.DOUBLE, allowNull: false },
      unitCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      subtotal: { type: DataTypes.DECIMAL(14, 2), allowNull: false, defaultValue: 0 },
      ...ts,
    });
  }
  await ensureIndex(queryInterface, 'purchase_items', ['purchaseId'], { name: 'purchase_items_purchase_idx' });

  if (!(await tableExists(queryInterface, 'expenses'))) {
    await queryInterface.createTable('expenses', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      expenseDate: { type: DataTypes.DATEONLY, allowNull: false },
      category: { type: DataTypes.STRING(255), allowNull: false },
      description: { type: DataTypes.STRING(255), allowNull: true },
      amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
      paymentMethod: { type: DataTypes.STRING(255), allowNull: false, defaultValue: 'CASH' },
      createdBy: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      ...ts,
    });
  }
  await ensureIndex(queryInterface, 'expenses', ['expenseDate'], { name: 'expenses_date_idx' });

  if (!(await tableExists(queryInterface, 'wholesale_prices'))) {
    await queryInterface.createTable('wholesale_prices', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      productId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      unitId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'product_units', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      label: { type: DataTypes.STRING(255), allowNull: false },
      minQty: { type: DataTypes.DOUBLE, allowNull: false },
      price: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      target: { type: DataTypes.STRING(255), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      ...ts,
    });
  }
  await ensureIndex(queryInterface, 'wholesale_prices', ['unitId'], { name: 'wholesale_prices_unit_idx' });

  if (!(await tableExists(queryInterface, 'branches'))) {
    await queryInterface.createTable('branches', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      name: { type: DataTypes.STRING(255), allowNull: false },
      address: { type: DataTypes.STRING(255), allowNull: true },
      type: { type: DataTypes.STRING(255), allowNull: true },
      status: { type: DataTypes.STRING(255), allowNull: false, defaultValue: 'Aktif' },
      isMain: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      ...ts,
    });
  }

  if (!(await tableExists(queryInterface, 'help_contents'))) {
    await queryInterface.createTable('help_contents', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      kind: { type: DataTypes.STRING(255), allowNull: false },
      sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      title: { type: DataTypes.STRING(255), allowNull: false },
      body: { type: DataTypes.TEXT, allowNull: true },
      extra: { type: DataTypes.STRING(255), allowNull: true },
      ...ts,
    });
  }
  await ensureIndex(queryInterface, 'help_contents', ['kind', 'sortOrder'], { name: 'help_contents_kind_idx' });

  if (!(await tableExists(queryInterface, 'backup_logs'))) {
    await queryInterface.createTable('backup_logs', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false, defaultValue: DataTypes.UUIDV4 },
      fileName: { type: DataTypes.STRING(255), allowNull: false },
      sizeBytes: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      rowCounts: { type: DataTypes.JSONB, allowNull: true },
      createdBy: { type: DataTypes.UUID, allowNull: true },
      ...ts,
    });
  }

  // Kolom dokumen stok pada stock_movements
  const stockCols = [
    ['refNo', { type: DataTypes.STRING(255), allowNull: true }],
    ['fromLocation', { type: DataTypes.STRING(255), allowNull: true }],
    ['toLocation', { type: DataTypes.STRING(255), allowNull: true }],
    ['destination', { type: DataTypes.STRING(255), allowNull: true }],
    ['receiver', { type: DataTypes.STRING(255), allowNull: true }],
    ['driver', { type: DataTypes.STRING(255), allowNull: true }],
    ['reason', { type: DataTypes.STRING(255), allowNull: true }],
    ['unitName', { type: DataTypes.STRING(255), allowNull: true }],
    ['qtyInput', { type: DataTypes.DOUBLE, allowNull: true }],
  ];
  for (const [col, spec] of stockCols) {
    await ensureColumn(queryInterface, 'stock_movements', col, spec);
  }
  await ensureIndex(queryInterface, 'stock_movements', ['type', 'createdAt'], { name: 'stock_movements_type_idx' });

  await ensureColumn(queryInterface, 'products', 'location', { type: DataTypes.STRING(255), allowNull: true });
  await ensureColumn(queryInterface, 'users', 'isActive', { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true });
  await ensureColumn(queryInterface, 'transaction_items', 'unitCost', { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 });

  await ensureIndex(queryInterface, 'transactions', ['transactionDate'], { name: 'transactions_date_idx' });
  await ensureIndex(queryInterface, 'transaction_items', ['transactionId'], { name: 'transaction_items_tx_idx' });
  await ensureIndex(queryInterface, 'debt_payments', ['customerId'], { name: 'debt_payments_customer_idx' });
}

export async function down({ queryInterface }) {
  for (const t of ['backup_logs', 'help_contents', 'branches', 'wholesale_prices', 'expenses', 'purchase_items', 'purchases']) {
    await queryInterface.dropTable(t, { cascade: true });
  }
  const stockCols = ['refNo', 'fromLocation', 'toLocation', 'destination', 'receiver', 'driver', 'reason', 'unitName', 'qtyInput'];
  const existingStockCols = await queryInterface.describeTable('stock_movements');
  for (const c of stockCols) {
    if (existingStockCols[c]) await queryInterface.removeColumn('stock_movements', c);
  }
  const prodCols = await queryInterface.describeTable('products');
  if (prodCols.location) await queryInterface.removeColumn('products', 'location');
  const userCols = await queryInterface.describeTable('users');
  if (userCols.isActive) await queryInterface.removeColumn('users', 'isActive');
  const itemCols = await queryInterface.describeTable('transaction_items');
  if (itemCols.unitCost) await queryInterface.removeColumn('transaction_items', 'unitCost');
}
