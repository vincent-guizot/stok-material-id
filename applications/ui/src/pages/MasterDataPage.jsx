import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { parseCsv, pick, toNum } from '../utils/csv.js';
import api from '../services/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { PERMISSIONS, canAccess } from '../utils/rbac.js';
import { formatRupiah } from '../utils/formatters.js';
import MaterialImage from '../components/MaterialImage.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import StatCard from '../components/StatCard.jsx';
import Toast from '../components/Toast.jsx';
import Pagination from '../components/Pagination.jsx';
import { useToast } from '../hooks/useToast.js';
import WholesaleTab from './master/WholesaleTab.jsx';
import { EmptyState } from '../components/ui/common.jsx';
import { exportToCsv } from '../utils/exportCsv.js';
import {
  Database,
  Layers,
  Tags,
  Ruler,
  Plus,
  Upload,
  Download,
  Search,
  RotateCcw,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  Image as ImageIcon,
  Building2,
  Users,
} from 'lucide-react';

export default function MasterDataPage({ subTab, setSubTab }) {
  const queryClient = useQueryClient();
  const role = useAuthStore((st) => st.user?.role);
  const isAdmin = canAccess(role, PERMISSIONS.MANAGE_PRODUCTS);
  const canManageCustomers = canAccess(role, PERMISSIONS.MANAGE_CUSTOMERS);
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');
  const [localTab, setLocalTab] = useState(urlTab || subTab || 'products');
  const rawTabKey = urlTab || subTab || localTab;

  const handleTabChange = (tabId) => {
    setLocalTab(tabId);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tabId);
      return next;
    });
    if (setSubTab) setSubTab(tabId);
  };

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState(null);
  const [formTab, setFormTab] = useState('basic'); // 'basic' | 'price' | 'units'
  const [prodLocation, setProdLocation] = useState('');
  const [extraUnits, setExtraUnits] = useState([]);

  // Global Toast & File Input Refs
  const { toast, showToast, clearToast } = useToast();
  const [prodImageName, setProdImageName] = useState('');
  const [prodImageSize, setProdImageSize] = useState(0);
  const [prodImagePreview, setProdImagePreview] = useState('');
  const importFileRef = React.useRef(null);
  const imageInputRef = React.useRef(null);
  const handleImportCsv = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      const rows = parseCsv(evt.target.result);
      if (rows.length === 0) {
        showToast('error', 'File kosong atau format salah. Baris pertama harus berisi judul kolom.');
        return;
      }
      const catByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
      const brandByName = new Map(brands.map((b) => [b.name.toLowerCase(), b.id]));
      let ok = 0;
      let firstErr = '';
      for (const r of rows) {
        const baseUnit = pick(r, 'satuan', 'baseUnit', 'unit') || 'Pcs';
        try {
          await api.post('/products', {
            sku: pick(r, 'sku', 'kode'),
            name: pick(r, 'nama', 'name', 'produk'),
            baseUnit,
            categoryId: catByName.get(pick(r, 'kategori', 'category').toLowerCase()) || null,
            brandId: brandByName.get(pick(r, 'merek', 'brand').toLowerCase()) || null,
            minStock: toNum(pick(r, 'stokMin', 'minStock')),
            initialStock: toNum(pick(r, 'stokAwal', 'stok', 'initialStock')),
            location: pick(r, 'lokasi', 'location'),
            units: [{
              unitName: baseUnit,
              conversionFactor: 1,
              isBase: true,
              level: 1,
              buyPrice: toNum(pick(r, 'hargaBeli', 'buyPrice')),
              sellPrice: toNum(pick(r, 'hargaJual', 'sellPrice')),
            }],
          });
          ok++;
        } catch (err) {
          if (!firstErr) firstErr = err.response?.data?.message || 'Gagal menyimpan baris.';
        }
      }
      queryClient.invalidateQueries({ queryKey: ['products'] });
      const fail = rows.length - ok;
      showToast(fail ? 'error' : 'success', `Impor selesai: ${ok} produk tersimpan${fail ? `, ${fail} gagal (${firstErr})` : ''}.`);
    };
    reader.readAsText(file);
  };

  // Dialog states for Sub Tabs
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('🧱');

  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [editingBrand, setEditingBrand] = useState(null);
  const [newBrandOrigin, setNewBrandOrigin] = useState('');



  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustLimit, setNewCustLimit] = useState('');

  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [newSupName, setNewSupName] = useState('');
  const [newSupCategory, setNewSupCategory] = useState('');
  const [newSupPic, setNewSupPic] = useState('');
  const [newSupPhone, setNewSupPhone] = useState('');
  const [newSupAddress, setNewSupAddress] = useState('');

  // Form states for Tambah Produk
  const [prodName, setProdName] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodCatId, setProdCatId] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodBaseUnit, setProdBaseUnit] = useState('Pcs');
  const [prodBuyPrice, setProdBuyPrice] = useState('');
  const [prodSellPrice, setProdSellPrice] = useState('');
  const [prodMinStock, setProdMinStock] = useState('50');
  const [prodInitialStock, setProdInitialStock] = useState('100');
  const [prodDesc, setProdDesc] = useState('');
  const [formError, setFormError] = useState(null);

  // Fetch Products
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products', search],
    queryFn: async () => {
      const res = await api.get('/products', { params: { search } });
      return res.data.data;
    },
  });

  // Fetch Categories
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/categories');
      return res.data.data;
    },
  });

  // Fetch Customers & Suppliers for tabs
  const { data: serverCustomers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const res = await api.get('/customers');
      return res.data.data;
    },
  });

  const { data: serverSuppliers = [] } = useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const res = await api.get('/suppliers');
      return res.data.data;
    },
  });

  // Create Product Mutation
  const createProductMutation = useMutation({
    mutationFn: async (payload) => {
      return api.post('/products', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setIsAddDrawerOpen(false);
      resetForm();
      showToast('success', 'Produk material baru berhasil disimpan ke database!');
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Gagal menambahkan produk.');
    },
  });

  // Update Product Mutation
  const updateProductMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      return api.put(`/products/${id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setIsAddDrawerOpen(false);
      resetForm();
      showToast('success', 'Perubahan data produk material berhasil disimpan!');
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Gagal memperbarui data produk.');
    },
  });

  // Delete Product Mutation
  const deleteProductMutation = useMutation({
    mutationFn: async (id) => {
      return api.delete(`/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setDeleteConfirmProduct(null);
      showToast('success', 'Produk material berhasil dihapus dari database.');
    },
    onError: (err) => {
      showToast('error', err.response?.data?.message || 'Gagal menghapus produk dari database.');
      setDeleteConfirmProduct(null);
    },
  });

  // Mutations for Tabs
  const createCategoryMutation = useMutation({
    mutationFn: async (payload) => api.post('/categories', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setIsCategoryModalOpen(false);
      setNewCatName('');
      showToast('success', 'Kategori material baru berhasil didaftarkan!');
    },
    onError: (err) => {
      showToast('error', err.response?.data?.message || 'Gagal menambahkan kategori.');
    },
  });

  const createCustomerMutation = useMutation({
    mutationFn: async (payload) => api.post('/customers', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setIsCustomerModalOpen(false);
      setNewCustName('');
      setNewCustPhone('');
      setNewCustAddress('');
      setNewCustLimit('');
      showToast('success', 'Data mandor baru berhasil didaftarkan!');
    },
    onError: (err) => {
      showToast('error', err.response?.data?.message || 'Gagal menambahkan mandor.');
    },
  });

  const createSupplierMutation = useMutation({
    mutationFn: async (payload) => api.post('/suppliers', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      setIsSupplierModalOpen(false);
      setNewSupName('');
      setNewSupPic('');
      setNewSupPhone('');
      setNewSupAddress('');
      showToast('success', 'Data supplier baru berhasil didaftarkan!');
    },
    onError: (err) => {
      showToast('error', err.response?.data?.message || 'Gagal menambahkan supplier.');
    },
  });

  const resetForm = () => {
    setProdName('');
    setProdSku('');
    setProdCatId('');
    setProdBrand('');
    setProdBaseUnit('Pcs');
    setProdBuyPrice('');
    setProdSellPrice('');
    setProdMinStock('50');
    setProdInitialStock('100');
    setProdDesc('');
    setProdLocation('');
    setExtraUnits([]);
    setProdImageName('');
    setProdImageSize(0);
    setProdImagePreview('');
    setFormTab('basic');
    setFormError(null);
  };

  const handleGenerateSku = () => {
    const prefix = prodName
      ? prodName.substring(0, 3).toUpperCase()
      : 'MAT';
    const rand = Math.floor(100 + Math.random() * 900);
    setProdSku(`${prefix}-${rand}`);
  };

  const handleOpenAdd = () => {
    resetForm();
    setSelectedProduct(null);
    setIsEditMode(true);
    setIsAddDrawerOpen(true);
  };

  const handleRowClick = (product) => {
    setSelectedProduct(product);
    setProdName(product.name);
    setProdSku(product.sku);
    setProdCatId(product.categoryId || '');
    setProdBrand(product.brandId || '');
    setProdBaseUnit(product.baseUnit || 'Pcs');
    setProdBuyPrice(product.units?.[0]?.buyPrice || '');
    setProdSellPrice(product.units?.[0]?.sellPrice || '');
    setProdMinStock(product.minStock ?? '10');
    setProdInitialStock(String(product.currentStockBase ?? 0));
    setProdDesc('');
    setProdLocation(product.location || '');
    setExtraUnits([]);
    setProdImageName('');
    setProdImageSize(0);
    setProdImagePreview('');
    setFormTab('basic');
    setIsEditMode(false);
    setIsAddDrawerOpen(true);
  };

  const handleEditClick = (product, e) => {
    if (e) e.stopPropagation();
    setSelectedProduct(product);
    setProdName(product.name);
    setProdSku(product.sku);
    setProdCatId(product.categoryId || '');
    setProdBrand(product.brandId || '');
    setProdBaseUnit(product.baseUnit || 'Pcs');
    setProdBuyPrice(product.units?.[0]?.buyPrice || '');
    setProdSellPrice(product.units?.[0]?.sellPrice || '');
    setProdMinStock(product.minStock ?? '10');
    setProdInitialStock(String(product.currentStockBase ?? 0));
    setProdDesc('');
    setProdLocation(product.location || '');
    setExtraUnits([]);
    setProdImageName('');
    setProdImageSize(0);
    setProdImagePreview('');
    setFormTab('basic');
    setIsEditMode(true);
    setIsAddDrawerOpen(true);
  };

  const handleDeleteClick = (product, e) => {
    if (e) e.stopPropagation();
    setDeleteConfirmProduct(product);
  };

  const handleConfirmDelete = () => {
    if (!deleteConfirmProduct) return;
    deleteProductMutation.mutate(deleteConfirmProduct.id);
    if (selectedProduct?.id === deleteConfirmProduct.id) {
      setIsAddDrawerOpen(false);
      setSelectedProduct(null);
    }
  };

  const handleCreateProductSubmit = (e) => {
    e.preventDefault();
    setFormError(null);
    if (!prodName || !prodSku) {
      setFormError('Nama produk dan SKU wajib diisi.');
      return;
    }
    if (!prodCatId) {
      setFormError('Pilih kategori produk.');
      return;
    }
    if (!(parseFloat(prodSellPrice) > 0)) {
      setFormError('Harga jual harus lebih dari 0.');
      return;
    }

    if (isEditMode && selectedProduct) {
      updateProductMutation.mutate({
        id: selectedProduct.id,
        payload: {
          name: prodName,
          sku: prodSku,
          categoryId: prodCatId,
          brandId: prodBrand || null,
          baseUnit: prodBaseUnit,
          location: prodLocation || null,
          minStock: parseFloat(prodMinStock) || 10,
          buyPrice: parseFloat(prodBuyPrice) || 0,
          sellPrice: parseFloat(prodSellPrice) || 0,
        },
      });
      return;
    }

    const validExtras = extraUnits
      .filter((u) => u.unitName?.trim() && parseFloat(u.conversionFactor) > 0 && parseFloat(u.sellPrice) > 0)
      .map((u, idx) => ({
        unitName: u.unitName.trim(),
        conversionFactor: parseFloat(u.conversionFactor),
        buyPrice: parseFloat(u.buyPrice) || 0,
        sellPrice: parseFloat(u.sellPrice),
        level: idx + 2,
      }));

    const payload = {
      name: prodName,
      sku: prodSku,
      categoryId: prodCatId,
      brandId: prodBrand || null,
      baseUnit: prodBaseUnit,
      location: prodLocation || null,
      minStock: parseFloat(prodMinStock) || 10,
      initialStock: parseFloat(prodInitialStock) || 0,
      units: [
        {
          unitName: prodBaseUnit,
          conversionFactor: 1,
          buyPrice: parseFloat(prodBuyPrice) || 0,
          sellPrice: parseFloat(prodSellPrice),
          level: 1,
        },
        ...validExtras,
      ],
    };

    createProductMutation.mutate(payload);
  };

  const subMenus = [
    { id: 'products', label: 'Data Produk', allowed: true },
    { id: 'categories', label: 'Kategori', allowed: true },
    { id: 'brands', label: 'Merek', allowed: true },
    { id: 'units', label: 'Satuan & Konversi', allowed: true },
    { id: 'wholesale', label: 'Harga Grosir', allowed: true },
    { id: 'customers', label: 'Pelanggan', allowed: canAccess(role, PERMISSIONS.PAGE_DEBTS) },
    { id: 'suppliers', label: 'Supplier', allowed: canAccess(role, PERMISSIONS.PAGE_SUPPLIERS) },
  ].filter((t) => t.allowed);

  const activeTabKey = subMenus.some((t) => t.id === rawTabKey) ? rawTabKey : 'products';

  // Dynamic master data states
  // Merek tersimpan di server (/brands)
  const { data: brands = [] } = useQuery({
    queryKey: ['brands'],
    queryFn: async () => (await api.get('/brands')).data.data,
  });

  const saveBrandMutation = useMutation({
    mutationFn: async ({ id, name, origin }) =>
      id ? api.put(`/brands/${id}`, { name, origin }) : api.post('/brands', { name, origin }),
    onSuccess: (_r, v) => {
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setIsBrandModalOpen(false);
      setEditingBrand(null);
      setNewBrandName('');
      setNewBrandOrigin('');
      showToast('success', `Merek "${v.name.trim()}" berhasil disimpan.`);
    },
    onError: (err) => showToast('error', err.response?.data?.message || 'Gagal menyimpan merek.'),
  });
  const deleteBrandMutation = useMutation({
    mutationFn: async (id) => api.delete(`/brands/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      showToast('success', 'Merek dihapus.');
    },
    onError: (err) => showToast('error', err.response?.data?.message || 'Gagal menghapus merek.'),
  });
  const openBrandModal = (b) => {
    setEditingBrand(b || null);
    setNewBrandName(b?.name || '');
    setNewBrandOrigin(b?.origin || '');
    setIsBrandModalOpen(true);
  };

  const visibleProducts = products.filter(
    (p) => (categoryFilter === 'all' || String(p.categoryId) === categoryFilter) && (brandFilter === 'all' || p.brandId === brandFilter),
  );

  const pageCount = Math.max(1, Math.ceil(visibleProducts.length / pageSize));
  const curPage = Math.min(page, pageCount);
  const pageRows = visibleProducts.slice((curPage - 1) * pageSize, curPage * pageSize);

  // Aturan konversi satuan = satuan jual nyata dari tiap produk (hanya baca; diubah lewat form produk)
  const unitConversions = products.flatMap((p) =>
    (p.units || [])
      .filter((u) => Number(u.conversionFactor) > 1)
      .map((u) => ({
        id: u.id,
        product: p.name,
        upperUnit: u.unitName,
        baseUnit: p.baseUnit,
        factor: Number(u.conversionFactor),
        category: p.category?.name || '-',
      })),
  );


  const customerList = serverCustomers.length > 0
    ? serverCustomers.map((c) => ({
        name: c.name,
        phone: c.phone || '-',
        address: c.address || '-',
        limit: formatRupiah(c.creditLimit || 0),
        type: (c.creditLimit || 0) > 0 ? 'Mandor Prioritas' : 'Pelanggan Umum',
      }))
    : [];

  const supplierList = serverSuppliers.length > 0
    ? serverSuppliers.map((s) => ({
        code: s.code || '-',
        name: s.name,
        category: s.category || 'Bahan Bangunan',
        phone: s.phone || '-',
        address: s.address || '-',
      }))
    : [];

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto w-full space-y-3.5">
      {/* Compact Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#234536] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-[#252922] tracking-tight leading-tight">
              Master Data Toko
            </h1>
            <p className="text-[11px] text-[#625D53] leading-tight">
              Kelola produk, kategori, merek, satuan konversi, harga grosir, dan mitra.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {!isAdmin && (
            <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800">
              Mode Lihat (Khusus Admin untuk ubah Master)
            </span>
          )}
          {isAdmin && (
            <button
              onClick={() => importFileRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#F7F4ED] border border-[#DEDCCF] rounded-control text-xs font-bold text-[#252922] transition shadow-xs cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#234536]" />
              <span>Import Excel</span>
            </button>
          )}

          <button
            onClick={() => {
              exportToCsv(
                'master-data-produk',
                ['SKU', 'Nama Material', 'Kategori', 'Satuan Dasar', 'Harga Beli', 'Harga Jual', 'Stok', 'Min Stok'],
                products.map((p) => [
                  p.sku,
                  p.name,
                  p.category?.name || '-',
                  p.baseUnit,
                  p.units?.[0]?.buyPrice || p.buyPrice || 0,
                  p.units?.[0]?.sellPrice || p.sellPrice || 0,
                  p.stock || p.currentStockBase || 0,
                  p.minStock || 0,
                ])
              );
              showToast('success', 'Master data produk berhasil diekspor ke format Excel (CSV)!');
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#F7F4ED] border border-[#DEDCCF] rounded-control text-xs font-bold text-[#252922] transition shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#234536]" />
            <span>Export Excel</span>
          </button>

          {isAdmin && (
            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#234536] hover:bg-[#1c372b] text-white rounded-control text-xs font-extrabold transition shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Produk</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Stat Cards - Responsive Grid without horizontal overflow */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3.5">
        <StatCard
          icon={Database}
          iconBg="bg-emerald-50 text-[#16845B]"
          title="Total Produk"
          value={`${products.length} Item`}
          subtitle={`${products.filter((p) => p.isActive !== false).length} Aktif • ${products.filter((p) => p.isActive === false).length} Non-aktif`}
        />

        <StatCard
          icon={Layers}
          iconBg="bg-amber-50 text-[#D97706]"
          title="Kategori Aktif"
          value={`${categories.length} Kategori`}
          subtitle="Aktif digunakan"
        />

        <StatCard
          icon={Tags}
          iconBg="bg-amber-50 text-[#D97706]"
          title="Produk Multi-Satuan"
          value={`${products.filter((p) => (p.units || []).length > 1).length} Produk`}
          subtitle="Punya lebih dari satu satuan jual"
        />

        <StatCard
          icon={Ruler}
          iconBg="bg-emerald-50 text-[#16845B]"
          title="Satuan Terdaftar"
          value={`${new Set(products.flatMap((p) => (p.units || []).map((u) => u.unitName))).size} Satuan`}
          subtitle="Dari seluruh produk"
        />
      </div>

      {/* Subtabs Bar - Fully Interactive */}
      <div className="flex border-b border-[#DEDCCF] gap-2 overflow-x-auto scrollbar-none pb-1">
        {subMenus.map((tab) => {
          const isActive = activeTabKey === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`py-2 px-4 rounded-t-lg font-bold text-xs whitespace-nowrap transition border-b-2 ${
                isActive
                  ? 'border-[#234536] text-[#234536] bg-white shadow-2xs font-extrabold'
                  : 'border-transparent text-[#625D53] hover:text-[#252922] hover:bg-white/50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ======================================================== */}
      {/* TAB 1: DATA PRODUK (Default)                             */}
      {/* ======================================================== */}
      {activeTabKey === 'products' && (
        <>
          {/* Filter and Search Bar */}
          <div className="bg-white p-3 sm:p-4 rounded-card border border-[#DEDCCF] shadow-card flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
              <Search className="w-4 h-4 text-[#8C877D] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari produk, SKU, atau kategori..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-3 py-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control text-xs font-semibold text-[#252922] focus:outline-none focus:border-[#234536] focus:bg-white transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control text-xs font-bold text-[#252922] focus:outline-none focus:border-[#234536]"
              >
                <option value="all">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={brandFilter}
                onChange={(e) => {
                  setBrandFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control text-xs font-bold text-[#252922] focus:outline-none focus:border-[#234536]"
              >
                <option value="all">Semua Merek</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>

              <button
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('all');
                  setBrandFilter('all');
                  setPage(1);
                }}
                className="flex items-center gap-1.5 px-3 py-2 bg-[#F7F4ED] hover:bg-[#ECEAE2] border border-[#DEDCCF] rounded-control text-xs font-bold text-[#625D53] transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filter</span>
              </button>
            </div>
          </div>

          {/* Main Table (Full Width) */}
          <div className="w-full bg-white rounded-card border border-[#DEDCCF] shadow-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F4ED] border-b border-[#DEDCCF] text-[#8C877D] font-bold">
                    <tr>
                      <th className="py-3 px-3 w-8">NO</th>
                      <th className="py-3 px-3">PRODUK</th>
                      <th className="py-3 px-3">SKU</th>
                      <th className="py-3 px-3">KATEGORI</th>
                      <th className="py-3 px-3">MEREK</th>
                      <th className="py-3 px-3 text-center">SATUAN</th>
                      <th className="py-3 px-3 text-right">HARGA JUAL</th>
                      <th className="py-3 px-3 text-center">STOK</th>
                      <th className="py-3 px-3 text-center">STATUS</th>
                      <th className="py-3 px-3 text-center">AKSI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DEDCCF]/70">
                    {isLoading ? (
                      <tr>
                        <td colSpan={10} className="py-8 text-center text-xs font-bold text-[#625D53]">
                          Memuat master data produk...
                        </td>
                      </tr>
                    ) : visibleProducts.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-xs text-[#8C877D]">
                          Belum ada data produk material.
                        </td>
                      </tr>
                    ) : (
                      pageRows
                        .map((p, idx) => {
                          const primaryUnit = p.units?.[p.units.length - 1] || p.units?.[0] || {};
                          const isOutOfStock = p.currentStockBase <= 0;
                          const isLow = p.isLowStock;

                          const status = isOutOfStock
                            ? 'habis'
                            : isLow
                            ? 'menipis'
                            : 'aktif';

                          return (
                            <tr
                              key={p.id}
                              onClick={() => isAdmin && handleRowClick(p)}
                              className={`hover:bg-[#F7F4ED]/60 transition ${isAdmin ? 'cursor-pointer' : ''}`}
                            >
                              <td className="py-3 px-3 text-[#8C877D] font-medium">{(curPage - 1) * pageSize + idx + 1}</td>
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-2.5">
                                  <MaterialImage name={p.name} sku={p.sku} className="w-8 h-8 shrink-0" />
                                  <div className="font-extrabold text-xs text-[#252922]">{p.name}</div>
                                </div>
                              </td>
                              <td className="py-3 px-3 font-mono text-[11px] text-[#8C877D]">{p.sku}</td>
                              <td className="py-3 px-3 text-[#625D53] font-medium">
                                {p.category?.name || 'Material Bangunan'}
                              </td>
                              <td className="py-3 px-3 text-[#625D53] font-medium">
                                {p.brand?.name || '-'}
                              </td>
                              <td className="py-3 px-3 text-center font-bold text-[#252922]">
                                {primaryUnit.unitName || p.baseUnit}
                              </td>
                              <td className="py-3 px-3 text-right font-black text-[#252922]">
                                {formatRupiah(primaryUnit.sellPrice || 0)}
                              </td>
                              <td className="py-3 px-3 text-center font-black">
                                <span
                                  className={
                                    isOutOfStock
                                      ? 'text-[#C62828]'
                                      : isLow
                                      ? 'text-[#D97706]'
                                      : 'text-[#16845B]'
                                  }
                                >
                                  {p.currentStockBase}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-center">
                                <StatusBadge status={status} />
                              </td>
                              <td className="py-3 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                                {isAdmin ? (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      onClick={(e) => handleEditClick(p, e)}
                                      title="Edit Produk"
                                      className="p-1.5 hover:bg-slate-200 rounded text-[#234536] transition"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={(e) => handleDeleteClick(p, e)}
                                      title="Hapus Produk"
                                      className="p-1.5 hover:bg-red-50 rounded text-[#C62828] transition"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[11px] font-semibold text-[#8C877D]">Lihat</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={curPage}
                pageSize={pageSize}
                totalItems={visibleProducts.length}
                itemLabel="produk"
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
            </div>

          {/* Slide-over Right Drawer: Tambah / Edit / Detail Produk */}
          {isAddDrawerOpen && (
            <div className="fixed inset-0 z-50 overflow-hidden">
              <div
                className="fixed inset-0 bg-[#252922]/50 backdrop-blur-xs transition-opacity duration-300"
                onClick={() => setIsAddDrawerOpen(false)}
              />
              <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10 pointer-events-none">
                <div className="w-screen max-w-lg bg-white shadow-2xl border-l border-[#DEDCCF] pointer-events-auto flex flex-col h-full animate-in slide-in-from-right duration-300">
                  <div className="flex items-center justify-between p-4 border-b border-[#DEDCCF] bg-[#F7F4ED]">
                    <div>
                      <h3 className="font-extrabold text-sm text-[#252922]">
                        {isEditMode
                          ? selectedProduct
                            ? `Edit Produk: ${selectedProduct.name}`
                            : 'Tambah Produk Baru'
                          : `Detail Produk: ${selectedProduct?.name}`}
                      </h3>
                      {selectedProduct && (
                        <p className="text-[11px] font-mono text-[#8C877D]">SKU: {selectedProduct.sku}</p>
                      )}
                    </div>
                    <button
                      onClick={() => setIsAddDrawerOpen(false)}
                      className="text-[#8C877D] hover:text-[#252922] p-1.5 rounded-control hover:bg-stone-200 transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex border-b border-[#DEDCCF] px-4 gap-1 text-xs bg-white overflow-x-auto scrollbar-none">
                    {[
                      { id: 'basic', label: 'Informasi Dasar' },
                      { id: 'price', label: 'Harga & Stok' },
                      { id: 'units', label: 'Satuan & Konversi' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setFormTab(t.id)}
                        className={`py-3 px-3 font-bold border-b-2 transition whitespace-nowrap ${
                          formTab === t.id
                            ? 'border-[#234536] text-[#234536]'
                            : 'border-transparent text-[#625D53] hover:text-[#252922]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {formError && (
                    <div className="m-4 p-2.5 bg-red-50 text-[#C62828] text-xs font-bold rounded-control border border-red-200">
                      {formError}
                    </div>
                  )}

                  <form onSubmit={handleCreateProductSubmit} className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
                    {formTab === 'basic' && (
                      <>
                        <div className="p-3.5 rounded-card border-2 border-dashed border-[#DEDCCF] bg-[#F7F4ED]/50 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {prodImagePreview ? (
                              <img
                                src={prodImagePreview}
                                alt={prodImageName || 'Pratinjau foto produk'}
                                className="w-11 h-11 rounded-lg object-cover border border-[#DEDCCF] shrink-0 bg-white"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-lg bg-stone-100 flex items-center justify-center text-[#8C877D] shrink-0">
                                <ImageIcon className="w-5 h-5" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-[#252922] truncate">
                                {prodImageName || 'Upload Foto Produk'}
                              </div>
                              <div className="text-[10px] text-[#8C877D] truncate">
                                {prodImageName
                                  ? `${Math.max(1, Math.round(prodImageSize / 1024))} KB • Siap digunakan`
                                  : 'PNG/JPG, maks 2MB'}
                              </div>
                            </div>
                          </div>
                          <input
                            ref={imageInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              if (!file.type.startsWith('image/')) {
                                showToast('error', 'Berkas harus berupa gambar (PNG/JPG/WebP).');
                                return;
                              }
                              if (file.size > 2 * 1024 * 1024) {
                                showToast('error', 'Ukuran foto produk maksimal 2MB.');
                                return;
                              }
                              setProdImageName(file.name);
                              setProdImageSize(file.size);
                              const reader = new FileReader();
                              reader.onload = () => setProdImagePreview(String(reader.result || ''));
                              reader.readAsDataURL(file);
                              showToast('success', `Foto material "${file.name}" berhasil dipilih!`);
                            }}
                          />
                          <div className="flex items-center gap-1.5 shrink-0">
                            {prodImageName && (
                              <button
                                type="button"
                                onClick={() => {
                                  setProdImageName('');
                                  setProdImageSize(0);
                                  setProdImagePreview('');
                                }}
                                className="px-2 py-1.5 rounded-control bg-white border border-rose-200 text-rose-600 font-bold text-[11px] hover:bg-rose-50 transition cursor-pointer"
                              >
                                Hapus
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => imageInputRef.current?.click()}
                              className="px-3 py-1.5 rounded-control bg-white border border-[#DEDCCF] font-bold text-xs hover:bg-[#F7F4ED] transition cursor-pointer"
                            >
                              {prodImageName ? 'Ganti Gambar' : 'Pilih Gambar'}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="font-bold text-[#252922] block mb-1">Nama Produk *</label>
                          <input
                            type="text"
                            required
                            placeholder="Contoh: Semen Portland 50kg"
                            value={prodName}
                            onChange={(e) => setProdName(e.target.value)}
                            className="w-full p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control font-semibold text-[#252922]"
                          />
                        </div>

                        <div>
                          <label className="font-bold text-[#252922] block mb-1">SKU / Kode Produk *</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              required
                              placeholder="Contoh: SMN-PRT-50"
                              value={prodSku}
                              onChange={(e) => setProdSku(e.target.value)}
                              className="flex-1 p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control font-mono font-bold text-[#252922]"
                            />
                            <button
                              type="button"
                              onClick={handleGenerateSku}
                              className="px-3 py-2 bg-white border border-[#DEDCCF] rounded-control font-bold hover:bg-[#F7F4ED] transition"
                            >
                              Generate
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="font-bold text-[#252922] block mb-1">Kategori *</label>
                            <select
                              value={prodCatId}
                              onChange={(e) => setProdCatId(e.target.value)}
                              className="w-full p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control font-bold text-[#252922]"
                            >
                              <option value="">Pilih Kategori</option>
                              {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="font-bold text-[#252922] block mb-1">Merek</label>
                            <select
                              value={prodBrand}
                              onChange={(e) => setProdBrand(e.target.value)}
                              className="w-full p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control font-bold text-[#252922]"
                            >
                              <option value="">Tanpa merek</option>
                              {brands.map((b) => (
                                <option key={b.id} value={b.id}>{b.name}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="font-bold text-[#252922] block mb-1">Satuan Utama *</label>
                            <select
                              value={prodBaseUnit}
                              onChange={(e) => setProdBaseUnit(e.target.value)}
                              className="w-full p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control font-bold text-[#252922]"
                            >
                              <option value="Pcs">Pcs</option>
                              <option value="Sak">Sak</option>
                              <option value="Meter">Meter</option>
                              <option value="Batang">Batang</option>
                              <option value="Kaleng">Kaleng</option>
                              <option value="m3">m³ (Kubik)</option>
                              <option value="Kg">Kg</option>
                            </select>
                          </div>

                          <div>
                            <label className="font-bold text-[#252922] block mb-1">Lokasi Rak / Gudang</label>
                            <input
                              type="text"
                              placeholder="Contoh: Gudang Utama - Rak A1"
                              value={prodLocation}
                              onChange={(e) => setProdLocation(e.target.value)}
                              className="w-full p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="font-bold text-[#252922] block mb-1">Deskripsi Produk</label>
                          <textarea
                            rows={3}
                            placeholder="Contoh: Semen Portland kualitas tinggi untuk konstruksi rumah..."
                            value={prodDesc}
                            onChange={(e) => setProdDesc(e.target.value)}
                            className="w-full p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control"
                          />
                        </div>
                      </>
                    )}

                    {formTab === 'price' && (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="font-bold text-[#252922] block mb-1">Harga Beli (Modal)</label>
                            <input
                              type="number"
                              placeholder="58000"
                              value={prodBuyPrice}
                              onChange={(e) => setProdBuyPrice(e.target.value)}
                              className="w-full p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control font-bold"
                            />
                          </div>
                          <div>
                            <label className="font-bold text-[#252922] block mb-1">Harga Jual Kasir</label>
                            <input
                              type="number"
                              placeholder="68000"
                              value={prodSellPrice}
                              onChange={(e) => setProdSellPrice(e.target.value)}
                              className="w-full p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control font-bold text-[#234536]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="font-bold text-[#252922] block mb-1">Stok Awal</label>
                            <input
                              type="number"
                              value={prodInitialStock}
                              onChange={(e) => setProdInitialStock(e.target.value)}
                              className="w-full p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control font-bold"
                            />
                          </div>
                          <div>
                            <label className="font-bold text-[#252922] block mb-1">Peringatan Stok Minimum</label>
                            <input
                              type="number"
                              value={prodMinStock}
                              onChange={(e) => setProdMinStock(e.target.value)}
                              className="w-full p-2 bg-[#F7F4ED] border border-[#DEDCCF] rounded-control font-bold"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {formTab === 'units' && (
                      <div className="space-y-3">
                        <div className="p-3 bg-[#F7F4ED] rounded-control border border-[#DEDCCF] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[#252922]">Satuan Dasar (Level 1)</span>
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-[#16845B] text-[10px] font-bold">
                              1 {prodBaseUnit} = 1 {prodBaseUnit}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#625D53]">
                            Modal: <b>{formatRupiah(parseFloat(prodBuyPrice) || 0)}</b> • Jual:{' '}
                            <b className="text-[#234536]">{formatRupiah(parseFloat(prodSellPrice) || 0)}</b>
                          </div>
                        </div>

                        {selectedProduct ? (
                          <div className="space-y-2">
                            <div className="font-bold text-[#252922]">Daftar Satuan Terdaftar</div>
                            {(selectedProduct.units || []).length > 0 ? (
                              <div className="divide-y divide-[#DEDCCF] border border-[#DEDCCF] rounded-control overflow-hidden bg-white">
                                {(selectedProduct.units || []).map((u) => (
                                  <div key={u.id} className="p-2.5 flex items-center justify-between gap-2 text-[11px]">
                                    <div>
                                      <span className="font-extrabold text-[#252922]">{u.unitName}</span>
                                      <span className="text-[#8C877D] ml-1.5">
                                        (= {u.conversionFactor} {selectedProduct.baseUnit})
                                      </span>
                                    </div>
                                    <div className="font-bold text-[#16845B] whitespace-nowrap">
                                      {formatRupiah(u.sellPrice)}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[11px] text-[#8C877D]">Belum ada satuan tambahan.</p>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-bold text-[#252922]">Satuan Tambahan (Opsional)</div>
                                <p className="text-[10px] text-[#8C877D]">
                                  Contoh: 1 Dus = 20 {prodBaseUnit}, atau 1 Sak = 50 {prodBaseUnit}.
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setExtraUnits((prev) => [
                                    ...prev,
                                    { unitName: '', conversionFactor: '', buyPrice: '', sellPrice: '' },
                                  ])
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-control bg-white border border-[#DEDCCF] hover:bg-[#F7F4ED] text-[11px] font-bold text-[#234536]"
                              >
                                <Plus className="w-3.5 h-3.5" /> Tambah Satuan
                              </button>
                            </div>

                            {extraUnits.length === 0 ? (
                              <div className="p-3 rounded-control border border-dashed border-[#DEDCCF] text-center text-[11px] text-[#8C877D]">
                                Produk akan disimpan dengan satuan dasar <b>{prodBaseUnit}</b>. Klik &ldquo;Tambah Satuan&rdquo; bila dijual dalam kemasan grosir/satuan lebih besar.
                              </div>
                            ) : (
                              extraUnits.map((eu, idx) => (
                                <div key={idx} className="p-3 bg-[#F7F4ED] rounded-control border border-[#DEDCCF] space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-extrabold text-[#234536]">Satuan Level {idx + 2}</span>
                                    <button
                                      type="button"
                                      onClick={() => setExtraUnits((prev) => prev.filter((_, i) => i !== idx))}
                                      className="text-rose-600 hover:text-rose-700 text-[11px] font-bold flex items-center gap-1"
                                    >
                                      <Trash2 className="w-3 h-3" /> Hapus
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2">
                                    <input
                                      type="text"
                                      placeholder="Nama (mis. Dus 20kg)"
                                      value={eu.unitName}
                                      onChange={(e) =>
                                        setExtraUnits((prev) =>
                                          prev.map((row, i) => (i === idx ? { ...row, unitName: e.target.value } : row)),
                                        )
                                      }
                                      className="w-full p-2 bg-white border border-[#DEDCCF] rounded-control text-xs font-semibold"
                                    />
                                    <input
                                      type="number"
                                      min="1"
                                      step="any"
                                      placeholder={`Isi (${prodBaseUnit})`}
                                      value={eu.conversionFactor}
                                      onChange={(e) =>
                                        setExtraUnits((prev) =>
                                          prev.map((row, i) => (i === idx ? { ...row, conversionFactor: e.target.value } : row)),
                                        )
                                      }
                                      className="w-full p-2 bg-white border border-[#DEDCCF] rounded-control text-xs font-semibold"
                                    />
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="Harga Beli (Rp)"
                                      value={eu.buyPrice}
                                      onChange={(e) =>
                                        setExtraUnits((prev) =>
                                          prev.map((row, i) => (i === idx ? { ...row, buyPrice: e.target.value } : row)),
                                        )
                                      }
                                      className="w-full p-2 bg-white border border-[#DEDCCF] rounded-control text-xs"
                                    />
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="Harga Jual (Rp)"
                                      value={eu.sellPrice}
                                      onChange={(e) =>
                                        setExtraUnits((prev) =>
                                          prev.map((row, i) => (i === idx ? { ...row, sellPrice: e.target.value } : row)),
                                        )
                                      }
                                      className="w-full p-2 bg-white border border-[#DEDCCF] rounded-control text-xs font-bold text-[#234536]"
                                    />
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-3 border-t border-[#DEDCCF] flex items-center justify-between">
                      {selectedProduct ? (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteConfirmProduct(selectedProduct);
                          }}
                          className="flex items-center gap-1.5 text-xs font-bold text-[#C62828] hover:bg-red-50 p-2 rounded-control transition"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Hapus Produk</span>
                        </button>
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsAddDrawerOpen(false)}
                          className="px-4 py-2 rounded-control border border-[#DEDCCF] font-bold text-[#252922] hover:bg-[#F7F4ED]"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={createProductMutation.isPending}
                          className="px-5 py-2 rounded-control bg-[#234536] hover:bg-[#1c372b] text-white font-extrabold flex items-center gap-2 shadow-xs transition"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {createProductMutation.isPending
                              ? 'Menyimpan...'
                              : isEditMode && selectedProduct
                              ? 'Perbarui Produk'
                              : 'Simpan Produk'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Modal: Konfirmasi Hapus Master Data Produk */}
          {deleteConfirmProduct && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#252922]/60 backdrop-blur-xs">
              <div className="bg-white rounded-card max-w-md w-full p-6 shadow-modal border border-[#DEDCCF] space-y-4 animate-in fade-in zoom-in-95">
                <div className="flex items-center gap-3 pb-3 border-b border-[#DEDCCF]">
                  <div className="w-10 h-10 rounded-full bg-red-100 text-[#C62828] flex items-center justify-center flex-shrink-0">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-[#252922]">Hapus Master Data Produk?</h3>
                    <p className="text-xs text-[#625D53]">Data produk akan dihapus dari katalog master data.</p>
                  </div>
                </div>

                <div className="text-xs text-[#252922] bg-[#F7F4ED] p-3 rounded-control border border-[#DEDCCF] space-y-1">
                  <div>Produk yang akan dihapus:</div>
                  <div className="font-extrabold text-sm text-[#234536]">{deleteConfirmProduct.name}</div>
                  <div className="text-[#625D53]">SKU: {deleteConfirmProduct.sku}</div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmProduct(null)}
                    className="px-4 py-2 rounded-control border border-[#DEDCCF] font-bold hover:bg-[#F7F4ED] text-xs text-[#252922]"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="px-5 py-2 rounded-control bg-[#C62828] hover:bg-[#b02222] text-white font-extrabold text-xs shadow-xs flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Ya, Hapus Produk</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ======================================================== */}
      {/* TAB 2: KATEGORI                                          */}
      {/* ======================================================== */}
      {activeTabKey === 'categories' && (
        <div className="bg-white rounded-card border border-[#DEDCCF] p-5 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DEDCCF]">
            <div>
              <h3 className="font-extrabold text-sm text-[#252922]">
                Daftar Kategori Material Bangunan
              </h3>
              <p className="text-xs text-[#625D53]">
                Kelompokkan produk material konstruksi untuk kemudahan kasir dan laporan omzet.
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => setIsCategoryModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#234536] hover:bg-[#1c372b] text-white rounded-control text-xs font-extrabold transition shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kategori</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {categories.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-card bg-[#F7F4ED]/60 border border-[#DEDCCF] flex items-center justify-between hover:bg-[#F7F4ED] transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#DEDCCF] flex items-center justify-center text-lg shadow-2xs">
                    {c.icon || '🧱'}
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[#252922]">{c.name}</div>
                    <div className="text-[10px] text-[#8C877D]">
                      {products.filter((p) => p.categoryId === c.id).length} Produk Material
                    </div>
                  </div>
                </div>
                {isAdmin && (
                  <button className="p-1 text-[#625D53] hover:text-[#234536] rounded">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: MEREK                                             */}
      {/* ======================================================== */}
      {activeTabKey === 'brands' && (
        <div className="bg-white rounded-card border border-[#DEDCCF] p-5 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DEDCCF]">
            <div>
              <h3 className="font-extrabold text-sm text-[#252922]">
                Daftar Merek & Pabrikan Terdaftar
              </h3>
              <p className="text-xs text-[#625D53]">
                Kelola merek prinsipal semen, bata ringan, besi, pipa, dan cat.
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => openBrandModal(null)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#234536] hover:bg-[#1c372b] text-white rounded-control text-xs font-extrabold transition shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Merek</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4ED] border-b border-[#DEDCCF] text-[#8C877D] font-bold">
                <tr>
                  <th className="py-2.5 px-3">NAMA MEREK</th>
                  <th className="py-2.5 px-3">KATEGORI UTAMA</th>
                  <th className="py-2.5 px-3">PRODUSEN / PRINSIPAL</th>
                  <th className="py-2.5 px-3 text-center">JUMLAH PRODUK</th>
                  <th className="py-2.5 px-3 text-center">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEDCCF]/70">
                {brands.length === 0 && (
                  <tr><td colSpan={5} className="py-10 text-center text-[#8C877D]">Belum ada merek. Klik "Tambah Merek".</td></tr>
                )}
                {brands.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F7F4ED]/50 transition">
                    <td className="py-3 px-3 font-extrabold text-[#252922]">{b.name}</td>
                    <td className="py-3 px-3 text-[#625D53]">{b.mainCategory || '-'}</td>
                    <td className="py-3 px-3 text-[#252922]">{b.origin || '-'}</td>
                    <td className="py-3 px-3 text-center font-bold text-[#234536]">{b.productCount} Item</td>
                    <td className="py-3 px-3 text-center">
                      {isAdmin ? (
                        <>
                          <button onClick={() => openBrandModal(b)} title="Ubah" className="p-1 hover:bg-slate-200 rounded text-[#234536]">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => window.confirm(`Hapus merek "${b.name}"?`) && deleteBrandMutation.mutate(b.id)}
                            title="Hapus"
                            className="p-1 hover:bg-red-50 rounded text-[#C62828]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] font-semibold text-[#8C877D]">Lihat</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: SATUAN & KONVERSI                                 */}
      {/* ======================================================== */}
      {activeTabKey === 'units' && (
        <div className="bg-white rounded-card border border-[#DEDCCF] p-5 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DEDCCF]">
            <div>
              <h3 className="font-extrabold text-sm text-[#252922]">
                Satuan & Rumus Konversi Multi-Tingkat
              </h3>
              <p className="text-xs text-[#625D53]">
                Aturan pemotongan otomatis stok dasar saat kasir menjual satuan tingkat atas (Sak, Batang, Palet).
              </p>
            </div>
            <span className="text-[11px] text-[#8C877D] max-w-[260px]">Satuan dan faktor konversi diatur di form produk (Tambah/Ubah Produk).</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4ED] border-b border-[#DEDCCF] text-[#8C877D] font-bold">
                <tr>
                  <th className="py-2.5 px-3">SATUAN JUAL (UPPER)</th>
                  <th className="py-2.5 px-3">SATUAN DASAR (BASE)</th>
                  <th className="py-2.5 px-3 text-center">FAKTOR PENGALI</th>
                  <th className="py-2.5 px-3">PRODUK</th>
                  <th className="py-2.5 px-3">KATEGORI MATERIAL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEDCCF]/70">
                {unitConversions.length === 0 && (
                  <tr><td colSpan={5} className="py-10 text-center text-[#8C877D]">Belum ada produk dengan satuan bertingkat.</td></tr>
                )}
                {unitConversions.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F7F4ED]/50 transition">
                    <td className="py-3 px-3 font-bold text-[#234536]">{u.upperUnit}</td>
                    <td className="py-3 px-3 font-medium text-[#252922]">{u.baseUnit}</td>
                    <td className="py-3 px-3 text-center font-black text-sm text-[#16845B]">
                      {u.factor}x
                    </td>
                    <td className="py-3 px-3 text-[#252922]">{u.product}</td>
                    <td className="py-3 px-3 text-[#625D53]">{u.category}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: HARGA GROSIR                                      */}
      {/* ======================================================== */}
      {activeTabKey === 'wholesale' && <WholesaleTab products={products} onToast={showToast} />}

      {/* ======================================================== */}
      {/* TAB 6: PELANGGAN                                         */}
      {/* ======================================================== */}
      {activeTabKey === 'customers' && (
        <div className="bg-white rounded-card border border-[#DEDCCF] p-5 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DEDCCF]">
            <div>
              <h3 className="font-extrabold text-sm text-[#252922]">
                Daftar Mandor & Pelanggan Terdaftar
              </h3>
              <p className="text-xs text-[#625D53]">
                Kelola kontak mandor proyek, alamat pengiriman, dan pagu kredit kasbon.
              </p>
            </div>
            {canManageCustomers && (
              <button
                onClick={() => setIsCustomerModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#234536] hover:bg-[#1c372b] text-white rounded-control text-xs font-extrabold transition shadow-xs cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Tambah Mandor Baru</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4ED] border-b border-[#DEDCCF] text-[#8C877D] font-bold">
                <tr>
                  <th className="py-2.5 px-3">NAMA MANDOR / PELANGGAN</th>
                  <th className="py-2.5 px-3">TIPE</th>
                  <th className="py-2.5 px-3">NO. HP</th>
                  <th className="py-2.5 px-3">ALAMAT PROYEK</th>
                  <th className="py-2.5 px-3 text-right">PLAFON KREDIT KASBON</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEDCCF]/70">
                {customerList.length === 0 && (
                  <tr><td colSpan={5}><EmptyState title="Belum ada mandor / pelanggan" desc="Tambahkan mandor langganan lewat tombol di atas untuk mulai mencatat kasbon." /></td></tr>
                )}
                {customerList.map((c, idx) => (
                  <tr key={idx} className="hover:bg-[#F7F4ED]/50 transition">
                    <td className="py-3 px-3 font-bold text-[#252922]">{c.name}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-white border border-[#DEDCCF] font-bold text-[10px]">
                        {c.type}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[#625D53]">{c.phone}</td>
                    <td className="py-3 px-3 text-[#625D53]">{c.address}</td>
                    <td className="py-3 px-3 text-right font-black text-[#234536]">{c.limit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 7: SUPPLIER                                          */}
      {/* ======================================================== */}
      {activeTabKey === 'suppliers' && (
        <div className="bg-white rounded-card border border-[#DEDCCF] p-5 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DEDCCF]">
            <div>
              <h3 className="font-extrabold text-sm text-[#252922]">
                Daftar Supplier & Distributor Bahan Bangunan
              </h3>
              <p className="text-xs text-[#625D53]">
                Mitra penyedia pasokan semen, bata hebel, besi, pipa, dan cat.
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => setIsSupplierModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#234536] hover:bg-[#1c372b] text-white rounded-control text-xs font-extrabold transition shadow-xs cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Tambah Supplier</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4ED] border-b border-[#DEDCCF] text-[#8C877D] font-bold">
                <tr>
                  <th className="py-2.5 px-3">KODE</th>
                  <th className="py-2.5 px-3">NAMA SUPPLIER</th>
                  <th className="py-2.5 px-3">KATEGORI PRODUK</th>
                  <th className="py-2.5 px-3">TELEPON / SALES</th>
                  <th className="py-2.5 px-3">KOTA / ALAMAT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEDCCF]/70">
                {supplierList.length === 0 && (
                  <tr><td colSpan={5}><EmptyState title="Belum ada supplier" desc="Tambahkan supplier di menu Supplier untuk mencatat barang masuk." /></td></tr>
                )}
                {supplierList.map((s, idx) => (
                  <tr key={idx} className="hover:bg-[#F7F4ED]/50 transition">
                    <td className="py-3 px-3 font-mono font-bold text-[#234536]">{s.code}</td>
                    <td className="py-3 px-3 font-bold text-[#252922]">{s.name}</td>
                    <td className="py-3 px-3 text-[#625D53]">{s.category}</td>
                    <td className="py-3 px-3 font-mono text-[#625D53]">{s.phone}</td>
                    <td className="py-3 px-3 text-[#625D53]">{s.address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* 1. Modal Tambah Kategori */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-card max-w-sm w-full p-5 shadow-modal border border-[#DEDCCF] space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#DEDCCF]">
              <h3 className="font-extrabold text-sm text-[#252922]">Tambah Kategori Material</h3>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-[#8C877D] hover:text-[#252922]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCatName) return;
                createCategoryMutation.mutate({ name: newCatName, icon: newCatIcon || '🧱' });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="font-bold text-[#252922] block mb-1">Nama Kategori *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Semen & Mortar"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                />
              </div>
              <div>
                <label className="font-bold text-[#252922] block mb-1">Ikon Emoji</label>
                <input
                  type="text"
                  placeholder="🧱"
                  value={newCatIcon}
                  onChange={(e) => setNewCatIcon(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-3 py-1.5 rounded-control border border-[#DEDCCF] font-bold hover:bg-[#F7F4ED]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createCategoryMutation.isPending}
                  className="px-4 py-1.5 rounded-control bg-[#234536] hover:bg-[#1c372b] text-white font-extrabold shadow-xs"
                >
                  {createCategoryMutation.isPending ? 'Menyimpan...' : 'Simpan Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal Tambah Merek */}
      {isBrandModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-card max-w-sm w-full p-5 shadow-modal border border-[#DEDCCF] space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#DEDCCF]">
              <h3 className="font-extrabold text-sm text-[#252922]">{editingBrand ? 'Ubah Merek' : 'Tambah Merek Pabrikan'}</h3>
              <button onClick={() => { setIsBrandModalOpen(false); setEditingBrand(null); }} className="text-[#8C877D] hover:text-[#252922]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newBrandName.trim()) return;
                saveBrandMutation.mutate({ id: editingBrand?.id, name: newBrandName, origin: newBrandOrigin });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="font-bold text-[#252922] block mb-1">Nama Merek *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Holcim / Dynamix"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                />
              </div>
              <div>
                <label className="font-bold text-[#252922] block mb-1">Produsen / Prinsipal</label>
                <input
                  type="text"
                  placeholder="Contoh: PT Solusi Bangun Indonesia"
                  value={newBrandOrigin}
                  onChange={(e) => setNewBrandOrigin(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setIsBrandModalOpen(false); setEditingBrand(null); }}
                  className="px-3 py-1.5 rounded-control border border-[#DEDCCF] font-bold hover:bg-[#F7F4ED]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-control bg-[#234536] hover:bg-[#1c372b] text-white font-extrabold shadow-xs"
                >
                  Simpan Merek
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Modal Tambah Rumus Konversi */}
      {/* 5. Modal Tambah Mandor / Pelanggan */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-card max-w-sm w-full p-5 shadow-modal border border-[#DEDCCF] space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#DEDCCF]">
              <h3 className="font-extrabold text-sm text-[#252922]">Tambah Mandor / Pelanggan</h3>
              <button onClick={() => setIsCustomerModalOpen(false)} className="text-[#8C877D] hover:text-[#252922]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCustName) return;
                createCustomerMutation.mutate({
                  name: newCustName,
                  phone: newCustPhone,
                  address: newCustAddress,
                  creditLimit: parseFloat(newCustLimit) || 0,
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="font-bold text-[#252922] block mb-1">Nama Mandor / Pelanggan *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pak Joko (Ruko Sentosa)"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[#252922] block mb-1">No. WhatsApp</label>
                  <input
                    type="text"
                    placeholder="0812-xxxx"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#252922] block mb-1">Plafon Kasbon (Rp)</label>
                  <input
                    type="number"
                    placeholder="25000000"
                    value={newCustLimit}
                    onChange={(e) => setNewCustLimit(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-[#252922] block mb-1">Alamat Proyek</label>
                <input
                  type="text"
                  placeholder="Contoh: Jl. Ahmad Yani No. 45"
                  value={newCustAddress}
                  onChange={(e) => setNewCustAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
                  className="px-3 py-1.5 rounded-control border border-[#DEDCCF] font-bold hover:bg-[#F7F4ED]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createCustomerMutation.isPending}
                  className="px-4 py-1.5 rounded-control bg-[#234536] hover:bg-[#1c372b] text-white font-extrabold shadow-xs"
                >
                  {createCustomerMutation.isPending ? 'Menyimpan...' : 'Simpan Mandor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal Tambah Supplier */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-card max-w-sm w-full p-5 shadow-modal border border-[#DEDCCF] space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#DEDCCF]">
              <h3 className="font-extrabold text-sm text-[#252922]">Tambah Mitra Supplier</h3>
              <button onClick={() => setIsSupplierModalOpen(false)} className="text-[#8C877D] hover:text-[#252922]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSupName) return;
                createSupplierMutation.mutate({
                  name: newSupName,
                  category: newSupCategory,
                  contactPerson: newSupPic || 'Sales Representative',
                  phone: newSupPhone,
                  address: newSupAddress,
                  paymentTerms: 'Tempo 30 Hari',
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="font-bold text-[#252922] block mb-1">Nama Supplier *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: PT Semen Indonesia"
                  value={newSupName}
                  onChange={(e) => setNewSupName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[#252922] block mb-1">Kategori Produk</label>
                  <input
                    type="text"
                    placeholder="Semen & Mortar"
                    value={newSupCategory}
                    onChange={(e) => setNewSupCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#252922] block mb-1">Nama Sales / PIC</label>
                  <input
                    type="text"
                    placeholder="Budi"
                    value={newSupPic}
                    onChange={(e) => setNewSupPic(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[#252922] block mb-1">No. Telepon</label>
                  <input
                    type="text"
                    placeholder="031-xxxx"
                    value={newSupPhone}
                    onChange={(e) => setNewSupPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#252922] block mb-1">Kota / Alamat</label>
                  <input
                    type="text"
                    placeholder="Gresik, Jatim"
                    value={newSupAddress}
                    onChange={(e) => setNewSupAddress(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DEDCCF] rounded-control"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="px-3 py-1.5 rounded-control border border-[#DEDCCF] font-bold hover:bg-[#F7F4ED]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createSupplierMutation.isPending}
                  className="px-4 py-1.5 rounded-control bg-[#234536] hover:bg-[#1c372b] text-white font-extrabold shadow-xs"
                >
                  {createSupplierMutation.isPending ? 'Menyimpan...' : 'Simpan Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global Toast Feedback & Import Input */}
      <Toast toast={toast} onClose={clearToast} />
      <input ref={importFileRef} type="file" accept=".csv" onChange={handleImportCsv} className="hidden" />
    </div>
  );
}
