import { useAuthStore } from '../store/useAuthStore.js';
import { PERMISSIONS, canAccess } from '../utils/rbac.js';
import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingCart,
  BookOpen,
  Package,
  BarChart3,
  Database,
  Users,
  Truck,
  Settings,
  HelpCircle,
  CreditCard,
  ChevronDown,
  X,
} from 'lucide-react';

// Menu & submenu mengikuti mockup. Submenu memakai parameter ?tab= yang sudah dipakai tiap halaman.
const NAV = [
  { id: 'pos', label: 'Kasir Penjualan', icon: ShoppingCart, shortcut: 'F1', path: '/pos', roles: PERMISSIONS.PAGE_POS },
  { id: 'debts', label: 'Buku Kasbon Mandor', icon: BookOpen, shortcut: 'F2', path: '/debts', roles: PERMISSIONS.PAGE_DEBTS },
  {
    id: 'inventory',
    label: 'Stok & Barang Masuk',
    icon: Package,
    shortcut: 'F3',
    path: '/inventory',
    defaultTab: 'stock-list',
    roles: PERMISSIONS.PAGE_INVENTORY,
    sub: [
      ['stock-list', 'Data Stok', PERMISSIONS.PAGE_INVENTORY],
      ['stock-in', 'Barang Masuk', PERMISSIONS.INVENTORY_STOCK_IN],
      ['stock-out', 'Barang Keluar', PERMISSIONS.INVENTORY_STOCK_OUT],
      ['stock-mutation', 'Mutasi Stok', PERMISSIONS.INVENTORY_MUTATION],
      ['stock-adjust', 'Penyesuaian Stok', PERMISSIONS.INVENTORY_ADJUST],
      ['stock-opname', 'Opname Stok', PERMISSIONS.INVENTORY_OPNAME],
    ],
  },
  {
    id: 'reports',
    roles: PERMISSIONS.PAGE_REPORTS,
    label: 'Laporan Keuangan',
    icon: BarChart3,
    shortcut: 'F4',
    path: '/reports',
    defaultTab: 'summary',
    sub: [
      ['summary', 'Ringkasan'],
      ['sales', 'Penjualan'],
      ['purchases', 'Pembelian'],
      ['debts-report', 'Piutang Mandor'],
      ['stocks-report', 'Stok Barang'],
      ['profit-loss', 'Laba Rugi'],
      ['cash-flow', 'Arus Kas'],
    ],
  },
  {
    id: 'master',
    label: 'Master Data',
    icon: Database,
    shortcut: 'F5',
    path: '/master',
    defaultTab: 'products',
    roles: PERMISSIONS.PAGE_MASTER,
    sub: [
      ['products', 'Data Produk'],
      ['categories', 'Kategori'],
      ['brands', 'Merek'],
      ['units', 'Satuan & Konversi'],
      ['wholesale', 'Harga Grosir'],
      ['customers', 'Pelanggan', PERMISSIONS.PAGE_DEBTS],
      ['suppliers', 'Supplier', PERMISSIONS.PAGE_SUPPLIERS],
    ],
  },
  { id: 'mandor', label: 'Data Mandor', icon: Users, shortcut: 'F6', path: '/master?tab=customers', roles: PERMISSIONS.PAGE_DEBTS },
  { id: 'suppliers', label: 'Data Supplier', icon: Truck, shortcut: 'F7', path: '/suppliers', roles: PERMISSIONS.PAGE_SUPPLIERS },
  {
    id: 'settings',
    label: 'Pengaturan',
    icon: Settings,
    shortcut: 'F8',
    path: '/settings',
    defaultTab: 'general',
    roles: PERMISSIONS.PAGE_SETTINGS,
    sub: [
      ['general', 'Umum', PERMISSIONS.MANAGE_SETTINGS],
      ['users', 'Pengguna', PERMISSIONS.MANAGE_USERS],
      ['branches', 'Cabang', PERMISSIONS.MANAGE_BRANCHES],
      ['receipt', 'Printer & Nota', PERMISSIONS.MANAGE_SETTINGS],
      ['backup', 'Backup Data', PERMISSIONS.MANAGE_BACKUP],
      ['security', 'Keamanan', PERMISSIONS.PAGE_SETTINGS],
      ['other', 'Lainnya', PERMISSIONS.MANAGE_SETTINGS],
    ],
  },
];

const HELP_SUB = [
  ['help-panduan', 'Panduan Penggunaan'],
  ['help-video', 'Video Tutorial'],
  ['help-faq', 'Pertanyaan Umum'],
  ['help-kontak', 'Hubungi Kami'],
  ['help-tentang', 'Tentang Aplikasi'],
];

export default function Sidebar({
  activeTab,
  setActiveTab,
  setSubTab,
  cartCount = 0,
  isOpen = false,
  onClose,
}) {
  const navigate = useNavigate();
  const role = useAuthStore((st) => st.user?.role);
  const location = useLocation();
  const currentPath = location.pathname.replace(/^\//, '').split('/')[0];
  const current = activeTab || (currentPath === '' ? 'pos' : currentPath);
  const tabParam = new URLSearchParams(location.search).get('tab');

  const go = (path, tabId) => {
    if (setActiveTab && tabId) setActiveTab(tabId);
    navigate(path);
    if (onClose) onClose();
  };

  const goItem = (item) => {
    if (setActiveTab) setActiveTab(item.id === 'mandor' ? 'master' : item.id);
    const allowedSubs = item.sub ? item.sub.filter(([, , subRoles]) => canAccess(role, subRoles)) : [];
    const effectiveDefault = allowedSubs.length > 0 ? allowedSubs[0][0] : item.defaultTab;
    const target = effectiveDefault ? `${item.path}?tab=${effectiveDefault}` : item.path;
    if (effectiveDefault && setSubTab) setSubTab(effectiveDefault);
    navigate(target);
    if (onClose) onClose();
  };

  const goSub = (item, tabId) => {
    if (setActiveTab) setActiveTab(item.id);
    if (setSubTab) setSubTab(tabId);
    navigate(`${item.path}?tab=${tabId}`);
    if (onClose) onClose();
  };

  const isItemActive = (item) => {
    if (item.id === 'mandor') return current === 'master' && tabParam === 'customers';
    if (item.id === 'master') return current === 'master' && tabParam !== 'customers';
    return current === item.id || (item.id === 'pos' && current === '');
  };

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (onClose) onClose();
  };

  const rowBase =
    'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-control text-xs font-semibold transition-colors';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white select-none">
      {onClose && (
        <div className="lg:hidden flex justify-end p-2">
          <button onClick={onClose} aria-label="Tutup menu" className="p-1.5 rounded-control text-[#8C877D] hover:bg-[#F7F4ED]">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      <nav className="p-2.5 space-y-0.5 flex-1 overflow-y-auto scrollbar-none" aria-label="Navigasi utama">
        {NAV.filter((item) => canAccess(role, item.roles)).map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item);
          const badge = item.id === 'pos' && cartCount > 0 ? cartCount : null;
          const visibleSub = item.sub ? item.sub.filter(([, , subRoles]) => canAccess(role, subRoles)) : [];
          return (
            <div key={item.id}>
              <button
                onClick={() => goItem(item)}
                aria-current={active ? 'page' : undefined}
                className={`${rowBase} ${
                  active ? 'bg-[#234536] text-white shadow-sm' : 'text-[#252922] hover:bg-[#F7F4ED] hover:text-[#234536]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0 text-left">
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-white' : 'text-[#625D53]'}`} />
                  <span className="leading-tight">{item.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {badge && (
                    <span className="w-5 h-5 rounded-full bg-[#D97706] text-white text-[10px] font-bold flex items-center justify-center">
                      {badge}
                    </span>
                  )}
                  {item.shortcut && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                        active ? 'bg-white/20 text-white' : 'bg-[#F7F4ED] text-[#8C877D] border border-[#DEDCCF]'
                      }`}
                    >
                      {item.shortcut}
                    </span>
                  )}
                  {visibleSub.length > 0 && active && <ChevronDown className="w-3.5 h-3.5 text-white/80" />}
                </span>
              </button>

              {visibleSub.length > 0 && active && (
                <ul className="mt-1 mb-1.5 ml-3 space-y-0.5 rounded-control bg-[#EAF0EC]/60 p-1.5">
                  {visibleSub.map(([tabId, label]) => {
                    const subActive = (tabParam || visibleSub[0]?.[0]) === tabId;
                    return (
                      <li key={tabId}>
                        <button
                          onClick={() => goSub(item, tabId)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-control text-[13px] text-left transition-colors ${
                            subActive ? 'bg-[#DDE9E3] text-[#234536] font-bold' : 'text-[#252922] hover:bg-white/70'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${subActive ? 'bg-[#234536]' : 'bg-[#8C877D]'}`} />
                          <span>{label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}

        {/* Pembayaran muncul saat di halaman checkout */}
        {current === 'checkout' && (
          <button onClick={() => go('/checkout', 'checkout')} className={`${rowBase} bg-[#234536] text-white shadow-sm`} aria-current="page">
            <span className="flex items-center gap-3">
              <CreditCard className="w-[18px] h-[18px]" />
              <span>Pembayaran</span>
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-white/20">F10</span>
          </button>
        )}

        {/* Pusat Bantuan: menu + submenu tampil saat di halaman bantuan */}
        {current === 'help' && (
          <div>
            <button onClick={() => go('/help', 'help')} aria-current="page" className={`${rowBase} bg-[#234536] text-white shadow-sm`}>
              <span className="flex items-center gap-3">
                <HelpCircle className="w-[18px] h-[18px]" />
                <span>Pusat Bantuan</span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-white/80" />
            </button>
            <ul className="mt-1 ml-3 space-y-0.5 rounded-control bg-[#EAF0EC]/60 p-1.5">
              {HELP_SUB.map(([id, label], i) => (
                <li key={`${id}-${i}`}>
                  <button
                    onClick={() => scrollTo(id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-control text-[13px] text-left transition-colors ${
                      i === 0 ? 'bg-[#DDE9E3] text-[#234536] font-bold' : 'text-[#252922] hover:bg-white/70'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${i === 0 ? 'bg-[#234536]' : 'bg-[#8C877D]'}`} />
                    <span>{label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </nav>

      {/* Kartu bantuan ringkas */}
      <div className="p-2.5 border-t border-[#DEDCCF]/70">
        <button
          onClick={() => go('/help', 'help')}
          className="w-full py-2 px-2.5 rounded-control text-xs font-bold bg-[#F6EFE3] border border-[#DEDCCF] text-[#234536] hover:bg-[#EFE5D4] transition flex items-center justify-center gap-2"
        >
          <HelpCircle className="w-4 h-4 shrink-0" />
          <span>Pusat Bantuan (F9)</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex w-[232px] bg-white border-r border-[#DEDCCF] flex-col shrink-0 overflow-y-auto">
        {sidebarContent}
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={onClose} />
          <div className="relative w-64 max-w-[80vw] h-full bg-white shadow-2xl z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
