import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { unwrapItem, unwrapList, unwrapPage, getApiErrorMessage } from '../src/services/api.js';
import { DEFAULT_DEMO_ACCOUNTS, ROLES } from '../src/constants/index.js';
import { PERMISSIONS, canAccess, getDefaultHomeForRole } from '../src/utils/rbac.js';
import { headerLines } from '../src/components/print/receiptUtils.js';

describe('UI API 6-key envelope helpers & default demo accounts', () => {
  it('unwraps item, list, and paginated envelopes cleanly', () => {
    const itemEnv = {
      data: {
        success: true,
        message: 'OK',
        data: { id: '123', name: 'Semen Gresik' },
        meta: null,
        error: null,
        requestId: 'req-1',
      },
      status: 200,
    };
    assert.deepEqual(unwrapItem(itemEnv), { id: '123', name: 'Semen Gresik' });

    const pageEnv = {
      data: {
        success: true,
        message: 'OK',
        data: [{ id: 'a' }, { id: 'b' }],
        meta: {
          pagination: {
            page: 1,
            limit: 2,
            total: 5,
            totalPages: 3,
            hasNextPage: true,
            hasPrevPage: false,
          },
        },
        error: null,
        requestId: 'req-2',
      },
      status: 200,
    };
    assert.equal(unwrapList(pageEnv).length, 2);
    const page = unwrapPage(pageEnv);
    assert.equal(page.items.length, 2);
    assert.equal(page.pagination.hasNextPage, true);
    assert.equal(page.pagination.totalPages, 3);
    assert.equal(page.requestId, 'req-2');
  });

  it('extracts friendly error messages from 6-key error envelopes and network failures', () => {
    assert.equal(
      getApiErrorMessage({ response: { data: { success: false, message: 'Stok tidak mencukupi.' } } }),
      'Stok tidak mencukupi.',
    );
    assert.match(getApiErrorMessage({ code: 'ERR_NETWORK' }), /Server API/);
  });

  it('includes all 5 mandatory default accounts with password 123', () => {
    const emails = DEFAULT_DEMO_ACCOUNTS.map((a) => a.email);
    for (const required of [
      'vincent@owner.com',
      'admin@mail.com',
      'tests@mail.com',
      'dino@mail.com',
      'dina@mail.com',
    ]) {
      assert.ok(emails.includes(required), `Missing required default account ${required}`);
    }
    for (const acc of DEFAULT_DEMO_ACCOUNTS) {
      assert.equal(acc.password, '123');
      assert.ok(Object.values(ROLES).includes(acc.role));
    }
  });

  it('enforces UI RBAC permissions accurately per role (admin, cashier, warehouse)', () => {
    // Admin has full access
    assert.equal(getDefaultHomeForRole('admin'), '/pos');
    assert.equal(canAccess('admin', PERMISSIONS.MANAGE_PRODUCTS), true);
    assert.equal(canAccess('admin', PERMISSIONS.PAGE_REPORTS), true);
    assert.equal(canAccess('admin', PERMISSIONS.INVENTORY_ADJUST), true);

    // Cashier: POS & Debts yes, but NO product CRUD, NO stock-in/out/adjust, NO reports, NO supplier/settings admin
    assert.equal(getDefaultHomeForRole('cashier'), '/pos');
    assert.equal(canAccess('cashier', PERMISSIONS.PAGE_POS), true);
    assert.equal(canAccess('cashier', PERMISSIONS.PAGE_DEBTS), true);
    assert.equal(canAccess('cashier', PERMISSIONS.MANAGE_PRODUCTS), false);
    assert.equal(canAccess('cashier', PERMISSIONS.INVENTORY_STOCK_IN), false);
    assert.equal(canAccess('cashier', PERMISSIONS.INVENTORY_ADJUST), false);
    assert.equal(canAccess('cashier', PERMISSIONS.DELETE_CUSTOMERS), false);
    assert.equal(canAccess('cashier', PERMISSIONS.PAGE_REPORTS), false);
    assert.equal(canAccess('cashier', PERMISSIONS.MANAGE_SETTINGS), false);

    // Warehouse: Inventory home & stock-in/out/mutation yes, NO POS/debts/reports/product CRUD/adjust/opname
    assert.equal(getDefaultHomeForRole('warehouse'), '/inventory');
    assert.equal(canAccess('warehouse', PERMISSIONS.INVENTORY_STOCK_IN), true);
    assert.equal(canAccess('warehouse', PERMISSIONS.INVENTORY_STOCK_OUT), true);
    assert.equal(canAccess('warehouse', PERMISSIONS.INVENTORY_MUTATION), true);
    assert.equal(canAccess('warehouse', PERMISSIONS.INVENTORY_ADJUST), false);
    assert.equal(canAccess('warehouse', PERMISSIONS.INVENTORY_OPNAME), false);
    assert.equal(canAccess('warehouse', PERMISSIONS.MANAGE_PRODUCTS), false);
    assert.equal(canAccess('warehouse', PERMISSIONS.PAGE_POS), false);
    assert.equal(canAccess('warehouse', PERMISSIONS.PAGE_REPORTS), false);
  });

  it('syncs updated storeName, storeAddress, and storePhone into receipt headers', () => {
    const lines = headerLines({
      storeName: 'Toko Maju Makmur',
      storeAddress: 'Jl. Merdeka Baru No. 88, Surabaya',
      storePhone: '031-9988776',
      headerReceipt: 'TOKO SENTOSA\nToko Bangunan & Material Konstruksi\nJl. Raya Gresik No. 123\nTelp. 031-1234567',
      showAddress: true,
      showPhone: true,
    });
    assert.equal(lines[0], 'Toko Maju Makmur');
    assert.ok(lines.includes('Toko Bangunan & Material Konstruksi'));
    assert.ok(lines.includes('Jl. Merdeka Baru No. 88, Surabaya'));
    assert.ok(lines.includes('Telp. 031-9988776'));
    assert.ok(!lines.some((l) => /TOKO SENTOSA/i.test(l)));

    const hidden = headerLines({
      storeName: 'Toko Maju Makmur',
      storeAddress: 'Jl. Merdeka Baru No. 88',
      storePhone: '031-9988776',
      headerReceipt: 'TOKO SENTOSA\nJl. Raya Gresik No. 123\nTelp. 031-1234567',
      showAddress: false,
      showPhone: false,
    });
    assert.deepEqual(hidden, ['Toko Maju Makmur']);
  });
});
