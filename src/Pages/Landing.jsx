import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AuthModal from "../Components/AuthModal";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, PackageCheck, Pause, Play, Store, Truck } from "lucide-react";
import { API_URL } from "../config";
import { BentoGrid, BentoGridItem } from "../Components/ui/bento-grid";
import { TextGenerateEffect } from "../Components/ui/text-generate-effect";
import HeroVideo from "../assets/herovideo1.mp4";
import HowItWorksVideo from "../assets/iPhone-14-PRO-blue-space-gh.vercel.app-41ed262k5-b7_c.webm";
import cart from "../assets/buying.jpg";
import stockUpLogo from "../assets/Stock Up-logo/vector/default-monochrome-blue.svg";
import {
  HiMenu,
  HiX,
  HiOutlineArrowRight,
  HiOutlineShoppingBag,
  HiOutlineClipboardList,
  HiOutlineChartBar,
  HiOutlineDeviceMobile,
  HiOutlineGlobe,
  HiOutlineCreditCard,
HiOutlinePhone,
  HiOutlineMail,
  HiOutlineUserGroup,
  HiOutlineSparkles,
} from "react-icons/hi";

import {
  FaInstagram,
  FaFacebook,
  FaTwitter,
  FaWhatsapp,
  FaLinkedin,
} from "react-icons/fa6";

const steps = [
  {
    icon: HiOutlineUserGroup,
    title: "Sign Up For Free",
    text: "Create your Blue Space account in minutes. No card, no long forms â€” just your business name and you are ready to go.",
  },
  {
    icon: HiOutlineShoppingBag,
    title: "Add Your Products",
    text: "Upload your items with photos, prices and descriptions. Keep your catalogue organised and looking great for shoppers.",
  },
  {
    icon: HiOutlineClipboardList,
    title: "Share Your Store Link",
    text: "Get a unique link for your shop and share it on WhatsApp, Instagram and TikTok. Customers anywhere in Ghana can browse instantly.",
  },
  {
    icon: HiOutlineChartBar,
    title: "Track & Grow",
    text: "Receive orders, manage deliveries and watch your sales grow with simple analytics. You are always in control.",
  },
];

const socials = [
  { icon: FaInstagram, label: "Instagram", handle: "@bluespaceofficial26", href: "https://www.instagram.com/bluespaceofficial26?igsh=MXgzM3pkZzloYnpqZg%3D%3D&utm_source=qr" },
  { icon: FaFacebook, label: "Facebook", handle: "Blue Space ", href: "https://www.facebook.com/profile.php?id=61592502765679&mibextid=wwXIfr" },
  { icon: FaTwitter, label: "Twitter", handle: "@bluespacegh", href: "" },
  { icon: FaWhatsapp, label: "WhatsApp support", handle: "0539278827", href: "https://wa.me/233539278827?text=Hello%20Blue%20Space%20Support%2C%20I%20need%20help%20with%3A%20" },
  // { icon: FaTiktok, label: "TikTok", handle: "@bluespacegh", href: "#" },
  { icon: FaLinkedin, label: "LinkedIn", handle: "Blue Space", href: "#" },
];

const features = [
  {
    icon: HiOutlineGlobe,
    title: "Your Own Storefront",
    text: "A beautiful store link you own and share across Ghana.",
  },
  {
    icon: HiOutlineDeviceMobile,
    title: "Mobile-First",
    text: "Manage everything easily from your phone, even on slow networks.",
  },
  {
    icon: HiOutlineCreditCard,
    title: "Flexible Payments",
    text: "Mobile Money or cash on delivery- pay your way.",
  },
  {
    icon: HiOutlineSparkles,
    title: "Simple Analytics",
    text: "Know what sells and where, so you grow with confidence.",
  },
];

function SectionHeading({ title, subtitle, light }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="max-w-2xl mx-auto text-center mb-12 lg:mb-16"
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      <h2
        className={`text-3xl sm:text-4xl font-bold mb-4 ${
          light ? "text-white" : "text-gray-900"
        }`}
      >
        {title}
      </h2>
      <p
        className={`text-lg ${light ? "text-blue-100" : "text-gray-500"}`}
      >
        {subtitle}
      </p>
    </motion.div>
  );
}

const MIN_FEATURED_PRODUCTS = 3;

function getBestSellers(products) {
  const sellers = new Map();

  products.forEach((product) => {
    const seller = product.user;
    if (!seller?.link || !seller.business_name || !product.img || product.status === "OUT_OF_STOCK" || Number(product.quantity) <= 0) return;
    const current = sellers.get(seller.link) || {
      id: seller.link,
      name: seller.business_name,
      link: seller.link,
      banner: seller.banner || seller.banner_image || seller.cover_image || null,
      products: [],
      orders: Number(seller.completed_orders_count ?? seller.orders_count ?? seller.order_count ?? seller.sales_count ?? 0),
    };
    current.products.push(product);
    sellers.set(seller.link, current);
  });

  return [...sellers.values()]
    .map((seller) => ({
      ...seller,
      products: seller.products.sort((a, b) => Number(b.quantity || 0) - Number(a.quantity || 0)),
    }))
    .filter((seller) => seller.products.length >= MIN_FEATURED_PRODUCTS)
    .sort((a, b) => b.orders - a.orders || b.products.length - a.products.length)
    .slice(0, 8);
}

function preloadProductImage(src, priority = "auto") {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const image = new Image();
    image.fetchPriority = priority;
    image.decoding = "async";
    const finish = (loaded) => resolve(loaded && image.naturalWidth > 0 ? src : null);
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = src;
    if (image.complete) finish(true);
  });
}

function BestSellersSection({ reduceMotion }) {
  const [sellers, setSellers] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (paused || reduceMotion || sellers.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % sellers.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion, sellers.length]);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/market-products`, { headers: { Accept: "application/json" } })
      .then((response) => {
        if (!response.ok) throw new Error("Seller spotlight is unavailable");
        return response.json();
      })
      .then(async (products) => {
        if (!Array.isArray(products)) {
          if (active) setLoading(false);
          return;
        }
        const candidates = getBestSellers(products);
        if (!candidates.length) {
          if (active) setLoading(false);
          return;
        }

        const readySellers = await Promise.all(candidates.map(async (seller, rank) => {
          let banner = seller.banner;
          if (!banner) {
            try {
              const response = await fetch(`${API_URL}/show-products?link=${encodeURIComponent(seller.link)}`, { headers: { Accept: "application/json" } });
              if (response.ok) {
                const storeData = await response.json();
                banner = storeData.banner || storeData.store?.banner || storeData.store?.banner_image || null;
              }
            } catch {
              banner = null;
            }
          }

          const featuredProducts = await Promise.all(seller.products.slice(0, 6).map(async (product) => ({
            ...product,
            readyImage: await preloadProductImage(product.img),
          })));
          const visibleProducts = featuredProducts.filter((product) => product.readyImage).slice(0, 3);
          if (visibleProducts.length < MIN_FEATURED_PRODUCTS) return null;

          const readyBanner = await preloadProductImage(banner, rank === 0 ? "high" : "auto")
            || visibleProducts[0].readyImage;

          return {
            ...seller,
            banner: readyBanner,
            products: visibleProducts,
            rank,
          };
        }));

        if (active) {
          setSellers(readySellers.filter((seller) => seller?.products.length >= MIN_FEATURED_PRODUCTS));
          setLoading(false);
        }
      })
      .catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (sellers.length || !loading) return undefined;
    const timer = window.setTimeout(() => setLoading(false), 12000);
    return () => window.clearTimeout(timer);
  }, [loading, sellers.length]);

  const move = (step) => setActiveIndex((index) => (index + step + sellers.length) % sellers.length);
  const activeSeller = sellers[activeIndex];
  const formatPrice = (price) => `GH₵ ${Number(price || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <section id="best-sellers" className="overflow-hidden bg-slate-950 py-16 text-white lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 flex flex-col justify-between gap-5 sm:mb-12 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Best sellers on Blue Space</h2>
            <p className="mt-3 text-lg text-slate-400">Discover well stocked stores with products ready to explore.</p>
          </div>
          {sellers.length > 1 && (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPaused((value) => !value)} className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:border-white/40 hover:bg-white/10 hover:text-white" aria-label={paused ? "Play seller slideshow" : "Pause seller slideshow"}>{paused ? <Play size={17} /> : <Pause size={17} />}</button>
              <button type="button" onClick={() => move(-1)} className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:border-white/40 hover:bg-white/10 hover:text-white" aria-label="Previous store"><ChevronLeft size={20} /></button>
              <button type="button" onClick={() => move(1)} className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:border-white/40 hover:bg-white/10 hover:text-white" aria-label="Next store"><ChevronRight size={20} /></button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="h-[27rem] animate-pulse rounded-[2rem] border border-white/10 bg-slate-900 sm:h-[31rem]" aria-label="Loading seller images" />
        ) : activeSeller ? (
          <div
            className="relative overflow-hidden rounded-[2rem] border border-white/20 bg-slate-900 shadow-2xl shadow-black/30"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
            aria-roledescription="carousel"
            aria-label="Best sellers on Blue Space"
          >
            <div className="absolute inset-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={activeSeller.id}
                  src={activeSeller.banner}
                  alt={`${activeSeller.name} store`}
                  className="absolute inset-0 h-full w-full object-cover"
                  initial={reduceMotion ? false : { opacity: 0, scale: 1.025 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
                  fetchPriority="high"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/45 to-slate-950/10" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-slate-950/10" />
            </div>

            <div className="relative grid min-h-[36rem] gap-8 p-5 sm:min-h-[39rem] sm:p-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-end lg:gap-10 lg:p-10">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${activeSeller.id}-details`}
                  className="flex flex-col justify-end"
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: reduceMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-white/85 backdrop-blur-xl">
                    <Store size={14} /> Featured store
                  </span>
                  <h3 className="max-w-xl text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">{activeSeller.name}</h3>
                  <p className="mt-3 max-w-md text-sm leading-6 text-white/80 sm:text-base">Explore popular picks from this store, ready to shop on Blue Space.</p>
                  <Link to={`/store/${encodeURIComponent(activeSeller.link)}?ref=landing`} className="mt-6 inline-flex h-12 w-fit items-center gap-2 rounded-full border border-white/30 bg-white/15 px-5 font-semibold text-white shadow-lg backdrop-blur-xl transition hover:bg-white/25">
                    Visit store <ArrowRight size={17} />
                  </Link>
                </motion.div>
              </AnimatePresence>

              <div className="self-end rounded-[1.6rem] border border-white/25 bg-white/15 p-3 shadow-2xl shadow-slate-950/20 backdrop-blur-2xl sm:p-4">
                <div className="mb-3 flex items-center justify-between px-1">
                  <p className="text-sm font-semibold text-white">Popular picks</p>
                  <span className="text-xs text-white/70">{activeSeller.products.length} products</span>
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${activeSeller.id}-products`}
                    className="grid grid-cols-3 gap-2.5 sm:gap-3"
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : 0.08, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {activeSeller.products.slice(0, 3).map((product) => (
                      <Link key={product.id || product.product_id || product.product_name} to={`/store/${encodeURIComponent(activeSeller.link)}?ref=landing`} className="group min-w-0 overflow-hidden rounded-2xl border border-white/20 bg-slate-950/25 transition hover:bg-slate-950/45">
                        <div className="aspect-square overflow-hidden bg-white/10">
                          <img src={product.readyImage} alt={product.product_name || "Featured product"} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" decoding="async" />
                        </div>
                        <div className="p-2.5 sm:p-3">
                          <p className="truncate text-xs font-medium text-white sm:text-sm">{product.product_name}</p>
                          <p className="mt-1 truncate text-xs font-bold text-white/85 sm:text-sm">{formatPrice(product.price)}</p>
                        </div>
                      </Link>
                    ))}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-gray-200 bg-slate-50 px-6 py-12 text-center text-gray-500">Explore the marketplace to discover stores and products.</div>
        )}
        {sellers.length > 1 && (
          <div className="mt-5 flex items-center justify-center gap-2" aria-label="Choose a featured store">
            {sellers.map((seller, index) => (
              <button key={seller.id} type="button" onClick={() => setActiveIndex(index)} aria-label={`Show ${seller.name}`} aria-current={index === activeIndex ? "true" : undefined} className={`h-2.5 rounded-full transition-all duration-500 ${index === activeIndex ? "w-8 bg-blue-400" : "w-2.5 bg-slate-600 hover:bg-slate-400"}`} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
// authMode: "login" | "register" opens the sign in / sign up modal over the page (routes /login, /register).
function Landing({ authMode }) {
  const [openMenu, setOpenMenu] = useState(false);
  const reduceMotion = useReducedMotion();

  const navItems = [
    { href: "#how", label: "How It Works" },
    { href: "#features", label: "Features" },
    { href: "#best-sellers", label: "Best Sellers" },
    { href: "#stock-up", label: "Stock Up" },
    { href: "#contact", label: "Contact" },
  ];

  return (
<div className="min-h-screen bg-slate-50 text-gray-900 antialiased">
      <motion.header
        className="fixed top-4 inset-x-4 z-50 mx-auto max-w-6xl"
        initial={reduceMotion ? false : { opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="rounded-full border border-gray-200 bg-white/40 px-4 py-2.5 shadow-sm backdrop-blur-md sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <a href="#" className="shrink-0 font-bold text-blue-600">Blue Space</a>
            <nav className="hidden items-center gap-6 text-sm font-medium text-gray-600 lg:flex">
              {navItems.map((item) => <a key={item.label} href={item.href} className="transition-colors hover:text-blue-600">{item.label}</a>)}
            </nav>
            <div className="hidden items-center gap-3 lg:flex">
              <Link to="/login" className="text-sm font-medium text-gray-700 transition-colors hover:text-blue-600">Sign In</Link>
              <Link to="/register" className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700">Get Started <HiOutlineArrowRight className="h-4 w-4" /></Link>
            </div>
            <button type="button" onClick={() => setOpenMenu((value) => !value)} className="rounded-full p-2 text-gray-900 transition hover:bg-gray-100 lg:hidden" aria-label="Toggle menu" aria-expanded={openMenu}>
              {openMenu ? <HiX className="h-6 w-6" /> : <HiMenu className="h-6 w-6" />}
            </button>
          </div>
        </div>
        <AnimatePresence initial={false}>
          {openMenu && (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-x-0 top-full mt-3 rounded-3xl border border-gray-100 bg-white p-4 shadow-lg lg:hidden"
            >
              {navItems.map((item) => <a key={item.label} href={item.href} onClick={() => setOpenMenu(false)} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-blue-600">{item.label}</a>)}
              <div className="mt-3 flex gap-2 border-t border-gray-100 pt-3">
                <Link to="/login" onClick={() => setOpenMenu(false)} className="flex-1 rounded-full border border-gray-200 px-4 py-2.5 text-center text-sm font-medium text-gray-700 transition hover:bg-gray-50">Sign In</Link>
                <Link to="/register" onClick={() => setOpenMenu(false)} className="flex-1 rounded-full bg-blue-600 px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-blue-700">Get Started</Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

{/* Hero */}
      <section className="relative min-h-screen flex items-center overflow-hidden bg-gray-900">
        <div className="absolute inset-0 z-0">
          <motion.video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover object-center animate-hero-zoom"
            initial={reduceMotion ? false : { scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.4, ease: "easeOut" }}
          >
            <source src={HeroVideo} type="video/mp4" />
            Your browser does not support the video tag.
          </motion.video>
        </div>
        <div className="absolute inset-0 bg-black/50" />

        <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-24 w-full">
          <motion.div
            className="max-w-2xl text-white animate-fade-in-up"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: {
                transition: { staggerChildren: reduceMotion ? 0 : 0.12, delayChildren: 0.15 },
              },
            }}
          >
            {/* <span className="inline-flex items-center gap-2 text-sm font-semibold text-blue-200 bg-white/10 backdrop-blur-sm px-4 py-1.5 rounded-full mb-6">
              <HiOutlineGlobe className="h-4 w-4" />
              Made for Ghana's businesses
            </span> */}
            <TextGenerateEffect
              as="h1"
              words="One Sign Up. One Link. Unlimited Possibilities"
              highlightWords={["Link."]}
              className="mb-6 max-w-2xl text-4xl leading-tight text-white sm:text-5xl xl:text-6xl"
              duration={0.38}
            />
            <motion.p
              className="text-lg text-gray-200 mb-8 max-w-xl"
              variants={{
                hidden: { opacity: 0, y: 18 },
                visible: { opacity: 1, y: 0 },
              }}
              transition={{ duration: 0.6 }}
            >
              Blue Space is here to grow your business online. The fear of
              spending too much on websites is over. With just a sign up, you
              can serve your customers anywhere in Ghana.
            </motion.p>
            <motion.div
              className="flex flex-col sm:flex-row gap-3"
              variants={{
                hidden: { opacity: 0, y: 14 },
                visible: { opacity: 1, y: 0 },
              }}
              transition={{ duration: 0.55 }}
            >
              <motion.a
                href="/register"
                className="inline-flex items-center justify-center gap-2 bg-white text-gray-900 px-7 py-3.5 rounded-full font-semibold hover:bg-blue-50 transition-colors"
                whileHover={reduceMotion ? undefined : { y: -3, scale: 1.04 }}
                whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              >
                Get Your Store Now
                <HiOutlineArrowRight className="h-5 w-5" />
              </motion.a>
              <motion.a
                href="#how"
                className="inline-flex items-center justify-center gap-2 bg-white/10 text-white border border-white/30 px-7 py-3.5 rounded-full font-semibold hover:bg-white/20 transition-colors"
                whileHover={reduceMotion ? undefined : { y: -3, scale: 1.03 }}
                whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              >
                See How It Works
              </motion.a>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <BestSellersSection reduceMotion={reduceMotion} />

{/* How It Works - four hero sections */}
      <section id="how" className="py-16 lg:py-24 bg-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            light
            title="How It Works"
            subtitle="How I started â€” and how you can too. Simple, no technical skills needed."
          />

          <BentoGrid className="!max-w-none md:auto-rows-[15rem] md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <BentoGridItem
                key={step.title}
                className="border-blue-100 bg-white"
                icon={<div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-600 text-white"><step.icon className="h-6 w-6" /></div>}
                title={step.title}
                description={step.text}
                header={<span className="text-sm font-semibold text-blue-600">{String(index + 1).padStart(2, "0")}</span>}
              />
            ))}
          </BentoGrid>

        </div>
      </section>

      <section
        aria-labelledby="walkthrough-heading"
        className="bg-slate-50 py-16 lg:py-24"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:px-8">
          <div className="max-w-lg">
            <h2
              id="walkthrough-heading"
              className="mb-4 text-2xl font-bold text-gray-900 sm:text-3xl"
            >
              See Blue Space in action
            </h2>
            <p className="leading-relaxed text-gray-500">
              Take a quick tour of the experience and see how simple it is to
              bring your business online.
            </p>
          </div>

          <div className="flex justify-center overflow-hidden rounded-3xl bg-gray-900 p-2 shadow-xl ring-1 ring-gray-900/10 sm:p-3">
            <video
              className="block aspect-[734/1496] h-auto max-h-[75vh] w-full max-w-[26rem] rounded-2xl object-contain"
              autoPlay
              controls
              loop
              muted
              playsInline
              preload="metadata"
              aria-label="Blue Space walkthrough"
            >
              <source src={HowItWorksVideo} type="video/webm" />
              Your browser does not support the video tag.
            </video>
          </div>
        </div>
      </section>

{/* Why Choose Us / Features hero */}
      <section id="features" className="bg-slate-50 py-16 lg:py-24">
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <SectionHeading title="Why Choose Us" subtitle="Everything you need to run a modern online shop, kept beautifully simple." />
    <BentoGrid className="!max-w-none md:auto-rows-[16rem] lg:grid-cols-4">
      <BentoGridItem
        className="md:col-span-2 lg:col-span-2"
        header={<div className="h-36 overflow-hidden rounded-2xl bg-slate-100 md:h-40"><img src={cart} alt="A customer browsing products" className="h-full w-full object-cover" /></div>}
        title="Built around the way Ghana does business"
        description="From market traders in Accra to boutiques in Kumasi, Blue Space adapts to how you already sell."
      />
      {features.map((feature) => (
        <BentoGridItem
          key={feature.title}
          icon={<div className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-50 text-blue-600"><feature.icon className="h-5 w-5" /></div>}
          title={feature.title}
          description={feature.text}
        />
      ))}
    </BentoGrid>
  </div>
</section>
      <section id="stock-up" className="overflow-hidden bg-blue-600 py-16 text-white lg:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <img src={stockUpLogo} alt="Stock Up" className="mb-7 h-9 w-36 object-contain object-left brightness-0 invert" />
            <h2 className="max-w-xl text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">Source products and grow your store.</h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-blue-100">
              Stock Up connects retailers with suppliers and makes it easy to add products to your online store. Find products to resell and keep your catalogue moving.
            </p>
            <Link to="/stock-up" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-blue-700 transition hover:bg-blue-50">
              Explore Stock Up <ArrowRight size={18} />
            </Link>
          </motion.div>

          <BentoGrid className="!max-w-none md:auto-rows-[13rem] md:grid-cols-3">
            {[
              { icon: Store, title: "Meet suppliers", text: "Browse products from enterprise stores." },
              { icon: PackageCheck, title: "Build your range", text: "Choose products that fit your customers." },
              { icon: Truck, title: "Keep moving", text: "Manage sourcing and selling in one place." },
            ].map((item) => (
              <BentoGridItem
                key={item.title}
                className="border-white/70 bg-white"
                icon={<div className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-50 text-blue-700"><item.icon className="h-5 w-5" strokeWidth={1.8} /></div>}
                title={item.title}
                description={item.text}
              />
            ))}
          </BentoGrid>
        </div>
      </section>

{/* Contact hero */}
      <section id="contact" className="py-16 lg:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
<SectionHeading
            title="Let's Stay Connected"
            subtitle="Follow us on social media and reach out â€” we'd love to hear from you."
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
            {/* Social handles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {socials.map((s, idx) => (
                <motion.a
                  key={s.label}
                  href={s.href}
                  className="flex items-center gap-4 bg-white border border-gray-200 rounded-2xl p-4 hover:-translate-y-1 hover:border-blue-200 hover:shadow-md transition-all duration-300"
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  whileHover={reduceMotion ? undefined : { y: -4, scale: 1.015 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="h-11 w-11 shrink-0 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 text-sm">
                      {s.label}
                    </p>
                    <p className="text-xs text-gray-400 truncate">{s.handle}</p>
                  </div>
                </motion.a>
              ))}
            </div>

{/* Contact info */}
            <div className="space-y-4">
              <div className="flex items-start gap-4 bg-white border border-gray-200 rounded-2xl p-4">
                <div className="h-11 w-11 shrink-0 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <HiOutlinePhone className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Call Us</p>
                  <a href="tel:+233539278827" className="text-sm text-gray-500">+233539278827</a>
                </div>
              </div>
              <div className="flex items-start gap-4 bg-white border border-gray-200 rounded-2xl p-4">
                <div className="h-11 w-11 shrink-0 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <HiOutlineMail className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Email Us</p>
                  <p className="text-sm text-gray-500">bluespacegh00@gmail.com</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 lg:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="bg-blue-600 rounded-3xl p-8 sm:p-12 text-center"
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Ready to grow your business online?
            </h2>
            <p className="text-blue-100 mb-8 max-w-xl mx-auto">
              Join Ghanaian vendors who are already selling more with Blue
              Space. It only takes a few minutes to get started.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 bg-white text-blue-700 px-7 py-3.5 rounded-full font-semibold hover:bg-blue-50 transition-colors"
              >
                Create Free Store
                <HiOutlineArrowRight className="h-5 w-5" />
              </Link>
              <a
                href="#contact"
                className="inline-flex items-center justify-center gap-2 bg-blue-700 text-white px-7 py-3.5 rounded-full font-semibold hover:bg-blue-800 transition-colors"
              >
                Talk to Us
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">
            <div className="sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <span className="h-8 w-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold">
                  B
                </span>
                <span className="text-lg font-bold text-white">Blue Space</span>
              </div>
              <p className="text-sm leading-relaxed">
                Empowering Ghanaian entrepreneurs with simple technology to
                start, run and grow their online business.
              </p>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Product</h4>
              <ul className="space-y-2.5 text-sm">
                <li><a href="#how" className="hover:text-white transition-colors">How It Works</a></li>
                <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#best-sellers" className="hover:text-white transition-colors">Best Sellers</a></li>
                <li><a href="#stock-up" className="hover:text-white transition-colors">Stock Up</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Company</h4>
              <ul className="space-y-2.5 text-sm">
                <li><a href="#contact" className="hover:text-white transition-colors">Contact</a></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Sign In</Link></li>
                <li><Link to="/register" className="hover:text-white transition-colors">Get Started</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Follow us</h4>
              <div className="flex flex-wrap gap-3">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    aria-label={s.label}
                    className="h-10 w-10 rounded-full bg-gray-800 text-gray-300 flex items-center justify-center hover:bg-blue-600 hover:text-white transition-colors"
                  >
                    <s.icon className="h-5 w-5" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
            <p>Â© {new Date().getFullYear()} Blue Space. Made in Ghana ðŸ‡¬ðŸ‡­</p>
            <div className="flex items-center gap-5">
              <a href="/privacy" className="hover:text-white transition-colors">Privacy</a>
              <a href="/terms" className="hover:text-white transition-colors">Terms</a>
            </div>
          </div>
        </div>
      </footer>
      {authMode && <AuthModal mode={authMode} />}
    </div>
  );
}

export default Landing;

