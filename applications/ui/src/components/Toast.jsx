import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    wrap: 'bg-[#1B3A2D] text-white border-emerald-400/35',
    badge: 'bg-emerald-400/20 text-emerald-300',
    Icon: CheckCircle2,
  },
  error: {
    wrap: 'bg-[#991B1B] text-white border-rose-300/35',
    badge: 'bg-rose-400/25 text-rose-200',
    Icon: AlertCircle,
  },
  warning: {
    wrap: 'bg-[#92400E] text-white border-amber-300/35',
    badge: 'bg-amber-400/20 text-amber-200',
    Icon: AlertTriangle,
  },
  info: {
    wrap: 'bg-[#1E3A5F] text-white border-sky-300/35',
    badge: 'bg-sky-400/20 text-sky-200',
    Icon: Info,
  },
};

export function Toast({ toast, onClose }) {
  if (!toast?.show) return null;

  const variant = STYLES[toast.type] || STYLES.success;
  const Icon = variant.Icon;

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-md pointer-events-none flex justify-center">
      <div
        role="alert"
        aria-live="polite"
        className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-3 rounded-xl text-xs sm:text-[13px] font-bold leading-snug shadow-2xl border ring-1 ring-black/15 transition-all ${variant.wrap}`}
      >
        <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${variant.badge}`}>
          <Icon className="w-4 h-4" />
        </span>
        <span className="flex-1 min-w-0 break-words">{toast.message}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-white/75 hover:text-white hover:bg-white/10 rounded-md transition p-1 shrink-0"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export default Toast;
