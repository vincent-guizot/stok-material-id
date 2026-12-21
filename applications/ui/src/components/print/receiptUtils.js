import { formatRupiah } from '../../utils/formatters.js';

export const DEFAULT_LOGO = '/07_mono-hitam-putih.png';

const n = (v) => parseFloat(v) || 0;

export const money = (v) => formatRupiah(n(v));

export const fmtQty = (v) =>
  n(v).toLocaleString('id-ID', { maximumFractionDigits: 3 });

export const fmtDateTime = (v) => {
  if (!v) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(v));
};

export const fmtDate = (v) => {
  if (!v) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(v));
};

export const METHOD_LABEL = {
  CASH: 'Tunai',
  TRANSFER: 'Transfer',
  QRIS: 'QRIS',
  CARD: 'Kartu',
  DEBT: 'Kasbon',
};

export const STATUS_LABEL = {
  PAID: 'LUNAS',
  PARTIAL: 'DP / BELUM LUNAS',
  UNPAID: 'KASBON / BELUM LUNAS',
};

/** Semua angka nota dibaca dari data server (tidak dihitung ulang di sini). */
export function readTotals(tx) {
  return {
    subtotal: n(tx.subtotal),
    discount: n(tx.discount),
    taxRate: n(tx.taxRate),
    taxAmount: n(tx.taxAmount),
    total: n(tx.totalAmount),
    paid: n(tx.paidAmount),
    debt: n(tx.debtAmount),
    cashReceived: n(tx.cashReceived),
    change: n(tx.changeAmount),
  };
}

/** Pembayaran non-tunai & kasbon yang tercatat di server. */
export function otherPayments(tx) {
  return (tx.payments || [])
    .filter((p) => p.paymentMethod !== 'CASH' && n(p.amount) > 0)
    .map((p) => ({ label: METHOD_LABEL[p.paymentMethod] || p.paymentMethod, amount: n(p.amount), ref: p.referenceNo }));
}

/** Baris header nota dari Pengaturan; Nama Toko, alamat, dan telepon selalu sinkron dengan Pengaturan Umum. */
export function headerLines(settings) {
  const s = settings || {};
  const storeName = (s.storeName || '').trim();
  const storeAddress = (s.storeAddress || '').split('\n')[0].trim();
  const storePhone = (s.storePhone || '').trim();

  const raw = (s.headerReceipt || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (raw.length === 0) {
    const fallback = [storeName || 'TOKO'];
    if (s.showAddress !== false && storeAddress) fallback.push(storeAddress);
    if (s.showPhone !== false && storePhone) fallback.push(`Telp. ${storePhone}`);
    return fallback;
  }

  // Baris 1 selalu mengikuti Nama Toko terbaru bila storeName diisi.
  const lines = [...raw];
  if (storeName) {
    lines[0] = storeName;
  }

  // Sinkronkan baris alamat/telepon bila tersedia di Pengaturan Umum.
  let hasAddrLine = false;
  let hasPhoneLine = false;
  const addrKey = storeAddress.slice(0, 12).toLowerCase();
  const phoneDigits = storePhone.replace(/\D/g, '');

  const synced = lines.map((line, idx) => {
    if (idx === 0) return line;
    const low = line.toLowerCase();
    if (/^(telp|tlp|hp|wa|phone)[\s.:]/i.test(line) || (phoneDigits && line.replace(/\D/g, '').includes(phoneDigits))) {
      hasPhoneLine = true;
      return storePhone ? `Telp. ${storePhone}` : line;
    }
    if (/^(jl\.?|jalan|komp\.?|blok|perum|kec\.?|desa)/i.test(line) || (addrKey && low.includes(addrKey))) {
      hasAddrLine = true;
      return storeAddress || line;
    }
    return line;
  });

  if (storeAddress && !hasAddrLine) synced.push(storeAddress);
  if (storePhone && !hasPhoneLine) synced.push(`Telp. ${storePhone}`);

  return synced.filter((line, idx) => {
    if (idx === 0) return true;
    const low = line.toLowerCase();
    if (s.showAddress === false && (
      /^(jl\.?|jalan|komp\.?|blok|perum|kec\.?|desa)/i.test(line) ||
      (addrKey && low.includes(addrKey))
    )) return false;
    if (s.showPhone === false && (
      /^(telp|tlp|hp|wa|phone)[\s.:]/i.test(line) ||
      (phoneDigits && line.replace(/\D/g, '').includes(phoneDigits))
    )) return false;
    return true;
  });
}

export const footerLines = (settings) =>
  (settings?.footerReceipt || '').split('\n').map((l) => l.trim()).filter(Boolean);
