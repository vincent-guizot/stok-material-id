import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore.js';
import { canAccess, getDefaultHomeForRole } from '../utils/rbac.js';

export function RoleHomeRedirect() {
  const role = useAuthStore((st) => st.user?.role);
  return <Navigate to={getDefaultHomeForRole(role)} replace />;
}

export default function RoleGuard({ allowedRoles, children }) {
  const role = useAuthStore((st) => st.user?.role);
  if (!role) return <Navigate to="/login" replace />;
  if (!canAccess(role, allowedRoles)) {
    return <Navigate to={getDefaultHomeForRole(role)} replace />;
  }
  return children;
}
