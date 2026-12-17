import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, LoaderCircle, MessageCircle, Printer, QrCode, Share2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { FaFacebookF } from "react-icons/fa";
import { apiFetch } from "../api";
import { toast } from "../toast";

function SellerFlyerGenerator({ slug }) {
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch("/user")
      .then((result) => { if (active) setStore(result.user || null); })
      .catch(() => { if (active) setStore(null); })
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

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(storeUrl);
      setCopied(true);
      toast.success("Store link copied.");
      window.setTimeout(() => setCopied(false), 1800);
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

    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1527;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Flyer image export is unavailable in this browser.");
    const qrImage = await loadImage(qrUrl);
    const bannerImage = store?.banner ? await loadImage(store.banner) : null;
    const heroHeight = 610;

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (bannerImage) {
      const scale = Math.max(canvas.width / bannerImage.width, heroHeight / bannerImage.height);
      const imageWidth = bannerImage.width * scale;
      const imageHeight = bannerImage.height * scale;
      context.drawImage(bannerImage, (canvas.width - imageWidth) / 2, (heroHeight - imageHeight) / 2, imageWidth, imageHeight);
    } else {
      const gradient = context.createLinearGradient(0, 0, canvas.width, heroHeight);
      gradient.addColorStop(0, "#2563eb");
      gradient.addColorStop(1, "#0f172a");
      context.fillStyle = gradient;
      context.fillRect(0, 0, canvas.width, heroHeight);
    }
    const shade = context.createLinearGradient(0, 260, 0, heroHeight);
    shade.addColorStop(0, "rgba(2, 6, 23, 0)");
    shade.addColorStop(1, "rgba(2, 6, 23, .78)");
    context.fillStyle = shade;
    context.fillRect(0, 0, canvas.width, heroHeight);
    context.fillStyle = "#dbeafe";
    context.font = "700 22px Arial, sans-serif";
    context.fillText("BLUE SPACE STORE", 72, 460);
    context.fillStyle = "#fff";
    context.font = "800 64px Arial, sans-serif";
    context.fillText(store?.business_name || "Your Store", 72, 535, 930);
    if (store?.business_location) {
      context.font = "500 26px Arial, sans-serif";
      context.fillText(store.business_location, 72, 578, 930);
    }
    context.fillStyle = "#0037F1";
    context.font = "700 22px Arial, sans-serif";
    context.fillText("DISCOVER SOMETHING YOU’LL LOVE", 72, 735);
    context.fillStyle = "#0f172a";
    context.font = "800 54px Arial, sans-serif";
    context.fillText("Shop local. Shop direct.", 72, 820, 930);
    context.fillStyle = "#475569";
    context.font = "400 28px Arial, sans-serif";
    context.fillText("Explore our latest products and shop directly from our store.", 72, 875, 930);
    context.fillStyle = "#f8fafc";
    context.beginPath();
    context.roundRect(72, 1050, 936, 355, 28);
    context.fill();
    context.fillStyle = "#64748b";
    context.font = "700 22px Arial, sans-serif";
    context.fillText("SCAN TO SHOP", 112, 1130);
    context.fillStyle = "#1e40af";
    context.font = "600 25px Arial, sans-serif";
    context.fillText(storeUrl.replace(/^https?:\/\//, ""), 112, 1190, 540);
    context.fillStyle = "#0037F1";
    context.fillRect(112, 1250, 100, 7);
    context.drawImage(qrImage, 724, 1098, 228, 228);
    context.fillStyle = "#94a3b8";
    context.font = "700 18px Arial, sans-serif";
    context.fillText("BLUE SPACE", 72, 1470);
    context.fillText("SHOP WITH CONFIDENCE", 700, 1470);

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

            <article className="flyer-print-sheet mx-auto flex aspect-[210/297] w-full max-w-[480px] flex-col overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-slate-200">
              <div className="relative h-[39%] shrink-0 overflow-hidden bg-blue-800">
                {store?.banner ? (
                  <img src={store.banner} alt={`${store?.business_name || "Store"} banner`} className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,#60a5fa,transparent_40%),linear-gradient(135deg,#0037F1,#0f172a)]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-8">
                  <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-blue-100 sm:text-xs">Blue Space Store</p>
                  <h3 className="mt-2 line-clamp-2 text-2xl font-extrabold leading-tight sm:text-4xl">{store?.business_name || "Your Store"}</h3>
                  {store?.business_location && <p className="mt-2 text-xs font-medium text-white/85 sm:text-sm">{store.business_location}</p>}
                </div>
              </div>

              <div className="relative flex min-h-0 flex-1 flex-col justify-between p-5 sm:p-8">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-blue-700 sm:text-xs">Discover something you’ll love</p>
                  <h4 className="mt-2 max-w-sm text-xl font-extrabold leading-tight text-slate-950 sm:text-3xl">Shop local. Shop direct.</h4>
                  <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-600 sm:text-base">Explore our latest products and shop directly from our store.</p>
                </div>

                <div className="mt-4 flex items-end justify-between gap-3 rounded-2xl bg-slate-50 p-3 sm:gap-5 sm:p-5">
                  <div className="min-w-0 pb-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 sm:text-xs">Scan to shop</p>
                    <p className="mt-2 break-all text-[10px] font-semibold leading-relaxed text-blue-800 sm:text-sm">{storeUrl.replace(/^https?:\/\//, "")}</p>
                    <div className="mt-3 h-1 w-12 rounded-full bg-blue-700 sm:w-16" />
                  </div>
                  <img src={qrUrl} alt={`QR code for ${store?.business_name || "store"}`} className="h-20 w-20 shrink-0 rounded-lg bg-white p-1.5 sm:h-32 sm:w-32 sm:p-2" />
                </div>
                <footer className="mt-3 flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:text-[10px]">
                  <span>Blue Space</span><span>Shop with confidence</span>
                </footer>
              </div>
            </article>

            <div className="flyer-print-controls mx-auto mt-5 flex max-w-[480px] flex-wrap gap-2">
              <button type="button" onClick={printFlyer} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"><Printer size={17} /> Print / Save PDF</button>
              <button type="button" onClick={downloadFlyer} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download size={17} /> PNG</button>
              <button type="button" onClick={shareFlyer} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Share2 size={17} /> Share flyer</button>
              <button type="button" onClick={copyLink} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50" aria-label="Copy store link">{copied ? <Check size={17} /> : <Copy size={17} />}</button>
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
