import { useEffect, useMemo, useState } from "react";
import { Download, LoaderCircle, MessageCircle, Printer, QrCode, Share2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { FaFacebookF } from "react-icons/fa";
import { apiFetch } from "../api";
import { toast } from "../toast";

const FLYER_FORMATS = {
  a4: { label: "A4", width: 2480, height: 3508, ratio: "210 / 297" },
  a5: { label: "A5", width: 1748, height: 2480, ratio: "148 / 210" },
  instagram: { label: "Instagram", width: 1080, height: 1350, ratio: "4 / 5" },
  story: { label: "Story", width: 1080, height: 1920, ratio: "9 / 16" },
};

const CATEGORY_THEMES = [
  { match: /fashion|clothing|apparel|wear|sneaker|shoe/i, name: "Fashion", eyebrow: "STYLE & MORE", headline: "Find your next look", cta: "SCAN TO SHOP THE LOOKS", accent: "#5b21b6", soft: "#f5f3ff" },
  { match: /electronic|phone|computer|tech/i, name: "Electronics", eyebrow: "TECH & EVERYDAY", headline: "Find your next upgrade", cta: "SCAN TO EXPLORE TECH", accent: "#0f172a", soft: "#f1f5f9" },
  { match: /beauty|skin|cosmetic|hair/i, name: "Beauty", eyebrow: "BEAUTY & CARE", headline: "Make time for you", cta: "SCAN TO EXPLORE BEAUTY", accent: "#be185d", soft: "#fdf2f8" },
  { match: /food|drink|beverage|grocery/i, name: "Food & Drinks", eyebrow: "FOOD & DRINKS", headline: "Find a new favorite", cta: "SCAN TO SHOP FOOD & DRINKS", accent: "#c2410c", soft: "#fff7ed" },
  { match: /jewel|accessor|bag|watch/i, name: "Accessories", eyebrow: "THE FINISHING TOUCH", headline: "Details make the look", cta: "SCAN TO FIND YOUR FINISHING TOUCH", accent: "#a16207", soft: "#fefce8" },
  { match: /home|furniture|house|decor/i, name: "Home & Living", eyebrow: "HOME & LIVING", headline: "Make yourself at home", cta: "SCAN TO EXPLORE HOME", accent: "#0f766e", soft: "#f0fdfa" },
];

function getCategoryTheme(products = []) {
  const counts = new Map();
  products.forEach((product) => {
    const category = product.category?.trim();
    if (category) counts.set(category, (counts.get(category) || 0) + 1);
  });
  const category = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  const theme = CATEGORY_THEMES.find((candidate) => candidate.match.test(category));
  return theme ? { ...theme, category } : {
    name: category || "Store collection",
    category,
    eyebrow: category ? category.toUpperCase() : "THE STORE",
    headline: "Find your next favorite",
    cta: "SCAN TO EXPLORE",
    accent: "#0037F1",
    soft: "#eff6ff",
  };
}

function SellerFlyerGenerator({ slug }) {
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState("a4");

  useEffect(() => {
    let active = true;
    Promise.allSettled([apiFetch("/user"), apiFetch("/products")])
      .then(([userResult, productsResult]) => {
        if (!active) return;
        if (userResult.status === "fulfilled") setStore(userResult.value.user || null);
        if (productsResult.status === "fulfilled") setProducts(productsResult.value.products || []);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const storeUrl = useMemo(() => {
    if (!slug || typeof window === "undefined") return "";
    return `${window.location.origin}/store/${encodeURIComponent(slug)}?ref=flyer`;
  }, [slug]);
  const qrUrl = useMemo(() => storeUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=360x360&format=png&margin=2&color=0037F1&bgcolor=FFFFFF&data=${encodeURIComponent(storeUrl)}`
    : "", [storeUrl]);
  const categoryTheme = useMemo(() => getCategoryTheme(products), [products]);
  const featuredProducts = useMemo(() => products
    .filter((product) => product.img)
    .slice(0, 3), [products]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(storeUrl);
      toast.success("Store link copied.");
    } catch {
      toast.error("Could not copy the store link.");
    }
  }

  async function shareLink() {
    const shareData = {
      title: store?.business_name || "Visit my store",
      text: `Shop ${store?.business_name || "my store"} on Blue Space`,
      url: storeUrl,
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else await copyLink();
    } catch (error) {
      if (error?.name !== "AbortError") toast.error("Could not share the store link.");
    }
  }

  function printFlyer() {
    window.print();
  }

  async function createFlyerImage() {
    const loadImage = (source) => new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not prepare the banner or QR image."));
      image.src = source;
    });

    const selectedFormat = FLYER_FORMATS[format];
    const canvas = document.createElement("canvas");
    canvas.width = selectedFormat.width;
    canvas.height = selectedFormat.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Flyer image export is unavailable in this browser.");
    const qrImage = await loadImage(qrUrl);
    const bannerImage = store?.banner ? await loadImage(store.banner) : null;
    const productImages = await Promise.all(featuredProducts.map((product) => loadImage(product.img).catch(() => null)));
    const scale = canvas.width / 1080;
    const pageHeight = canvas.height / scale;
    context.scale(scale, scale);
    const heroHeight = pageHeight * (format === "story" ? 0.34 : 0.36);

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, 1080, pageHeight);
    if (bannerImage) {
      const imageScale = Math.max(1080 / bannerImage.width, heroHeight / bannerImage.height);
      const imageWidth = bannerImage.width * imageScale;
      const imageHeight = bannerImage.height * imageScale;
      context.drawImage(bannerImage, (1080 - imageWidth) / 2, (heroHeight - imageHeight) / 2, imageWidth, imageHeight);
    } else {
      const gradient = context.createLinearGradient(0, 0, 1080, heroHeight);
      gradient.addColorStop(0, "#2563eb");
      gradient.addColorStop(1, "#0f172a");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 1080, heroHeight);
    }
    const shade = context.createLinearGradient(0, heroHeight * 0.55, 0, heroHeight);
    shade.addColorStop(0, "rgba(2, 6, 23, 0)");
    shade.addColorStop(1, "rgba(2, 6, 23, .78)");
    context.fillStyle = shade;
    context.fillRect(0, 0, 1080, heroHeight);
    context.fillStyle = "#dbeafe";
    context.font = "700 22px Arial, sans-serif";
    context.fillText(categoryTheme.eyebrow, 72, heroHeight - 122);
    context.fillStyle = "#fff";
    context.font = "800 58px Arial, sans-serif";
    context.fillText(store?.business_name || "Your Store", 72, heroHeight - 62, 930);
    if (store?.business_location) {
      context.font = "500 26px Arial, sans-serif";
      context.fillText(store.business_location, 72, heroHeight - 24, 930);
    }
    const bodyTop = heroHeight + 82;
    context.fillStyle = categoryTheme.accent;
    context.font = "700 22px Arial, sans-serif";
    context.fillText("FEATURED PRODUCTS", 72, bodyTop);
    context.fillStyle = "#0f172a";
    context.font = "800 50px Arial, sans-serif";
    context.fillText(categoryTheme.headline, 72, bodyTop + 62, 930);
    context.fillStyle = "#475569";
    context.font = "400 25px Arial, sans-serif";
    const supportingText = categoryTheme.category
      ? `Explore ${categoryTheme.category} at ${store?.business_name || "our store"}.`
      : `Explore the collection at ${store?.business_name || "our store"}.`;
    context.fillText(supportingText, 72, bodyTop + 108, 930);
    if (featuredProducts.length > 0) {
      const imageTop = bodyTop + 150 + Math.max(0, (pageHeight - 1530) * 0.6);
      const cardWidth = 292;
      const gap = 18;
      featuredProducts.forEach((product, index) => {
        const x = 72 + index * (cardWidth + gap);
        const image = productImages[index];
        if (image) {
          context.save();
          context.beginPath();
          context.roundRect(x, imageTop, cardWidth, 174, 18);
          context.clip();
          const imageScale = Math.max(cardWidth / image.width, 174 / image.height);
          const imageWidth = image.width * imageScale;
          const imageHeight = image.height * imageScale;
          context.drawImage(image, x + (cardWidth - imageWidth) / 2, imageTop + (174 - imageHeight) / 2, imageWidth, imageHeight);
          context.restore();
        }
        context.fillStyle = "#0f172a";
        context.font = "600 19px Arial, sans-serif";
        context.fillText(product.product_name || "", x, imageTop + 205, cardWidth);
      });
    }

    const qrTop = pageHeight - 378;
    context.fillStyle = categoryTheme.soft;
    context.beginPath();
    context.roundRect(72, qrTop, 936, 320, 28);
    context.fill();
    context.fillStyle = "#64748b";
    context.font = "700 22px Arial, sans-serif";
    context.fillText(categoryTheme.cta, 112, qrTop + 76, 560);
    context.fillStyle = "#0f172a";
    context.font = "600 24px Arial, sans-serif";
    context.fillText(storeUrl.replace(/^https?:\/\//, ""), 112, qrTop + 132, 550);
    context.fillStyle = categoryTheme.accent;
    context.fillRect(112, qrTop + 174, 100, 7);
    context.fillStyle = "#ffffff";
    context.beginPath();
    context.roundRect(724, qrTop + 28, 260, 260, 18);
    context.fill();
    context.drawImage(qrImage, 744, qrTop + 48, 220, 220);
    context.font = "700 18px Arial, sans-serif";
    context.fillStyle = "#0037F1";
    context.fillText("BLUE SPACE", 72, pageHeight - 26);
    context.fillStyle = "#94a3b8";
    context.fillText(store?.business_name || "STORE", 700, pageHeight - 26);

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not export the flyer image.")), "image/png");
    });
  }

  async function downloadFlyer() {
    try {
      const blob = await createFlyerImage();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `${slug}-flyer.png`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      toast.error(error.message || "Could not download the flyer image.");
    }
  }

  async function shareFlyer() {
    try {
      const blob = await createFlyerImage();
      const file = new File([blob], `${slug}-flyer.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: store?.business_name || "Store flyer",
          text: `Shop ${store?.business_name || "my store"}: ${storeUrl}`,
          files: [file],
        });
      } else {
        await shareLink();
      }
    } catch (error) {
      if (error?.name !== "AbortError") toast.error(error.message || "Could not share the flyer.");
    }
  }

  if (!slug) return null;

  return (
    <>
      <section className="mt-6 flex flex-col gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-700 text-white"><QrCode size={23} /></span>
          <div>
            <h2 className="font-semibold text-slate-900">Promote your store</h2>
            <p className="mt-1 text-sm text-slate-600">Make a flyer with your banner and store QR code.</p>
          </div>
        </div>
        <button type="button" onClick={() => setOpen(true)} disabled={loading} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60">
          {loading ? <LoaderCircle size={17} className="animate-spin" /> : <Download size={17} />}
          Create flyer
        </button>
      </section>

      {open && (
        <div className="flyer-print-overlay fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-slate-950/60 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section className="flyer-print-dialog my-auto w-full max-w-3xl rounded-2xl bg-white p-4 shadow-2xl sm:p-6" role="dialog" aria-modal="true" aria-labelledby="flyer-title">
            <header className="flyer-print-controls mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 id="flyer-title" className="text-lg font-bold text-slate-900">Store flyer</h2>
                <p className="mt-1 text-sm text-slate-500">Print or save as PDF, then share it with your customers.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100" aria-label="Close flyer preview"><X size={20} /></button>
            </header>

            <div className="flyer-print-controls mx-auto mb-4 flex max-w-[480px] flex-wrap gap-2" aria-label="Flyer format">
              {Object.entries(FLYER_FORMATS).map(([key, item]) => <button key={key} type="button" onClick={() => setFormat(key)} aria-pressed={format === key} className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${format === key ? "border-blue-700 bg-blue-50 text-blue-800" : "border-slate-200 text-slate-600 hover:border-slate-400"}`}>{item.label}</button>)}
            </div>
            <article className="flyer-print-sheet mx-auto flex w-full max-w-[480px] flex-col overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-slate-200" style={{ aspectRatio: FLYER_FORMATS[format].ratio }} data-format={format}>
              <div className="relative h-[39%] shrink-0 overflow-hidden bg-blue-800">
                {store?.banner ? (
                  <img src={store.banner} alt={`${store?.business_name || "Store"} banner`} className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,#60a5fa,transparent_40%),linear-gradient(135deg,#0037F1,#0f172a)]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-8">
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-blue-100 sm:text-xs">{categoryTheme.eyebrow}</p>
                  <h3 className="mt-2 line-clamp-2 text-2xl font-extrabold leading-tight sm:text-4xl">{store?.business_name || "Your Store"}</h3>
                  {store?.business_location && <p className="mt-2 text-xs font-medium text-white/85 sm:text-sm">{store.business_location}</p>}
                </div>
              </div>

              <div className="relative flex min-h-0 flex-1 flex-col justify-between p-5 sm:p-8">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-blue-700 sm:text-xs">Discover something you’ll love</p>
                  <h4 className="mt-2 max-w-sm text-xl font-extrabold leading-tight text-slate-950 sm:text-3xl">{categoryTheme.headline}</h4>
                  <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-600 sm:text-base">{categoryTheme.category ? `Explore ${categoryTheme.category} at ${store?.business_name || "our store"}.` : `Explore the collection at ${store?.business_name || "our store"}.`}</p>
                </div>

                {featuredProducts.length > 0 && <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                  {featuredProducts.map((product) => <div key={product.id} className="min-w-0 overflow-hidden rounded-xl bg-white">
                    <img src={product.img} alt={product.product_name} className="aspect-[4/3] w-full rounded-xl object-cover" />
                    <p className="mt-1 truncate text-[9px] font-semibold text-slate-700 sm:text-xs">{product.product_name}</p>
                  </div>)}
                </div>}

                <div className="mt-4 flex items-end justify-between gap-3 rounded-2xl p-3 sm:gap-5 sm:p-5" style={{ backgroundColor: categoryTheme.soft }}>
                  <div className="min-w-0 pb-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600 sm:text-xs">{categoryTheme.cta}</p>
                    <p className="mt-2 break-all text-[10px] font-semibold leading-relaxed text-slate-800 sm:text-sm">{storeUrl.replace(/^https?:\/\//, "")}</p>
                    <div className="mt-3 h-1 w-12 rounded-full sm:w-16" style={{ backgroundColor: categoryTheme.accent }} />
                  </div>
                  <img src={qrUrl} alt={`QR code for ${store?.business_name || "store"}`} className="h-20 w-20 shrink-0 rounded-lg bg-white p-1.5 sm:h-32 sm:w-32 sm:p-2" />
                </div>
                <footer className="mt-3 flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:text-[10px]">
                  <span className="text-blue-700">Blue Space</span><span>{store?.business_name || "Store"}</span>
                </footer>
              </div>
            </article>

            <div className="flyer-print-controls mx-auto mt-5 flex max-w-[480px] flex-wrap gap-2">
              <button type="button" onClick={printFlyer} className="inline-flex h-12 min-w-[170px] flex-1 items-center justify-center gap-3 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white shadow-sm shadow-blue-700/20 ring-1 ring-blue-700 transition hover:-translate-y-0.5 hover:bg-blue-800 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15"><Printer size={17} /></span>
                <span>Print / Save PDF</span>
              </button>
              <button type="button" onClick={downloadFlyer} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download size={17} /> PNG</button>
              <button type="button" onClick={shareFlyer} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Share2 size={17} /> Share flyer</button>
              <a href={`https://wa.me/?text=${encodeURIComponent(`Shop ${store?.business_name || "my store"}: ${storeUrl}`)}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"><MessageCircle size={17} /> WhatsApp</a>
              <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(storeUrl)}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"><FaFacebookF size={15} /> Facebook</a>
            </div>
            {!store?.banner && <p className="flyer-print-controls mx-auto mt-3 max-w-[480px] text-xs text-slate-500">Add a store banner from <Link to="/profile" onClick={() => setOpen(false)} className="font-semibold text-blue-700 hover:underline">Profile</Link> to personalize the flyer.</p>}
            <p className="flyer-print-controls mx-auto mt-2 max-w-[480px] text-xs text-slate-400">Your browser’s print window can save this flyer as a PDF.</p>
          </section>
        </div>
      )}
    </>
  );
}

export default SellerFlyerGenerator;
