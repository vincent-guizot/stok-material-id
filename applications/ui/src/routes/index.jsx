import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import ProtectedLayout from '../components/ProtectedLayout.jsx';
import RoleGuard, { RoleHomeRedirect } from '../components/RoleGuard.jsx';
import POSPage from '../pages/POSPage.jsx';
import PaymentPage from '../pages/PaymentPage.jsx';
import DebtLedgerPage from '../pages/DebtLedgerPage.jsx';
import InventoryPage from '../pages/InventoryPage.jsx';
import ReportsPage from '../pages/ReportsPage.jsx';
import MasterDataPage from '../pages/MasterDataPage.jsx';
import SupplierPage from '../pages/SupplierPage.jsx';
import SettingsPage from '../pages/SettingsPage.jsx';
import HelpCenterPage from '../pages/HelpCenterPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import { PERMISSIONS } from '../utils/rbac.js';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: <ProtectedLayout />,
    children: [
      {
        index: true,
        element: <RoleHomeRedirect />,
      },
      {
        path: 'pos',
        element: (
          <RoleGuard allowedRoles={PERMISSIONS.PAGE_POS}>
            <POSPage />
          </RoleGuard>
        ),
      },
      {
        path: 'checkout',
        element: (
          <RoleGuard allowedRoles={PERMISSIONS.PAGE_POS}>
            <PaymentPage />
          </RoleGuard>
        ),
      },
      {
        path: 'debts',
        element: (
          <RoleGuard allowedRoles={PERMISSIONS.PAGE_DEBTS}>
            <DebtLedgerPage />
          </RoleGuard>
        ),
      },
      {
        path: 'mandor',
        element: <Navigate to="/debts" replace />,
      },
      {
        path: 'inventory',
        element: (
          <RoleGuard allowedRoles={PERMISSIONS.PAGE_INVENTORY}>
            <InventoryPage />
          </RoleGuard>
        ),
      },
      {
        path: 'reports',
        element: (
          <RoleGuard allowedRoles={PERMISSIONS.PAGE_REPORTS}>
            <ReportsPage />
          </RoleGuard>
        ),
      },
      {
        path: 'master',
        element: (
          <RoleGuard allowedRoles={PERMISSIONS.PAGE_MASTER}>
            <MasterDataPage />
          </RoleGuard>
        ),
      },
      {
        path: 'suppliers',
        element: (
          <RoleGuard allowedRoles={PERMISSIONS.PAGE_SUPPLIERS}>
            <SupplierPage />
          </RoleGuard>
        ),
      },
      {
        path: 'settings',
        element: (
          <RoleGuard allowedRoles={PERMISSIONS.PAGE_SETTINGS}>
            <SettingsPage />
          </RoleGuard>
        ),
      },
      {
        path: 'help',
        element: (
          <RoleGuard allowedRoles={PERMISSIONS.PAGE_HELP}>
            <HelpCenterPage />
          </RoleGuard>
        ),
      },
      {
        path: '*',
        element: <RoleHomeRedirect />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/login" replace />,
  },
]);

export default router;
