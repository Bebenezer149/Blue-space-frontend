import { Link, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  Check,
  Flag,
  LifeBuoy,
  Mail,
  PackageOpen,
  Phone,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  X,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import ProductCard from "../Components/Cards/ProductCard";
import ViewProduct from "./ViewProduct";
import { trackStoreEvent, trackPlatformEvent } from "../storeTracking";
import Cart from "../Components/Cart/Cart";
import Pagination from "../Components/Pagination";
import StoreHelpDialog from "../Components/StoreHelpDialog";
import StoreReviews from "../Components/StoreReviews";
import { StarRating } from "../Components/Stars";
import { API_URL } from "../config";
import { toast } from "../toast";
import SEO from "../Components/SEO";


const SORT_OPTIONS = [
  { value: "featured", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name-asc", label: "Name: A to Z" },
];

const formatMoney = (value) =>
  `GH₵ ${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatCategory = (category) => category.replaceAll("&", " & ");

const isAvailable = (product) => product.status !== "OUT_OF_STOCK" && Number(product.quantity) > 0;

// Ghanaian numbers are stored locally (0XXXXXXXXX); WhatsApp links need the 233 country code.
function whatsappNumber(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0") && digits.length === 10) return `233${digits.slice(1)}`;
  return digits;
}

function ContactButton({ href, icon: Icon, label, external }) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-sm font-semibold text-white ring-1 ring-inset ring-white/25 backdrop-blur transition hover:bg-white/25"
    >
      <Icon size={15} />
      {label}
    </a>
  );
}

function Store() {
  const { slug } = useParams();
  return <StoreContent key={slug} slug={slug} />;
}

function StoreContent({ slug }) {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [storeData, setStoreData] = useState(null);
  const [cart, setCart] = useState([]);
  const [openCart, setOpenCart] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [openViewCard, setOpenViewCard] = useState(false);
  const [viewProductDetails, setViewProductDetails] = useState(null);
  const [profilePicture, setProfilePicture] = useState(null);
  const [banner, setBanner] = useState(null);
  const [profileImageFailed, setProfileImageFailed] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [rating, setRating] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState("featured");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [help, setHelp] = useState(null); // { mode: "support" | "report", product? }
  const [buyerChoice, setBuyerChoice] = useState(() => sessionStorage.getItem("bs_store_buyer_choice") || "");
  const [showBuyerGate, setShowBuyerGate] = useState(() => !sessionStorage.getItem("bs_store_buyer_choice"));
  const [guestOrders, setGuestOrders] = useState([]);
  const [guestPhone, setGuestPhone] = useState(localStorage.getItem("bs_guest_phone") || "");
  const [guestSecret] = useState(localStorage.getItem("bs_guest_order_secret") || "");
  const [guestHistoryError, setGuestHistoryError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoading(true);
    const controller = new AbortController();
    fetch(`${API_URL}/show-products?link=${encodeURIComponent(slug)}`, {
      signal: controller.signal,
      cache: "no-store",
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    })
      .then((res) => res.json())
      .then((res) => {
        setProducts(res.products || []);
        const store = {
          ...(res.store || {}),
          store_id: res.store_id,
          cod_available: Boolean(res.cod_available),
        };
        setStoreData(store);
        setBusinessName(res.business_name || store?.business_name || "");
        setStoreData((current) => ({
          ...current,
          store_type: res.store_type || "MICRO_STORE",
          business_location: res.business_location || "",
          business_latitude: res.business_latitude || null,
          business_longitude: res.business_longitude || null,
        }));
        setPhone(res.phone_number || store?.phone_number || "");
        setEmail(res.email || store?.email || "");
        setProfilePicture(res.profile_picture || store?.profile_picture || store?.logo || null);
        setBanner(res.banner || store?.banner || store?.banner_image || null);
        setRating(res.rating || null);
        setProfileImageFailed(false);
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [slug]);

  useEffect(() => {
    // Arriving from another page (e.g. the marketplace) should start at the top of the store.
    window.scrollTo(0, 0);
    trackStoreEvent(slug, "store_view");
  }, [slug]);

  // Reseller listings share enterprise inventory, so refresh public stock and prices while shoppers browse.
  useEffect(() => {
    if (isLoading) return;
    let active = true;
    let pending = false;
    const refreshInventory = () => {
      if (pending || document.hidden) return;
      pending = true;
      fetch(`${API_URL}/show-products?link=${encodeURIComponent(slug)}`, { cache: "no-store", headers: { Accept: "application/json" } })
        .then((response) => response.json())
        .then((response) => {
          if (!active || !Array.isArray(response.products)) return;
          setProducts(response.products);
          setCart((current) => current.map((item) => {
            const latest = response.products.find((product) => product.id === item.id);
            return latest ? { ...item, price: latest.price, quantity: Math.min(item.quantity, Number(latest.quantity) || 0) } : item;
          }).filter((item) => item.quantity > 0));
        })
        .catch(() => {})
        .finally(() => { pending = false; });
    };
    const interval = window.setInterval(refreshInventory, 30000);
    window.addEventListener("focus", refreshInventory);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshInventory);
    };
  }, [slug, isLoading]);

  function openProductDetails(product) {
    setViewProductDetails(product);
    setOpenViewCard(true);
    trackStoreEvent(slug, "product_view", product?.id);
  }

  // Adds a product once; after that the shopper changes the quantity from the cart.
  function addToCart(product) {
    if (!isAvailable(product)) {
      toast.warning("This product is out of stock");
      return;
    }
    if (cart.some((item) => item.id === product.id)) {
      setOpenCart(true);
      return;
    }

    trackStoreEvent(slug, "add_to_cart", product.id);
    setCart((prev) => [
      ...prev,
      { ...product, availableQuantity: Math.max(0, Number(product.quantity) || 0), quantity: 1 },
    ]);
  }

  const cartQuantities = useMemo(
    () => Object.fromEntries(cart.map((item) => [item.id, item.quantity])),
    [cart],
  );
  const cartUnits = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))].sort(),
    [products],
  );
  const availableCount = products.filter(isAvailable).length;

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = products.filter((product) => {
      if (category !== "all" && product.category !== category) return false;
      if (inStockOnly && !isAvailable(product)) return false;
      if (query && !`${product.product_name} ${product.description || ""}`.toLowerCase().includes(query)) return false;
      return true;
    });
    const byDate = (product) => new Date(product.created_at).getTime() || 0;
    const sorters = {
      // Newest first, with sold-out items after everything a shopper can buy.
      featured: (a, b) => Number(isAvailable(b)) - Number(isAvailable(a)) || byDate(b) - byDate(a),
      "price-asc": (a, b) => Number(a.price) - Number(b.price),
      "price-desc": (a, b) => Number(b.price) - Number(a.price),
      "name-asc": (a, b) => a.product_name.localeCompare(b.product_name),
    };
    return [...filtered].sort(sorters[sortBy]);
  }, [products, search, category, inStockOnly, sortBy]);

  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedProducts = visibleProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const hasActiveFilters = search.trim() !== "" || category !== "all" || inStockOnly;

  function applyFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setInStockOnly(false);
    setPage(1);
  }

  function changePage(nextPage) {
    setPage(nextPage);
    document.getElementById("store-products")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function shareStore() {
    trackPlatformEvent("store_shared");
    const url = `${window.location.origin}/store/${encodeURIComponent(slug)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: businessName || "Blue Space store", url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Store link copied");
      }
    } catch {
      // Share sheet dismissed; nothing to do.
    }
  }

  const storeInitial = (businessName || slug || "S").charAt(0).toUpperCase();
  const showProfilePicture = Boolean(profilePicture) && !profileImageFailed;
  const storeTitle = businessName
    ? `${businessName} Online Store | Blue Space`
    : `${slug} Online Store | Blue Space`;
  const storeDescription = businessName
    ? `Browse products and shop directly from ${businessName} on Blue Space.`
    : `Browse products and shop directly from this online store on Blue Space.`;
  const whatsapp = whatsappNumber(phone);

  async function loadGuestHistory() {
    setGuestHistoryError("");
    try {
      const response = await fetch(`${API_URL}/store/orders/guest-history`, {
        method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ phone_number: guestPhone.trim(), guest_access_token: guestSecret }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || "Unable to retrieve past orders.");
      setGuestOrders(result.orders || []);
    } catch (error) { setGuestHistoryError(error.message); }
  }

  function chooseStoreMode(mode) {
    sessionStorage.setItem("bs_store_buyer_choice", mode);
    setBuyerChoice(mode);
    setShowBuyerGate(false);
  }

  const avatar = (size) => (
    <div className={`${size} shrink-0 overflow-hidden rounded-2xl bg-white shadow-lg ring-4 ring-white`}>
      {showProfilePicture ? (
        <img
          className="h-full w-full object-cover"
          src={profilePicture}
          alt={`${businessName || slug} logo`}
          onError={() => setProfileImageFailed(true)}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-blue-100 text-2xl font-bold text-blue-700">
          {storeInitial}
        </span>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-24 sm:pb-0">
      <SEO title={storeTitle} description={storeDescription} image={banner || profilePicture || undefined} />

      {showBuyerGate && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="store-welcome-title">
          <section className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <p className="text-sm font-semibold text-blue-700">Welcome to {businessName || "this store"}</p>
            <h2 id="store-welcome-title" className="mt-2 text-2xl font-bold text-slate-900">How would you like to shop?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Sign in to see account orders, or continue as a guest. You can browse and check out either way.</p>
            <div className="mt-6 grid gap-3">
              <button type="button" onClick={() => { sessionStorage.setItem("bs_store_buyer_choice", "signin"); window.location.assign(`/buyer-login?return=${encodeURIComponent(window.location.pathname)}`); }} className="h-11 rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-700">Sign in</button>
              <button type="button" onClick={() => chooseStoreMode("guest")} className="h-11 rounded-xl border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50">Continue as guest</button>
              <Link to="/my-orders" onClick={() => chooseStoreMode("account")} className="text-center text-sm font-semibold text-blue-700 hover:underline">View account orders</Link>
            </div>
          </section>
        </div>
      )}

      {/* Hero */}
      <header
        className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 bg-cover bg-center"
        style={banner ? { backgroundImage: `url("${banner}")` } : undefined}
      >
        <div className={`absolute inset-0 ${banner ? "bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" : "bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.18),transparent_45%)]"}`} aria-hidden="true" />
        <div className={`relative mx-auto max-w-7xl px-4 pb-8 sm:px-6 sm:pb-10 lg:px-8 ${banner ? "pt-28 sm:pt-40" : "pt-8 sm:pt-12"}`}>
          {isLoading ? (
            <div className="flex animate-pulse items-center gap-4" aria-busy="true" aria-label="Loading store">
              <div className="h-20 w-20 rounded-2xl bg-white/30 sm:h-24 sm:w-24" />
              <div className="flex-1 space-y-3">
                <div className="h-7 w-1/2 rounded bg-white/30" />
                <div className="h-4 w-1/3 rounded bg-white/20" />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-center gap-4">
                {avatar("h-20 w-20 sm:h-24 sm:w-24")}
                <div className="min-w-0">
                  <h1 className="truncate text-2xl font-bold tracking-tight text-white sm:text-4xl">
                    {businessName || slug}
                  </h1>
                  {rating?.count > 0 && (
                    <a
                      href="#reviews"
                      className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-sm font-semibold text-white ring-1 ring-inset ring-white/25 backdrop-blur transition hover:bg-white/25"
                    >
                      <StarRating value={rating.average} size={14} />
                      {rating.average.toFixed(1)}
                      <span className="font-normal text-white/80">
                        ({rating.count} {rating.count === 1 ? "review" : "reviews"})
                      </span>
                    </a>
                  )}
                  <p className="mt-1 text-sm text-white/80">
                    {products.length} {products.length === 1 ? "product" : "products"}
                    {availableCount !== products.length && ` · ${availableCount} available`}
                    {" · "}Secure checkout with Mobile Money
                  </p>
                  {(storeData?.store_type || storeData?.business_location) && (
                    <p className="mt-1 text-xs text-white/75">
                      {storeData?.store_type === "ENTERPRISE" ? "Enterprise" : "Micro Store"}
                      {storeData?.business_location && ` · ${storeData.business_location}`}
                      {storeData?.business_latitude && storeData?.business_longitude && (
                        <> · <a className="underline underline-offset-2" href={`https://www.google.com/maps?q=${storeData.business_latitude},${storeData.business_longitude}`} target="_blank" rel="noreferrer">Directions</a></>
                      )}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {whatsapp && <ContactButton href={`https://wa.me/${whatsapp}`} icon={FaWhatsapp} label="WhatsApp" external />}
                {phone && <ContactButton href={`tel:${phone}`} icon={Phone} label="Call" />}
                {email && <ContactButton href={`mailto:${email}`} icon={Mail} label="Email" />}
                <button
                  type="button"
                  onClick={shareStore}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
                >
                  <Share2 size={15} /> Share
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Sticky toolbar */}
      <div className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <label className="relative flex-1">
            <span className="sr-only">Search this store</span>
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => applyFilter(setSearch, e.target.value)}
              placeholder={`Search ${businessName || "this store"}`}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
            {search && (
              <button
                type="button"
                onClick={() => applyFilter(setSearch, "")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X size={14} />
              </button>
            )}
          </label>

          <button
            type="button"
            onClick={() => setOpenCart(true)}
            className="relative inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 sm:px-4"
            aria-label={`Open cart, ${cartUnits} ${cartUnits === 1 ? "item" : "items"}`}
          >
            <ShoppingBag size={18} />
            <span className="hidden sm:inline">Cart</span>
            {cartUnits > 0 && (
              <>
                <span className="hidden text-white/80 md:inline">· {formatMoney(cartSubtotal)}</span>
                <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-amber-400 px-1 text-xs font-bold text-slate-900 ring-2 ring-white">
                  {cartUnits}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      <main id="store-products" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {!showBuyerGate && buyerChoice === "guest" && (
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:flex sm:items-end sm:gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-slate-900">Your past guest orders</h2>
              <p className="mt-1 text-xs text-slate-500">Orders are saved on this device. Keep your browser storage to retrieve them.</p>
            </div>
            <input aria-label="Guest order phone number" type="tel" value={guestPhone} onChange={(event) => setGuestPhone(event.target.value)} placeholder="Phone number used at checkout" className="mt-3 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm sm:mt-0 sm:w-56" />
            <button type="button" onClick={loadGuestHistory} disabled={!guestSecret || !guestPhone.trim()} className="mt-2 h-10 w-full rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-40 sm:mt-0 sm:w-auto">Find orders</button>
            {guestHistoryError && <p className="mt-2 text-xs text-red-700 sm:absolute">{guestHistoryError}</p>}
            {guestOrders.length > 0 && (
              <ul className="mt-4 w-full space-y-2 sm:basis-full">
                {guestOrders.map((order) => <li key={order.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"><span>Order #{order.id} · {order.status}</span><span>{formatMoney(order.total_amount)}</span></li>)}
              </ul>
            )}
          </section>
        )}
        {/* Filters */}
        {!isLoading && products.length > 0 && (
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="-mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 sm:pb-0 lg:flex-1" role="group" aria-label="Categories">
              {[{ value: "all", label: "All" }, ...categories.map((c) => ({ value: c, label: formatCategory(c) }))].map((chip) => {
                const active = category === chip.value;
                return (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => applyFilter(setCategory, chip.value)}
                    aria-pressed={active}
                    className={`h-9 shrink-0 cursor-pointer rounded-full px-4 text-sm font-semibold transition ${
                      active
                        ? "bg-slate-900 text-white"
                        : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-white px-3.5 text-sm font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => applyFilter(setInStockOnly, e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                In stock only
              </label>
              <label className="relative flex-1 sm:flex-none">
                <span className="sr-only">Sort products</span>
                <ArrowUpDown size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => applyFilter(setSortBy, e.target.value)}
                  className="h-9 w-full cursor-pointer appearance-none rounded-full border-0 bg-white pl-9 pr-9 text-sm font-semibold text-slate-600 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-blue-300 sm:w-48"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        )}

        {hasActiveFilters && !isLoading && (
          <div className="mb-4 flex items-center justify-between text-sm">
            <span className="text-slate-500">
              {visibleProducts.length} {visibleProducts.length === 1 ? "result" : "results"}
            </span>
            <button type="button" onClick={clearFilters} className="cursor-pointer font-semibold text-blue-600 hover:text-blue-700">
              Clear filters
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4" aria-busy="true" aria-label="Loading products">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="aspect-square animate-pulse bg-slate-100" />
                <div className="space-y-2 p-4">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                  <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {paginatedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartQuantity={cartQuantities[product.id] || 0}
                  onAddToCart={addToCart}
                  onOpen={openProductDetails}
                  onViewCart={() => setOpenCart(true)}
                />
              ))}
            </div>
            {visibleProducts.length > 0 && (
              <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <Pagination
                  page={currentPage}
                  pageSize={pageSize}
                  totalItems={visibleProducts.length}
                  onPageChange={changePage}
                  onPageSizeChange={(size) => {
                    applyFilter(setPageSize, size);
                    document.getElementById("store-products")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                />
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
              {products.length === 0 ? <PackageOpen size={26} /> : <Search size={24} />}
            </span>
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              {products.length === 0 ? "No products yet" : "No products match your search"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {products.length === 0
                ? "This store hasn't added any products yet. Check back soon."
                : "Try a different search or category."}
            </p>
            {products.length > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </main>

      <StoreReviews store={slug} storeName={businessName} />

      {/* Footer: help and safety */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck size={20} />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">Shop with confidence</p>
              <p className="mt-0.5 max-w-md text-sm text-slate-500">
                Payments go through Blue Space and are only released to the seller after you confirm delivery.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setHelp({ mode: "support" })}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <LifeBuoy size={16} /> Contact support
            </button>
            <button
              type="button"
              onClick={() => setHelp({ mode: "report" })}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              <Flag size={16} /> Report this store
            </button>
          </div>
        </div>
        <p className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
          Powered by{" "}
          <a href="/" className="font-semibold text-slate-500 hover:text-blue-600">
            Blue Space
          </a>
        </p>
      </footer>

      {/* Mobile cart bar */}
      {cartUnits > 0 && !openCart && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:hidden">
          <button
            type="button"
            onClick={() => setOpenCart(true)}
            className="flex w-full cursor-pointer items-center justify-between rounded-2xl bg-slate-900 px-4 py-3.5 text-white shadow-xl"
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-amber-400 text-xs font-bold text-slate-900">{cartUnits}</span>
              View cart
            </span>
            <span className="flex items-center gap-1.5 text-sm font-bold">
              {formatMoney(cartSubtotal)}
              <Check size={16} className="text-emerald-400" />
            </span>
          </button>
        </div>
      )}

      {openCart && (
        <Cart
          cart={cart}
          setCart={setCart}
          setOpenCart={setOpenCart}
          storeData={storeData}
          storeSlug={slug}
          storeName={businessName}
        />
      )}
      {openViewCard && viewProductDetails && (
        <ViewProduct
          productDetails={viewProductDetails}
          setViewOpen={setOpenViewCard}
          cartQuantity={cartQuantities[viewProductDetails.id] || 0}
          onViewCart={() => {
            setOpenViewCard(false);
            setOpenCart(true);
          }}
          onAddToCart={() => {
            addToCart(viewProductDetails);
            setOpenViewCard(false);
          }}
          onReport={() => {
            setOpenViewCard(false);
            setHelp({ mode: "report", product: viewProductDetails });
          }}
        />
      )}
      {help && (
        <StoreHelpDialog
          store={slug}
          storeName={businessName}
          initialMode={help.mode}
          product={help.product}
          onClose={() => setHelp(null)}
        />
      )}
    </div>
  );
}

export default Store;
