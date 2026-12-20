# 🧱 StokMaterial.id

**Version:** 1.1.0  
**Sistem Kasir (POS) & Manajemen Stok Multi-Satuan Toko Bangunan**  
**Swagger API Spec:** `http://localhost:5000/api/docs` & `http://localhost:5000/api/docs.json`

Sistem Point of Sale (POS) modern yang dirancang khusus untuk operasional **Toko Bahan Bangunan & Depo Material Konstruksi** di Indonesia. Antarmuka dirancang besar (*chunky*), jelas, dan ramah operasional kasir harian maupun gudang.

---

## 🌐 Layanan Lokal (Localhost URLs)

| Layanan / Direktori | Localhost URL | Port | Tech Stack & Keterangan |
| :--- | :--- | :---: | :--- |
| **`applications/api`** | `http://localhost:5000` | `5000` | **RESTful API & POS Engine**<br>Express.js 4 (ESM), Sequelize 6 + `umzug`, PostgreSQL 17 / Neon, UUID PK, 6-Key Response Envelope, JWT Access + Refresh, Swagger (`/api/docs`, `/api/docs.json`) |
| **`applications/ui`** | `http://localhost:3000` | `3000` | **POS & Inventory Web Client**<br>React 19, Vite 8, Tailwind CSS v3, React Router v7 (`src/routes/`), Zustand v5, TanStack Query v5, Axios (`src/services/api.js`), Framer Motion, Oxlint |
| **PostgreSQL 17 Lokal** | `localhost:1000` | `1000` | Database lokal (Docker mapping `1000:5432`, antar-container `db:5432`) atau **Neon PostgreSQL 17** |

---

## 🌟 Fitur Utama

1. **Mesin Multi-Satuan Dinamis (3-Tingkat):**
   - Setiap produk memiliki **Satuan Dasar (*Base Unit*)** (misal `Kg`, `Meter`, `Pcs`, `Keping`) dengan satuan jual bertingkat dan konversi otomatis (Sak 50kg/40kg, m³ bata ringan, lonjor 12m besi beton, pail/galon cat, dus keramik).
2. **Buku Kasbon Mandor & Piutang Proyek:**
   - Plafon kredit, tenor jatuh tempo, indikator lampu lalu lintas (*Traffic Light Health Bar*), dan pencatatan cicilan piutang.
3. **Kasir Cepat, Harga Grosir & Split Payment:**
   - Pembayaran **Tunai**, **Transfer/QRIS**, **Kartu**, **Kasbon (Tempo)**, dan **Split Payment** dengan rumus hitungan uang server-client yang identik (`money_parity.test.js`) serta `idempotencyKey` anti-dobel.
4. **Dukungan Cetak Struk Ganda:**
   - **Struk Kasir Thermal (80mm)** dan **Faktur Surat Jalan (A5)** lengkap dengan kotak tanda tangan.
5. **Observability & Audit Trail:**
   - Endpoint publik `/api/v1/health`, `/api/v1/version`, `/api/v1/public`, serta endpoint admin `/api/v1/monitoring` dan `/api/v1/activities`.

---

## 📁 Struktur Monorepo

```text
Stok Material Id/
├── applications/
│   ├── api/                        # Backend REST API (Express 4 + Sequelize 6 + PG 17, Port 5000)
│   │   ├── scripts/                # check-source.js
│   │   ├── src/
│   │   │   ├── common/             # 6-key response envelope, pagination, X-Request-Id, activity logger
│   │   │   ├── config/             # PostgreSQL 17 (localhost:1000) & Neon auto-SSL
│   │   │   ├── constants/          # APP_META, ROLES, ERROR_CODES, default seed users
│   │   │   ├── controllers/        # 19 modul POS, inventaris, kasbon, pembelian, laporan, pengaturan
│   │   │   ├── database/           # CLI & migrasi berversi (001, 002, 003)
│   │   │   ├── docs/openapi.js     # OpenAPI 3.0.3 interaktif (/api/docs & /api/docs.json)
│   │   │   ├── middlewares/        # JWT auth, RBAC authorize, 6-key error handler
│   │   │   ├── models/             # 22 model Sequelize (termasuk ActivityLog)
│   │   │   ├── observability/      # /health, /version, /public, /monitoring, /activities
│   │   │   ├── routes/             # Pemetaan API v1
│   │   │   ├── seeders/            # Seeder idempoten (5 akun default + katalog & demo 24 hari)
│   │   │   └── utils/              # docNumber, money, receivables
│   │   ├── __tests__/              # 12 suite Jest + Supertest (termasuk money_parity & OpenAPI)
│   │   └── .env.example
│   └── ui/                         # Frontend Web Client (React 19 + Vite 8 + Tailwind v3, Port 3000)
│       ├── src/
│       │   ├── components/         # UI primitives, layout, print templates (80mm & A5), guards
│       │   ├── constants/          # APP_META, ROLES, quick-fill demo accounts
│       │   ├── hooks/              # Custom React hooks
│       │   ├── pages/              # POS, Payment, Debt Ledger, Inventory, Reports, Master, Settings
│       │   ├── routes/             # createBrowserRouter (index.jsx)
│       │   ├── services/           # Centralized Axios client (api.js) + 6-key unwrap helpers
│       │   ├── store/              # Zustand auth & cart stores
│       │   ├── styles/             # Design tokens (tokens.css)
│       │   └── utils/              # Money calculations (parity dengan backend) & CSV helpers
│       ├── tests/                  # Frontend contract tests
│       └── .env.example
├── design/                         # Aset desain & mockup
├── docs/                           # API_CONTRACT.md, openapi.json & openapi.yaml
├── docker-compose.yml              # PostgreSQL 17 (1000:5432) + API (3500) + UI (5000)
├── package.json                    # Root npm script delegator
└── README.md
```

---

## 🔐 Akun Default Seeder (Password: `123`)

Login mendukung **Email** maupun **Username** (semua password default **`123`**, di-hash `bcryptjs`):

| Email | Username | Role | Deskripsi Akses |
| :--- | :--- | :---: | :--- |
| **`vincent@owner.com`** | `vincent` | `admin` | Bos / Owner — akses penuh, laporan keuangan, `/monitoring` & `/activities` |
| **`admin@mail.com`** | `admin` | `admin` | Admin Toko — master data, pengaturan PPN/nota, `/monitoring` & `/activities` |
| **`tests@mail.com`** | `tests` | `admin` | QA & E2E Admin — akses admin penuh & observability |
| **`dino@mail.com`** | `dino` | `cashier` | Kasir Depan — transaksi POS, cicilan kasbon, cetak struk |
| **`dina@mail.com`** | `dina` | `warehouse` | Staf Gudang — barang masuk supplier, transfer & mutasi stok |

---

## 🚀 Cara Menjalankan Aplikasi

### 1. Prasyarat
- **Node.js** v20+ (LTS)
- **PostgreSQL 17** lokal di **`localhost:1000`** (atau `docker compose up -d db`), atau **Neon PostgreSQL 17** via `DATABASE_URL` & `DIRECT_URL`.

### 2. Konfigurasi Environment
```bash
cp applications/api/.env.example applications/api/.env
cp applications/ui/.env.example applications/ui/.env
```
> Default lokal menggunakan `postgresql://postgres:admin@localhost:1000/stokmaterial_db`. Untuk **Neon PostgreSQL 17**, isi `DATABASE_URL` & `DIRECT_URL` (`*.neon.tech?sslmode=require`) — SSL aktif otomatis dan `db:create` dilewati otomatis.

### 3. Instalasi & Setup Database (dari Root)
```bash
npm run install:all
npm run db:setup        # db:create + db:migrate + db:seed
# Perintah terpisah:
npm run db:create
npm run db:migrate
npm run db:migrate:undo
npm run db:seed
npm run db:seed:undo
npm run db:reset        # reset bersih & re-seed (non-production)
```

### 4. Menjalankan Layanan
```bash
npm run dev:api         # http://localhost:5000/api/v1 (Swagger: http://localhost:5000/api/docs)
npm run dev:ui          # http://localhost:3000 (proxy /api -> :5000)
```

### 5. Pengujian, Lint, & Build
```bash
npm run lint            # Cek sintaks API + Oxlint UI
npm test                # Jest + Supertest (12 suite API) + UI contract tests
npm run build           # Verifikasi API + Vite production build
```

### 6. Docker Penuh
```bash
docker compose up --build   # UI (5000), API (3500), PostgreSQL 17 (1000)
```
