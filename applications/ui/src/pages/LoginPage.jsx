import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore.js';
import { DEFAULT_DEMO_ACCOUNTS } from '../constants/index.js';
import { getDefaultHomeForRole } from '../utils/rbac.js';
import {
  LogIn,
  AlertCircle,
} from 'lucide-react';

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, login, isLoading, error } = useAuthStore();
  const [year] = useState(() => new Date().getFullYear());
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState(null);

  if (user) {
    return <Navigate to={getDefaultHomeForRole(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);
    if (!username || !password) {
      setLocalError('Email/username dan password wajib diisi.');
      return;
    }
    const res = await login(username, password);
    if (res.success) {
      const loggedInRole = useAuthStore.getState().user?.role;
      navigate(getDefaultHomeForRole(loggedInRole), { replace: true });
    } else {
      setLocalError(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4ED] flex flex-col justify-center items-center p-4">
      {/* Brand Header */}
      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-[#234536] rounded-2xl mx-auto flex items-center justify-center text-white text-3xl shadow-card mb-3 overflow-hidden">
          <img
            src="/02_ikon-aplikasi-full-color.png"
            alt="StokMaterial.id Logo"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.parentElement.innerHTML = '🧱';
            }}
          />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#252922] tracking-tight">
          StokMaterial<span className="text-[#234536]">.id</span>
        </h1>
        <p className="text-xs text-[#625D53] mt-1 font-medium">
          Sistem Kasir & Manajemen Stok Multi-Satuan Toko Bangunan
        </p>
      </div>

      {/* Login Card */}
      <div className="max-w-md w-full bg-white rounded-card shadow-modal border border-[#DEDCCF] p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="text-lg font-black text-[#252922]">Masuk Aplikasi</h2>
          <p className="text-xs text-[#625D53] mt-0.5">
            Silakan masuk dengan email atau username dan kata sandi akun Anda.
          </p>
        </div>

        {(localError || error) && (
          <div className="p-3 bg-red-50 text-[#C62828] text-xs font-bold rounded-control border border-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{localError || error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-[#252922] uppercase block mb-1">
              Email / Username:
            </label>
            <input
              type="text"
              autoFocus
              required
              placeholder="vincent@owner.com / admin / dino"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-control border border-[#DEDCCF] bg-[#F7F4ED] focus:bg-white focus:border-[#234536] font-semibold text-xs focus:outline-none transition text-[#252922]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#252922] uppercase block mb-1">
              Password:
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-control border border-[#DEDCCF] bg-[#F7F4ED] focus:bg-white focus:border-[#234536] font-semibold text-xs focus:outline-none transition text-[#252922]"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-control bg-[#234536] hover:bg-[#1c372b] active:scale-[0.99] text-white font-extrabold text-xs shadow-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            <span>{isLoading ? 'Sedang Masuk...' : 'MASUK SEKARANG'}</span>
          </button>
        </form>

        <div className="pt-3 border-t border-[#DEDCCF]">
          <p className="text-[11px] font-bold text-[#625D53] uppercase mb-2">
            Akses Cepat Akun Default (Password: 123)
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {DEFAULT_DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setUsername(acc.email);
                  setPassword(acc.password);
                  setLocalError(null);
                }}
                className="px-2.5 py-1.5 rounded-control border border-[#DEDCCF] bg-[#F7F4ED] hover:bg-[#ECE7DA] text-left transition"
              >
                <div className="text-[11px] font-extrabold text-[#252922] leading-tight">{acc.label}</div>
                <div className="text-[10px] text-[#625D53] truncate">{acc.email}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="text-center text-[11px] text-[#8C877D] mt-6">
        © {year} StokMaterial.id. Desain sistem POS & Depo Bahan Bangunan.
      </div>
    </div>
  );
}
