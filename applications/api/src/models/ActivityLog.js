import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const ActivityLog = sequelize.define(
  'ActivityLog',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    actorId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'actor_id',
    },
    actorEmail: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: 'actor_email',
    },
    actorRole: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'actor_role',
    },
    action: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    resource: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    resourceId: {
      type: DataTypes.STRING(120),
      allowNull: true,
      field: 'resource_id',
    },
    method: {
      type: DataTypes.STRING(16),
      allowNull: false,
    },
    path: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    statusCode: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 200,
      field: 'status_code',
    },
    requestId: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'request_id',
    },
    details: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: 'created_at',
    },
  },
  {
    tableName: 'activity_logs',
    timestamps: false,
  },
);

export default ActivityLog;
