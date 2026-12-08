import { useState } from "react";
import { Link } from "react-router-dom";
import AuthModal from "../Components/AuthModal";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import HeroVideo from "../assets/herovideo.mp4";
import cart from "../assets/buying.jpg";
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
  HiOutlineCheckCircle,
  HiOutlinePhone,
  HiOutlineMail,
  HiOutlineUserGroup,
  HiOutlineSparkles,
  HiOutlineGift,
  HiOutlineShare,
  HiOutlineLocationMarker,
  HiOutlineShieldCheck,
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
    text: "Create your Blue Space account in minutes. No card, no long forms — just your business name and you are ready to go.",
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

// authMode: "login" | "register" opens the sign in / sign up modal over the page (routes /login, /register).
function Landing({ authMode }) {
  const [openMenu, setOpenMenu] = useState(false);
  const reduceMotion = useReducedMotion();

  const navItems = [
    { href: "#how", label: "How It Works" },
    { href: "#features", label: "Features" },
    { href: "#buy-for-me", label: "Buy for me" },
    { href: "#payments", label: "Payments" },
    { href: "#contact", label: "Contact" },
  ];

  return (
<div className="min-h-screen bg-slate-50 text-gray-900 antialiased">
{/* Header */}
      <motion.header
        className="fixed top-4 inset-x-4 max-w-6xl mx-auto z-50"
        initial={reduceMotion ? false : { opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Header bar (stays fixed height) */}
        <div className="bg-white/40 backdrop-blur-md border border-gray-200 rounded-full shadow-sm px-4 sm:px-6 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <a href="#" className="flex shrink-0 items-center gap-2 font-bold text-blue-600">
              Blue Space
            </a>

            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-gray-600">
              {navItems.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="hover:text-blue-600 transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="hidden lg:flex items-center gap-3">
              <Link
                to="/login"
                className="text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-blue-600 px-5 py-2.5 rounded-full hover:bg-blue-700 transition-colors"
              >
                Get Started
                <HiOutlineArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setOpenMenu((v) => !v)}
              className="lg:hidden text-gray-900 p-2 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Toggle menu"
            >
              {openMenu ? <HiX className="h-6 w-6" /> : <HiMenu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown (rendered below the bar, doesn't stretch the bar) */}
        <AnimatePresence initial={false}>
        {openMenu && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="absolute top-full right-0 left-0 mt-3 lg:hidden bg-white rounded-3xl border border-gray-100 shadow-lg p-4"
          >
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setOpenMenu(false)}
                className="block px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-blue-600 transition-colors"
              >
                {item.label}
              </a>
            ))}
            <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
              <Link
                to="/login"
                className="flex-1 text-center text-sm font-medium text-gray-700 border border-gray-200 px-4 py-2.5 rounded-full hover:bg-gray-50 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="flex-1 text-center text-sm font-medium text-white bg-blue-600 px-4 py-2.5 rounded-full hover:bg-blue-700 transition-colors"
              >
                Get Started
              </Link>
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
            <motion.h1
              className="text-4xl sm:text-5xl xl:text-6xl font-bold leading-tight mb-6"
              variants={{
                hidden: { opacity: 0, y: 26 },
                visible: { opacity: 1, y: 0 },
              }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              One Sign Up. <span className="text-blue-500">One Link.</span>
              <br />
              Unlimited Possibilities
            </motion.h1>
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

{/* How It Works - four hero sections */}
      <section id="how" className="py-16 lg:py-24 bg-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            light
            title="How It Works"
            subtitle="How I started — and how you can too. Simple, no technical skills needed."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {steps.map((step, idx) => (
              <motion.div
                key={step.title}
                className="flex gap-5 bg-white border border-blue-100 rounded-3xl p-6 sm:p-8 hover:shadow-xl transition-shadow duration-300"
                initial={reduceMotion ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                whileHover={reduceMotion ? undefined : { y: -6, scale: 1.015 }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="shrink-0">
                  <motion.div
                    className="h-14 w-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center"
                    whileHover={reduceMotion ? undefined : { rotate: [0, -8, 8, 0] }}
                    transition={{ duration: 0.45 }}
                  >
                    <step.icon className="h-7 w-7" />
                  </motion.div>
                </div>
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                      Step {idx + 1}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-gray-500 leading-relaxed">{step.text}</p>
                </div>
              </motion.div>
            ))}
          </div>

        </div>
      </section>

{/* Why Choose Us / Features hero */}
      <section id="features" className="py-16 lg:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
<SectionHeading
            title="Why Choose Us"
            subtitle="Everything you need to run a modern online shop, kept beautifully simple."
          />

          <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            <div className="animate-slide-in-left">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">
                Built around the way Ghana does business
              </h3>
              <p className="text-gray-500 mb-6 leading-relaxed">
                From market traders in Accra to boutiques in Kumasi, Blue Space
                adapts to how you already sell. No complicated tools — just a
                simple way to take your shop online.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {features.map((f) => (
                  <motion.div
                    key={f.title}
                    className="bg-white border border-gray-200 rounded-2xl p-5 hover:shadow-md transition-shadow duration-300"
                    initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    whileHover={reduceMotion ? undefined : { y: -5, scale: 1.02 }}
                    transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                      <f.icon className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-gray-900 text-sm mb-1">
                      {f.title}
                    </h4>
                    <p className="text-xs text-gray-500">{f.text}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="animate-slide-in-right">
              <motion.div
                className="bg-white border border-gray-200 rounded-3xl shadow-sm overflow-hidden"
                initial={reduceMotion ? false : { opacity: 0, x: 28 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                whileHover={reduceMotion ? undefined : { y: -5 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <img
                  src={cart}
                  alt="Blue Space quality services"
                  className="w-full h-64 sm:h-80 object-cover"
                />
                <div className="p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <HiOutlineCheckCircle className="h-5 w-5 text-blue-600" />
                    <span className="font-semibold text-gray-900">
                      Quality you can rely on
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    We keep things simple so you can focus on what matters —
                    serving your customers and growing your business.
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

{/* Buy for me feature */}
      <section id="buy-for-me" className="overflow-hidden bg-slate-950 py-16 text-white lg:py-24">
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <motion.div
            className="relative z-10"
            initial={reduceMotion ? false : { opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-4 py-2 text-sm font-semibold text-blue-200">
              <HiOutlineGift className="h-4 w-4" />
              A little help goes a long way
            </span>
            <h2 className="max-w-xl text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              Love the cart. Let someone else{" "}
              <span className="text-blue-400">pick up the tab.</span>
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              With Buy for me, share your order with someone you trust. They can
              pay securely with Mobile Money, while your items are delivered
              straight to you.
            </p>

            <div className="mt-9 space-y-5">
              {[
                {
                  icon: HiOutlineShoppingBag,
                  title: "Fill your cart",
                  text: "Choose what you want from any Blue Space store.",
                },
                {
                  icon: HiOutlineShare,
                  title: "Share your request",
                  text: "Add delivery details and a note, then send your personal link.",
                },
                {
                  icon: HiOutlineCreditCard,
                  title: "They pay, you get it",
                  text: "Your supporter checks out with MoMo and the order comes to you.",
                },
              ].map((step, index) => (
                <motion.div
                  key={step.title}
                  className="flex items-start gap-4"
                  initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ duration: 0.45, delay: index * 0.1 }}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-blue-300 ring-1 ring-inset ring-white/10">
                    <step.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">{step.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.a
              href="#how"
              className="mt-9 inline-flex items-center gap-2 rounded-full bg-blue-500 px-6 py-3 font-semibold text-white shadow-lg shadow-blue-950/30 transition-colors hover:bg-blue-400"
              whileHover={reduceMotion ? undefined : { y: -3, scale: 1.02 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            >
              See how Blue Space works
              <HiOutlineArrowRight className="h-5 w-5" />
            </motion.a>
          </motion.div>

          <motion.div
            className="relative z-10 mx-auto min-w-0 w-full max-w-md"
            initial={reduceMotion ? false : { opacity: 0, y: 24, rotate: 2 }}
            whileInView={{ opacity: 1, y: 0, rotate: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="relative min-w-0 overflow-hidden rounded-3xl border border-white/10 bg-white p-4 text-slate-900 shadow-2xl shadow-black/30 sm:rounded-[2rem] sm:p-7">
              <div className="flex min-w-0 items-center justify-between gap-3 border-b border-slate-100 pb-4 sm:pb-5">
                <div>
                  <p className="text-sm font-bold">A little help?</p>
                  <p className="mt-1 text-xs text-slate-500">Your shared order is ready</p>
                </div>
                <motion.span
                  className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-50 text-blue-600"
                  animate={reduceMotion ? undefined : { rotate: [0, -8, 8, 0] }}
                  transition={{ duration: 4, repeat: Infinity, repeatDelay: 1.5 }}
                >
                  <HiOutlineGift className="h-6 w-6" />
                </motion.span>
              </div>

              <div className="space-y-3 py-4 sm:space-y-4 sm:py-5">
                <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-slate-50 p-3 sm:p-4">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-blue-600 shadow-sm">
                    <HiOutlineShare className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Your personal link</p>
                    <p className="mt-1 truncate text-xs text-slate-500">bluespace.store/buy-for-me/...</p>
                  </div>
                  <HiOutlineCheckCircle className="h-5 w-5 shrink-0 text-emerald-500" />
                </div>

                <div className="min-w-0 rounded-2xl border border-slate-100 p-3 sm:p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Order summary</p>
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">3 items</span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {[
                      ["Everyday essentials", "GH₵ 120.00"],
                      ["Delivery", "Calculated at checkout"],
                    ].map(([label, amount]) => (
                      <div key={label} className="flex min-w-0 justify-between gap-3 text-xs">
                        <span className="min-w-0 text-slate-500">{label}</span>
                        <span className="max-w-[58%] text-right font-medium text-slate-700">{amount}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-4">
                    <span className="text-sm font-semibold">Your supporter pays</span>
                    <span className="text-base font-bold text-blue-700 sm:text-lg">with MoMo</span>
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-blue-50 p-3 sm:p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-blue-600">
                    <HiOutlineLocationMarker className="h-5 w-5" />
                  </span>
                  <p className="text-xs leading-relaxed text-blue-900">
                    <span className="font-semibold">Delivered to you.</span>{" "}
                    Your supporter pays; your delivery details stay on the order.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <HiOutlineCheckCircle className="h-4 w-4 text-emerald-500" />
                A simple way to share the love
              </div>
            </div>
          </motion.div>
        </div>
      </section>

{/* Payment reliability */}
      <section id="payments" className="bg-slate-50 py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            title="Payments designed for peace of mind"
            subtitle="Clear checkout, trusted payment options, and updates that help you know where your order stands."
          />

          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: HiOutlineCreditCard,
                title: "Secure MoMo checkout",
                text: "Pay through Blue Space checkout, with your payment connected to the order you placed.",
              },
              {
                icon: HiOutlineShieldCheck,
                title: "Funds released after delivery",
                text: "For Mobile Money orders, payment is held until your package arrives and you confirm delivery.",
              },
              {
                icon: HiOutlineCheckCircle,
                title: "Pay on Delivery when available",
                text: "Some eligible stores and orders let you pay the seller at handoff. If available, you'll see it at checkout.",
              },
            ].map((item, index) => (
              <motion.article
                key={item.title}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7"
                initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                whileHover={reduceMotion ? undefined : { y: -5 }}
                transition={{ duration: 0.5, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600">
                  <item.icon className="h-6 w-6" />
                </span>
                <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.text}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

{/* Contact hero */}
      <section id="contact" className="py-16 lg:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
<SectionHeading
            title="Let's Stay Connected"
            subtitle="Follow us on social media and reach out — we'd love to hear from you."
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
                  <a href="tel:+233539378827" className="text-sm text-gray-500">+233539278827</a>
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
                <li><a href="#buy-for-me" className="hover:text-white transition-colors">Buy for me</a></li>
                <li><a href="#payments" className="hover:text-white transition-colors">Payments</a></li>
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
            <p>© {new Date().getFullYear()} Blue Space. Made in Ghana 🇬🇭</p>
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
