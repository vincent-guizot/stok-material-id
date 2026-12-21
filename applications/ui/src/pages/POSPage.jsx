import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api.js";
import { useCartStore } from "../store/useCartStore.js";
import { useSettings } from "../hooks/useSettings.js";
import { useToast } from "../hooks/useToast.js";
import { formatRupiah } from "../utils/formatters.js";
import MaterialImage from "../components/MaterialImage.jsx";
import CreditHealthBar from "../components/CreditHealthBar.jsx";
import Toast from "../components/Toast.jsx";
import {
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  User,
  LayoutGrid,
  List,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

const CAT_ORDER = ['semen', 'bata', 'besi', 'cat', 'pipa', 'paku', 'keramik', 'kayu', 'atap', 'listrik'];
const catRank = (name = '') => {
  const i = CAT_ORDER.findIndex((k) => name.toLowerCase().includes(k));
  return i === -1 ? 99 : i;
};

export default function POSPage({ onProceedToPayment, globalSearch }) {
  const navigate = useNavigate();
  const outlet = useOutletContext() || {};
  const effectiveGlobalSearch =
    globalSearch !== undefined ? globalSearch : outlet.globalSearch;
  const handleProceed = useCallback(() => {
    if (onProceedToPayment) {
      onProceedToPayment();
    } else {
      navigate("/checkout");
    }
  }, [onProceedToPayment, navigate]);

  const [localSearch, setLocalSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedBrand, setSelectedBrand] = useState("all");
  const [sortBy, setSortBy] = useState("popular");
  const [viewMode, setViewMode] = useState("grid"); // 'grid' | 'list'
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const catStripRef = useRef(null);
  const [catScroll, setCatScroll] = useState({ left: false, right: false });

  const updateCatScrollState = useCallback(() => {
    const el = catStripRef.current;
    if (!el) return;
    setCatScroll({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  const {
    items,
    selectedCustomer,
    discount,
    addItem,
    updateQty,
    removeItem,
    setCustomer,
    setDiscount,
    clearCart,
    getTotals,
    getItemCount,
  } = useCartStore();
  const { taxRate, allowMinusStock } = useSettings();
  const { toast, showToast, clearToast } = useToast();

  // Hitung total stok satuan dasar (base unit) produk tertentu yang sudah ada di keranjang
  const getInCartBase = useCallback(
    (productId) =>
      items
        .filter((i) => i.productId === productId)
        .reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.conversionFactor) || 1), 0),
    [items],
  );

  // Pilih satuan default yang masih muat dengan stok tersedia (bila allowMinusStock=false)
  const getDefaultUnit = useCallback(
    (prod) => {
      const units = prod.units || [];
      if (units.length === 0) {
        return {
          id: 1,
          unitName: prod.baseUnit || "Pcs",
          sellPrice: 0,
          conversionFactor: 1,
        };
      }
      const preferred = units[units.length - 1];
      const stockBase = Number(prod.currentStockBase) || 0;
      if (allowMinusStock || (Number(preferred.conversionFactor) || 1) <= stockBase) {
        return preferred;
      }
      const sortedDesc = [...units].sort(
        (a, b) => (Number(b.conversionFactor) || 1) - (Number(a.conversionFactor) || 1),
      );
      const fitting = sortedDesc.find((u) => (Number(u.conversionFactor) || 1) <= stockBase);
      return fitting || sortedDesc[sortedDesc.length - 1];
    },
    [allowMinusStock],
  );

  const fmtQtyNum = (v) => Number(v || 0).toLocaleString("id-ID", { maximumFractionDigits: 2 });

  const handleSafeAdd = useCallback(
    (prod, unit) => {
      const stockBase = Number(prod.currentStockBase) || 0;
      const inCartBase = getInCartBase(prod.id);
      const remainingBase = Math.max(0, stockBase - inCartBase);
      const neededBase = Number(unit.conversionFactor) || 1;
      const baseUnit = prod.baseUnit || "unit";

      if (!allowMinusStock && neededBase > remainingBase) {
        if (stockBase <= 0) {
          showToast("error", `Stok "${prod.name}" sedang habis (0 ${baseUnit}).`);
        } else if (inCartBase > 0) {
          showToast(
            "error",
            `Stok "${prod.name}" tidak cukup untuk tambah 1 ${unit.unitName} (butuh ${fmtQtyNum(neededBase)} ${baseUnit}, tersisa ${fmtQtyNum(remainingBase)} ${baseUnit} dari ${fmtQtyNum(stockBase)} ${baseUnit}).`,
          );
        } else {
          showToast(
            "error",
            `Stok "${prod.name}" tidak cukup untuk 1 ${unit.unitName} (butuh ${fmtQtyNum(neededBase)} ${baseUnit}, stok tersedia hanya ${fmtQtyNum(stockBase)} ${baseUnit}). Pilih satuan lebih kecil.`,
          );
        }
        return false;
      }
      addItem(prod, unit);
      return true;
    },
    [allowMinusStock, getInCartBase, addItem, showToast],
  );

  const searchQuery = effectiveGlobalSearch || localSearch;

  // 1. Fetch Categories
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await api.get("/categories");
      return res.data.data;
    },
  });

  useEffect(() => {
    const el = catStripRef.current;
    if (!el) return undefined;
    updateCatScrollState();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateCatScrollState) : null;
    ro?.observe(el);
    window.addEventListener("resize", updateCatScrollState);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateCatScrollState);
    };
  }, [categories.length, updateCatScrollState]);

  // 2. Fetch Products
  const { data: products = [], isLoading: isProductsLoading } = useQuery({
    queryKey: ["products", searchQuery, selectedCategory],
    queryFn: async () => {
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (selectedCategory) params.categoryId = selectedCategory;
      const res = await api.get("/products", { params });
      return res.data.data;
    },
  });

  const handleSafeIncrement = useCallback(
    (item) => {
      const liveProd = products.find((p) => p.id === item.productId);
      const stockBase = Number(liveProd?.currentStockBase ?? item.currentStockBase ?? 0);
      const baseUnit = liveProd?.baseUnit || item.baseUnit || "unit";
      const inCartBase = getInCartBase(item.productId);
      const neededBase = Number(item.conversionFactor) || 1;
      const remainingBase = Math.max(0, stockBase - inCartBase);

      if (!allowMinusStock && neededBase > remainingBase) {
        showToast(
          "error",
          `Stok "${item.productName}" tidak mencukupi (tersedia ${fmtQtyNum(stockBase)} ${baseUnit}, sudah di keranjang ${fmtQtyNum(inCartBase)} ${baseUnit}).`,
        );
        return;
      }
      updateQty(item.productId, item.unitId, item.qty + 1);
    },
    [allowMinusStock, products, getInCartBase, updateQty, showToast],
  );

  // 3. Fetch Customers for Customer selector
  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const res = await api.get("/customers");
      return res.data.data;
    },
  });

  // Keyboard shortcut F10 -> Lanjut ke pembayaran
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "F10" && items.length > 0) {
        e.preventDefault();
        handleProceed();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [items.length, handleProceed]);

  const {
    subtotal,
    discount: discountAmount,
    taxAmount,
    total,
  } = getTotals(taxRate);

  const { data: brandList = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: async () => (await api.get("/brands")).data.data,
  });

  // Filtered & sorted products
  const displayProducts = [...products]
    .filter((prod) => {
      if (selectedBrand === "all") return true;
      return prod.brandId === selectedBrand;
    })
    .sort((a, b) => {
      if (sortBy === "price-low") {
        const priceA = a.units?.[0]?.sellPrice || 0;
        const priceB = b.units?.[0]?.sellPrice || 0;
        return priceA - priceB;
      }
      if (sortBy === "price-high") {
        const priceA = a.units?.[0]?.sellPrice || 0;
        const priceB = b.units?.[0]?.sellPrice || 0;
        return priceB - priceA;
      }
      return 0; // Default popular / order from server
    });

  // Reusable Cart Content renderer for both desktop column & mobile bottom sheet
  const renderCartContent = (isMobile = false) => (
    <div className="flex flex-col h-full min-h-0 w-full bg-white select-none overflow-hidden">
      {/* Cart Header */}
      <div className="px-3 py-2.5 border-b border-[#DEDCCF] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-[#234536]" />
          <h2 className="font-extrabold text-xs text-[#252922] uppercase tracking-wide">
            Keranjang Belanja
          </h2>
          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#234536] text-white text-[11px] font-bold flex items-center justify-center">
            {items.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <button
              onClick={clearCart}
              className="flex items-center gap-1 text-[11px] font-bold text-[#C62828] hover:underline"
            >
              <Trash2 className="w-3 h-3" />
              <span>Kosongkan</span>
            </button>
          )}

          {isMobile && (
            <button
              onClick={() => setIsMobileCartOpen(false)}
              className="p-1 text-[#8C877D] hover:text-[#252922] rounded transition ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Cart Items List — ALWAYS independently scrollable, never clips bottom CTA */}
      <div
        data-testid="cart-items-scroll"
        className="flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-2"
      >
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[120px] text-center text-[#8C877D] space-y-1.5">
            <div className="w-10 h-10 rounded-full bg-[#F7F4ED] flex items-center justify-center text-lg">
              🛒
            </div>
            <div className="text-xs font-bold text-[#252922]">
              Keranjang Masih Kosong
            </div>
            <div className="text-[11px] text-[#625D53] max-w-[220px]">
              Klik <span className="font-bold text-[#234536]">+ Tambah</span> atau satuan pada katalog.
            </div>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={`${item.productId}-${item.unitId}`}
              className="p-2 rounded-control bg-[#F7F4ED]/60 border border-[#DEDCCF] flex items-center justify-between gap-2 hover:bg-[#F7F4ED] transition"
            >
              {/* Thumb + Info */}
              <div className="flex items-center gap-2 min-w-0">
                <MaterialImage
                  name={item.productName}
                  sku={item.sku}
                  className="w-8 h-8 shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-extrabold text-xs text-[#252922] truncate leading-tight">
                    {item.productName}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="px-1.5 py-0.2 rounded bg-white border border-[#DEDCCF] text-[10px] font-bold text-[#252922]">
                      {item.unitName}
                    </span>
                    <span className="text-[11px] font-bold text-[#625D53]">
                      {formatRupiah(item.unitPrice)}
                    </span>
                    {item.tierLabel && (
                      <span className="px-1 py-0.2 rounded bg-emerald-100 text-[9px] font-bold text-[#16845B]" title="Harga grosir otomatis">
                        {item.tierLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Qty Steppers & Subtotal */}
              <div className="flex flex-col items-end gap-1 shrink-0">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      updateQty(item.productId, item.unitId, item.qty - 1)
                    }
                    className="w-6 h-6 rounded bg-white hover:bg-slate-100 border border-[#DEDCCF] flex items-center justify-center text-[#252922] font-bold"
                    aria-label={`Kurangi ${item.productName}`}
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-6 text-center font-black text-xs text-[#252922]">
                    {item.qty}
                  </span>
                  <button
                    onClick={() => handleSafeIncrement(item)}
                    className="w-6 h-6 rounded bg-white hover:bg-slate-100 border border-[#DEDCCF] flex items-center justify-center text-[#252922] font-bold"
                    aria-label={`Tambah ${item.productName}`}
                  >
                    <Plus className="w-3 h-3" />
                  </button>

                  <button
                    onClick={() => removeItem(item.productId, item.unitId)}
                    className="p-1 text-[#C62828] hover:bg-red-50 rounded transition"
                    aria-label={`Hapus ${item.productName}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-xs font-extrabold text-[#234536]">
                  {formatRupiah(item.subtotal)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Customer / Project Selector */}
      <div className="px-3 py-2 border-t border-[#DEDCCF] bg-[#F7F4ED]/60 space-y-1.5 shrink-0">
        <div className="flex items-center gap-2">
          <User className="w-3.5 h-3.5 text-[#234536] shrink-0" />
          <select
            aria-label="Pilih Pelanggan atau Proyek"
            value={selectedCustomer?.id || ""}
            onChange={(e) => {
              const c = customers.find(
                (cust) => String(cust.id) === e.target.value,
              );
              setCustomer(c || null);
            }}
            className="flex-1 py-1.5 px-2 bg-white border border-[#DEDCCF] rounded-control text-xs font-bold text-[#252922] focus:outline-none focus:border-[#234536]"
          >
            <option value="">Pembeli Umum (Cash / Langsung)</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {selectedCustomer && <CreditHealthBar customer={selectedCustomer} />}
      </div>

      {/* Calculation Summary & Payment CTA */}
      <div className="px-3 py-2.5 border-t border-[#DEDCCF] bg-white space-y-2 shrink-0">
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-[#625D53]">
            <span>Subtotal ({items.length} jenis / {getItemCount()} item)</span>
            <span className="font-bold text-[#252922]">
              {formatRupiah(subtotal)}
            </span>
          </div>

          <div className="flex items-center justify-between text-[#625D53]">
            <span>Diskon</span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="0"
                max="100"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-11 text-center py-0.5 px-1 bg-[#F7F4ED] border border-[#DEDCCF] rounded text-xs font-bold text-[#252922]"
              />
              <span className="font-bold text-[11px]">%</span>
              <span className="font-bold text-[#C62828] ml-1.5">
                - {formatRupiah(discountAmount)}
              </span>
            </div>
          </div>

          {taxRate > 0 && (
            <div className="flex justify-between text-[#625D53]">
              <span>PPN ({taxRate}%)</span>
              <span className="font-bold text-[#252922]">
                {formatRupiah(taxAmount)}
              </span>
            </div>
          )}

          <div className="pt-1.5 border-t border-[#DEDCCF] flex items-baseline justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#252922]">
              TOTAL BELANJA
            </span>
            <span className="text-xl font-black text-[#234536] tracking-tight">
              {formatRupiah(total)}
            </span>
          </div>
        </div>

        {/* CTA: Lanjut ke Pembayaran (F10) — always visible */}
        <button
          onClick={() => {
            if (isMobile) setIsMobileCartOpen(false);
            handleProceed();
          }}
          disabled={items.length === 0}
          className="w-full py-2.5 px-3 rounded-control bg-[#234536] hover:bg-[#1c372b] active:scale-[0.99] text-white font-extrabold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <CreditCard className="w-4 h-4" />
          <span>Lanjut ke Pembayaran (F10)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex flex-col lg:flex-row flex-1 h-full min-h-0 w-full overflow-hidden bg-[#F7F4ED]">
      {/* LEFT COLUMN: Compact Toolbar + Category Pills + Scrollable Catalog */}
      <div className="flex-1 flex flex-col h-full min-h-0 overflow-hidden min-w-0">
        {/* Ultra-compact POS Toolbar (Single Row) */}
        <div className="px-3 py-2 bg-white border-b border-[#DEDCCF] shrink-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 pr-2 border-r border-[#DEDCCF] shrink-0">
              <div className="w-7 h-7 rounded-lg bg-[#234536] text-white flex items-center justify-center shrink-0">
                <ShoppingCart className="w-3.5 h-3.5" />
              </div>
              <h1 className="text-sm font-extrabold text-[#252922] tracking-tight whitespace-nowrap">
                Kasir
              </h1>
            </div>

            <div className="relative flex-1 min-w-[140px]">
              <Search className="w-3.5 h-3.5 text-[#8C877D] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari barang / SKU di kasir..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1.5 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control text-xs font-semibold text-[#252922] focus:outline-none focus:border-[#234536] focus:bg-white transition"
              />
            </div>

            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="flex-1 sm:flex-none min-w-0 px-2 py-1.5 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control text-xs font-bold text-[#252922] focus:outline-none focus:border-[#234536]"
              >
                <option value="all">Semua Merek</option>
                {brandList.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="flex-1 sm:flex-none min-w-0 px-2 py-1.5 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control text-xs font-bold text-[#252922] focus:outline-none focus:border-[#234536]"
              >
                <option value="popular">Terlaris</option>
                <option value="price-low">Termurah</option>
                <option value="price-high">Termahal</option>
              </select>

              <div className="flex items-center border border-[#DEDCCF] rounded-control overflow-hidden bg-[#F7F4ED] shrink-0">
                <button
                  onClick={() => setViewMode("grid")}
                  aria-label="Tampilan Grid"
                  className={`p-1.5 ${viewMode === "grid" ? "bg-[#234536] text-white" : "text-[#625D53] hover:text-[#252922]"}`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  aria-label="Tampilan Daftar"
                  className={`p-1.5 ${viewMode === "list" ? "bg-[#234536] text-white" : "text-[#625D53] hover:text-[#252922]"}`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Single-line Horizontal Category Pills (Zero visible scrollbar + subtle arrows) */}
          <div className="relative flex items-center">
            {catScroll.left && (
              <div className="absolute left-0 inset-y-0 z-10 flex items-center pr-3 bg-gradient-to-r from-white via-white/95 to-transparent">
                <button
                  type="button"
                  aria-label="Geser kategori ke kiri"
                  onClick={() => catStripRef.current?.scrollBy({ left: -240, behavior: "smooth" })}
                  className="h-6 w-6 rounded-full bg-white border border-[#DEDCCF] shadow-xs flex items-center justify-center text-[#234536] hover:bg-[#F7F4ED] transition"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div
              ref={catStripRef}
              onScroll={updateCatScrollState}
              onWheel={(e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.currentTarget.scrollWidth > e.currentTarget.clientWidth) {
                  e.preventDefault();
                  e.currentTarget.scrollLeft += e.deltaY;
                }
              }}
              className="flex items-center gap-1.5 overflow-x-auto scrollbar-none scroll-smooth py-0.5 w-full"
            >
              <button
                onClick={() => setSelectedCategory(null)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition shrink-0 ${
                  selectedCategory === null
                    ? "bg-[#234536] text-white shadow-2xs"
                    : "bg-[#F7F4ED] hover:bg-[#ECEAE2] text-[#252922] border border-[#DEDCCF]"
                }`}
              >
                <span>🛒</span>
                <span>Semua</span>
              </button>

              {[...categories].sort((a, b) => catRank(a.name) - catRank(b.name)).map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() =>
                      setSelectedCategory(isSelected ? null : cat.id)
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition shrink-0 ${
                      isSelected
                        ? "bg-[#234536] text-white shadow-2xs"
                        : "bg-[#F7F4ED] hover:bg-[#ECEAE2] text-[#252922] border border-[#DEDCCF]"
                    }`}
                  >
                    <span>{cat.icon || "🧱"}</span>
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {catScroll.right && (
              <div className="absolute right-0 inset-y-0 z-10 flex items-center pl-3 bg-gradient-to-l from-white via-white/95 to-transparent">
                <button
                  type="button"
                  aria-label="Geser kategori ke kanan"
                  onClick={() => catStripRef.current?.scrollBy({ left: 240, behavior: "smooth" })}
                  className="h-6 w-6 rounded-full bg-white border border-[#DEDCCF] shadow-xs flex items-center justify-center text-[#234536] hover:bg-[#F7F4ED] transition"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Product Catalog Grid - High Density & Fast Click */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 pb-24 lg:pb-3">
          {isProductsLoading ? (
            <div className="flex items-center justify-center h-64 text-xs font-bold text-[#625D53]">
              Memuat katalog material konstruksi...
            </div>
          ) : displayProducts.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-card border border-[#DEDCCF] p-6 max-w-sm mx-auto">
              <div className="text-3xl mb-2">🔍</div>
              <div className="font-bold text-sm text-[#252922]">
                Barang Tidak Ditemukan
              </div>
              <div className="text-xs text-[#625D53] mt-1">
                Tidak ada produk dengan kata kunci "{searchQuery}".
              </div>
            </div>
          ) : viewMode === "list" ? (
            /* Table View Mode */
            <div className="bg-white rounded-card border border-[#DEDCCF] shadow-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F7F4ED] border-b border-[#DEDCCF] text-[#8C877D] font-bold">
                    <tr>
                      <th className="py-3 px-3.5">PRODUK & SKU</th>
                      <th className="py-3 px-3">KATEGORI</th>
                      <th className="py-3 px-3 text-center">STOK</th>
                      <th className="py-3 px-3 text-right">HARGA / SATUAN</th>
                      <th className="py-3 px-3">OPSI SATUAN</th>
                      <th className="py-3 px-3 text-center w-36">AKSI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DEDCCF]/70">
                    {displayProducts.map((prod) => {
                      const units = prod.units || [];
                      const selectedUnit = getDefaultUnit(prod);
                      const isOutOfStock = prod.currentStockBase <= 0;
                      const isLow = prod.currentStockBase <= (prod.minStock || 20);
                      const remainingBase = Math.max(0, (Number(prod.currentStockBase) || 0) - getInCartBase(prod.id));
                      const canAddDefault = allowMinusStock || (Number(selectedUnit.conversionFactor) || 1) <= remainingBase;
                      const cartItem = items.find(
                        (i) =>
                          i.productId === prod.id && i.unitId === selectedUnit.id,
                      );

                      return (
                        <tr
                          key={prod.id}
                          className="hover:bg-[#F7F4ED]/50 transition group cursor-pointer"
                          onClick={() => handleSafeAdd(prod, selectedUnit)}
                        >
                          <td className="py-2.5 px-3.5">
                            <div className="flex items-center gap-2.5">
                              <MaterialImage
                                name={prod.name}
                                sku={prod.sku}
                                className="w-10 h-10 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-extrabold text-xs text-[#252922] truncate">
                                  {prod.name}
                                </div>
                                <div className="text-[10px] text-[#8C877D] font-mono">
                                  {prod.sku}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-medium text-[#625D53]">
                            {prod.category?.name || "Material Bangunan"}
                          </td>
                          <td className="py-2.5 px-3 text-center font-black">
                            <span
                              className={
                                isOutOfStock
                                  ? "text-[#C62828]"
                                  : isLow
                                  ? "text-[#D97706]"
                                  : "text-[#16845B]"
                              }
                            >
                              {prod.humanReadableStock ||
                                `${prod.currentStockBase} ${prod.baseUnit}`}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="font-black text-[#252922]">
                              {formatRupiah(selectedUnit.sellPrice)}
                            </div>
                            <span className="text-[10px] text-[#8C877D]">
                              per {selectedUnit.unitName}
                            </span>
                          </td>
                          <td
                            className="py-2.5 px-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {units.length > 1 ? (
                              <div className="flex flex-wrap gap-1">
                                {units.map((u) => {
                                  const fits = allowMinusStock || (Number(u.conversionFactor) || 1) <= remainingBase;
                                  return (
                                    <button
                                      key={u.id}
                                      onClick={() => handleSafeAdd(prod, u)}
                                      className={`px-1.5 py-0.5 rounded border text-[10px] font-bold transition ${
                                        fits
                                          ? "bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-[#16845B]"
                                          : "bg-stone-100 hover:bg-rose-50 border-stone-200 hover:border-rose-200 text-[#8C877D] hover:text-[#C62828]"
                                      }`}
                                      title={
                                        fits
                                          ? `Beli 1 ${u.unitName} (${formatRupiah(u.sellPrice)})`
                                          : `Stok tidak cukup untuk 1 ${u.unitName} (tersisa ${fmtQtyNum(remainingBase)} ${prod.baseUnit})`
                                      }
                                    >
                                      + {u.unitName}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-[11px] text-[#8C877D]">-</span>
                            )}
                          </td>
                          <td
                            className="py-2.5 px-3 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => handleSafeAdd(prod, selectedUnit)}
                              disabled={isOutOfStock && !allowMinusStock}
                              className={`w-full py-1.5 px-2.5 rounded-control text-white text-xs font-extrabold flex items-center justify-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed shadow-xs ${
                                canAddDefault
                                  ? "bg-[#234536] hover:bg-[#1c372b] active:scale-[0.98]"
                                  : "bg-stone-400 hover:bg-rose-700"
                              }`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>
                                {cartItem ? `+ Lagi (${cartItem.qty})` : "Tambah"}
                              </span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Grid View Mode — Responsive Mobile (1-col <420px, 2-col), Tablet (3-col), Desktop (4-col) */
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {displayProducts.map((prod) => {
                const units = prod.units || [];
                const selectedUnit = getDefaultUnit(prod);

                const isPopular =
                  prod.id <= 5 ||
                  prod.name.includes("Semen") ||
                  prod.name.includes("Hebel");
                const isOutOfStock = prod.currentStockBase <= 0;
                const remainingBase = Math.max(0, (Number(prod.currentStockBase) || 0) - getInCartBase(prod.id));
                const canAddDefault = allowMinusStock || (Number(selectedUnit.conversionFactor) || 1) <= remainingBase;

                return (
                  <div
                    key={prod.id}
                    className="bg-white rounded-card border border-[#DEDCCF] p-2.5 flex flex-col justify-between shadow-card hover:border-[#234536] hover:shadow-card-hover transition relative group"
                  >
                    {/* Compact Top Row: Thumbnail + Name/SKU/Stock */}
                    <div className="flex items-start gap-2">
                      <MaterialImage
                        name={prod.name}
                        sku={prod.sku}
                        className="w-12 h-12 shrink-0 rounded-lg"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1">
                          <h3 className="font-extrabold text-xs text-[#252922] line-clamp-2 leading-tight">
                            {prod.name}
                          </h3>
                          {isPopular && (
                            <span title="Terlaris" className="text-[10px] shrink-0">⭐</span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#8C877D] font-mono truncate">
                          {prod.sku}
                        </div>
                        <div className="text-[10px] font-extrabold text-[#16845B] truncate mt-0.5">
                          {isOutOfStock ? (
                            <span className="text-[#C62828]">Stok Habis</span>
                          ) : (
                            <span>
                              Stok: {prod.humanReadableStock || `${prod.currentStockBase} ${prod.baseUnit}`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Price & Multi-Unit Quick Chips */}
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-1">
                        <div className="text-sm font-black text-[#252922] tracking-tight">
                          {formatRupiah(selectedUnit.sellPrice)}
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-[#F7F4ED] border border-[#DEDCCF] text-[10px] font-bold text-[#625D53] truncate max-w-[95px]">
                          {selectedUnit.unitName}
                        </span>
                      </div>

                      {units.length > 1 && (
                        <div className="flex flex-wrap gap-1">
                          {units.map((u) => {
                            const fits = allowMinusStock || (Number(u.conversionFactor) || 1) <= remainingBase;
                            return (
                              <button
                                key={u.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSafeAdd(prod, u);
                                }}
                                className={`px-1.5 py-0.5 rounded border text-[10px] font-bold transition ${
                                  fits
                                    ? "bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-[#16845B]"
                                    : "bg-stone-100 hover:bg-rose-50 border-stone-200 hover:border-rose-200 text-[#8C877D] hover:text-[#C62828]"
                                }`}
                                title={
                                  fits
                                    ? `Beli 1 ${u.unitName} (${formatRupiah(u.sellPrice)})`
                                    : `Stok tidak cukup untuk 1 ${u.unitName} (tersisa ${fmtQtyNum(remainingBase)} ${prod.baseUnit})`
                                }
                              >
                                + {u.unitName}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Add to Cart Button */}
                    <button
                      onClick={() => handleSafeAdd(prod, selectedUnit)}
                      disabled={isOutOfStock && !allowMinusStock}
                      className={`mt-2 w-full py-1.5 px-2.5 rounded-control text-white text-xs font-extrabold flex items-center justify-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed shadow-xs ${
                        canAddDefault
                          ? "bg-[#234536] hover:bg-[#1c372b] active:scale-[0.98]"
                          : "bg-stone-400 hover:bg-rose-700"
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* DESKTOP RIGHT COLUMN: FULL-HEIGHT SCROLLABLE KERANJANG       */}
      {/* ============================================================ */}
      <div className="hidden lg:flex flex-col w-[340px] xl:w-[380px] border-l border-[#DEDCCF] h-full min-h-0 shrink-0 bg-white overflow-hidden">
        {renderCartContent(false)}
      </div>

      {/* ============================================================ */}
      {/* MOBILE / TABLET FLOATING FIXED CART BUTTON (Fixed kanan bawah)*/}
      {/* ============================================================ */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 lg:hidden">
        <button
          onClick={() => setIsMobileCartOpen(true)}
          className="flex items-center gap-3 px-4 py-3 rounded-full bg-[#234536] hover:bg-[#1c372b] text-white shadow-modal border-2 border-[#C6A46A]/80 transition-all active:scale-95 group"
        >
          <div className="relative">
            <ShoppingCart className="w-5 h-5 text-white" />
            {items.length > 0 && (
              <span className="absolute -top-2.5 -right-2.5 px-1.5 py-0.2 bg-[#C62828] text-white text-[10px] font-black rounded-full flex items-center justify-center min-w-[20px] h-[20px] border-2 border-white shadow-xs">
                {items.length}
              </span>
            )}
          </div>
          <div className="text-left">
            <div className="text-[10px] text-white/80 font-bold uppercase tracking-wider leading-none">
              {items.length > 0
                ? `${items.length} Item di Keranjang`
                : "Keranjang Belanja"}
            </div>
            <div className="text-xs sm:text-sm font-black text-white leading-tight mt-0.5">
              {formatRupiah(total)}
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#C6A46A] group-hover:translate-x-1 transition-transform ml-1" />
        </button>
      </div>

      {/* ============================================================ */}
      {/* MOBILE / TABLET CART DRAWER MODAL                            */}
      {/* ============================================================ */}
      {isMobileCartOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileCartOpen(false)}
          />

          {/* Bottom Sheet Modal */}
          <div className="relative w-full h-[88dvh] max-h-[88dvh] sm:max-w-md sm:ml-auto sm:h-full sm:max-h-full bg-white rounded-t-2xl sm:rounded-none z-10 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200">
            {renderCartContent(true)}
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={clearToast} />
    </div>
  );
}
