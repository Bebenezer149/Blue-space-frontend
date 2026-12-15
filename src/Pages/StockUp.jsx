import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, LoaderCircle, MapPin, PackagePlus, RefreshCw, Search, Store, X } from "lucide-react";
import Header from "../Components/Header";
import { apiFetch } from "../api";
import { toast } from "../toast";

const money = (value) => `GH₵ ${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const actionClass = "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50";

function StockUp() {
  const [user, setUser] = useState(null);
  const [enterprises, setEnterprises] = useState([]);
  const [applications, setApplications] = useState([]);
  const [enterpriseApplications, setEnterpriseApplications] = useState([]);
  const [listings, setListings] = useState([]);
  const [catalogs, setCatalogs] = useState({});
  const [catalogErrors, setCatalogErrors] = useState({});
  const [prices, setPrices] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const isEnterprise = user?.store_type === "ENTERPRISE";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [profile, enterpriseData, applicationData, listingData] = await Promise.all([
        apiFetch("/user"),
        apiFetch("/stock-up/enterprises"),
        apiFetch("/stock-up/applications"),
        apiFetch("/stock-up/listings"),
      ]);
      setUser(profile.user);
      setEnterprises(enterpriseData.data || []);
      setApplications(applicationData || []);
      setListings(listingData || []);
      if (profile.user?.store_type === "MICRO_STORE") {
        const approved = (applicationData || []).filter((application) => application.status === "APPROVED");
        const catalogResults = await Promise.all(approved.map(async (application) => {
          const enterpriseId = application.enterprise_id;
          try {
            const response = await apiFetch(`/stock-up/enterprises/${enterpriseId}/catalog`);
            return [enterpriseId, response.data || [], null];
          } catch (error) {
            return [enterpriseId, [], error.message || "Couldn't load this supplier's products."];
          }
        }));
        setCatalogs(Object.fromEntries(catalogResults.map(([id, products]) => [id, products])));
        setCatalogErrors(Object.fromEntries(catalogResults.filter(([, , error]) => error).map(([id, , error]) => [id, error])));
      } else {
        setCatalogs({});
        setCatalogErrors({});
      }
      if (profile.user?.store_type === "ENTERPRISE") {
        const rows = await apiFetch("/stock-up/enterprise-applications");
        setEnterpriseApplications(rows || []);
      }
    } catch (error) {
      toast.error(error.message || "Couldn't load Stock Up.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load the seller's catalog and relationship state on page entry.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!user || isEnterprise) return undefined;
    let active = true;
    const refreshListings = () => apiFetch("/stock-up/listings")
      .then((rows) => { if (active) setListings(rows || []); })
      .catch(() => {});
    const interval = window.setInterval(refreshListings, 30000);
    window.addEventListener("focus", refreshListings);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshListings);
    };
  }, [isEnterprise, user]);

  async function apply(enterprise) {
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
      toast.success("Product added to your store. Stock follows the enterprise inventory.");
      await load();
    } catch (error) { toast.error(error.message); }
    finally { setBusy(""); }
  }

  async function removeListing(listing) {
    setBusy(`remove-${listing.id}`);
    try {
      await apiFetch(`/stock-up/listings/${listing.id}`, { method: "DELETE" });
      toast.success("Product removed from your store.");
      await load();
    } catch (error) { toast.error(error.message); }
    finally { setBusy(""); }
  }

  const filteredEnterprises = useMemo(() => enterprises.filter((enterprise) =>
    `${enterprise.business_name} ${enterprise.business_location || ""} ${(catalogs[enterprise.id] || []).map((product) => product.product_name).join(" ")}`.toLowerCase().includes(search.toLowerCase())), [enterprises, search, catalogs]);
  const applicationByEnterprise = useMemo(() => Object.fromEntries(applications.map((application) => [application.enterprise_id, application])), [applications]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="relative mb-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-blue-950 to-blue-700 px-6 py-9 text-white shadow-xl shadow-blue-950/10 sm:px-10 sm:py-12">
          <div className="absolute -right-10 -top-24 h-72 w-72 rounded-full bg-cyan-300/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-200">Blue Space · wholesale marketplace</p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">Stock Up your store</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
                Discover products from Ghanaian enterprises, request supplier access, and grow your catalog with live inventory.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
              <Store size={20} className="text-cyan-200" />
              <div><p className="text-lg font-bold">{enterprises.length}</p><p className="text-xs text-blue-100">enterprise suppliers</p></div>
            </div>
          </div>
        </section>
        {!isEnterprise && <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex h-12 w-full max-w-xl items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100">
            <Search size={18} className="shrink-0 text-slate-400" />
            <input aria-label="Search Stock Up suppliers and products" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search enterprises or products" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
          </label>
          <button type="button" onClick={load} className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-blue-700 sm:self-auto"><RefreshCw size={15} /> Refresh</button>
        </div>}
        {loading ? <div className="grid min-h-48 place-items-center"><LoaderCircle className="animate-spin text-blue-600" /></div> : (
          <div className="space-y-8">
            {isEnterprise ? (
              <section>
                <h2 className="mb-1 text-xl font-semibold text-slate-900">Reseller applications</h2>
                <p className="mb-4 text-sm text-slate-500">Review and manage stores requesting access to your products.</p>
                {enterpriseApplications.length === 0 ? <Empty text="No reseller applications yet." /> : <div className="grid gap-3 md:grid-cols-2">{enterpriseApplications.map((application) => <article key={application.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{application.reseller?.business_name || "Micro Store"}</h3><p className="mt-1 text-sm text-slate-500">{application.reseller?.business_location || "Location not provided"}</p></div><Status value={application.status} /></div>
                  {application.message && <p className="mt-3 text-sm text-slate-600">{application.message}</p>}
                  {application.status === "PENDING" && <div className="mt-4 flex gap-2"><button disabled={Boolean(busy)} onClick={() => decide(application, "APPROVED")} className={actionClass}><Check size={15} /> Approve</button><button disabled={Boolean(busy)} onClick={() => decide(application, "REJECTED")} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700"><X size={15} /> Reject</button></div>}
                  {application.status === "APPROVED" && <button disabled={Boolean(busy)} onClick={() => decide(application, "SUSPENDED")} className="mt-4 h-9 rounded-lg border border-amber-200 px-3 text-sm font-medium text-amber-800">Suspend reseller</button>}
                  {application.status === "SUSPENDED" && <button disabled={Boolean(busy)} onClick={() => decide(application, "APPROVED")} className={`${actionClass} mt-4`}>Restore reseller</button>}
                </article>)}</div>}
              </section>
            ) : (
              <>
                <section>
                  <div className="mb-4 flex items-end justify-between gap-4">
                    <div><h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Explore enterprise suppliers</h2><p className="mt-1 text-sm text-slate-500">Browse approved supplier products or request access to a new catalog.</p></div>
                    <span className="hidden text-sm font-medium text-slate-500 sm:block">{filteredEnterprises.length} suppliers</span>
                  </div>
                  {filteredEnterprises.length === 0 ? <Empty text="No suppliers or products match your search." /> : <div className="space-y-6">{filteredEnterprises.map((enterprise) => {
                    const application = applicationByEnterprise[enterprise.id];
                    const products = catalogs[enterprise.id] || [];
                    const catalogError = catalogErrors[enterprise.id];
                    return <article key={enterprise.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:shadow-lg hover:shadow-slate-900/5">
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-50 to-cyan-100 text-blue-700 ring-1 ring-blue-100">{enterprise.profile_picture ? <img src={enterprise.profile_picture} alt="" className="h-full w-full object-cover" /> : <Store size={23} />}</div>
                          <div className="min-w-0"><h3 className="truncate text-lg font-bold text-slate-900">{enterprise.business_name}</h3><p className="mt-1 flex items-center gap-1 truncate text-sm text-slate-500"><MapPin size={14} />{enterprise.business_location || "Ghana"}</p></div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{enterprise.stock_up_products} products</span>
                          {application ? <Status value={application.status} /> : <button disabled={Boolean(busy)} onClick={() => apply(enterprise)} className={actionClass}>Request access <ArrowRight size={15} /></button>}
                          {application && ["REJECTED", "SUSPENDED"].includes(application.status) && <button disabled={Boolean(busy)} onClick={() => apply(enterprise)} className="text-sm font-semibold text-blue-700 hover:text-blue-900">Apply again</button>}
                        </div>
                      </div>
                      {application?.status === "APPROVED" ? (
                        <div className="p-5 sm:p-7">
                          {catalogError ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{catalogError} <button type="button" onClick={load} className="ml-1 font-bold underline">Retry</button></div>
                            : products.length === 0 ? <p className="py-4 text-sm text-slate-500">No available products from this supplier right now.</p>
                            : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{products.map((product) => <div key={product.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5">
                              <div className="relative aspect-[4/3] overflow-hidden bg-slate-100"><img src={product.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-sm">{product.quantity} available</span></div>
                              <div className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-blue-600">{product.category || "Enterprise product"}</p><h4 className="mt-1 line-clamp-2 min-h-10 font-semibold text-slate-900">{product.product_name}</h4><p className="mt-2 text-lg font-bold text-slate-950">{money(product.price)}</p>
                                <label className="mt-3 block text-xs font-semibold text-slate-600">Your resale price<input aria-label={`Your resale price for ${product.product_name}`} type="number" min={product.price} step="0.01" value={prices[product.id] ?? product.price} onChange={(event) => setPrices((current) => ({ ...current, [product.id]: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /></label>
                                <p className="mt-1.5 text-xs text-slate-500">{Number(prices[product.id] ?? product.price) >= Number(product.price) ? `Margin: ${money(Number(prices[product.id] ?? product.price) - Number(product.price))} per item` : "Price must be at least the supplier price."}</p>
                                <button disabled={Boolean(busy)} onClick={() => addProduct(product)} className={`${actionClass} mt-3 w-full`}><PackagePlus size={15} /> Add to my store</button>
                              </div>
                            </div>)}</div>}
                        </div>
                      ) : <div className="px-5 py-4 text-sm text-slate-500 sm:px-7">{application?.status === "PENDING" ? "Your request is waiting for supplier approval. The product catalog will appear here when approved." : `${enterprise.stock_up_products} products are available after supplier approval.`}</div>}
                    </article>;
                  })}</div>}
                </section>
                <section>
                  <div className="mb-4"><h2 className="text-xl font-bold text-slate-900 sm:text-2xl">My supplier applications</h2><p className="mt-1 text-sm text-slate-500">Track your access requests and supplier approvals.</p></div>
                  {applications.length === 0 ? <Empty text="Your applications and supplier approvals will show here." /> : <div className="grid gap-3 sm:grid-cols-2">{applications.map((application) => <div key={application.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="min-w-0"><p className="truncate font-semibold text-slate-900">{application.enterprise?.business_name}</p><p className="mt-1 truncate text-sm text-slate-500">{application.enterprise?.business_location || "Location not provided"}</p></div><Status value={application.status} /></div>)}</div>}
                </section>
                <section>
                  <div className="mb-4"><h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Products in my store</h2><p className="mt-1 text-sm text-slate-500">Manage products you source from enterprise suppliers.</p></div>
                  {listings.length === 0 ? <Empty text="Approved enterprise products you add will appear here." /> : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{listings.map((listing) => <article key={listing.id} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><img src={listing.product?.img} alt="" className="h-16 w-16 shrink-0 rounded-xl bg-slate-100 object-cover" /><div className="min-w-0 flex-1"><p className="truncate font-semibold text-slate-900">{listing.product?.product_name}</p><p className="mt-1 text-sm text-slate-500">Your price {money(listing.reseller_price)} · {listing.product?.quantity} in stock</p></div><button disabled={Boolean(busy)} onClick={() => removeListing(listing)} className="shrink-0 text-sm font-semibold text-red-600 hover:text-red-800">Remove</button></article>)}</div>}
                </section>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function Status({ value }) {
  const tone = value === "APPROVED" ? "bg-emerald-50 text-emerald-700" : value === "REJECTED" || value === "SUSPENDED" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{value}</span>;
}

function Empty({ text }) { return <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{text}</div>; }

export default StockUp;
