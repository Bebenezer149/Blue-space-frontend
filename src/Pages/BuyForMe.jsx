import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Gift,
  LoaderCircle,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { API_URL } from "../config";
import { apiFetch } from "../api";
import SEO from "../Components/SEO";

const formatMoney = (value) =>
  `GH₵ ${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function StatusScreen({ icon: Icon, tone, title, children, storeLink }) {
  const tones = {
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    slate: "bg-slate-100 text-slate-500",
  };
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className={`grid h-16 w-16 place-items-center rounded-2xl ${tones[tone]}`}>
        <Icon size={30} />
      </span>
      <h1 className="mt-5 text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">{children}</p>
      {storeLink && (
        <Link to={storeLink} className="mt-6 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
          Visit the store
        </Link>
      )}
    </div>
  );
}

/**
 * "Buy for me" payment page: someone shared their cart, and the visitor pays for it.
 */
function BuyForMe() {
  const { token } = useParams();
  const [cart, setCart] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [payerName, setPayerName] = useState("");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [buyerAuthenticated, setBuyerAuthenticated] = useState(
    localStorage.getItem("role") === "BUYER" && Boolean(localStorage.getItem("token")),
  );
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", phone: "", password: "", passwordConfirmation: "" });
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/shared-carts/${encodeURIComponent(token)}`, { headers: { Accept: "application/json" } })
      .then(async (response) => {
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.message || "This link is not valid.");
        if (!cancelled) setCart(result);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function pay() {
    if (paying || !buyerAuthenticated) return;
    setPaying(true);
    setPayError("");
    try {
      // On success apiFetch sends the payer on to the Mobile Money payment page.
      await apiFetch(`/shared-carts/${encodeURIComponent(token)}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payer_name: payerName.trim() || null }),
      });
    } catch (error) {
      setPayError(error.message || "Couldn't start the payment. Please try again.");
      setPaying(false);
    }
  }

  async function authenticateBuyer() {
    if (authLoading) return;
    setAuthLoading(true);
    setAuthError("");

    const digits = authForm.phone.replace(/[\s\-+()]/g, "");
    const phoneNumber = digits.startsWith("0") ? `233${digits.slice(1)}` : digits;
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
      setAuthForm((current) => ({ ...current, phone: result.user.phone_number || phoneNumber }));
    } catch (error) {
      setAuthError(error.message || "Unable to sign in.");
    } finally {
      setAuthLoading(false);
    }
  }

  const storeLink = cart?.store?.link ? `/store/${encodeURIComponent(cart.store.link)}` : null;
  const firstName = cart?.requester?.name?.split(" ")[0] || "Someone";

  let content;
  if (loadError) {
    content = (
      <StatusScreen icon={AlertTriangle} tone="slate" title="This link isn't valid">
        It may have been copied incorrectly. Ask the person who sent it for a new link.
      </StatusScreen>
    );
  } else if (!cart) {
    content = (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500" aria-busy="true">
        <LoaderCircle size={18} className="animate-spin" /> Loading order…
      </div>
    );
  } else if (cart.status === "paid") {
    content = (
      <StatusScreen icon={CheckCircle2} tone="green" title="This order has been paid for" storeLink={storeLink}>
        Thank you! {firstName}'s order from {cart.store.name} is paid and on its way to the seller.
      </StatusScreen>
    );
  } else if (cart.status === "expired") {
    content = (
      <StatusScreen icon={Clock} tone="amber" title="This link has expired" storeLink={storeLink}>
        Payment links last 7 days. Ask {firstName} to share a new one.
      </StatusScreen>
    );
  } else {
    content = (
      <>
        <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 px-6 py-7 text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-inset ring-white/25">
            <Gift size={13} /> Buy for me
          </span>
          <h1 className="mt-3 text-2xl font-bold leading-tight">
            {cart.requester.name} asked you to pay for their order
          </h1>
          <p className="mt-1 text-sm text-white/80">from {cart.store.name}</p>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {cart.message && (
            <div className="flex gap-3 rounded-2xl bg-blue-50 p-4">
              <MessageCircle size={18} className="mt-0.5 shrink-0 text-blue-600" />
              <p className="whitespace-pre-line text-sm text-blue-900">“{cart.message}”</p>
            </div>
          )}

          <section>
            <h2 className="text-sm font-semibold text-slate-900">Order</h2>
            <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200">
              {cart.items.map((item) => (
                <li key={item.product_id} className="flex items-center gap-3 p-3">
                  {item.img ? (
                    <img src={item.img} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-slate-100 object-cover" />
                  ) : (
                    <span className="h-14 w-14 shrink-0 rounded-xl bg-slate-100" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.product_name}</p>
                    <p className="text-xs text-slate-500">
                      {item.quantity} × {formatMoney(item.unit_price)}
                    </p>
                    {!item.available && (
                      <p className="mt-0.5 text-xs font-medium text-red-600">
                        {item.stock > 0 ? `Only ${item.stock} left` : "Sold out"}
                      </p>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{formatMoney(item.line_total)}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            <MapPin size={17} className="mt-0.5 shrink-0 text-slate-400" />
            <p>
              Delivered to <span className="font-semibold text-slate-900">{cart.requester.name}</span> at {cart.requester.delivery_to}
            </p>
          </div>

          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd>{formatMoney(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-slate-600">
              <dt>Service fee</dt>
              <dd>{formatMoney(cart.service_fee)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900">
              <dt>Total</dt>
              <dd>{formatMoney(cart.total)}</dd>
            </div>
          </dl>

          {cart.all_available ? (
            <>
              {!buyerAuthenticated ? (
                <section className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Sign in to pay</p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Use a buyer account with your Ghana phone number and password so the order is saved to your account.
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
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      aria-label="Full name"
                    />
                  )}
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={authForm.phone}
                    onChange={(event) => setAuthForm((current) => ({ ...current, phone: event.target.value }))}
                    placeholder="024 123 4567"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    aria-label="Buyer phone number"
                  />
                  <input
                    type="password"
                    autoComplete={authMode === "login" ? "current-password" : "new-password"}
                    value={authForm.password}
                    onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))}
                    placeholder="Password (at least 8 characters)"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    aria-label="Buyer password"
                  />
                  {authMode === "register" && (
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={authForm.passwordConfirmation}
                      onChange={(event) => setAuthForm((current) => ({ ...current, passwordConfirmation: event.target.value }))}
                      placeholder="Confirm password"
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      aria-label="Confirm buyer password"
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
                </section>
              ) : (
                <p className="rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                  Signed in to your buyer account.
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem("token");
                      localStorage.removeItem("role");
                      localStorage.removeItem("first_name");
                      setBuyerAuthenticated(false);
                    }}
                    className="ml-2 font-semibold underline"
                  >
                    Switch account
                  </button>
                </p>
              )}
              <div>
                <label htmlFor="payer-name" className="mb-1.5 flex items-baseline justify-between text-sm font-medium text-slate-700">
                  Your name
                  <span className="text-xs font-normal text-slate-400">Optional, lets the seller know who paid</span>
                </label>
                <input
                  id="payer-name"
                  type="text"
                  autoComplete="name"
                  value={payerName}
                  onChange={(e) => setPayerName(e.target.value)}
                  placeholder="e.g. Auntie Esi"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {payError && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{payError}</p>}

              <button
                type="button"
                onClick={pay}
                disabled={paying || !buyerAuthenticated}
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-wait disabled:bg-blue-400"
              >
                {paying ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" /> Taking you to payment…
                  </>
                ) : (
                  <>Pay {formatMoney(cart.total)} with MoMo</>
                )}
              </button>
            </>
          ) : (
            <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <p>
                Some items have sold out since {firstName} shared this order, so it can't be paid as it is. Ask {firstName} to
                update their cart and send a new link.
              </p>
            </div>
          )}

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
            <ShieldCheck size={14} className="shrink-0 text-emerald-600" />
            Your money is held safely until {firstName} confirms delivery.
          </p>
        </div>
      </>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:py-12">
      <SEO title="Pay for an order | Blue Space" description="Someone asked you to pay for their Blue Space order." noIndex />
      <div className="mx-auto w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {content}
      </div>
      <p className="mt-6 text-center text-xs text-slate-400">
        Secure payments by{" "}
        <Link to="/" className="font-semibold text-slate-500 hover:text-blue-600">
          Blue Space
        </Link>
      </p>
    </main>
  );
}

export default BuyForMe;
