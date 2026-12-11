import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import productsData from '../kottravai_product_data/products.json';
import categoriesData from '../kottravai_product_data/categories.json';
import kottravaiLogo from './assets/kottravai-logo.png';
import { StorefrontCategory, StorefrontProduct } from './types';
import {
  checkErpBridgeHealth,
  fetchRecentSyncedOrders,
  triggerOrderToErp,
} from './services/erpBridge';

const ALL_PRODUCTS = (productsData as { products: StorefrontProduct[] }).products;
const ALL_CATEGORIES = (categoriesData as { categories: StorefrontCategory[] }).categories;
const ERP_BASE_URL = (import.meta.env.VITE_ERP_APP_URL || 'http://localhost:5173').replace(/\/$/, '');
const PAGE_SIZE = 24;

function formatINR(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

const NAV_CATEGORY_NAMES = [
  'All Products',
  'Coconut Shell Products',
  'Handmade Jewellery',
  'Banana Fiber Products',
  'Hampers',
  'Handicrafts',
];

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState('All Products');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [erpOnline, setErpOnline] = useState<boolean | null>(null);
  const [syncedOrgName, setSyncedOrgName] = useState('Kaveri Eco Crafts Cluster');
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);

  const [modalMode, setModalMode] = useState<'individual' | 'bulk' | null>(null);
  const [activeProduct, setActiveProduct] = useState<StorefrontProduct>(ALL_PRODUCTS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [bannerAlert, setBannerAlert] = useState<{
    type: 'success' | 'error';
    message: string;
    erpUrl?: string;
    orderNumber?: string;
  } | null>(null);

  // Customer Order Form State
  const [custQty, setCustQty] = useState(2);
  const [custName, setCustName] = useState('Divya Natarajan');
  const [custPhone, setCustPhone] = useState('+919840778899');
  const [custEmail, setCustEmail] = useState('divya.n@example.in');
  const [custAddress, setCustAddress] = useState('18 Besant Nagar 4th Avenue');
  const [custCity, setCustCity] = useState('Chennai');
  const [custPayNow, setCustPayNow] = useState(true);

  // B2B Bulk Order Form State
  const [b2bCompany, setB2bCompany] = useState('Tierra Eco Corporate Gifting Pvt Ltd');
  const [b2bType, setB2bType] = useState<
    'corporate' | 'retail' | 'wholesaler' | 'ecommerce' | 'government' | 'exporter'
  >('corporate');
  const [b2bContact, setB2bContact] = useState('Vikramaditya Menon');
  const [b2bPhone, setB2bPhone] = useState('+919845112200');
  const [b2bEmail, setB2bEmail] = useState('sourcing@tierraeco.in');
  const [b2bGst, setB2bGst] = useState('29AABCT8842K1Z9');
  const [b2bQty, setB2bQty] = useState(500);
  const [b2bUnitPrice, setB2bUnitPrice] = useState(150);
  const [b2bLocation, setB2bLocation] = useState('Whitefield Logistics Park, Bengaluru');
  const [b2bDeadline, setB2bDeadline] = useState(() => {
    const d = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [b2bPackaging, setB2bPackaging] = useState(
    'Co-branded kraft gift boxes, 50 units per export master carton'
  );
  const [b2bQuality, setB2bQuality] = useState('Minimum 96% batch inspection acceptance');
  const [b2bConfirmDirect, setB2bConfirmDirect] = useState(true);
  const [b2bCreateQuotation, setB2bCreateQuotation] = useState(true);
  const [b2bAdvancePaid, setB2bAdvancePaid] = useState(true);

  const loadErpSync = async () => {
    setLoadingRecent(true);
    try {
      await checkErpBridgeHealth();
      setErpOnline(true);
      const data = await fetchRecentSyncedOrders();
      setSyncedOrgName(data.organizationName);
      setRecentOrders(data.orders || []);
    } catch {
      setErpOnline(false);
    } finally {
      setLoadingRecent(false);
    }
  };

  useEffect(() => {
    loadErpSync();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_PRODUCTS.filter((p) => {
      const catMatch =
        selectedCategory === 'All Products' ||
        p.category === selectedCategory ||
        p.subcategory === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.product_name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.product_id.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, search]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const pagedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openOrderModal = (product: StorefrontProduct, mode: 'individual' | 'bulk') => {
    setActiveProduct(product);
    setModalMode(mode);
    if (mode === 'bulk') {
      // Suggest a realistic B2B wholesale unit price (~85% of retail)
      setB2bUnitPrice(Math.max(50, Math.round(product.selling_price * 0.85)));
      setB2bQty(500);
    } else {
      setCustQty(2);
    }
  };

  const triggerSampleOrder = async (mode: 'individual' | 'bulk') => {
    setSubmitting(true);
    setBannerAlert(null);
    try {
      // Pick representative Kottravai products: Coconut Shell for B2B or Banana Fiber / Jewellery for retail
      const sampleProduct =
        mode === 'bulk'
          ? ALL_PRODUCTS.find((p) => p.category === 'Coconut Shell Products') || ALL_PRODUCTS[0]
          : ALL_PRODUCTS.find((p) => p.category === 'Banana Fiber Products') || ALL_PRODUCTS[0];

      const stamp = Date.now().toString().slice(-5);
      const unitPrice =
        mode === 'bulk'
          ? Math.max(60, Math.round(sampleProduct.selling_price * 0.85))
          : sampleProduct.selling_price;
      const quantity = mode === 'bulk' ? 500 : 3;
      const total = unitPrice * quantity;

      const res = await triggerOrderToErp({
        externalOrderRef: `${mode === 'bulk' ? 'B2B' : 'WEB'}-${stamp}`,
        orderType: mode,
        confirmImmediately: true,
        createQuotation: mode === 'bulk',
        paidAmount: mode === 'bulk' ? Math.round(total * 0.3) : total,
        paymentMethod: mode === 'bulk' ? 'bank_transfer' : 'upi',
        customer:
          mode === 'bulk'
            ? {
                name: 'SouthIndia Sustainable Hospitality Group',
                type: 'corporate',
                contactPerson: 'Arjun Rajagopal',
                email: 'procurement@sishospitality.in',
                phone: '+919840991122',
                address: '75 Anna Salai, Guindy',
                city: 'Chennai',
                state: 'Tamil Nadu',
                gstNumber: '33AAACS9182R1Z3',
              }
            : {
                name: 'Priya Venkataraman',
                type: 'individual',
                email: 'priya.v@example.in',
                phone: '+919884223344',
                address: '24 Race Course Road',
                city: 'Coimbatore',
                state: 'Tamil Nadu',
              },
        product: {
          sku: sampleProduct.product_id,
          name: sampleProduct.product_name,
          category: sampleProduct.category || 'Handicrafts',
          subcategory: sampleProduct.subcategory || '',
          unitPrice,
          imageUrl: sampleProduct.product_images?.[0] || '',
          description: sampleProduct.short_description || '',
        },
        quantity,
        unitPrice,
        deliveryLocation:
          mode === 'bulk' ? 'Guindy Central Warehouse, Chennai' : '24 Race Course Road, Coimbatore',
        packagingRequirements:
          mode === 'bulk'
            ? 'Bulk export cartons with Kottravai eco labels'
            : 'Gift-ready eco kraft wrap',
        qualityRequirements: mode === 'bulk' ? '96% minimum QC pass rate' : 'Retail QC check',
        specialInstructions: `Triggered live via 1-Click ${mode.toUpperCase()} demo from Kottravai storefront mock`,
      });

      setBannerAlert({
        type: 'success',
        orderNumber: res.order.orderNumber,
        erpUrl: `${ERP_BASE_URL}${res.erpUrl}`,
        message: `${
          mode === 'bulk' ? 'B2B Bulk Order' : 'Customer Order'
        } synced to Kottrav.ai ERP as ${res.order.orderNumber} (${res.order.status.replace(/_/g, ' ')})!`,
      });
      await loadErpSync();
    } catch (err: any) {
      setBannerAlert({
        type: 'error',
        message: err.message || 'Failed to sync order to ERP backend',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalMode) return;
    setSubmitting(true);
    setBannerAlert(null);

    try {
      const stamp = Date.now().toString().slice(-5);
      const isBulk = modalMode === 'bulk';
      const unitPrice = isBulk ? b2bUnitPrice : activeProduct.selling_price;
      const quantity = isBulk ? b2bQty : custQty;
      const total = unitPrice * quantity;

      const res = await triggerOrderToErp({
        externalOrderRef: `${isBulk ? 'B2B' : 'WEB'}-${stamp}`,
        orderType: modalMode,
        confirmImmediately: isBulk ? b2bConfirmDirect : true,
        createQuotation: isBulk && b2bCreateQuotation,
        paidAmount: isBulk ? (b2bAdvancePaid ? Math.round(total * 0.3) : 0) : custPayNow ? total : 0,
        paymentMethod: isBulk ? 'bank_transfer' : 'upi',
        customer: isBulk
          ? {
              name: b2bCompany,
              type: b2bType,
              contactPerson: b2bContact,
              email: b2bEmail,
              phone: b2bPhone,
              address: b2bLocation,
              city: b2bLocation.split(',').slice(-1)[0]?.trim() || 'Chennai',
              state: 'Tamil Nadu',
              gstNumber: b2bGst,
            }
          : {
              name: custName,
              type: 'individual',
              email: custEmail,
              phone: custPhone,
              address: custAddress,
              city: custCity,
              state: 'Tamil Nadu',
            },
        product: {
          sku: activeProduct.product_id,
          name: activeProduct.product_name,
          category: activeProduct.category || 'Handicrafts',
          subcategory: activeProduct.subcategory || '',
          unitPrice,
          imageUrl: activeProduct.product_images?.[0] || '',
          description: activeProduct.short_description || '',
        },
        quantity,
        unitPrice,
        deliveryDeadline: isBulk ? new Date(b2bDeadline).toISOString() : undefined,
        deliveryLocation: isBulk ? b2bLocation : `${custAddress}, ${custCity}`,
        packagingRequirements: isBulk ? b2bPackaging : 'Eco-friendly kraft box',
        qualityRequirements: isBulk ? b2bQuality : 'Standard retail inspection',
        advancePaymentRequired: isBulk ? Math.round(total * 0.3) : 0,
        specialInstructions: `Placed on Kottravai Storefront (${activeProduct.product_id})`,
      });

      setModalMode(null);
      setBannerAlert({
        type: 'success',
        orderNumber: res.order.orderNumber,
        erpUrl: `${ERP_BASE_URL}${res.erpUrl}`,
        message: `${
          isBulk ? 'B2B Bulk Order' : 'Customer Order'
        } created in Kottrav.ai ERP as ${res.order.orderNumber} (${formatINR(
          res.order.totalAmount
        )})!`,
      });
      await loadErpSync();
    } catch (err: any) {
      setBannerAlert({
        type: 'error',
        message: err.message || 'Unable to send order to ERP',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2A1F29]">
      {/* Top Utility Bar */}
      <header className="sticky top-0 z-30 border-b border-[#EAE1E8] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <img src={kottravaiLogo} alt="Kottravai" className="h-7 w-auto object-contain" />
            <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-[#6B5D69]">
              <button
                type="button"
                onClick={() => setSelectedCategory('All Products')}
                className="hover:text-[#8E2485]"
              >
                Catalog ({ALL_PRODUCTS.length})
              </button>
              <button
                type="button"
                onClick={() => openOrderModal(ALL_PRODUCTS[0], 'bulk')}
                className="hover:text-[#8E2485]"
              >
                B2B Bulk Portal
              </button>
              <a
                href="#erp-sync-log"
                className="hover:text-[#8E2485]"
              >
                ERP Sync Log ({recentOrders.length})
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                erpOnline
                  ? 'border-[#BCE3CB] bg-[#E8F6EE] text-[#1F7A47]'
                  : 'border-[#F1C4C4] bg-[#FDECEC] text-[#B83E3E]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  erpOnline ? 'bg-[#249A57] animate-pulse' : 'bg-[#C94D4D]'
                }`}
              />
              {erpOnline === null
                ? 'Checking ERP...'
                : erpOnline
                  ? `ERP Connected • ${syncedOrgName}`
                  : 'ERP Offline (Start port 5000)'}
            </span>

            <a
              href={`${ERP_BASE_URL}/orders`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#E5CFE3] bg-[#F7EDF6] px-3 py-1.5 text-xs font-semibold text-[#8E2485] hover:bg-[#EFDCEE]"
            >
              Open Kottrav.ai ERP
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Plum Category Bar matching Kottravai.in */}
        <div className="bg-[#8E2485] text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-x-auto px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              {NAV_CATEGORY_NAMES.map((cat) => {
                const count =
                  cat === 'All Products'
                    ? ALL_PRODUCTS.length
                    : ALL_CATEGORIES.find((c) => c.name === cat)?.displayed_product_count ||
                      ALL_PRODUCTS.filter((p) => p.category === cat).length;
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setPage(1);
                    }}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      active ? 'bg-white text-[#8E2485] font-semibold' : 'text-white/90 hover:bg-white/15'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative hidden sm:block w-60 shrink-0">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-white/70" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search 235 products..."
                className="h-7 w-full rounded-full border border-white/25 bg-white/15 pl-8 pr-3 text-xs text-white placeholder:text-white/75 focus:outline-none focus:bg-white/25"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        {/* Live Sync Result Banner */}
        {bannerAlert && (
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs shadow-sm ${
              bannerAlert.type === 'success'
                ? 'border-[#BCE3CB] bg-[#E8F6EE] text-[#175B35]'
                : 'border-[#F1C4C4] bg-[#FDECEC] text-[#9E3131]'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{bannerAlert.message}</span>
            </div>
            {bannerAlert.erpUrl && (
              <a
                href={bannerAlert.erpUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-[#8E2485] px-3 py-1.5 font-semibold text-white hover:bg-[#731B6B]"
              >
                Inspect {bannerAlert.orderNumber} in ERP
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Storefront Hero + Instant Trigger Controls */}
        <section className="grid grid-cols-1 gap-5 rounded-2xl border border-[#E6DCE4] bg-white p-6 shadow-sm lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7EDF6] px-3 py-1 text-[11px] font-semibold text-[#8E2485]">
              <Sparkles className="h-3.5 w-3.5" />
              Kottravai Website Storefront Mock • Real-Time ERP Trigger Bridge
            </span>
            <h1 className="font-serif-brand text-3xl font-bold leading-tight text-[#2A1F29]">
              Order Handmade. Order Sustainable.
              <span className="block text-[#8E2485]">Synced Directly into Kottrav.ai ERP.</span>
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-[#6B5D69]">
              Browse all {ALL_PRODUCTS.length} live Kottravai handicraft products across Coconut Shell,
              Banana Fiber, Handmade Jewellery, and Eco Hampers. Placing either a Retail Customer order or an
              Enterprise B2B bulk order immediately creates the customer, product SKU, material reservation,
              notification, and order inside Kottrav.ai ERP.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => triggerSampleOrder('individual')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#8E2485] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#731B6B] disabled:opacity-50"
              >
                <Zap className="h-3.5 w-3.5" />
                1-Click Trigger Customer Order
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => triggerSampleOrder('bulk')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#8E2485] bg-[#F7EDF6] px-4 py-2.5 text-xs font-semibold text-[#8E2485] hover:bg-[#EFDCEE] disabled:opacity-50"
              >
                <Building2 className="h-3.5 w-3.5" />
                1-Click Trigger B2B Bulk Order (500 Units)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <div className="rounded-xl border border-[#EDE5EC] bg-[#FAF7F2] p-4">
              <ShoppingBag className="h-5 w-5 text-[#8E2485]" />
              <p className="mt-2 text-lg font-bold text-[#2A1F29]">{ALL_PRODUCTS.length}</p>
              <p className="text-[11px] text-[#6B5D69]">Live Kottravai Catalog Products</p>
            </div>
            <div className="rounded-xl border border-[#EDE5EC] bg-[#FAF7F2] p-4">
              <Package className="h-5 w-5 text-[#8E2485]" />
              <p className="mt-2 text-lg font-bold text-[#2A1F29]">{ALL_CATEGORIES.length}</p>
              <p className="text-[11px] text-[#6B5D69]">Artisan Craft Categories</p>
            </div>
            <div className="rounded-xl border border-[#EDE5EC] bg-[#FAF7F2] p-4">
              <Truck className="h-5 w-5 text-[#249A57]" />
              <p className="mt-2 text-lg font-bold text-[#2A1F29]">{recentOrders.length}</p>
              <p className="text-[11px] text-[#6B5D69]">Orders Triggered → ERP</p>
            </div>
            <div className="rounded-xl border border-[#EDE5EC] bg-[#FAF7F2] p-4">
              <CheckCircle2 className="h-5 w-5 text-[#249A57]" />
              <p className="mt-2 text-sm font-bold text-[#2A1F29]">Auto-Sync Active</p>
              <p className="text-[11px] text-[#6B5D69]">Customer + B2B RFQ Webhook</p>
            </div>
          </div>
        </section>

        {/* Product Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#2A1F29]">
                {selectedCategory} ({filteredProducts.length})
              </h2>
              <p className="text-xs text-[#6B5D69]">
                Pick any product below to place a Customer Order or trigger a B2B Enterprise Bulk Order.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-[#DED3DC] bg-white px-2.5 py-1 disabled:opacity-40"
              >
                Prev
              </button>
              <span className="text-[#6B5D69]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-[#DED3DC] bg-white px-2.5 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pagedProducts.map((product) => (
              <div
                key={product.product_id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#E6DCE4] bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="relative h-44 bg-[#F5EFE9]">
                  {product.product_images?.[0] ? (
                    <img
                      src={product.product_images[0]}
                      alt={product.product_name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[#746773]">
                      No image
                    </div>
                  )}
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#8E2485]">
                    {product.product_id}
                  </span>
                  {product.discount_percentage ? (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-[#249A57] px-2 py-0.5 text-[10px] font-semibold text-white">
                      {product.discount_percentage}% OFF
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-[#8E2485]">
                      {product.subcategory || product.category}
                    </p>
                    <h3 className="mt-0.5 line-clamp-2 text-xs font-semibold text-[#2A1F29]">
                      {product.product_name}
                    </h3>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-sm font-bold text-[#2A1F29]">
                        {formatINR(product.selling_price)}
                      </span>
                      {product.original_price && (
                        <span className="text-[11px] text-[#8E7F8C] line-through">
                          {formatINR(product.original_price)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => openOrderModal(product, 'individual')}
                      className="rounded-md bg-[#8E2485] px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-[#731B6B]"
                    >
                      Order Now
                    </button>
                    <button
                      type="button"
                      onClick={() => openOrderModal(product, 'bulk')}
                      className="rounded-md border border-[#E5CFE3] bg-[#F7EDF6] px-2 py-1.5 text-[11px] font-semibold text-[#8E2485] hover:bg-[#EFDCEE]"
                    >
                      B2B Bulk
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Live ERP Sync Log */}
        <section
          id="erp-sync-log"
          className="rounded-2xl border border-[#E6DCE4] bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EAE1E8]">
            <div>
              <h2 className="text-sm font-bold text-[#2A1F29]">
                Live Orders Synced to Kottrav.ai ERP
              </h2>
              <p className="text-xs text-[#6B5D69]">
                Every customer or B2B order placed here appears in ERP Orders, Notifications, and Production Planning.
              </p>
            </div>
            <button
              type="button"
              onClick={loadErpSync}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#DED3DC] px-3 py-1.5 text-xs font-medium text-[#2A1F29] hover:bg-[#FAF7F2]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingRecent ? 'animate-spin' : ''}`} />
              Refresh ERP Status
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#746773]">
              No storefront orders synced yet. Click a 1-Click Trigger button or any product&apos;s &quot;Order Now&quot; / &quot;B2B Bulk&quot; button above.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EAE1E8] text-[11px] text-[#6B5D69]">
                  <tr>
                    <th className="py-2 pr-3">ERP Order ID</th>
                    <th className="py-2 pr-3">Web Ref</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Customer / Buyer</th>
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 pr-3">Qty</th>
                    <th className="py-2 pr-3">Total</th>
                    <th className="py-2 pr-3">ERP Status</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAEF]">
                  {recentOrders.map((ord) => (
                    <tr key={ord._id}>
                      <td className="py-2.5 pr-3 font-semibold text-[#8E2485]">
                        {ord.orderNumber}
                      </td>
                      <td className="py-2.5 pr-3 text-[#6B5D69]">{ord.externalOrderRef}</td>
                      <td className="py-2.5 pr-3 uppercase text-[10px] font-semibold">
                        {ord.orderType === 'bulk' ? 'B2B Bulk' : 'Customer'}
                      </td>
                      <td className="py-2.5 pr-3 font-medium">{ord.customerId?.name || '-'}</td>
                      <td className="py-2.5 pr-3">{ord.productId?.name || '-'}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{ord.quantity}</td>
                      <td className="py-2.5 pr-3 font-semibold tabular-nums">
                        {formatINR(ord.totalAmount)}
                      </td>
                      <td className="py-2.5 pr-3 capitalize">{ord.status.replace(/_/g, ' ')}</td>
                      <td className="py-2.5">
                        <a
                          href={`${ERP_BASE_URL}/orders/${ord._id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#8E2485] hover:underline"
                        >
                          View in ERP <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* Order Trigger Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E6DCE4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EAE1E8] bg-[#8E2485] px-5 py-3.5 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/80">
                  {modalMode === 'bulk' ? 'B2B Enterprise Bulk Order' : 'Direct Customer Order'}
                </p>
                <h3 className="text-sm font-bold">{activeProduct.product_name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded p-1 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="space-y-3 p-5 text-xs">
              {modalMode === 'individual' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Quantity</label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={custQty}
                        onChange={(e) => setCustQty(Number(e.target.value) || 1)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Order Total</label>
                      <div className="rounded-md border border-[#EDE5EC] bg-[#FAF7F2] px-2.5 py-1.5 font-bold text-[#8E2485]">
                        {formatINR(activeProduct.selling_price * custQty)}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Customer Name</label>
                      <input
                        required
                        value={custName}
                        onChange={(e) => setCustName(e.target.value)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Phone</label>
                      <input
                        required
                        value={custPhone}
                        onChange={(e) => setCustPhone(e.target.value)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Email</label>
                      <input
                        value={custEmail}
                        onChange={(e) => setCustEmail(e.target.value)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">City</label>
                      <input
                        required
                        value={custCity}
                        onChange={(e) => setCustCity(e.target.value)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-[#5A4D58]">Delivery Address</label>
                    <input
                      required
                      value={custAddress}
                      onChange={(e) => setCustAddress(e.target.value)}
                      className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                    />
                  </div>
                  <label className="flex items-center gap-2 pt-1 font-medium text-[#2A1F29]">
                    <input
                      type="checkbox"
                      checked={custPayNow}
                      onChange={(e) => setCustPayNow(e.target.checked)}
                    />
                    Prepaid online via UPI (records paid inbound payment in ERP Finance)
                  </label>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Enterprise Name</label>
                      <input
                        required
                        value={b2bCompany}
                        onChange={(e) => setB2bCompany(e.target.value)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Buyer Segment</label>
                      <select
                        value={b2bType}
                        onChange={(e) => setB2bType(e.target.value as any)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      >
                        <option value="corporate">Corporate</option>
                        <option value="retail">Retail Chain</option>
                        <option value="wholesaler">Wholesaler</option>
                        <option value="ecommerce">E-Commerce</option>
                        <option value="exporter">Exporter</option>
                        <option value="government">Government</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Bulk Qty</label>
                      <input
                        type="number"
                        min={10}
                        value={b2bQty}
                        onChange={(e) => setB2bQty(Number(e.target.value) || 50)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Unit Price (₹)</label>
                      <input
                        type="number"
                        min={1}
                        value={b2bUnitPrice}
                        onChange={(e) => setB2bUnitPrice(Number(e.target.value) || 1)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Contract Value</label>
                      <div className="rounded-md border border-[#EDE5EC] bg-[#FAF7F2] px-2.5 py-1.5 font-bold text-[#8E2485]">
                        {formatINR(b2bQty * b2bUnitPrice)}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Contact Person</label>
                      <input
                        required
                        value={b2bContact}
                        onChange={(e) => setB2bContact(e.target.value)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Phone</label>
                      <input
                        required
                        value={b2bPhone}
                        onChange={(e) => setB2bPhone(e.target.value)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Work Email</label>
                      <input
                        value={b2bEmail}
                        onChange={(e) => setB2bEmail(e.target.value)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[#5A4D58]">Delivery Deadline</label>
                      <input
                        type="date"
                        value={b2bDeadline}
                        onChange={(e) => setB2bDeadline(e.target.value)}
                        className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-[#5A4D58]">Delivery Warehouse / City</label>
                    <input
                      required
                      value={b2bLocation}
                      onChange={(e) => setB2bLocation(e.target.value)}
                      className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-[#5A4D58]">Packaging Specs</label>
                    <input
                      value={b2bPackaging}
                      onChange={(e) => setB2bPackaging(e.target.value)}
                      className="w-full rounded-md border border-[#DED3DC] px-2.5 py-1.5"
                    />
                  </div>
                  <div className="space-y-1.5 rounded-lg border border-[#EDE5EC] bg-[#FAF7F2] p-3">
                    <label className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={b2bConfirmDirect}
                        onChange={(e) => setB2bConfirmDirect(e.target.checked)}
                      />
                      Confirm order & reserve raw materials immediately in ERP
                    </label>
                    <label className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={b2bCreateQuotation}
                        onChange={(e) => setB2bCreateQuotation(e.target.checked)}
                      />
                      Auto-generate B2B Cost Quotation in ERP Quotations
                    </label>
                    <label className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={b2bAdvancePaid}
                        onChange={(e) => setB2bAdvancePaid(e.target.checked)}
                      />
                      Record 30% advance payment ({formatINR(Math.round(b2bQty * b2bUnitPrice * 0.3))})
                    </label>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-md border border-[#DED3DC] px-4 py-2 font-medium text-[#6B5D69]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-[#8E2485] px-4 py-2 font-semibold text-white hover:bg-[#731B6B] disabled:opacity-50"
                >
                  {submitting
                    ? 'Sending to ERP...'
                    : modalMode === 'bulk'
                      ? 'Trigger B2B Order → ERP'
                      : 'Place Customer Order → ERP'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
