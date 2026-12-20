import { ALL_ROLES, APP_META } from '../constants/index.js';

const envelope = (data, { message = 'Request processed successfully', meta } = {}) => ({
  type: 'object',
  required: ['success', 'message', 'data', 'meta', 'error', 'requestId'],
  properties: {
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: message },
    data,
    meta: meta || { type: 'object', nullable: true, example: null },
    error: { type: 'object', nullable: true, example: null },
    requestId: { type: 'string', format: 'uuid', example: '9c3f1f6a-8c2d-4c87-a088-58cb85a31099' },
  },
});

const ok = (description, data, opts = {}) => ({
  description,
  content: { 'application/json': { schema: envelope(data, opts) } },
});

const jsonBody = (schemaRef, required = true) => ({
  required,
  content: {
    'application/json': {
      schema: typeof schemaRef === 'string' ? { $ref: `#/components/schemas/${schemaRef}` } : schemaRef,
    },
  },
});

const err = (codes) =>
  Object.fromEntries(
    codes.map((c) => [
      c,
      {
        description:
          {
            400: 'BAD_REQUEST / VALIDATION_ERROR',
            401: 'UNAUTHORIZED — Missing, invalid, or expired JWT token',
            403: 'FORBIDDEN — Insufficient role permissions',
            404: 'NOT_FOUND — Requested resource not found',
            409: 'CONFLICT — Duplicate unique value or calculation mismatch',
          }[c] || 'ERROR',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
      },
    ]),
  );

const secured = [{ bearer: [] }];
const idParam = [
  { name: 'id', in: 'path', required: true, description: 'Resource UUID', schema: { type: 'string', format: 'uuid' } },
];
const paginationParams = [
  { name: 'page', in: 'query', required: false, schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
];
const dateRangeParams = [
  { name: 'from', in: 'query', required: false, schema: { type: 'string', format: 'date', example: '2026-01-01' } },
  { name: 'to', in: 'query', required: false, schema: { type: 'string', format: 'date', example: '2026-01-31' } },
];
const paginatedMeta = {
  type: 'object',
  properties: {
    pagination: { $ref: '#/components/schemas/Pagination' },
  },
};

export function buildOpenApi() {
  return {
    openapi: '3.0.3',
    info: {
      title: APP_META.NAME,
      version: APP_META.VERSION,
      description:
        'REST API Sistem Kasir (POS) & Manajemen Stok Multi-Satuan Toko Bangunan StokMaterial.id. Seluruh endpoint menggunakan format respons 6-key (`success`, `message`, `data`, `meta`, `error`, `requestId`), header `X-Request-Id`, primary key UUID, dan autentikasi JWT Access + Refresh.',
    },
    servers: [
      { url: 'http://localhost:5000/api/v1', description: 'Local Development Server' },
      { url: 'http://localhost:3500/api/v1', description: 'Docker Compose API Gateway' },
    ],
    tags: [
      { name: 'Observability', description: 'Health, version, public metadata, admin monitoring & audit logs' },
      { name: 'Auth', description: 'Login (email/username), register, refresh token, logout, profile & password' },
      { name: 'Users', description: 'Manajemen akun kasir, staf gudang, dan admin' },
      { name: 'Categories', description: 'Master kategori material bangunan' },
      { name: 'Brands', description: 'Master merek produk material' },
      { name: 'Suppliers', description: 'Master supplier dan termin pembayaran' },
      { name: 'Products', description: 'Katalog produk multi-satuan (3 tingkat konversi)' },
      { name: 'Wholesale', description: 'Aturan harga grosir bertingkat per produk & satuan' },
      { name: 'Customers', description: 'Profil mandor/kontraktor dan plafon kredit kasbon' },
      { name: 'Transactions', description: 'POS checkout, split payment, dan riwayat nota penjualan' },
      { name: 'Debts', description: 'Buku kasbon mandor, pelunasan cicilan, dan ringkasan piutang' },
      { name: 'Stocks', description: 'Barang masuk/keluar, transfer, adjustment, opname & mutasi stok' },
      { name: 'Purchases', description: 'Pembelian barang masuk (PO) dari supplier & pelunasan hutang dagang' },
      { name: 'Expenses', description: 'Pencatatan biaya operasional toko' },
      { name: 'Reports', description: 'Laporan dashboard, omset, laba rugi, arus kas, pembelian & stok' },
      { name: 'Branches', description: 'Manajemen cabang / depo toko' },
      { name: 'Settings', description: 'Preferensi toko, PPN, dan konfigurasi cetak struk' },
      { name: 'Notifications', description: 'Peringatan stok menipis, kasbon jatuh tempo & hutang supplier' },
      { name: 'Help', description: 'Panduan penggunaan & FAQ operasional toko' },
      { name: 'Backup', description: 'Riwayat dan unduhan pencadangan data toko' },
    ],
    components: {
      securitySchemes: {
        bearer: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          required: ['code', 'details'],
          properties: {
            code: { type: 'string', example: 'VALIDATION_ERROR' },
            details: { nullable: true },
          },
        },
        ErrorEnvelope: {
          type: 'object',
          required: ['success', 'message', 'data', 'meta', 'error', 'requestId'],
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Permintaan tidak dapat diproses.' },
            data: { nullable: true, example: null },
            meta: { nullable: true, example: null },
            error: { $ref: '#/components/schemas/Error' },
            requestId: { type: 'string', format: 'uuid' },
          },
        },
        Pagination: {
          type: 'object',
          required: ['page', 'limit', 'total', 'totalPages', 'hasNextPage', 'hasPrevPage'],
          properties: {
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 20 },
            total: { type: 'integer', example: 42 },
            totalPages: { type: 'integer', example: 3 },
            hasNextPage: { type: 'boolean', example: true },
            hasPrevPage: { type: 'boolean', example: false },
          },
        },
        DateRange: {
          type: 'object',
          properties: {
            from: { type: 'string', format: 'date', example: '2026-01-01' },
            to: { type: 'string', format: 'date', example: '2026-01-31' },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'Vincent G (Owner)' },
            username: { type: 'string', example: 'vincent' },
            email: { type: 'string', format: 'email', example: 'vincent@owner.com' },
            role: { type: 'string', enum: ALL_ROLES, example: 'admin' },
            isActive: { type: 'boolean', example: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        UserBrief: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'Dino (Kasir Depan)' },
            username: { type: 'string', example: 'dino' },
          },
        },
        AuthTokens: {
          type: 'object',
          properties: {
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' },
          },
        },
        AuthSession: {
          type: 'object',
          properties: {
            token: { type: 'string', description: 'Alias dari accessToken' },
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' },
            tokens: { $ref: '#/components/schemas/AuthTokens' },
            user: { $ref: '#/components/schemas/User' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'vincent@owner.com' },
            username: { type: 'string', example: 'vincent' },
            password: { type: 'string', example: '123' },
          },
        },
        RegisterRequest: {
          type: 'object',
          required: ['name', 'password'],
          properties: {
            name: { type: 'string', example: 'Budi Kasir' },
            username: { type: 'string', example: 'budi' },
            email: { type: 'string', format: 'email', example: 'budi@mail.com' },
            password: { type: 'string', minLength: 6, example: 'rahasia123' },
            role: { type: 'string', enum: ALL_ROLES, default: 'cashier' },
          },
        },
        RefreshRequest: {
          type: 'object',
          required: ['refreshToken'],
          properties: {
            refreshToken: { type: 'string' },
          },
        },
        ChangePasswordRequest: {
          type: 'object',
          required: ['currentPassword', 'newPassword'],
          properties: {
            currentPassword: { type: 'string', example: '123' },
            newPassword: { type: 'string', minLength: 6, example: 'baru123456' },
          },
        },
        UpdateUserRequest: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            role: { type: 'string', enum: ALL_ROLES },
            isActive: { type: 'boolean' },
            password: { type: 'string', minLength: 6 },
          },
        },
        HealthData: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'online' },
            database: { type: 'string', example: 'up' },
            appName: { type: 'string', example: 'StokMaterial.id API' },
            version: { type: 'string', example: '1.1.0' },
            uptimeSeconds: { type: 'integer', example: 120 },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
        VersionData: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'StokMaterial.id API' },
            version: { type: 'string', example: '1.1.0' },
            nodeVersion: { type: 'string', example: 'v24.18.1' },
            environment: { type: 'string', example: 'development' },
          },
        },
        PublicData: {
          type: 'object',
          properties: {
            appName: { type: 'string', example: 'StokMaterial.id API' },
            version: { type: 'string', example: '1.1.0' },
            description: { type: 'string' },
            docsUrl: { type: 'string', example: '/api/docs' },
            openApiUrl: { type: 'string', example: '/api/docs.json' },
            features: { type: 'array', items: { type: 'string' } },
          },
        },
        MonitoringData: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'healthy' },
            uptimeSeconds: { type: 'integer' },
            memory: {
              type: 'object',
              properties: {
                rssMb: { type: 'number', example: 85.4 },
                heapUsedMb: { type: 'number', example: 42.1 },
                heapTotalMb: { type: 'number', example: 64.0 },
              },
            },
            database: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'up' },
                counts: {
                  type: 'object',
                  properties: {
                    users: { type: 'integer', example: 5 },
                    products: { type: 'integer', example: 9 },
                    customers: { type: 'integer', example: 3 },
                    transactions: { type: 'integer', example: 81 },
                    purchases: { type: 'integer', example: 6 },
                    expenses: { type: 'integer', example: 6 },
                    activityLogs: { type: 'integer', example: 25 },
                  },
                },
              },
            },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
        ActivityLog: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            actorId: { type: 'string', format: 'uuid', nullable: true },
            actorEmail: { type: 'string', nullable: true, example: 'vincent@owner.com' },
            actorRole: { type: 'string', nullable: true, example: 'admin' },
            action: { type: 'string', example: 'POST_TRANSACTIONS' },
            resource: { type: 'string', example: 'transactions' },
            resourceId: { type: 'string', nullable: true },
            method: { type: 'string', example: 'POST' },
            path: { type: 'string', example: '/api/v1/transactions' },
            statusCode: { type: 'integer', example: 201 },
            requestId: { type: 'string', format: 'uuid' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Category: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'Semen & Mortar' },
            icon: { type: 'string', example: '🧱' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        CategoryRequest: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', example: 'Semen & Mortar' },
            icon: { type: 'string', example: '🧱' },
          },
        },
        Brand: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'Semen Gresik' },
            origin: { type: 'string', nullable: true, example: 'Indonesia' },
            productCount: { type: 'integer', example: 2 },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        BrandRequest: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', example: 'Semen Gresik' },
            origin: { type: 'string', example: 'Indonesia' },
          },
        },
        Supplier: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            code: { type: 'string', example: 'SI-001' },
            name: { type: 'string', example: 'PT Semen Indonesia Distributor' },
            category: { type: 'string', example: 'Semen & Mortar' },
            contactPerson: { type: 'string', nullable: true, example: 'Pak Hendra' },
            phone: { type: 'string', nullable: true, example: '081233445566' },
            email: { type: 'string', format: 'email', nullable: true },
            address: { type: 'string', nullable: true },
            paymentTerms: { type: 'string', example: 'Tempo 30 Hari' },
            status: { type: 'string', example: 'Aktif' },
            isActive: { type: 'boolean', example: true },
          },
        },
        SupplierRequest: {
          type: 'object',
          required: ['name'],
          properties: {
            code: { type: 'string', example: 'SI-009' },
            name: { type: 'string', example: 'PT Baja Jaya' },
            category: { type: 'string', example: 'Besi & Baja Ringan' },
            contactPerson: { type: 'string' },
            phone: { type: 'string' },
            email: { type: 'string', format: 'email' },
            address: { type: 'string' },
            paymentTerms: { type: 'string', example: 'Tempo 14 Hari' },
          },
        },
        ProductUnit: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            productId: { type: 'string', format: 'uuid' },
            unitName: { type: 'string', example: 'Sak 50kg' },
            conversionFactor: { type: 'number', example: 50 },
            buyPrice: { type: 'number', example: 57000 },
            sellPrice: { type: 'number', example: 64000 },
            level: { type: 'integer', example: 3 },
            isBase: { type: 'boolean', example: false },
          },
        },
        Product: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            sku: { type: 'string', example: 'SMN-GRS-50' },
            name: { type: 'string', example: 'Semen Gresik 50 Kg' },
            categoryId: { type: 'string', format: 'uuid' },
            brandId: { type: 'string', format: 'uuid', nullable: true },
            baseUnit: { type: 'string', example: 'Kg' },
            minStock: { type: 'number', example: 500 },
            currentStockBase: { type: 'number', example: 5000 },
            humanReadableStock: { type: 'string', example: '5000 Kg (~100 Sak 50kg)' },
            isLowStock: { type: 'boolean', example: false },
            location: { type: 'string', nullable: true, example: 'Gudang A - Rak 1' },
            isActive: { type: 'boolean', example: true },
            units: { type: 'array', items: { $ref: '#/components/schemas/ProductUnit' } },
          },
        },
        ProductRequest: {
          type: 'object',
          required: ['sku', 'name', 'categoryId', 'baseUnit'],
          properties: {
            sku: { type: 'string', example: 'SMN-NEW-50' },
            name: { type: 'string', example: 'Semen Nusantara 50 Kg' },
            categoryId: { type: 'string', format: 'uuid' },
            brandId: { type: 'string', format: 'uuid', nullable: true },
            baseUnit: { type: 'string', example: 'Kg' },
            minStock: { type: 'number', example: 200 },
            currentStockBase: { type: 'number', example: 1000 },
            location: { type: 'string', example: 'Gudang Utama' },
            units: { type: 'array', items: { $ref: '#/components/schemas/ProductUnit' } },
          },
        },
        WholesalePrice: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            productId: { type: 'string', format: 'uuid' },
            unitId: { type: 'string', format: 'uuid' },
            label: { type: 'string', example: 'Grosir Proyek >= 20 Sak' },
            minQty: { type: 'number', example: 20 },
            price: { type: 'number', example: 61500 },
            target: { type: 'string', nullable: true, example: 'Mandor / Proyek' },
            isActive: { type: 'boolean', example: true },
          },
        },
        WholesaleRequest: {
          type: 'object',
          required: ['productId', 'unitId', 'label', 'minQty', 'price'],
          properties: {
            productId: { type: 'string', format: 'uuid' },
            unitId: { type: 'string', format: 'uuid' },
            label: { type: 'string', example: 'Harga Proyek' },
            minQty: { type: 'number', example: 10 },
            price: { type: 'number', example: 62000 },
            target: { type: 'string', example: 'Mandor / Proyek' },
            isActive: { type: 'boolean', default: true },
          },
        },
        Customer: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'Mandor Slamet' },
            phone: { type: 'string', nullable: true, example: '081234567890' },
            address: { type: 'string', nullable: true },
            creditLimit: { type: 'number', example: 10000000 },
            currentDebt: { type: 'number', example: 2500000 },
            termDays: { type: 'integer', example: 14 },
            isActive: { type: 'boolean', example: true },
          },
        },
        CustomerRequest: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', example: 'Mandor Budi' },
            phone: { type: 'string', example: '081299887766' },
            address: { type: 'string' },
            creditLimit: { type: 'number', example: 5000000 },
            termDays: { type: 'integer', example: 14 },
          },
        },
        TransactionItem: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            productId: { type: 'string', format: 'uuid' },
            unitId: { type: 'string', format: 'uuid', nullable: true },
            productName: { type: 'string', example: 'Semen Gresik 50 Kg' },
            unitName: { type: 'string', example: 'Sak 50kg' },
            qty: { type: 'number', example: 2 },
            conversionFactor: { type: 'number', example: 50 },
            qtyBaseUnit: { type: 'number', example: 100 },
            unitPrice: { type: 'number', example: 64000 },
            unitCost: { type: 'number', example: 57000 },
            subtotal: { type: 'number', example: 128000 },
          },
        },
        TransactionPayment: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            paymentMethod: { type: 'string', enum: ['CASH', 'TRANSFER', 'QRIS', 'CARD', 'DEBT'] },
            amount: { type: 'number', example: 128000 },
            referenceNo: { type: 'string', nullable: true },
          },
        },
        CheckoutRequest: {
          type: 'object',
          required: ['items'],
          properties: {
            customerId: { type: 'string', format: 'uuid', nullable: true },
            discount: { type: 'number', example: 0 },
            discountPercent: { type: 'number', example: 0 },
            paymentMethod: { type: 'string', enum: ['CASH', 'TRANSFER', 'QRIS', 'CARD', 'DEBT'], default: 'CASH' },
            useWholesale: { type: 'boolean', default: true },
            expectedTotal: { type: 'number', example: 128000 },
            idempotencyKey: { type: 'string', example: 'pos-2026-0001' },
            dueDate: { type: 'string', format: 'date', nullable: true },
            notes: { type: 'string' },
            items: {
              type: 'array',
              minItems: 1,
              items: {
                type: 'object',
                required: ['productId', 'unitId', 'qty'],
                properties: {
                  productId: { type: 'string', format: 'uuid' },
                  unitId: { type: 'string', format: 'uuid' },
                  qty: { type: 'number', example: 2 },
                  unitPrice: { type: 'number', description: 'Opsional (override khusus admin)' },
                },
              },
            },
            payments: {
              type: 'array',
              items: {
                type: 'object',
                required: ['method', 'amount'],
                properties: {
                  method: { type: 'string', enum: ['CASH', 'TRANSFER', 'QRIS', 'CARD', 'DEBT'], example: 'CASH' },
                  amount: { type: 'number', example: 150000 },
                  referenceNo: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        Transaction: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            invoiceNumber: { type: 'string', example: 'INV-20260115-0001' },
            customerId: { type: 'string', format: 'uuid', nullable: true },
            cashierId: { type: 'string', format: 'uuid' },
            transactionDate: { type: 'string', format: 'date-time' },
            subtotal: { type: 'number', example: 128000 },
            discount: { type: 'number', example: 0 },
            taxRate: { type: 'number', example: 0 },
            taxAmount: { type: 'number', example: 0 },
            totalAmount: { type: 'number', example: 128000 },
            cashReceived: { type: 'number', example: 150000 },
            changeAmount: { type: 'number', example: 22000 },
            paidAmount: { type: 'number', example: 128000 },
            debtAmount: { type: 'number', example: 0 },
            paymentStatus: { type: 'string', enum: ['PAID', 'PARTIAL', 'UNPAID'] },
            dueDate: { type: 'string', format: 'date', nullable: true },
            notes: { type: 'string', nullable: true },
            items: { type: 'array', items: { $ref: '#/components/schemas/TransactionItem' } },
            payments: { type: 'array', items: { $ref: '#/components/schemas/TransactionPayment' } },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        DebtPayRequest: {
          type: 'object',
          required: ['customerId', 'amount'],
          properties: {
            customerId: { type: 'string', format: 'uuid' },
            transactionId: { type: 'string', format: 'uuid', nullable: true },
            amount: { type: 'number', example: 500000 },
            paymentMethod: { type: 'string', enum: ['CASH', 'TRANSFER', 'QRIS'], default: 'CASH' },
            notes: { type: 'string', example: 'Cicilan kasbon tahap 1' },
          },
        },
        DebtPayment: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            customerId: { type: 'string', format: 'uuid' },
            transactionId: { type: 'string', format: 'uuid', nullable: true },
            amount: { type: 'number', example: 500000 },
            paymentMethod: { type: 'string', enum: ['CASH', 'TRANSFER', 'QRIS'] },
            paymentDate: { type: 'string', format: 'date-time' },
            receivedBy: { type: 'string', format: 'uuid' },
            notes: { type: 'string', nullable: true },
          },
        },
        DebtPayResult: {
          type: 'object',
          properties: {
            payment: { $ref: '#/components/schemas/DebtPayment' },
            previousDebt: { type: 'number', example: 1000000 },
            remainingDebt: { type: 'number', example: 500000 },
          },
        },
        DebtSummary: {
          type: 'object',
          properties: {
            totalDebt: { type: 'number', example: 7500000 },
            overdueTotal: { type: 'number', example: 1200000 },
            overdueCustomers: { type: 'integer', example: 1 },
            activeDebtors: { type: 'integer', example: 3 },
            customers: {
              type: 'object',
              additionalProperties: {
                type: 'object',
                properties: {
                  debt: { type: 'number' },
                  overdue: { type: 'number' },
                  unpaidCount: { type: 'integer' },
                },
              },
            },
          },
        },
        StockMovement: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            productId: { type: 'string', format: 'uuid' },
            type: { type: 'string', enum: ['SALE', 'IN', 'ADJUSTMENT', 'RETURN', 'OUT', 'TRANSFER', 'OPNAME'] },
            qtyBaseUnit: { type: 'number', example: 500 },
            previousStock: { type: 'number', example: 4500 },
            newStock: { type: 'number', example: 5000 },
            refNo: { type: 'string', nullable: true, example: 'DO-20260115-01' },
            fromLocation: { type: 'string', nullable: true },
            toLocation: { type: 'string', nullable: true },
            destination: { type: 'string', nullable: true },
            receiver: { type: 'string', nullable: true },
            driver: { type: 'string', nullable: true },
            reason: { type: 'string', nullable: true },
            unitName: { type: 'string', nullable: true, example: 'Sak 50kg' },
            qtyInput: { type: 'number', nullable: true, example: 10 },
            notes: { type: 'string', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        StockOperationResult: {
          type: 'object',
          properties: {
            product: { $ref: '#/components/schemas/Product' },
            movement: { $ref: '#/components/schemas/StockMovement' },
          },
        },
        StockInRequest: {
          type: 'object',
          required: ['productId', 'qty'],
          properties: {
            productId: { type: 'string', format: 'uuid' },
            unitId: { type: 'string', format: 'uuid' },
            qty: { type: 'number', example: 10 },
            notes: { type: 'string', example: 'Koreksi stok masuk gudang' },
          },
        },
        StockOutRequest: {
          type: 'object',
          required: ['productId', 'qty'],
          properties: {
            productId: { type: 'string', format: 'uuid' },
            unitId: { type: 'string', format: 'uuid' },
            qty: { type: 'number', example: 5 },
            destination: { type: 'string', example: 'Proyek Perumahan Melati' },
            receiver: { type: 'string', example: 'Pak Slamet' },
            driver: { type: 'string', example: 'Pak Agus' },
            notes: { type: 'string' },
          },
        },
        StockTransferRequest: {
          type: 'object',
          required: ['productId', 'qty', 'fromLocation', 'toLocation'],
          properties: {
            productId: { type: 'string', format: 'uuid' },
            unitId: { type: 'string', format: 'uuid' },
            qty: { type: 'number', example: 20 },
            fromLocation: { type: 'string', example: 'Gudang A' },
            toLocation: { type: 'string', example: 'Gudang B' },
            notes: { type: 'string' },
          },
        },
        StockAdjustRequest: {
          type: 'object',
          required: ['productId', 'actualBaseQty', 'reason'],
          properties: {
            productId: { type: 'string', format: 'uuid' },
            actualBaseQty: { type: 'number', example: 4950 },
            reason: { type: 'string', example: '1 sak pecah saat bongkar muat' },
          },
        },
        StockOpnameRequest: {
          type: 'object',
          required: ['items'],
          properties: {
            notes: { type: 'string', example: 'Opname bulanan gudang utama' },
            items: {
              type: 'array',
              minItems: 1,
              items: {
                type: 'object',
                required: ['productId', 'physicalQty'],
                properties: {
                  productId: { type: 'string', format: 'uuid' },
                  physicalQty: { type: 'number', example: 4980 },
                },
              },
            },
          },
        },
        StockOpnameResult: {
          type: 'object',
          properties: {
            refNo: { type: 'string', example: 'OPN-20260115-01' },
            adjustedCount: { type: 'integer', example: 2 },
            results: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  previousStock: { type: 'number' },
                  newStock: { type: 'number' },
                  diff: { type: 'number' },
                },
              },
            },
          },
        },
        PurchaseItem: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            productId: { type: 'string', format: 'uuid' },
            unitId: { type: 'string', format: 'uuid' },
            productName: { type: 'string', example: 'Semen Gresik 50 Kg' },
            unitName: { type: 'string', example: 'Sak 50kg' },
            qty: { type: 'number', example: 40 },
            conversionFactor: { type: 'number', example: 50 },
            qtyBaseUnit: { type: 'number', example: 2000 },
            unitCost: { type: 'number', example: 57000 },
            subtotal: { type: 'number', example: 2280000 },
          },
        },
        Purchase: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            number: { type: 'string', example: 'PO-20260115-01' },
            supplierId: { type: 'string', format: 'uuid' },
            purchaseDate: { type: 'string', format: 'date' },
            paymentTerm: { type: 'string', nullable: true, example: 'Tempo 30 Hari' },
            dueDate: { type: 'string', format: 'date', nullable: true },
            status: { type: 'string', example: 'Diterima Lengkap' },
            paymentStatus: { type: 'string', enum: ['LUNAS', 'BELUM_LUNAS'] },
            totalAmount: { type: 'number', example: 2280000 },
            paidAmount: { type: 'number', example: 2280000 },
            paidAt: { type: 'string', format: 'date', nullable: true },
            notes: { type: 'string', nullable: true },
            items: { type: 'array', items: { $ref: '#/components/schemas/PurchaseItem' } },
          },
        },
        CreatePurchaseRequest: {
          type: 'object',
          required: ['supplierId', 'items'],
          properties: {
            supplierId: { type: 'string', format: 'uuid' },
            purchaseDate: { type: 'string', format: 'date', example: '2026-01-15' },
            paid: { type: 'boolean', default: true },
            notes: { type: 'string' },
            items: {
              type: 'array',
              minItems: 1,
              items: {
                type: 'object',
                required: ['productId', 'unitId', 'qty', 'unitCost'],
                properties: {
                  productId: { type: 'string', format: 'uuid' },
                  unitId: { type: 'string', format: 'uuid' },
                  qty: { type: 'number', example: 20 },
                  unitCost: { type: 'number', example: 57000 },
                },
              },
            },
          },
        },
        Expense: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            expenseDate: { type: 'string', format: 'date', example: '2026-01-15' },
            category: { type: 'string', example: 'Transport & BBM' },
            description: { type: 'string', nullable: true, example: 'BBM truk kirim proyek' },
            amount: { type: 'number', example: 150000 },
            paymentMethod: { type: 'string', enum: ['CASH', 'TRANSFER', 'QRIS', 'CARD'] },
            createdBy: { type: 'string', format: 'uuid', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        CreateExpenseRequest: {
          type: 'object',
          required: ['category', 'amount'],
          properties: {
            expenseDate: { type: 'string', format: 'date', example: '2026-01-15' },
            category: { type: 'string', example: 'Transport & BBM' },
            description: { type: 'string', example: 'BBM truk kirim proyek' },
            amount: { type: 'number', example: 150000 },
            paymentMethod: { type: 'string', enum: ['CASH', 'TRANSFER', 'QRIS', 'CARD'], default: 'CASH' },
          },
        },
        DashboardSummary: {
          type: 'object',
          properties: {
            totalRevenue: { type: 'number', example: 45000000 },
            totalCashReceived: { type: 'number', example: 38000000 },
            totalDebtGiven: { type: 'number', example: 7000000 },
            totalOutstandingDebt: { type: 'number', example: 4200000 },
            transactionCount: { type: 'integer', example: 81 },
            totalCustomers: { type: 'integer', example: 3 },
            lowStockCount: { type: 'integer', example: 2 },
            lowStockProducts: { type: 'array', items: { $ref: '#/components/schemas/Product' } },
            topItems: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productName: { type: 'string' },
                  unitName: { type: 'string' },
                  totalSoldQty: { type: 'number' },
                  totalGrossSales: { type: 'number' },
                },
              },
            },
            recentTransactions: { type: 'array', items: { $ref: '#/components/schemas/Transaction' } },
          },
        },
        ReportsOverview: {
          type: 'object',
          properties: {
            range: { $ref: '#/components/schemas/DateRange' },
            totals: {
              type: 'object',
              properties: {
                count: { type: 'integer' },
                sales: { type: 'number' },
                discount: { type: 'number' },
                tax: { type: 'number' },
                paid: { type: 'number' },
                debt: { type: 'number' },
                average: { type: 'number' },
              },
            },
            daily: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  date: { type: 'string', format: 'date' },
                  count: { type: 'integer' },
                  sales: { type: 'number' },
                },
              },
            },
            methods: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  method: { type: 'string' },
                  amount: { type: 'number' },
                  count: { type: 'integer' },
                },
              },
            },
            categories: {
              type: 'array',
              items: {
                type: 'object',
                properties: { name: { type: 'string' }, amount: { type: 'number' } },
              },
            },
            topProducts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  unit: { type: 'string' },
                  qty: { type: 'number' },
                  amount: { type: 'number' },
                },
              },
            },
            receivable: {
              type: 'object',
              properties: { outstanding: { type: 'number' }, customers: { type: 'integer' } },
            },
            lowStockCount: { type: 'integer' },
          },
        },
        PurchasesReport: {
          type: 'object',
          properties: {
            range: { $ref: '#/components/schemas/DateRange' },
            totals: {
              type: 'object',
              properties: {
                count: { type: 'integer' },
                amount: { type: 'number' },
                paid: { type: 'number' },
                unpaid: { type: 'number' },
                unpaidCount: { type: 'integer' },
              },
            },
            bySupplier: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  count: { type: 'integer' },
                  amount: { type: 'number' },
                },
              },
            },
            list: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  number: { type: 'string' },
                  purchaseDate: { type: 'string', format: 'date' },
                  paymentTerm: { type: 'string', nullable: true },
                  paymentStatus: { type: 'string' },
                  totalAmount: { type: 'number' },
                  dueDate: { type: 'string', format: 'date', nullable: true },
                  supplier: { type: 'string' },
                  items: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        ProfitLossReport: {
          type: 'object',
          properties: {
            range: { $ref: '#/components/schemas/DateRange' },
            transactionCount: { type: 'integer' },
            revenue: {
              type: 'object',
              properties: {
                gross: { type: 'number' },
                discount: { type: 'number' },
                net: { type: 'number' },
                taxCollected: { type: 'number' },
              },
            },
            cogs: { type: 'number' },
            grossProfit: { type: 'number' },
            grossMarginPercent: { type: 'number' },
            expenses: {
              type: 'object',
              properties: {
                total: { type: 'number' },
                byCategory: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: { category: { type: 'string' }, amount: { type: 'number' } },
                  },
                },
              },
            },
            netProfit: { type: 'number' },
            linesWithoutCost: { type: 'integer' },
          },
        },
        CashFlowReport: {
          type: 'object',
          properties: {
            range: { $ref: '#/components/schemas/DateRange' },
            cashIn: {
              type: 'object',
              properties: {
                sales: { type: 'number' },
                debtPayments: { type: 'number' },
                total: { type: 'number' },
                salesByMethod: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: { method: { type: 'string' }, amount: { type: 'number' } },
                  },
                },
              },
            },
            cashOut: {
              type: 'object',
              properties: {
                purchases: { type: 'number' },
                expenses: { type: 'number' },
                total: { type: 'number' },
                expensesByCategory: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: { category: { type: 'string' }, amount: { type: 'number' } },
                  },
                },
              },
            },
            net: { type: 'number' },
            daily: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  date: { type: 'string', format: 'date' },
                  in: { type: 'number' },
                  out: { type: 'number' },
                },
              },
            },
          },
        },
        StockReport: {
          type: 'object',
          properties: {
            totals: {
              type: 'object',
              properties: {
                products: { type: 'integer' },
                low: { type: 'integer' },
                empty: { type: 'integer' },
                costValue: { type: 'number' },
                sellValue: { type: 'number' },
              },
            },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  sku: { type: 'string' },
                  name: { type: 'string' },
                  category: { type: 'string', nullable: true },
                  baseUnit: { type: 'string' },
                  stock: { type: 'number' },
                  minStock: { type: 'number' },
                  status: { type: 'string', enum: ['aman', 'menipis', 'habis'] },
                  costValue: { type: 'number' },
                  sellValue: { type: 'number' },
                },
              },
            },
          },
        },
        Branch: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'Depo Pusat Sentosa' },
            address: { type: 'string', nullable: true },
            type: { type: 'string', nullable: true, example: 'Toko Utama & Gudang Pusat' },
            status: { type: 'string', enum: ['Aktif', 'Dalam Persiapan', 'Nonaktif'] },
            isMain: { type: 'boolean', example: true },
          },
        },
        BranchRequest: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', example: 'Cabang Sentosa Barat' },
            address: { type: 'string' },
            type: { type: 'string', example: 'Depo Material' },
            status: { type: 'string', enum: ['Aktif', 'Dalam Persiapan', 'Nonaktif'], default: 'Aktif' },
          },
        },
        Settings: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'system_settings' },
            storeName: { type: 'string', example: 'Toko Sentosa' },
            storeAddress: { type: 'string' },
            storePhone: { type: 'string' },
            storeEmail: { type: 'string', format: 'email' },
            logoUrl: { type: 'string', nullable: true },
            headerReceipt: { type: 'string' },
            footerReceipt: { type: 'string' },
            showLogo: { type: 'boolean' },
            showAddress: { type: 'boolean' },
            showPhone: { type: 'boolean' },
            showCashier: { type: 'boolean' },
            showThanks: { type: 'boolean' },
            autoPrint: { type: 'boolean' },
            taxRate: { type: 'number', example: 0 },
            lowStockAlert: { type: 'string', example: '50' },
            emptyStockAlert: { type: 'string', example: '0' },
            allowMinusStock: { type: 'string', enum: ['yes', 'no'], example: 'no' },
            showHppCashier: { type: 'string', enum: ['yes', 'no'], example: 'no' },
          },
        },
        NotificationItem: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'stock-uuid' },
            type: { type: 'string', enum: ['danger', 'warning', 'success'] },
            title: { type: 'string', example: 'Stok Menipis' },
            desc: { type: 'string' },
            at: { type: 'string', format: 'date-time' },
            link: { type: 'string', example: '/inventory?tab=stock-list' },
          },
        },
        HelpItem: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            title: { type: 'string' },
            body: { type: 'string', nullable: true },
            extra: { type: 'string', nullable: true },
          },
        },
        HelpGrouped: {
          type: 'object',
          properties: {
            guide: { type: 'array', items: { $ref: '#/components/schemas/HelpItem' } },
            video: { type: 'array', items: { $ref: '#/components/schemas/HelpItem' } },
            faq: { type: 'array', items: { $ref: '#/components/schemas/HelpItem' } },
            shortcut: { type: 'array', items: { $ref: '#/components/schemas/HelpItem' } },
            contact: { type: 'array', items: { $ref: '#/components/schemas/HelpItem' } },
            about: { type: 'array', items: { $ref: '#/components/schemas/HelpItem' } },
          },
        },
        BackupLog: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            fileName: { type: 'string', example: 'stokmaterial-backup-2026-01-15T10-00-00-000Z.json' },
            sizeBytes: { type: 'integer', example: 48210 },
            rowCounts: { type: 'object', additionalProperties: { type: 'integer' } },
            createdBy: { type: 'string', format: 'uuid', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        BackupPayload: {
          type: 'object',
          properties: {
            app: { type: 'string', example: 'StokMaterial.id' },
            createdAt: { type: 'string', format: 'date-time' },
            rowCounts: { type: 'object', additionalProperties: { type: 'integer' } },
            data: { type: 'object', additionalProperties: { type: 'array', items: { type: 'object' } } },
          },
        },
      },
    },
    paths: {
      // --- Observability ---
      '/health': {
        get: {
          tags: ['Observability'],
          summary: 'Health check API dan konektivitas PostgreSQL',
          responses: { 200: ok('Service healthy', { $ref: '#/components/schemas/HealthData' }) },
        },
      },
      '/version': {
        get: {
          tags: ['Observability'],
          summary: 'Informasi versi aplikasi dan runtime Node.js',
          responses: { 200: ok('Version info', { $ref: '#/components/schemas/VersionData' }) },
        },
      },
      '/public': {
        get: {
          tags: ['Observability'],
          summary: 'Metadata layanan publik dan tautan dokumentasi API',
          responses: { 200: ok('Public metadata', { $ref: '#/components/schemas/PublicData' }) },
        },
      },
      '/monitoring': {
        get: {
          tags: ['Observability'],
          summary: 'Metrik monitoring sistem & jumlah record DB (Admin)',
          security: secured,
          responses: {
            200: ok('Monitoring metrics', { $ref: '#/components/schemas/MonitoringData' }),
            ...err([401, 403]),
          },
        },
      },
      '/activities': {
        get: {
          tags: ['Observability'],
          summary: 'Audit log aktivitas API terpaginasi (Admin)',
          security: secured,
          parameters: paginationParams,
          responses: {
            200: ok('Activity logs', { type: 'array', items: { $ref: '#/components/schemas/ActivityLog' } }, { meta: paginatedMeta }),
            ...err([401, 403]),
          },
        },
      },

      // --- Auth ---
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login dengan email atau username dan password',
          requestBody: jsonBody('LoginRequest'),
          responses: {
            200: ok('Login berhasil', { $ref: '#/components/schemas/AuthSession' }),
            ...err([400, 401, 403]),
          },
        },
      },
      '/auth/refresh': {
        post: {
          tags: ['Auth'],
          summary: 'Perbarui Access Token menggunakan Refresh Token',
          requestBody: jsonBody('RefreshRequest'),
          responses: {
            200: ok('Token diperbarui', { $ref: '#/components/schemas/AuthSession' }),
            ...err([400, 401]),
          },
        },
      },
      '/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Logout dari sesi aktif',
          security: secured,
          responses: {
            200: ok('Logout berhasil', { nullable: true, example: null }),
            ...err([401]),
          },
        },
      },
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Daftarkan akun staf baru (Admin)',
          security: secured,
          requestBody: jsonBody('RegisterRequest'),
          responses: {
            201: ok('Pengguna terdaftar', { $ref: '#/components/schemas/User' }),
            ...err([400, 401, 403, 409]),
          },
        },
      },
      '/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Ambil profil pengguna aktif',
          security: secured,
          responses: {
            200: ok('Profil aktif', { $ref: '#/components/schemas/User' }),
            ...err([401]),
          },
        },
      },
      '/auth/password': {
        put: {
          tags: ['Auth'],
          summary: 'Ganti kata sandi akun sendiri',
          security: secured,
          requestBody: jsonBody('ChangePasswordRequest'),
          responses: {
            200: ok('Kata sandi diperbarui', { nullable: true, example: null }),
            ...err([400, 401]),
          },
        },
      },

      // --- Users ---
      '/users': {
        get: {
          tags: ['Users'],
          summary: 'Daftar seluruh akun staf (Admin)',
          security: secured,
          responses: {
            200: ok('Daftar pengguna', { type: 'array', items: { $ref: '#/components/schemas/User' } }, { meta: paginatedMeta }),
            ...err([401, 403]),
          },
        },
        post: {
          tags: ['Users'],
          summary: 'Tambah akun staf baru (Admin)',
          security: secured,
          requestBody: jsonBody('RegisterRequest'),
          responses: {
            201: ok('Pengguna ditambahkan', { $ref: '#/components/schemas/User' }),
            ...err([400, 401, 403, 409]),
          },
        },
      },
      '/users/{id}': {
        put: {
          tags: ['Users'],
          summary: 'Perbarui data, peran, status aktif, atau password akun (Admin)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('UpdateUserRequest'),
          responses: {
            200: ok('Pengguna diperbarui', { $ref: '#/components/schemas/User' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },

      // --- Categories ---
      '/categories': {
        get: {
          tags: ['Categories'],
          summary: 'Daftar kategori produk material',
          responses: {
            200: ok('Daftar kategori', { type: 'array', items: { $ref: '#/components/schemas/Category' } }, { meta: paginatedMeta }),
          },
        },
        post: {
          tags: ['Categories'],
          summary: 'Tambah kategori baru (Admin)',
          security: secured,
          requestBody: jsonBody('CategoryRequest'),
          responses: {
            201: ok('Kategori dibuat', { $ref: '#/components/schemas/Category' }),
            ...err([400, 401, 403, 409]),
          },
        },
      },

      // --- Brands ---
      '/brands': {
        get: {
          tags: ['Brands'],
          summary: 'Daftar merek material',
          security: secured,
          responses: {
            200: ok('Daftar merek', { type: 'array', items: { $ref: '#/components/schemas/Brand' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
        post: {
          tags: ['Brands'],
          summary: 'Tambah merek baru (Admin)',
          security: secured,
          requestBody: jsonBody('BrandRequest'),
          responses: {
            201: ok('Merek dibuat', { $ref: '#/components/schemas/Brand' }),
            ...err([400, 401, 403, 409]),
          },
        },
      },
      '/brands/{id}': {
        put: {
          tags: ['Brands'],
          summary: 'Perbarui merek (Admin)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('BrandRequest'),
          responses: {
            200: ok('Merek diperbarui', { $ref: '#/components/schemas/Brand' }),
            ...err([400, 401, 403, 404]),
          },
        },
        delete: {
          tags: ['Brands'],
          summary: 'Hapus merek (Admin) — HTTP 200 dengan data: null',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Merek dihapus', { nullable: true, example: null }),
            ...err([400, 401, 403, 404]),
          },
        },
      },

      // --- Suppliers ---
      '/suppliers': {
        get: {
          tags: ['Suppliers'],
          summary: 'Daftar supplier beserta statistik pembelian',
          security: secured,
          responses: {
            200: ok('Daftar supplier', { type: 'array', items: { $ref: '#/components/schemas/Supplier' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
        post: {
          tags: ['Suppliers'],
          summary: 'Tambah supplier baru (Admin)',
          security: secured,
          requestBody: jsonBody('SupplierRequest'),
          responses: {
            201: ok('Supplier dibuat', { $ref: '#/components/schemas/Supplier' }),
            ...err([400, 401, 403, 409]),
          },
        },
      },
      '/suppliers/{id}': {
        get: {
          tags: ['Suppliers'],
          summary: 'Detail supplier berdasarkan UUID',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Detail supplier', { $ref: '#/components/schemas/Supplier' }),
            ...err([401, 404]),
          },
        },
        put: {
          tags: ['Suppliers'],
          summary: 'Perbarui supplier (Admin)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('SupplierRequest'),
          responses: {
            200: ok('Supplier diperbarui', { $ref: '#/components/schemas/Supplier' }),
            ...err([400, 401, 403, 404]),
          },
        },
        delete: {
          tags: ['Suppliers'],
          summary: 'Hapus supplier (Admin) — HTTP 200 dengan data: null',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Supplier dihapus', { nullable: true, example: null }),
            ...err([401, 403, 404]),
          },
        },
      },

      // --- Products ---
      '/products': {
        get: {
          tags: ['Products'],
          summary: 'Daftar produk multi-satuan dengan filter pencarian dan kategori',
          security: secured,
          parameters: [
            { name: 'search', in: 'query', required: false, schema: { type: 'string' } },
            { name: 'categoryId', in: 'query', required: false, schema: { type: 'string', format: 'uuid' } },
            { name: 'activeOnly', in: 'query', required: false, schema: { type: 'boolean', default: true } },
          ],
          responses: {
            200: ok('Daftar produk', { type: 'array', items: { $ref: '#/components/schemas/Product' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
        post: {
          tags: ['Products'],
          summary: 'Tambah produk multi-satuan baru (Admin)',
          security: secured,
          requestBody: jsonBody('ProductRequest'),
          responses: {
            201: ok('Produk dibuat', { $ref: '#/components/schemas/Product' }),
            ...err([400, 401, 403, 409]),
          },
        },
      },
      '/products/{id}': {
        get: {
          tags: ['Products'],
          summary: 'Detail produk beserta satuan bertingkat',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Detail produk', { $ref: '#/components/schemas/Product' }),
            ...err([401, 404]),
          },
        },
        put: {
          tags: ['Products'],
          summary: 'Perbarui produk dan satuan (Admin)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('ProductRequest'),
          responses: {
            200: ok('Produk diperbarui', { $ref: '#/components/schemas/Product' }),
            ...err([400, 401, 403, 404]),
          },
        },
        delete: {
          tags: ['Products'],
          summary: 'Nonaktifkan/hapus produk (Admin) — HTTP 200 dengan data: null',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Produk dihapus', { nullable: true, example: null }),
            ...err([401, 403, 404]),
          },
        },
      },

      // --- Wholesale ---
      '/wholesale': {
        get: {
          tags: ['Wholesale'],
          summary: 'Daftar aturan harga grosir bertingkat',
          security: secured,
          responses: {
            200: ok('Daftar harga grosir', { type: 'array', items: { $ref: '#/components/schemas/WholesalePrice' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
        post: {
          tags: ['Wholesale'],
          summary: 'Buat aturan harga grosir baru (Admin)',
          security: secured,
          requestBody: jsonBody('WholesaleRequest'),
          responses: {
            201: ok('Aturan grosir dibuat', { $ref: '#/components/schemas/WholesalePrice' }),
            ...err([400, 401, 403]),
          },
        },
      },
      '/wholesale/{id}': {
        put: {
          tags: ['Wholesale'],
          summary: 'Perbarui aturan harga grosir (Admin)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('WholesaleRequest'),
          responses: {
            200: ok('Aturan grosir diperbarui', { $ref: '#/components/schemas/WholesalePrice' }),
            ...err([400, 401, 403, 404]),
          },
        },
        delete: {
          tags: ['Wholesale'],
          summary: 'Hapus aturan harga grosir (Admin) — HTTP 200 dengan data: null',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Aturan grosir dihapus', { nullable: true, example: null }),
            ...err([401, 403, 404]),
          },
        },
      },

      // --- Customers ---
      '/customers': {
        get: {
          tags: ['Customers'],
          summary: 'Daftar mandor/kontraktor dan status kredit',
          security: secured,
          responses: {
            200: ok('Daftar pelanggan', { type: 'array', items: { $ref: '#/components/schemas/Customer' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
        post: {
          tags: ['Customers'],
          summary: 'Tambah mandor/pelanggan baru',
          security: secured,
          requestBody: jsonBody('CustomerRequest'),
          responses: {
            201: ok('Pelanggan dibuat', { $ref: '#/components/schemas/Customer' }),
            ...err([400, 401]),
          },
        },
      },
      '/customers/{id}': {
        get: {
          tags: ['Customers'],
          summary: 'Detail pelanggan beserta riwayat kasbon',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Detail pelanggan', { $ref: '#/components/schemas/Customer' }),
            ...err([401, 404]),
          },
        },
        put: {
          tags: ['Customers'],
          summary: 'Perbarui profil atau plafon kredit pelanggan',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('CustomerRequest'),
          responses: {
            200: ok('Pelanggan diperbarui', { $ref: '#/components/schemas/Customer' }),
            ...err([400, 401, 404]),
          },
        },
        delete: {
          tags: ['Customers'],
          summary: 'Hapus pelanggan (Admin) — HTTP 200 dengan data: null',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Pelanggan dihapus', { nullable: true, example: null }),
            ...err([401, 403, 404]),
          },
        },
      },

      // --- Transactions ---
      '/transactions': {
        get: {
          tags: ['Transactions'],
          summary: 'Riwayat nota penjualan POS',
          security: secured,
          parameters: [
            { name: 'customerId', in: 'query', required: false, schema: { type: 'string', format: 'uuid' } },
            ...dateRangeParams,
            ...paginationParams,
          ],
          responses: {
            200: ok('Daftar transaksi', { type: 'array', items: { $ref: '#/components/schemas/Transaction' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
        post: {
          tags: ['Transactions'],
          summary: 'Checkout transaksi POS (Tunai, Transfer, QRIS, Kartu, Kasbon, Split Payment)',
          security: secured,
          requestBody: jsonBody('CheckoutRequest'),
          responses: {
            201: ok('Transaksi berhasil disimpan', { $ref: '#/components/schemas/Transaction' }),
            200: ok('Transaksi idempoten sudah tersimpan sebelumnya', { $ref: '#/components/schemas/Transaction' }, {
              meta: { type: 'object', properties: { duplicate: { type: 'boolean', example: true } } },
            }),
            ...err([400, 401, 409]),
          },
        },
      },
      '/transactions/checkout': {
        post: {
          tags: ['Transactions'],
          summary: 'Alias checkout transaksi POS',
          security: secured,
          requestBody: jsonBody('CheckoutRequest'),
          responses: {
            201: ok('Transaksi berhasil disimpan', { $ref: '#/components/schemas/Transaction' }),
            ...err([400, 401, 409]),
          },
        },
      },
      '/transactions/{id}': {
        get: {
          tags: ['Transactions'],
          summary: 'Detail nota transaksi (untuk cetak 80mm / Surat Jalan A5)',
          security: secured,
          parameters: idParam,
          responses: {
            200: ok('Detail transaksi', { $ref: '#/components/schemas/Transaction' }),
            ...err([401, 404]),
          },
        },
      },

      // --- Debts ---
      '/debts/pay': {
        post: {
          tags: ['Debts'],
          summary: 'Catat pembayaran cicilan kasbon mandor',
          security: secured,
          requestBody: jsonBody('DebtPayRequest'),
          responses: {
            201: ok('Pembayaran kasbon tercatat', { $ref: '#/components/schemas/DebtPayResult' }),
            ...err([400, 401, 404]),
          },
        },
      },
      '/debts/history': {
        get: {
          tags: ['Debts'],
          summary: 'Riwayat pembayaran cicilan kasbon',
          security: secured,
          parameters: [{ name: 'customerId', in: 'query', required: false, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: ok('Riwayat cicilan kasbon', { type: 'array', items: { $ref: '#/components/schemas/DebtPayment' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
      },
      '/debts/summary': {
        get: {
          tags: ['Debts'],
          summary: 'Ringkasan total piutang, jatuh tempo FIFO, dan status plafon mandor',
          security: secured,
          responses: {
            200: ok('Ringkasan piutang', { $ref: '#/components/schemas/DebtSummary' }),
            ...err([401]),
          },
        },
      },

      // --- Stocks ---
      '/stocks/in': {
        post: {
          tags: ['Stocks'],
          summary: 'Catat barang masuk gudang non-pembelian',
          security: secured,
          requestBody: jsonBody('StockInRequest'),
          responses: { 201: ok('Stok bertambah', { $ref: '#/components/schemas/StockOperationResult' }), ...err([400, 401, 404]) },
        },
      },
      '/stocks/out': {
        post: {
          tags: ['Stocks'],
          summary: 'Catat barang keluar non-penjualan (Surat Jalan DO)',
          security: secured,
          requestBody: jsonBody('StockOutRequest'),
          responses: { 201: ok('Surat jalan dicatat', { $ref: '#/components/schemas/StockOperationResult' }), ...err([400, 401, 404]) },
        },
      },
      '/stocks/transfer': {
        post: {
          tags: ['Stocks'],
          summary: 'Catat transfer/mutasi lokasi stok antar gudang (total stok tetap)',
          security: secured,
          requestBody: jsonBody('StockTransferRequest'),
          responses: { 201: ok('Transfer tercatat', { $ref: '#/components/schemas/StockOperationResult' }), ...err([400, 401, 404]) },
        },
      },
      '/stocks/adjust': {
        post: {
          tags: ['Stocks'],
          summary: 'Penyesuaian (adjustment) stok manual dengan alasan wajib (Admin)',
          security: secured,
          requestBody: jsonBody('StockAdjustRequest'),
          responses: { 200: ok('Stok disesuaikan', { $ref: '#/components/schemas/StockOperationResult' }), ...err([400, 401, 403, 404]) },
        },
      },
      '/stocks/opname': {
        post: {
          tags: ['Stocks'],
          summary: 'Opname stok fisik multi-produk sekaligus (Admin)',
          security: secured,
          requestBody: jsonBody('StockOpnameRequest'),
          responses: { 201: ok('Opname tercatat', { $ref: '#/components/schemas/StockOpnameResult' }), ...err([400, 401, 403, 404]) },
        },
      },
      '/stocks/movements': {
        get: {
          tags: ['Stocks'],
          summary: 'Riwayat mutasi stok material',
          security: secured,
          parameters: [
            { name: 'productId', in: 'query', required: false, schema: { type: 'string', format: 'uuid' } },
            { name: 'type', in: 'query', required: false, schema: { type: 'string', enum: ['SALE', 'IN', 'ADJUSTMENT', 'RETURN', 'OUT', 'TRANSFER', 'OPNAME'] } },
            ...paginationParams,
          ],
          responses: {
            200: ok('Daftar mutasi stok', { type: 'array', items: { $ref: '#/components/schemas/StockMovement' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
      },

      // --- Purchases ---
      '/purchases': {
        get: {
          tags: ['Purchases'],
          summary: 'Daftar pembelian (PO) dari supplier',
          security: secured,
          parameters: [
            { name: 'supplierId', in: 'query', required: false, schema: { type: 'string', format: 'uuid' } },
            { name: 'paymentStatus', in: 'query', required: false, schema: { type: 'string', enum: ['LUNAS', 'BELUM_LUNAS'] } },
            ...dateRangeParams,
            ...paginationParams,
          ],
          responses: {
            200: ok('Daftar pembelian', { type: 'array', items: { $ref: '#/components/schemas/Purchase' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
        post: {
          tags: ['Purchases'],
          summary: 'Catat pembelian barang masuk dari supplier & perbarui HPP (Admin/Warehouse)',
          security: secured,
          requestBody: jsonBody('CreatePurchaseRequest'),
          responses: {
            201: ok('Pembelian tercatat', { $ref: '#/components/schemas/Purchase' }),
            ...err([400, 401, 403, 404]),
          },
        },
      },
      '/purchases/{id}': {
        get: {
          tags: ['Purchases'],
          summary: 'Detail pembelian (PO) beserta item',
          security: secured,
          parameters: idParam,
          responses: { 200: ok('Detail pembelian', { $ref: '#/components/schemas/Purchase' }), ...err([401, 404]) },
        },
      },
      '/purchases/{id}/pay': {
        post: {
          tags: ['Purchases'],
          summary: 'Tandai pelunasan hutang pembelian supplier (Admin)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody(
            {
              type: 'object',
              properties: {
                notes: { type: 'string', example: 'Lunas transfer BCA' },
              },
            },
            false,
          ),
          responses: { 200: ok('Pembelian dilunasi', { $ref: '#/components/schemas/Purchase' }), ...err([401, 403, 404, 409]) },
        },
      },

      // --- Expenses ---
      '/expenses': {
        get: {
          tags: ['Expenses'],
          summary: 'Daftar biaya operasional (Admin)',
          security: secured,
          parameters: [
            { name: 'category', in: 'query', required: false, schema: { type: 'string' } },
            ...dateRangeParams,
          ],
          responses: {
            200: ok('Daftar biaya operasional', { type: 'array', items: { $ref: '#/components/schemas/Expense' } }, { meta: paginatedMeta }),
            ...err([401, 403]),
          },
        },
        post: {
          tags: ['Expenses'],
          summary: 'Catat biaya operasional baru (Admin)',
          security: secured,
          requestBody: jsonBody('CreateExpenseRequest'),
          responses: { 201: ok('Biaya dicatat', { $ref: '#/components/schemas/Expense' }), ...err([400, 401, 403]) },
        },
      },
      '/expenses/{id}': {
        delete: {
          tags: ['Expenses'],
          summary: 'Hapus biaya operasional (Admin) — HTTP 200 dengan data: null',
          security: secured,
          parameters: idParam,
          responses: { 200: ok('Biaya dihapus', { nullable: true, example: null }), ...err([401, 403, 404]) },
        },
      },

      // --- Reports ---
      '/reports/summary': {
        get: {
          tags: ['Reports'],
          summary: 'Ringkasan dashboard keuangan & stok (Admin)',
          security: secured,
          responses: { 200: ok('Dashboard summary', { $ref: '#/components/schemas/DashboardSummary' }), ...err([401, 403]) },
        },
      },
      '/reports/overview': {
        get: {
          tags: ['Reports'],
          summary: 'Laporan overview penjualan, metode bayar, kategori & produk terlaris (Admin)',
          security: secured,
          parameters: dateRangeParams,
          responses: { 200: ok('Reports overview', { $ref: '#/components/schemas/ReportsOverview' }), ...err([400, 401, 403]) },
        },
      },
      '/reports/purchases': {
        get: {
          tags: ['Reports'],
          summary: 'Laporan pembelian supplier per rentang tanggal (Admin)',
          security: secured,
          parameters: dateRangeParams,
          responses: { 200: ok('Purchases report', { $ref: '#/components/schemas/PurchasesReport' }), ...err([400, 401, 403]) },
        },
      },
      '/reports/profit-loss': {
        get: {
          tags: ['Reports'],
          summary: 'Laporan laba rugi (omset bersih, HPP, biaya operasional) (Admin)',
          security: secured,
          parameters: dateRangeParams,
          responses: { 200: ok('Profit & loss report', { $ref: '#/components/schemas/ProfitLossReport' }), ...err([400, 401, 403]) },
        },
      },
      '/reports/cash-flow': {
        get: {
          tags: ['Reports'],
          summary: 'Laporan arus kas masuk & keluar harian (Admin)',
          security: secured,
          parameters: dateRangeParams,
          responses: { 200: ok('Cash flow report', { $ref: '#/components/schemas/CashFlowReport' }), ...err([400, 401, 403]) },
        },
      },
      '/reports/stock': {
        get: {
          tags: ['Reports'],
          summary: 'Laporan valuasi persediaan (modal vs jual) & status stok (Admin)',
          security: secured,
          responses: { 200: ok('Stock valuation report', { $ref: '#/components/schemas/StockReport' }), ...err([401, 403]) },
        },
      },

      // --- Branches ---
      '/branches': {
        get: {
          tags: ['Branches'],
          summary: 'Daftar cabang / depo toko',
          security: secured,
          responses: {
            200: ok('Daftar cabang', { type: 'array', items: { $ref: '#/components/schemas/Branch' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
        post: {
          tags: ['Branches'],
          summary: 'Tambah cabang baru (Admin)',
          security: secured,
          requestBody: jsonBody('BranchRequest'),
          responses: { 201: ok('Cabang dibuat', { $ref: '#/components/schemas/Branch' }), ...err([400, 401, 403]) },
        },
      },
      '/branches/{id}': {
        put: {
          tags: ['Branches'],
          summary: 'Perbarui cabang (Admin)',
          security: secured,
          parameters: idParam,
          requestBody: jsonBody('BranchRequest'),
          responses: { 200: ok('Cabang diperbarui', { $ref: '#/components/schemas/Branch' }), ...err([400, 401, 403, 404]) },
        },
        delete: {
          tags: ['Branches'],
          summary: 'Hapus cabang non-utama (Admin) — HTTP 200 dengan data: null',
          security: secured,
          parameters: idParam,
          responses: { 200: ok('Cabang dihapus', { nullable: true, example: null }), ...err([400, 401, 403, 404]) },
        },
      },

      // --- Settings ---
      '/settings': {
        get: {
          tags: ['Settings'],
          summary: 'Ambil preferensi toko, PPN, dan pengaturan nota',
          responses: { 200: ok('Pengaturan sistem', { $ref: '#/components/schemas/Settings' }) },
        },
        put: {
          tags: ['Settings'],
          summary: 'Perbarui preferensi toko & PPN (Admin)',
          security: secured,
          requestBody: jsonBody('Settings'),
          responses: { 200: ok('Pengaturan diperbarui', { $ref: '#/components/schemas/Settings' }), ...err([400, 401, 403]) },
        },
        post: {
          tags: ['Settings'],
          summary: 'Alias perbarui preferensi toko & PPN (Admin)',
          security: secured,
          requestBody: jsonBody('Settings'),
          responses: { 200: ok('Pengaturan diperbarui', { $ref: '#/components/schemas/Settings' }), ...err([400, 401, 403]) },
        },
      },

      // --- Notifications ---
      '/notifications': {
        get: {
          tags: ['Notifications'],
          summary: 'Daftar notifikasi stok kritis, kasbon jatuh tempo & hutang supplier',
          security: secured,
          responses: {
            200: ok('Daftar notifikasi', { type: 'array', items: { $ref: '#/components/schemas/NotificationItem' } }, { meta: paginatedMeta }),
            ...err([401]),
          },
        },
      },

      // --- Help ---
      '/help': {
        get: {
          tags: ['Help'],
          summary: 'Konten pusat bantuan dikelompokkan berdasarkan jenis (guide, video, faq, shortcut, contact, about)',
          security: secured,
          responses: {
            200: ok('Konten bantuan', { $ref: '#/components/schemas/HelpGrouped' }),
            ...err([401]),
          },
        },
      },

      // --- Backup ---
      '/backup': {
        get: {
          tags: ['Backup'],
          summary: 'Riwayat pencadangan data (Admin)',
          security: secured,
          responses: {
            200: ok('Riwayat backup', { type: 'array', items: { $ref: '#/components/schemas/BackupLog' } }, { meta: paginatedMeta }),
            ...err([401, 403]),
          },
        },
        post: {
          tags: ['Backup'],
          summary: 'Unduh snapshot cadangan penuh seluruh data toko (tanpa hash password) (Admin)',
          security: secured,
          requestBody: jsonBody(
            {
              type: 'object',
              properties: {
                notes: { type: 'string', example: 'Backup harian manual' },
              },
            },
            false,
          ),
          responses: {
            200: {
              description: 'Berkas JSON backup diunduh (attachment)',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/BackupPayload' } } },
            },
            ...err([401, 403]),
          },
        },
      },
    },
  };
}
