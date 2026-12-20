import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Gift,
  Info,
  LoaderCircle,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "../../toast";
import { apiFetch } from "../../api";
import { FaWhatsapp } from "react-icons/fa";
import { trackStoreEvent } from "../../storeTracking";
import { API_URL } from "../../config";

const DETAILS_STORAGE_KEY = "bs_checkout_details";

const formatMoney = (value) =>
  `GH₵ ${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const getAvailableQuantity = (item) =>
  Math.max(0, Number(item.availableQuantity ?? item.stock_quantity ?? item.quantity) || 0);

// Ghana mobile numbers: 0XXXXXXXXX or 233XXXXXXXXX (spaces, dashes and "+" allowed).
const isValidPhone = (value) => /^(0\d{9}|233\d{9})$/.test(value.replace(/[\s\-+()]/g, ""));

// A returning shopper's delivery details are a per-browser convenience only.
function loadSavedDetails() {
  try {
    const saved = JSON.parse(localStorage.getItem(DETAILS_STORAGE_KEY) || "null");
    return saved && typeof saved === "object" ? saved : null;
  } catch {
    return null;
  }
}

function Field({ id, label, error, optional, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-sm font-medium text-slate-700">
        {label}
        {optional && <span className="text-xs font-normal text-slate-400">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

const inputClass = (hasError) =>
  `h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
    hasError ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-blue-400 focus:ring-blue-100"
  }`;

const Cart = ({ setOpenCart, cart, setCart, storeSlug, storeName, storeData }) => {
  const [savedDetails] = useState(loadSavedDetails);
  const [step, setStep] = useState(1); // 1: items, 2: delivery details, 3: Buy for me link
  const [mode, setMode] = useState("self"); // "self" pays now, "buyForMe" shares a link for someone else to pay
  const [message, setMessage] = useState("");
  const [shareUrl, setShareUrl] = useState(null);
  const [copied, setCopied] = useState(false);
  const [customer, setCustomer] = useState(savedDetails?.customer || "");
  const [phone, setPhone] = useState(savedDetails?.phone || "");
  const [deliveryTo, setDeliveryTo] = useState(savedDetails?.deliveryTo || "");
  const [notes, setNotes] = useState("");
  const [rememberDetails, setRememberDetails] = useState(true);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("MOMO");
  const [buyerAuthenticated, setBuyerAuthenticated] = useState(localStorage.getItem("role") === "BUYER");
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", phone: "", password: "", passwordConfirmation: "" });
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  function normalizePhone(value) {
    const digits = value.replace(/[\s\-+()]/g, "");
    return digits.startsWith("0") ? `233${digits.slice(1)}` : digits;
  }

  async function authenticateBuyer() {
    if (authLoading) return;
    setAuthLoading(true);
    setAuthError("");

    const phoneNumber = normalizePhone(authForm.phone.trim());
    const registering = authMode === "register";
    const nameParts = authForm.name.trim().split(/\s+/).filter(Boolean);

    if (!/^233\d{9}$/.test(phoneNumber)) {
      setAuthError("Enter a valid Ghana phone number.");
      setAuthLoading(false);
      return;
    }
    if (registering && (nameParts.length < 2 || authForm.password !== authForm.passwordConfirmation)) {
      setAuthError(nameParts.length < 2 ? "Enter your first and last name." : "Your passwords do not match.");
      setAuthLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}${registering ? "/buyer/register" : "/buyer/login"}`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(registering
          ? {
              first_name: nameParts[0],
              last_name: nameParts.slice(1).join(" "),
              phone_number: phoneNumber,
              password: authForm.password,
              password_confirmation: authForm.passwordConfirmation,
            }
          : { phone_number: phoneNumber, password: authForm.password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const validationMessage = result?.errors && Object.values(result.errors).flat()[0];
        throw new Error(validationMessage || result?.message || "Unable to sign in.");
      }

      localStorage.setItem("token", result.token);
      localStorage.setItem("role", "BUYER");
      localStorage.setItem("first_name", result.user.first_name || "");
      localStorage.setItem("slug", "");
      localStorage.setItem("business", "");
      setBuyerAuthenticated(true);
      setCustomer([result.user.first_name, result.user.last_name].filter(Boolean).join(" "));
      setPhone(result.user.phone_number || phoneNumber);
      toast.success(registering ? "Buyer account created." : "Signed in successfully.");
    } catch (error) {
      setAuthError(error.message || "Unable to sign in.");
    } finally {
      setAuthLoading(false);
    }
  }

  const close = () => {
    if (!loading) setOpenCart(false);
  };

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape" && !loading) setOpenCart(false);
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [loading, setOpenCart]);

  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    let active = true;
    apiFetch("/user")
      .then(({ user }) => {
        if (!active) return;
        const isBuyer = user?.role === "BUYER";
        setBuyerAuthenticated(isBuyer);
        localStorage.setItem("role", user?.role || "");
        if (isBuyer) {
          setCustomer([user.first_name, user.last_name].filter(Boolean).join(" "));
          setPhone(user.phone_number || "");
          setAuthForm((current) => ({ ...current, phone: user.phone_number || "" }));
        }
      })
      .catch(() => {
        if (active) setBuyerAuthenticated(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const serviceFee = Math.min(Math.round(subtotal * 0.02 * 100) / 100, 5);
  const total = subtotal + serviceFee;

  // Typing in a field clears that field's error.
  function fieldSetter(setter, key) {
    return (event) => {
      setter(event.target.value);
      if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    };
  }

  function changeQuantity(itemId, delta) {
    const item = cart.find((cartItem) => cartItem.id === itemId);
    if (!item) return;
    const next = item.quantity + delta;
    if (next < 1) {
      removeItem(itemId);
      return;
    }
    const available = getAvailableQuantity(item);
    if (next > available) {
      toast.warning(`Only ${available} ${available === 1 ? "item" : "items"} available`);
      return;
    }
    setCart((prev) => prev.map((cartItem) => (cartItem.id === itemId ? { ...cartItem, quantity: next } : cartItem)));
  }

  function removeItem(itemId) {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  }

  function validate() {
    const nextErrors = {};
    if (customer.trim().length < 2) nextErrors.customer = "Enter your full name.";
    if (!isValidPhone(phone)) nextErrors.phone = "Enter a valid Ghana number, e.g. 024 123 4567.";
    if (deliveryTo.trim().length < 3) nextErrors.deliveryTo = "Tell the seller where to deliver.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading || cart.length === 0) return;
    if (!validate()) return;
    if (mode === "buyForMe") {
      createShareLink();
      return;
    }

    rememberCheckoutDetails();
    setLoading(true);
    trackStoreEvent(storeSlug, "checkout_started");
    try {
      // MoMo checkout redirects to the payment provider; Payment on Delivery goes to the success page.
      let guestAccessToken = localStorage.getItem("bs_guest_order_secret");
      if (!buyerAuthenticated && !guestAccessToken) {
        const bytes = new Uint8Array(32);
        crypto.getRandomValues(bytes);
        guestAccessToken = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
        localStorage.setItem("bs_guest_order_secret", guestAccessToken);
      }
      if (!buyerAuthenticated) localStorage.setItem("bs_guest_phone", phone.trim());
      const result = await apiFetch(buyerAuthenticated ? "/buyer/orders" : "/store/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customer.trim(),
          phone_number: phone.trim(),
          delivery_to: deliveryTo.trim(),
          additional_notes: notes.trim(),
          payment_method: checkoutPaymentMethod,
          ...(!buyerAuthenticated ? { guest_access_token: guestAccessToken } : {}),
          store_id: storeData?.store_id,
          items: cart.map((item) => ({ product_id: item.id, quantity: item.quantity, ...(item.reseller_listing_id ? { reseller_listing_id: item.reseller_listing_id } : {}) })),
        }),
      });
      setCart([]);
      setOpenCart(false);
      if (checkoutPaymentMethod === "CASH") {
        const query = new URLSearchParams({
          order: result.order.id,
          mode: "COD",
        });
        if (storeSlug) query.set("store", storeSlug);
        window.location.assign(`/success?${query.toString()}`);
      }
    } catch (err) {
      toast.error(err.message || "Failed to place order");
      setLoading(false);
    }
  }

  function rememberCheckoutDetails() {
    try {
      if (rememberDetails) {
        localStorage.setItem(DETAILS_STORAGE_KEY, JSON.stringify({ customer, phone, deliveryTo }));
      } else {
        localStorage.removeItem(DETAILS_STORAGE_KEY);
      }
    } catch {
      // Storage unavailable; details just won't be remembered.
    }
  }

  async function createShareLink() {
    rememberCheckoutDetails();
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/shared-carts`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          store: storeSlug,
          customer_name: customer.trim(),
          phone_number: phone.trim(),
          delivery_to: deliveryTo.trim(),
          additional_notes: notes.trim(),
          message: message.trim(),
          items: cart.map((item) => ({ product_id: item.id, quantity: item.quantity, ...(item.reseller_listing_id ? { reseller_listing_id: item.reseller_listing_id } : {}) })),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || "Couldn't create your link. Please try again.");
      setShareUrl(`${window.location.origin}/buy-for-me/${result.token}`);
      setStep(3);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function copyShareUrl() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy the link");
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: `Pay for my ${storeName || "Blue Space"} order`, text: shareText(), url: shareUrl });
    } catch {
      // Share sheet dismissed.
    }
  }

  const shareText = () =>
    `Hi! Could you help me pay for my order from ${storeName || "a Blue Space store"}? It's ${formatMoney(total)}. You can pay securely with MoMo here:`;

  function startCheckout(nextMode) {
    setMode(nextMode);
    setErrors({});
    setStep(2);
  }

  const isBuyForMe = mode === "buyForMe";
  const codAvailable = Boolean(storeData?.cod_available) && subtotal >= 20;
  const checkoutPaymentMethod = paymentMethod === "CASH" && codAvailable ? "CASH" : "MOMO";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-slate-950/50 backdrop-blur-sm sm:items-stretch"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <form
        onSubmit={step === 1 ? (event) => { event.preventDefault(); startCheckout("self"); } : handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        noValidate
        className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-modal-in sm:max-h-none sm:max-w-md sm:rounded-none sm:rounded-l-3xl"
      >
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          {step === 2 && (
            <button
              type="button"
              onClick={() => setStep(1)}
              aria-label="Back to cart"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <h2 id="cart-title" className="text-lg font-bold text-slate-900">
              {step === 1 ? "Your cart" : step === 3 ? "Share your link" : isBuyForMe ? "Buy for me" : "Delivery details"}
            </h2>
            <p className="truncate text-xs text-slate-500">
              {step === 1
                ? `${itemCount} ${itemCount === 1 ? "item" : "items"}${storeName ? ` from ${storeName}` : ""}`
                : step === 3
                  ? "Send it to whoever is paying for your order"
                  : isBuyForMe
                    ? "Where should your order be delivered?"
                    : "Step 2 of 2 · Then pay with Mobile Money"}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close cart"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>

        {/* Progress */}
        <div className="flex gap-1.5 px-5 pt-3" aria-hidden="true">
          <span className="h-1 flex-1 rounded-full bg-blue-600" />
          <span className={`h-1 flex-1 rounded-full transition ${step >= 2 ? "bg-blue-600" : "bg-slate-200"}`} />
          {isBuyForMe && <span className={`h-1 flex-1 rounded-full transition ${step === 3 ? "bg-blue-600" : "bg-slate-200"}`} />}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {step === 3 ? (
            <div className="flex flex-col items-center py-4 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Gift size={26} />
              </span>
              <h3 className="mt-4 text-base font-semibold text-slate-900">Your payment link is ready</h3>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Whoever opens it can pay {formatMoney(total)} with MoMo. Your order is delivered to you at {deliveryTo.trim()}.
              </p>

              <div className="mt-5 flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 pl-3">
                <span className="min-w-0 flex-1 truncate text-left text-sm text-slate-600">{shareUrl}</span>
                <button
                  type="button"
                  onClick={copyShareUrl}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
                >
                  {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>

              <div className="mt-3 grid w-full gap-2 sm:grid-cols-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${shareText()} ${shareUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-sm font-semibold text-white transition hover:brightness-95"
                >
                  <FaWhatsapp size={18} /> Send on WhatsApp
                </a>
                {typeof navigator !== "undefined" && navigator.share ? (
                  <button
                    type="button"
                    onClick={nativeShare}
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Share2 size={16} /> More options
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={copyShareUrl}
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy size={16} /> Copy link
                  </button>
                )}
              </div>

              <ul className="mt-6 w-full space-y-2 rounded-xl bg-slate-50 p-4 text-left text-xs leading-5 text-slate-600">
                <li>• The link works for 7 days. Prices and stock are checked when they pay.</li>
                <li>• We'll text {phone.trim() || "you"} when the seller confirms your order.</li>
                <li>• Their money is held safely until you confirm delivery.</li>
              </ul>

              <button
                type="button"
                onClick={() => {
                  setCart([]);
                  setOpenCart(false);
                }}
                className="mt-6 h-11 w-full cursor-pointer rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Done
              </button>
            </div>
          ) : step === 1 ? (
            cart.length === 0 ? (
              <div className="flex flex-col items-center py-14 text-center">
                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                  <ShoppingBag size={28} />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">Your cart is empty</h3>
                <p className="mt-1 text-sm text-slate-500">Add a few products to get started.</p>
                <button
                  type="button"
                  onClick={close}
                  className="mt-5 cursor-pointer rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Browse products
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {cart.map((item) => {
                  const available = getAvailableQuantity(item);
                  const atMax = item.quantity >= available;
                  return (
                    <li key={item.id} className="flex gap-3 py-4 first:pt-1">
                      <img
                        src={item.img}
                        alt=""
                        className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover ring-1 ring-slate-200"
                      />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-2 text-sm font-semibold leading-5 text-slate-900">{item.product_name}</p>
                          <p className="shrink-0 text-sm font-bold text-slate-900">
                            {formatMoney(Number(item.price) * item.quantity)}
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">{formatMoney(item.price)} each</p>

                        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                          <div className="inline-flex items-center rounded-full border border-slate-200 bg-white">
                            <button
                              type="button"
                              onClick={() => changeQuantity(item.id, -1)}
                              aria-label={item.quantity === 1 ? `Remove ${item.product_name}` : `Decrease ${item.product_name} quantity`}
                              className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-slate-600 transition hover:bg-slate-100"
                            >
                              {item.quantity === 1 ? <Trash2 size={14} className="text-red-500" /> : <Minus size={14} />}
                            </button>
                            <span className="w-8 text-center text-sm font-semibold text-slate-900" aria-live="polite">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => changeQuantity(item.id, 1)}
                              disabled={atMax}
                              aria-label={`Increase ${item.product_name} quantity`}
                              className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                          {atMax ? (
                            <span className="text-xs font-medium text-amber-600">Max available</span>
                          ) : item.quantity > 1 ? (
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="cursor-pointer text-xs font-medium text-slate-400 transition hover:text-red-600"
                            >
                              Remove
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          ) : (
            <div className="space-y-4">
      {!isBuyForMe && buyerAuthenticated && (
                <section className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                  {buyerAuthenticated ? (
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Signed in as {customer}</p>
                        <p className="mt-1 text-xs text-slate-600">Your phone and orders are saved to your buyer account.</p>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenCart(false);
                            window.location.assign("/my-orders");
                          }}
                          className="mt-2 text-xs font-semibold text-blue-700 hover:underline"
                        >
                          View past orders
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.removeItem("token");
                          localStorage.removeItem("role");
                          localStorage.removeItem("first_name");
                          setBuyerAuthenticated(false);
                          setAuthError("");
                        }}
                        className="shrink-0 text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Switch account
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Sign in to checkout</p>
                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          Create or sign in to a buyer account with your Ghana phone number and password. This lets you see your order and secure delivery code.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {["login", "register"].map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => { setAuthMode(item); setAuthError(""); }}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${authMode === item ? "bg-blue-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
                          >
                            {item === "login" ? "Sign in" : "Create account"}
                          </button>
                        ))}
                      </div>
                      {authMode === "register" && (
                        <input
                          type="text"
                          autoComplete="name"
                          value={authForm.name}
                          onChange={(event) => setAuthForm((current) => ({ ...current, name: event.target.value }))}
                          placeholder="First and last name"
                          className={inputClass(false)}
                          aria-label="Full name"
                          required
                        />
                      )}
                      <input
                        type="tel"
                        autoComplete="tel"
                        value={authForm.phone}
                        onChange={(event) => setAuthForm((current) => ({ ...current, phone: event.target.value }))}
                        placeholder="024 123 4567"
                        className={inputClass(false)}
                        aria-label="Buyer phone number"
                        required
                      />
                      <input
                        type="password"
                        autoComplete={authMode === "login" ? "current-password" : "new-password"}
                        value={authForm.password}
                        onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))}
                        placeholder="Password (at least 8 characters)"
                        className={inputClass(false)}
                        aria-label="Buyer password"
                        minLength={8}
                        required
                      />
                      {authMode === "register" && (
                        <input
                          type="password"
                          autoComplete="new-password"
                          value={authForm.passwordConfirmation}
                          onChange={(event) => setAuthForm((current) => ({ ...current, passwordConfirmation: event.target.value }))}
                          placeholder="Confirm password"
                          className={inputClass(false)}
                          aria-label="Confirm buyer password"
                          minLength={8}
                          required
                        />
                      )}
                      {authError && <p className="text-xs font-medium text-red-700" role="alert">{authError}</p>}
                      <button
                        type="button"
                        onClick={authenticateBuyer}
                        disabled={authLoading}
                        className="h-10 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                      >
                        {authLoading ? "Please wait…" : authMode === "login" ? "Sign in" : "Create buyer account"}
                      </button>
                    </div>
                  )}
                </section>
              )}
              {!isBuyForMe && (
                <section className="space-y-2">
                  <p className="text-sm font-semibold text-slate-800">Choose how to pay</p>
                  <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 bg-white p-3">
                    <input type="radio" name="payment-method" checked={checkoutPaymentMethod === "MOMO"} onChange={() => setPaymentMethod("MOMO")} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-800">Mobile Money (MoMo)</span>
                      <span className="text-xs text-slate-500">Pay the item total and 2% service fee online.</span>
                    </span>
                  </label>
                  {codAvailable && (
                    <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 bg-white p-3">
                      <input type="radio" name="payment-method" checked={checkoutPaymentMethod === "CASH"} onChange={() => setPaymentMethod("CASH")} />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-800">Pay on Delivery</span>
                        <span className="text-xs text-slate-500">Pay the item total and 2% service fee directly to the seller at delivery. No online payment is taken; the seller owes a separate 3% commission.</span>
                      </span>
                    </label>
                  )}
                </section>
              )}
              <Field id="checkout-name" label="Full name" error={errors.customer}>
                <input
                  id="checkout-name"
                  type="text"
                  autoComplete="name"
                  value={customer}
                  onChange={fieldSetter(setCustomer, "customer")}
                  readOnly={!isBuyForMe && buyerAuthenticated}
                  placeholder="e.g. Akosua Owusu"
                  aria-invalid={Boolean(errors.customer)}
                  aria-describedby={errors.customer ? "checkout-name-error" : undefined}
                  className={inputClass(errors.customer)}
                />
              </Field>
              <Field
                id="checkout-phone"
                label="Phone number"
                error={errors.phone}
                hint="Use your Mobile Money number. We'll text your delivery updates here."
              >
                <input
                  id="checkout-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={fieldSetter(setPhone, "phone")}
                  readOnly={!isBuyForMe && buyerAuthenticated}
                  placeholder="024 123 4567"
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? "checkout-phone-error" : undefined}
                  className={inputClass(errors.phone)}
                />
              </Field>
              <Field id="checkout-location" label="Delivery location" error={errors.deliveryTo}>
                <input
                  id="checkout-location"
                  type="text"
                  autoComplete="street-address"
                  value={deliveryTo}
                  onChange={fieldSetter(setDeliveryTo, "deliveryTo")}
                  placeholder="e.g. House 12, Oxford Street, Osu"
                  aria-invalid={Boolean(errors.deliveryTo)}
                  aria-describedby={errors.deliveryTo ? "checkout-location-error" : undefined}
                  className={inputClass(errors.deliveryTo)}
                />
              </Field>
              <Field id="checkout-notes" label="Note for the seller" optional>
                <textarea
                  id="checkout-notes"
                  rows={3}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Landmark, best time to deliver, colour preference…"
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </Field>
              {isBuyForMe && (
                <Field
                  id="checkout-message"
                  label="Message for the person paying"
                  optional
                  hint="Shown to them on the payment page."
                >
                  <textarea
                    id="checkout-message"
                    rows={2}
                    maxLength={300}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="e.g. Hi Auntie, please help me pay for this. Thank you!"
                    className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </Field>
              )}
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberDetails}
                  onChange={(e) => setRememberDetails(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Remember my details on this device
              </label>
            </div>
          )}
        </div>

        {/* Summary + action */}
        {cart.length > 0 && step !== 3 && (
          <div className="border-t border-slate-100 bg-slate-50/80 px-5 pb-5 pt-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd>{formatMoney(subtotal)}</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt className="flex items-center gap-1" title="2% of your subtotal, never more than GH₵ 5.00">
                  Buyer service fee (2%) <Info size={13} className="text-slate-400" />
                </dt>
                <dd>{formatMoney(serviceFee)}</dd>
              </div>
              {!isBuyForMe && checkoutPaymentMethod === "CASH" && (
                <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
                  Pay the full total, including the 2% buyer service fee, directly to the seller at delivery. No fee is collected online. Share your 6-digit code only after receiving your order and paying.
                </div>
              )}
              <div className="flex justify-between pt-1.5 text-base font-bold text-slate-900">
                <dt>{!isBuyForMe && checkoutPaymentMethod === "CASH" ? "Due at delivery" : "Total"}</dt>
                <dd>{formatMoney(total)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={loading}
              className="mt-4 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-wait disabled:bg-blue-400"
            >
              {loading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" /> {isBuyForMe ? "Creating your link…" : checkoutPaymentMethod === "CASH" ? "Placing your order…" : "Taking you to payment…"}
                </>
              ) : step === 1 ? (
                <>
                  Continue to checkout <ArrowRight size={18} />
                </>
              ) : isBuyForMe ? (
                <>
                  <Gift size={18} /> Create payment link
                </>
              ) : (
                checkoutPaymentMethod === "CASH" ? "Place Pay on Delivery order" : `Pay ${formatMoney(total)} with MoMo`
              )}
            </button>

            {step === 1 && (
              <button
                type="button"
                onClick={() => startCheckout("buyForMe")}
                className="mt-2 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                <Gift size={17} /> Buy for me: ask someone to pay
              </button>
            )}

            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
              <ShieldCheck size={14} className="shrink-0 text-emerald-600" />
              {checkoutPaymentMethod === "CASH"
                ? "Pay the full displayed total directly to the seller at delivery."
                : "Your money is held safely until you confirm delivery."}
            </p>
          </div>
        )}
      </form>
    </div>
  );
};

export default Cart;
