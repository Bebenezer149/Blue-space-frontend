import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Book, Check, ChevronLeft, ChevronRight, Dumbbell, Gem, Handbag, House, LoaderCircle, MapPin, Package, Pause, Play, RefreshCw, Search, Smartphone, Store, Utensils, X } from "lucide-react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";
import { toast } from "../toast";
import stockUpLogo from "../assets/Stock Up-logo/vector/default-monochrome-blue.svg";

const money = (value) => `GH₵ ${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const actionClass = "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50";
const INITIAL_LOADER_DURATION_MS = 3000;

const categoryIcons = [
  { match: /fashion|clothing|apparel|wear/i, Icon: Handbag, color: "bg-purple-50 text-purple-600" },
  { match: /electronic|phone|computer/i, Icon: Smartphone, color: "bg-blue-50 text-blue-600" },
  { match: /home|furniture|house/i, Icon: House, color: "bg-violet-50 text-violet-600" },
  { match: /food|drink|beverage/i, Icon: Utensils, color: "bg-orange-50 text-orange-600" },
  { match: /book|stationery/i, Icon: Book, color: "bg-green-50 text-green-600" },
  { match: /jewel|accessor/i, Icon: Gem, color: "bg-pink-50 text-pink-600" },
  { match: /fitness|sport/i, Icon: Dumbbell, color: "bg-red-50 text-red-600" },
];

function categoryStyle(category) {
  return categoryIcons.find((item) => item.match.test(category || "")) || { Icon: Package, color: "bg-slate-100 text-slate-600" };
}

const fallbackSlides = [
  {
    id: "stock-up-grow",
    image: "https://images.pexels.com/photos/4450337/pexels-photo-4450337.jpeg?auto=compress&cs=tinysrgb&w=1600",
    title: "Stock your store",
    description: "Find products and suppliers for your store.",
  },
  {
    id: "stock-up-suppliers",
    image: "https://images.pexels.com/photos/6169659/pexels-photo-6169659.jpeg?auto=compress&cs=tinysrgb&w=1600",
    title: "Find suppliers",
    description: "Connect with Ghanaian suppliers.",
  },
  {
    id: "stock-up-catalog",
    image: "https://images.pexels.com/photos/3944405/pexels-photo-3944405.jpeg?auto=compress&cs=tinysrgb&w=1600",
    title: "Add products",
    description: "List products with supplier stock updates.",
  },
];

function StockUpCarousel({ enterprises, loading }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slides = enterprises.length
    ? enterprises.map((enterprise) => ({
      ...enterprise,
      id: `enterprise-${enterprise.id}`,
      image: enterprise.banner || enterprise.products?.[0]?.img || fallbackSlides[0].image,
      title: enterprise.business_name,
      description: `${enterprise.stock_up_products} available products${enterprise.business_location ? ` · ${enterprise.business_location}` : ""}`,
      href: `/store/${encodeURIComponent(enterprise.link)}`,
    }))
    : fallbackSlides;

  useEffect(() => {
    if (paused || slides.length < 2) return undefined;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  if (loading) {
    return <div className="mb-9 h-64 animate-pulse rounded-3xl bg-slate-200 sm:h-80" aria-label="Loading Stock Up marketplace" />;
  }

  const activeSlide = slides[index % slides.length];
  const changeSlide = (step) => setIndex((current) => (current + step + slides.length) % slides.length);

  return (
    <section
      className="group relative mb-9 h-64 overflow-hidden rounded-3xl bg-slate-900 sm:h-80 lg:h-[25rem]"
      aria-label="Stock Up marketplace highlights"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <img
        key={activeSlide.id}
        src={activeSlide.image}
        alt={activeSlide.title}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
      />
      <div className="absolute inset-0 bg-slate-950/50" />
      <div className="relative z-10 flex h-full max-w-3xl flex-col items-start justify-center px-6 py-10 text-white sm:px-12">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/80">
          {enterprises.length ? "Enterprise suppliers" : "Introducing Stock Up"}
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl">{activeSlide.title}</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-white/90 sm:text-base">{activeSlide.description}</p>
        {activeSlide.href ? (
          <Link to={activeSlide.href} className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-slate-950 transition hover:bg-slate-100">
            Explore enterprise <ArrowRight size={17} />
          </Link>
        ) : (
          <Link to="/register" className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-slate-950 transition hover:bg-slate-100">
            Become a Stock Up supplier <ArrowRight size={17} />
          </Link>
        )}
      </div>

      {slides.length > 1 && (
        <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2 sm:bottom-6 sm:right-6">
          {!enterprises.length && <a href="https://www.pexels.com/" target="_blank" rel="noreferrer" className="mr-2 text-xs text-white/80 underline underline-offset-2">Images from Pexels</a>}
          <button type="button" onClick={() => setPaused((value) => !value)} className="grid h-10 w-10 place-items-center rounded-full border border-white/60 bg-slate-950/30 text-white transition hover:bg-white hover:text-slate-950" aria-label={paused ? "Play carousel" : "Pause carousel"}>
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button type="button" onClick={() => changeSlide(-1)} className="grid h-10 w-10 place-items-center rounded-full border border-white/60 bg-slate-950/30 text-white transition hover:bg-white hover:text-slate-950" aria-label="Previous slide">
            <ChevronLeft size={20} />
          </button>
          <button type="button" onClick={() => changeSlide(1)} className="grid h-10 w-10 place-items-center rounded-full border border-white/60 bg-slate-950/30 text-white transition hover:bg-white hover:text-slate-950" aria-label="Next slide">
            <ChevronRight size={20} />
          </button>
        </div>
      )}
      {slides.length > 1 && (
        <div className="absolute bottom-0 left-0 z-20 flex h-1 w-full gap-1 px-4" aria-label="Choose marketplace highlight">
          {slides.map((slide, slideIndex) => (
            <button key={slide.id} type="button" onClick={() => setIndex(slideIndex)} className="h-full flex-1 bg-white/40" aria-label={`Go to highlight ${slideIndex + 1}`}>
              <span className={`block h-full bg-white transition-all duration-300 ${slideIndex === index % slides.length ? "w-full" : "w-0"}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function StockUp() {
  const [user, setUser] = useState(null);
  const [enterprises, setEnterprises] = useState([]);
  const [applications, setApplications] = useState([]);
  const [enterpriseApplications, setEnterpriseApplications] = useState([]);
  const [listings, setListings] = useState([]);
  const [prices, setPrices] = useState({});
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [editingProduct, setEditingProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const isInitialLoadingRef = useRef(true);
  const [busy, setBusy] = useState("");

  const isEnterprise = user?.role === "SELLER" && user?.store_type === "ENTERPRISE";
  const isMicroStore = user?.role === "SELLER" && user?.store_type === "MICRO_STORE";

  const load = useCallback(async () => {
    const startedAt = Date.now();
    setLoading(true);
    try {
      const marketplace = await apiFetch("/stock-up/marketplace");
      setEnterprises(marketplace.data || []);

      const token = localStorage.getItem("token");
      if (!token) {
        setUser(null);
        setApplications([]);
        setEnterpriseApplications([]);
        setListings([]);
        return;
      }

      try {
        const profile = await apiFetch("/user");
        const currentUser = profile.user || null;
        setUser(currentUser);
        if (currentUser?.role !== "SELLER") {
          setApplications([]);
          setEnterpriseApplications([]);
          setListings([]);
          return;
        }

        if (currentUser.store_type === "ENTERPRISE") {
          const rows = await apiFetch("/stock-up/enterprise-applications");
          setEnterpriseApplications(rows || []);
          setApplications([]);
          setListings([]);
        } else if (currentUser.store_type === "MICRO_STORE") {
          const [applicationRows, listingRows] = await Promise.all([
            apiFetch("/stock-up/applications"),
            apiFetch("/stock-up/listings"),
          ]);
          setApplications(applicationRows || []);
          setListings(listingRows || []);
          setEnterpriseApplications([]);
        }
      } catch (error) {
        setUser(null);
        setApplications([]);
        setEnterpriseApplications([]);
        setListings([]);
        toast.error(error.message || "Couldn't load your seller tools.");
      }
    } catch (error) {
      toast.error(error.message || "Couldn't load Stock Up.");
    } finally {
      setLoading(false);
      if (isInitialLoadingRef.current) {
        const remainingTime = INITIAL_LOADER_DURATION_MS - (Date.now() - startedAt);
        if (remainingTime > 0) {
          await new Promise((resolve) => window.setTimeout(resolve, remainingTime));
        }
        isInitialLoadingRef.current = false;
        setIsInitialLoading(false);
      }
    }
  }, []);

  // Load public suppliers and optional seller tools on page entry.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!editingProduct) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => { if (event.key === "Escape") setEditingProduct(null); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [editingProduct]);

  async function apply(enterprise) {
    if (!isMicroStore) {
      toast.error("Sign in with a Micro Store account to request supplier access.");
      return;
    }
    setBusy(`apply-${enterprise.id}`);
    try {
      await apiFetch(`/stock-up/enterprises/${enterprise.id}/apply`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      toast.success(`Application sent to ${enterprise.business_name}.`);
      await load();
    } catch (error) { toast.error(error.message); }
    finally { setBusy(""); }
  }

  async function decide(application, status) {
    setBusy(`application-${application.id}`);
    try {
      await apiFetch(`/stock-up/applications/${application.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      toast.success(`Reseller application ${status.toLowerCase()}.`);
      await load();
    } catch (error) { toast.error(error.message); }
    finally { setBusy(""); }
  }

  async function addProduct(product) {
    const price = Number(prices[product.id] ?? product.price);
    if (price < Number(product.price)) {
      toast.error("Your selling price must be at least the enterprise price.");
      return;
    }
    setBusy(`product-${product.id}`);
    try {
      await apiFetch("/stock-up/listings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product_id: product.id, reseller_price: price }) });
      toast.success("Listing saved.");
      await load();
      return true;
    } catch (error) { toast.error(error.message); return false; }
    finally { setBusy(""); }
  }

  async function removeListing(listing) {
    setBusy(`remove-${listing.id}`);
    try {
      await apiFetch(`/stock-up/listings/${listing.id}`, { method: "DELETE" });
      toast.success("Product removed from your store.");
      await load();
      return true;
    } catch (error) { toast.error(error.message); return false; }
    finally { setBusy(""); }
  }

  const applicationByEnterprise = useMemo(
    () => Object.fromEntries(applications.map((application) => [application.enterprise_id, application])),
    [applications],
  );
  const listingByProduct = useMemo(
    () => Object.fromEntries(listings.map((listing) => [listing.product_id, listing])),
    [listings],
  );
  const categories = useMemo(
    () => [...new Set(enterprises.flatMap((enterprise) => enterprise.products.map((product) => product.category).filter(Boolean)))].sort(),
    [enterprises],
  );
  const filteredEnterprises = useMemo(() => enterprises.map((enterprise) => {
    const products = enterprise.products.filter((product) => {
      const matchesCategory = category === "all" || product.category === category;
      const query = search.trim().toLowerCase();
      const matchesSearch = !query || `${product.product_name} ${product.description || ""} ${product.category || ""} ${enterprise.business_name}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
    if (sortBy === "price-low") products.sort((a, b) => Number(a.price) - Number(b.price));
    if (sortBy === "price-high") products.sort((a, b) => Number(b.price) - Number(a.price));
    if (sortBy === "stock") products.sort((a, b) => Number(b.quantity) - Number(a.quantity));
    if (sortBy === "name") products.sort((a, b) => a.product_name.localeCompare(b.product_name));
    return { ...enterprise, products };
  }).filter((enterprise) => enterprise.products.length > 0), [category, enterprises, search, sortBy]);
  const filteredProductCount = filteredEnterprises.reduce((total, enterprise) => total + enterprise.products.length, 0);

  if (isInitialLoading) {
    return (
      <main className="stock-up-loader-background grid min-h-screen place-items-center bg-slate-50" aria-label="Loading Stock Up">
        <svg viewBox="0 0 64 90" className="h-24 w-16" aria-hidden="true">
          <path
            d="M37.5 7 9 45.5Q7 48 10 48h14q3 0 3 3v29q0 6 3 1l24-39q3-4-2-4H42q-3 0-3-3V9q0-4-1.5-2Z"
            fill="none"
            stroke="#0037F1"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength="1"
            strokeDasharray="0.18 0.82"
            className="stock-up-bolt-streak"
          />
        </svg>
        <span className="sr-only" role="status">Loading Stock Up…</span>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/stock-up" className="flex items-center gap-3" aria-label="Stock Up home">
            <img src={stockUpLogo} alt="Stock Up" className="h-8 w-32 object-contain" />
          </Link>
          <nav className="flex items-center gap-2 sm:gap-4">
            <Link to="/marketplace" className="hidden text-sm font-semibold text-slate-600 transition hover:text-blue-700 sm:inline">Shop marketplace</Link>
            {user?.role === "SELLER" ? (
              <Link to="/dashboard" className="inline-flex h-10 items-center rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 sm:px-4">Seller dashboard</Link>
            ) : (
              <Link to="/login" className="inline-flex h-10 items-center rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 sm:px-4">Seller sign in</Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <StockUpCarousel enterprises={enterprises} loading={loading} />

        <div className="mb-7 flex flex-wrap gap-x-8 gap-y-2 border-y border-slate-200 py-4 text-sm text-slate-600">
          <span><strong className="text-slate-950">{enterprises.length}</strong> suppliers</span>
          <span><strong className="text-slate-950">{enterprises.reduce((total, enterprise) => total + Number(enterprise.stock_up_products || 0), 0)}</strong> products</span>
        </div>

        <section aria-labelledby="stock-up-products-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="stock-up-products-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">Browse products</h2>
            </div>
            <button type="button" onClick={load} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700">
              <RefreshCw size={15} /> Refresh
            </button>
          </div>

          <div className="mb-5 grid gap-3">
            <label className="flex h-12 items-center gap-3 rounded-xl border border-slate-300 px-4 transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
              <Search size={18} className="text-slate-400" />
              <input aria-label="Search Stock Up products and suppliers" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products or suppliers" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
            </label>
            <div className="flex gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-4 lg:grid-cols-7">
              {["all", ...categories].map((item) => {
                const label = item === "all" ? "All" : item;
                const { Icon, color } = item === "all" ? { Icon: Package, color: "bg-blue-50 text-blue-700" } : categoryStyle(item);
                return <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`flex min-w-24 shrink-0 flex-col items-center gap-2 rounded-xl border p-3 text-center transition hover:-translate-y-0.5 hover:shadow-sm md:min-w-0 ${category === item ? "border-blue-600 bg-blue-50 ring-1 ring-blue-100" : "border-slate-200 bg-white"}`}><span className={`grid h-11 w-11 place-items-center rounded-full ${color}`}><Icon size={21} /></span><span className="line-clamp-1 text-xs font-semibold text-slate-700">{label}</span></button>;
              })}
            </div>
          </div>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500" aria-live="polite">Showing {filteredProductCount} products from {filteredEnterprises.length} suppliers</p>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
              Sort by
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="featured">Featured</option>
                <option value="name">Product name</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="stock">Stock available</option>
              </select>
            </label>
          </div>

          {loading ? (
            <div className="grid min-h-40 place-items-center"><LoaderCircle className="animate-spin text-blue-700" /></div>
          ) : enterprises.length === 0 ? (
            <section className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-8 text-center">
              <h3 className="text-lg font-bold">No suppliers yet</h3>
              <p className="mt-2 text-sm text-slate-600">Be the first to join Stock Up.</p>
              <Link to="/register" className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800">Register your enterprise <ArrowRight size={16} /></Link>
            </section>
          ) : filteredEnterprises.length === 0 ? (
            <p className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-10 text-center text-sm text-slate-600">No enterprise products match those filters.</p>
          ) : (
            <div className="space-y-10">
              {filteredEnterprises.map((enterprise) => {
                const application = applicationByEnterprise[enterprise.id];
                const approved = application?.status === "APPROVED";
                return (
                  <section key={enterprise.id} className="border-b border-slate-200 pb-9 last:border-0" aria-labelledby={`enterprise-${enterprise.id}`}>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {enterprise.profile_picture ? <img src={enterprise.profile_picture} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-600"><Store size={20} /></span>}
                        <div className="min-w-0">
                          <h3 id={`enterprise-${enterprise.id}`} className="truncate text-lg font-bold text-slate-950">{enterprise.business_name}</h3>
                          <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500"><MapPin size={14} />{enterprise.business_location || "Ghana"} · {enterprise.stock_up_products} products</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        {isMicroStore && (
                          application && !["REJECTED", "SUSPENDED"].includes(application.status)
                            ? <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{application.status.toLowerCase()}</span>
                            : <button type="button" disabled={Boolean(busy)} onClick={() => apply(enterprise)} className="inline-flex h-9 items-center gap-2 rounded-xl border border-blue-700 px-3 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50">
                              {application ? "Apply again" : "Request access"} <ArrowRight size={14} />
                            </button>
                        )}
                        <Link to={`/store/${encodeURIComponent(enterprise.link)}`} className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-500">
                          Shop <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                      {enterprise.products.map((product) => {
                        const listing = listingByProduct[product.id];
                        return (
                          <article key={product.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/5">
                            <Link to={`/store/${encodeURIComponent(enterprise.link)}`} aria-label={`View ${product.product_name} at ${enterprise.business_name}`} className="block aspect-[4/3] overflow-hidden bg-slate-100">
                              <img src={product.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                            </Link>
                            <div className="p-3">
                              <h4 className="line-clamp-2 min-h-10 text-sm font-semibold text-slate-900">{product.product_name}</h4>
                              <p className="mt-1 text-base font-bold text-slate-950">{money(product.price)}</p>
                              <p className="mt-1 text-xs text-slate-500">{product.quantity} in stock</p>
                              {isMicroStore && approved ? (
                                <>
                                  <button type="button" disabled={Boolean(busy)} onClick={() => { setPrices((current) => ({ ...current, [product.id]: current[product.id] ?? listing?.reseller_price ?? product.price })); setEditingProduct({ ...product, reseller_listing: listing || null }); }} className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50">{listing ? "Edit price" : "Set resale price"}</button>
                                </>
                              ) : (
                                null
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </section>

        {isEnterprise && (
          <section className="mt-12 border-t border-slate-200 pt-8">
            <h2 className="text-2xl font-bold">Reseller applications</h2>
            <p className="mt-1 text-sm text-slate-500">Review stores requesting access to your products.</p>
            {enterpriseApplications.length === 0 ? <Empty text="No reseller applications yet." /> : (
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {enterpriseApplications.map((application) => (
                  <article key={application.id} className="rounded-2xl border border-slate-200 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div><h3 className="font-semibold">{application.reseller?.business_name || "Micro Store"}</h3><p className="mt-1 text-sm text-slate-500">{application.reseller?.business_location || "Location not provided"}</p></div>
                      <span className="text-sm font-medium text-slate-600">{application.status.toLowerCase()}</span>
                    </div>
                    {application.message && <p className="mt-3 text-sm text-slate-600">{application.message}</p>}
                    {application.status === "PENDING" && <div className="mt-4 flex gap-2"><button type="button" disabled={Boolean(busy)} onClick={() => decide(application, "APPROVED")} className={actionClass}><Check size={15} /> Approve</button><button type="button" disabled={Boolean(busy)} onClick={() => decide(application, "REJECTED")} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700"><X size={15} /> Reject</button></div>}
                    {application.status === "APPROVED" && <button type="button" disabled={Boolean(busy)} onClick={() => decide(application, "SUSPENDED")} className="mt-4 text-sm font-semibold text-red-700 hover:text-red-900">Suspend reseller</button>}
                    {application.status === "SUSPENDED" && <button type="button" disabled={Boolean(busy)} onClick={() => decide(application, "APPROVED")} className="mt-4 text-sm font-semibold text-blue-700 hover:text-blue-900">Restore reseller access</button>}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {isMicroStore && (
          <section className="mt-12 grid gap-8 border-t border-slate-200 pt-8 lg:grid-cols-2">
            <div>
              <h2 className="text-xl font-bold">My supplier applications</h2>
              {applications.length === 0 ? <Empty text="Your supplier requests will appear here." /> : (
                <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
                  {applications.map((application) => <li key={application.id} className="flex items-center justify-between gap-3 py-4"><div><p className="font-semibold">{application.enterprise?.business_name}</p><p className="mt-1 text-sm text-slate-500">{application.enterprise?.business_location || "Location not provided"}</p></div><span className="text-sm font-medium text-slate-600">{application.status.toLowerCase()}</span></li>)}
                </ul>
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold">Products in my store</h2>
              {listings.length === 0 ? <Empty text="Products you add from approved suppliers will appear here." /> : (
                <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
                  {listings.map((listing) => <li key={listing.id} className="flex items-center gap-3 py-3"><img src={listing.product?.img} alt="" className="h-14 w-14 rounded-xl bg-slate-100 object-cover" /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{listing.product?.product_name}</p><p className="mt-1 text-sm text-slate-500">{money(listing.reseller_price)} · {listing.product?.quantity} in stock</p></div><button type="button" disabled={Boolean(busy)} onClick={() => removeListing(listing)} className="text-sm font-semibold text-red-700 hover:text-red-900">Remove</button></li>)}
                </ul>
              )}
            </div>
          </section>
        )}

        {editingProduct && (
          <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingProduct(null); }}>
            <section role="dialog" aria-modal="true" aria-labelledby="resale-price-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <img src={editingProduct.img} alt="" className="h-14 w-14 rounded-xl bg-slate-100 object-cover" />
                  <div className="min-w-0"><h2 id="resale-price-title" className="font-bold text-slate-950">{editingProduct.reseller_listing ? "Update selling price" : "Set selling price"}</h2><p className="mt-1 truncate text-sm text-slate-500">{editingProduct.product_name}</p></div>
                </div>
                <button type="button" onClick={() => setEditingProduct(null)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100" aria-label="Close price editor"><X size={18} /></button>
              </div>
              <form className="mt-5" onSubmit={async (event) => { event.preventDefault(); if (await addProduct(editingProduct)) setEditingProduct(null); }}>
                <label className="block text-sm font-semibold text-slate-700">
                  Selling price
                  <input autoFocus required type="number" min={editingProduct.price} step="0.01" value={prices[editingProduct.id] ?? editingProduct.reseller_listing?.reseller_price ?? editingProduct.price} onChange={(event) => setPrices((current) => ({ ...current, [editingProduct.id]: event.target.value }))} className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                </label>
                <p className="mt-2 text-sm text-emerald-700">Gross margin: {money(Math.max(0, Number(prices[editingProduct.id] ?? editingProduct.reseller_listing?.reseller_price ?? editingProduct.price) - Number(editingProduct.price)))}</p>
                <div className="mt-6 flex gap-3">
                  <button type="button" onClick={() => setEditingProduct(null)} className="h-11 flex-1 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700">Cancel</button>
                  <button type="submit" disabled={Boolean(busy)} className={`${actionClass} h-11 flex-1`}>{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />} Save</button>
                </div>
                {editingProduct.reseller_listing && <button type="button" disabled={Boolean(busy)} onClick={async () => { if (await removeListing(editingProduct.reseller_listing)) setEditingProduct(null); }} className="mt-4 w-full text-sm font-medium text-red-700 hover:text-red-800">Remove listing</button>}
              </form>
            </section>
          </div>
        )}
      </main>
      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:px-6 lg:px-8">
          <img src={stockUpLogo} alt="Stock Up" className="h-6 w-24 object-contain" />
          <div className="flex gap-5"><Link to="/marketplace" className="hover:text-blue-700">Blue Space Marketplace</Link><Link to="/register" className="hover:text-blue-700">Join as a supplier</Link></div>
        </div>
      </footer>
    </div>
  );
}

function Empty({ text }) {
  return <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">{text}</p>;
}

export default StockUp;
