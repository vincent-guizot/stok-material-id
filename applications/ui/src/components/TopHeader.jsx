import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api.js';
import WorkerAvatar from './WorkerAvatar.jsx';
import { useSettings } from '../hooks/useSettings.js';
import { getDefaultHomeForRole } from '../utils/rbac.js';
import {
  Search,
  Bell,
  ChevronDown,
  Calendar,
  LogOut,
  CheckCircle,
  AlertTriangle,
  Menu,
} from 'lucide-react';

const SEARCH_PLACEHOLDER = {
  pos: 'Cari nama barang, merek, atau kode SKU...',
  checkout: 'Cari nama barang, merek, atau kode SKU...',
  debts: 'Cari nama mandor, proyek, atau nomor transaksi...',
  inventory: 'Cari nama barang, merek, atau kode SKU...',
  reports: 'Cari barang, transaksi, atau laporan...',
  master: 'Cari nama barang, merek, atau kode SKU...',
  suppliers: 'Cari nama supplier, kontak, atau kota...',
  settings: 'Cari pengaturan, pengguna, printer, atau backup...',
  help: 'Cari bantuan, fitur, atau pertanyaan...',
};

// Tombol info kontekstual di sisi kanan header per halaman
const HEADER_EXTRAS = {
  pos: [],
  inventory: [],
  debts: [],
  master: [],
  checkout: ['today'],
  reports: ['range', 'branch'],
  suppliers: [],
  settings: [],
  help: [],
};

const readNotifsKey = (userId) => `stokmaterial_read_notifs_${userId || 'guest'}`;
const loadReadIds = (userId) => {
  try {
    const raw = localStorage.getItem(readNotifsKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export default function TopHeader({
  activeTab,
  user,
  logout,
  globalSearch,
  setGlobalSearch,
  onToggleMobileSidebar,
}) {
  const [now] = useState(() => new Date());
  const monthLabel = (() => {
    const f = (d) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(d);
    return `${f(new Date(now.getFullYear(), now.getMonth(), 1))} - ${f(new Date(now.getFullYear(), now.getMonth() + 1, 0))}`;
  })();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [readState, setReadState] = useState(() => ({
    userId: user?.id,
    ids: loadReadIds(user?.id),
  }));
  const [justSeenState, setJustSeenState] = useState({ userId: user?.id, ids: [] });
  const navigate = useNavigate();

  const readNotifIds = readState.userId === user?.id ? readState.ids : loadReadIds(user?.id);
  const justSeenIds = justSeenState.userId === user?.id ? justSeenState.ids : [];

  const notificationsRef = useRef(null);
  const profileRef = useRef(null);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setShowProfileMenu(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowNotifications(false);
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const { data: notif } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data,
    refetchInterval: 60000,
    enabled: !!user,
  });
  const notifications = notif?.data || [];
  const readSet = new Set(readNotifIds);
  const unreadNotifs = notifications.filter((n) => !readSet.has(n.id));
  const unreadCount = unreadNotifs.length;

  const markIdsAsRead = (ids) => {
    if (!ids.length) return;
    setReadState((prev) => {
      const base = prev.userId === user?.id ? prev.ids : loadReadIds(user?.id);
      const merged = Array.from(new Set([...base, ...ids])).slice(-100);
      try {
        localStorage.setItem(readNotifsKey(user?.id), JSON.stringify(merged));
      } catch {
        // Ignore storage errors
      }
      return { userId: user?.id, ids: merged };
    });
  };

  const handleToggleNotifications = () => {
    const nextOpen = !showNotifications;
    setShowNotifications(nextOpen);
    setShowProfileMenu(false);
    if (nextOpen && unreadNotifs.length > 0) {
      const ids = unreadNotifs.map((n) => n.id);
      setJustSeenState({ userId: user?.id, ids });
      markIdsAsRead(ids);
    }
  };
  const { settings } = useSettings();
  const { data: branches = [] } = useQuery({
    queryKey: ['branches'],
    queryFn: async () => (await api.get('/branches')).data.data,
    enabled: !!user,
    staleTime: 60000,
  });
  const timeAgo = (v) => {
    const mins = Math.max(0, Math.round((now.getTime() - new Date(v).getTime()) / 60000));
    if (mins < 60) return `${mins} menit lalu`;
    if (mins < 1440) return `${Math.round(mins / 60)} jam lalu`;
    return `${Math.round(mins / 1440)} hari lalu`;
  };

  return (
    <header className="h-[52px] bg-white border-b border-[#DEDCCF] flex items-center shrink-0 z-20">
      {/* Brand: logo + nama (selebar sidebar di desktop) */}
      <div className="flex items-center gap-2 px-2 sm:px-3 lg:w-[232px] shrink-0">
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-1.5 rounded-control bg-[#F7F4ED] hover:bg-[#ECEAE2] border border-[#DEDCCF] text-[#252922] transition shrink-0"
          title="Buka Menu Navigasi"
          aria-label="Buka menu navigasi"
        >
          <Menu className="w-4 h-4 text-[#234536]" />
        </button>
        <button onClick={() => navigate(getDefaultHomeForRole(user?.role))} className="flex items-center gap-2 min-w-0 text-left" aria-label="StokMaterial.id - ke Beranda">
          <img src="/02_ikon-aplikasi-full-color.png" alt="" className="w-8 h-8 rounded-lg shadow-xs shrink-0" />
          <span className="hidden sm:block min-w-0">
            <span className="block text-[15px] font-extrabold text-[#1B3A2D] tracking-tight leading-tight">StokMaterial.id</span>
            <span className="block text-[10px] text-[#625D53] leading-tight truncate">POS &amp; Stok Material</span>
          </span>
        </button>
      </div>

      <div className="flex-1 min-w-0 px-2 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2.5">
      {/* Global Search Bar */}
      <div className="flex-1 min-w-0 max-w-[540px]">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-[#8C877D] absolute left-2.5 sm:left-3 pointer-events-none" />
          <input
            id="global-search-input"
            type="text"
            placeholder={SEARCH_PLACEHOLDER[activeTab] || 'Cari data di sistem...'}
            value={globalSearch || ''}
            onChange={(e) => setGlobalSearch && setGlobalSearch(e.target.value)}
            className="w-full pl-8 sm:pl-9 pr-2.5 xl:pr-14 py-1.5 text-xs font-medium bg-[#F7F4ED] border border-[#DEDCCF] rounded-control focus:outline-none focus:border-[#234536] focus:bg-white text-[#252922] placeholder-[#8C877D] transition"
          />
          <div className="hidden xl:block absolute right-2 px-1.5 py-0.5 rounded bg-white border border-[#DEDCCF] text-[10px] font-mono text-[#8C877D] font-medium">
            Ctrl+K
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {(HEADER_EXTRAS[activeTab] || []).includes('today') && (
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-white border border-[#DEDCCF] rounded-control text-xs font-bold text-[#252922]">
            <Calendar className="w-4 h-4 text-[#234536]" />
            <span className="leading-tight">
              {new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(now)}
              <span className="block text-[10px] font-medium text-[#625D53]">
                {new Intl.DateTimeFormat('id-ID', { weekday: 'long', timeZone: 'Asia/Jakarta' }).format(now)}
              </span>
            </span>
          </div>
        )}

        {(HEADER_EXTRAS[activeTab] || []).includes('range') && (
          <div className="hidden lg:flex items-center gap-2 px-3 py-2 bg-white border border-[#DEDCCF] rounded-control text-xs font-bold text-[#252922]">
            <Calendar className="w-4 h-4 text-[#234536]" />
            <span>{monthLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#625D53]" />
          </div>
        )}

        {(HEADER_EXTRAS[activeTab] || []).includes('branch') && (
          <div className="hidden lg:flex items-center gap-2 px-3 py-2 bg-white border border-[#DEDCCF] rounded-control text-xs font-bold text-[#252922]">
            <span>Semua Cabang{branches.length ? ` (${branches.length})` : ''}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#625D53]" />
          </div>
        )}

        {/* Notifications Bell */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={handleToggleNotifications}
            aria-label={unreadCount > 0 ? `Notifikasi (${unreadCount} belum dibaca)` : 'Notifikasi'}
            className="w-9 h-9 rounded-control bg-white hover:bg-[#F7F4ED] border border-[#DEDCCF] flex items-center justify-center text-[#252922] relative transition shrink-0"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-[#C62828] text-white text-[10px] font-extrabold rounded-full flex items-center justify-center shadow-xs">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="fixed sm:absolute right-3 sm:right-0 top-[56px] sm:top-auto sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-80 max-w-sm bg-white rounded-card shadow-modal border border-[#DEDCCF] p-3 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-[#DEDCCF]">
                <div className="text-xs font-bold text-[#252922]">
                  Notifikasi Sistem ({notifications.length})
                </div>
                <button
                  onClick={() => setShowNotifications(false)}
                  className="text-[11px] text-[#234536] font-semibold hover:underline"
                >
                  Tutup
                </button>
              </div>

              <div className="py-2 space-y-2 max-h-72 overflow-y-auto">
                {notifications.length === 0 && (
                  <div className="py-6 text-center text-xs text-[#8C877D]">Tidak ada notifikasi. Semua aman.</div>
                )}
                {notifications.map((n) => {
                  const isNewlySeen = justSeenIds.includes(n.id);
                  return (
                    <div
                      key={n.id}
                      onClick={() => {
                        markIdsAsRead([n.id]);
                        setShowNotifications(false);
                        if (n.link) navigate(n.link);
                      }}
                      className={`p-2 rounded-control border text-xs hover:bg-[#F7F4ED] transition cursor-pointer ${
                        isNewlySeen
                          ? 'bg-emerald-50/60 border-emerald-200'
                          : 'bg-[#F7F4ED]/60 border-[#DEDCCF]/70'
                      }`}
                    >
                      <div className="font-bold text-[#252922] flex items-center justify-between gap-1.5">
                        <span className="flex items-center gap-1.5 min-w-0">
                          {n.type === 'warning' && <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />}
                          {n.type === 'danger' && <AlertTriangle className="w-3.5 h-3.5 text-[#C62828] shrink-0" />}
                          {n.type === 'success' && <CheckCircle className="w-3.5 h-3.5 text-[#16845B] shrink-0" />}
                          <span className="truncate">{n.title}</span>
                        </span>
                        {isNewlySeen && (
                          <span className="px-1.5 py-0.2 rounded-full bg-[#234536] text-white text-[9px] font-bold shrink-0">
                            Baru
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#625D53] mt-0.5">{n.desc}</div>
                      <div className="text-[10px] text-[#8C877D] mt-1">{timeAgo(n.at)}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-1.5 sm:gap-2 p-1 sm:px-2.5 rounded-control bg-white hover:bg-[#F7F4ED] border border-[#DEDCCF] transition shrink-0"
          >
            <WorkerAvatar size={30} helmet="#234536" shirt="#234536" title="Profil" />
            <div className="text-left hidden sm:block max-w-[110px]">
              <div className="text-xs font-extrabold text-[#252922] leading-tight truncate">
                {user?.role === 'admin' ? 'Admin' : user?.role === 'cashier' ? 'Kasir' : 'Gudang'}
              </div>
              <div className="text-[10px] text-[#625D53] font-medium leading-none truncate">
                {settings?.storeName || 'Toko'}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#625D53] hidden sm:block" />
          </button>

          {/* Profile & Role Switch Menu */}
          {showProfileMenu && (
            <div className="fixed sm:absolute right-3 sm:right-0 top-[56px] sm:top-auto sm:mt-2 w-64 max-w-[calc(100vw-1.5rem)] bg-white rounded-card shadow-modal border border-[#DEDCCF] p-3 z-50">
              <div className="pb-2.5 border-b border-[#DEDCCF]">
                <div className="text-xs font-extrabold text-[#252922]">{user?.name || '-'}</div>
                <div className="text-[11px] text-[#625D53]">
                  Masuk sebagai: <span className="font-bold uppercase text-[#234536]">{user?.role || 'admin'}</span>
                </div>
              </div>

              {/* Logout Button */}
              <div className="pt-2">
                <button
                  onClick={() => {
                    logout();
                    setShowProfileMenu(false);
                    navigate('/login');
                  }}
                  className="w-full flex items-center justify-center gap-2 py-1.5 text-xs font-bold text-[#C62828] hover:bg-red-50 rounded-control transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar Aplikasi</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </header>
  );
}
