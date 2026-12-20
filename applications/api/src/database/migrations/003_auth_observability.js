import { DataTypes, Sequelize } from 'sequelize';

async function tableExists(queryInterface, tableName) {
  const tables = await queryInterface.showAllTables();
  return tables.map((t) => (typeof t === 'string' ? t : t.tableName)).includes(tableName);
}

export async function up({ queryInterface }) {
  // 1. Tambah kolom email (unik) ke tabel users via Sequelize queryInterface
  const userCols = await queryInterface.describeTable('users');
  if (!userCols.email) {
    await queryInterface.addColumn('users', 'email', {
      type: DataTypes.STRING(255),
      allowNull: true,
    });
  }

  const userIndexes = await queryInterface.showIndex('users');
  if (!userIndexes.some((idx) => idx.name === 'users_email_unique_idx')) {
    await queryInterface.addIndex('users', ['email'], {
      name: 'users_email_unique_idx',
      unique: true,
    });
  }

  // 2. Buat tabel activity_logs via Sequelize queryInterface
  if (!(await tableExists(queryInterface, 'activity_logs'))) {
    await queryInterface.createTable('activity_logs', {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4,
      },
      actor_id: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      actor_email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      actor_role: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      action: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      resource: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      resource_id: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      method: {
        type: DataTypes.STRING(16),
        allowNull: false,
      },
      path: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      status_code: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 200,
      },
      request_id: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      details: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });
  }

  const logIndexes = await queryInterface.showIndex('activity_logs');
  if (!logIndexes.some((idx) => idx.name === 'activity_logs_created_at_idx')) {
    await queryInterface.addIndex('activity_logs', ['created_at'], {
      name: 'activity_logs_created_at_idx',
    });
  }
}

export async function down({ queryInterface }) {
  await queryInterface.dropTable('activity_logs', { cascade: true });
  const userIndexes = await queryInterface.showIndex('users');
  if (userIndexes.some((idx) => idx.name === 'users_email_unique_idx')) {
    await queryInterface.removeIndex('users', 'users_email_unique_idx');
  }
  const userCols = await queryInterface.describeTable('users');
  if (userCols.email) {
    await queryInterface.removeColumn('users', 'email');
  }
}
