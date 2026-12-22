import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Building2, Eye, EyeOff, LoaderCircle, Lock, Mail, Phone, User, X } from "lucide-react";
import { API_URL } from "../config";
import { trackPlatformEvent } from "../storeTracking";
import { captureEvent } from "../analytics";
import VerifyAccount from "../Pages/VerifyAccount";

function storeSession(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("role", user.role || "SELLER");
  localStorage.setItem("first_name", user.first_name || "");
  localStorage.setItem("slug", user.link || "");
  localStorage.setItem("business", user.business_name || "");
}

function TextField({ id, label, icon: Icon, error, hint, trailing, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <Icon size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          aria-invalid={Boolean(error)}
          className={`h-11 w-full rounded-xl border bg-white pl-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
            trailing ? "pr-11" : "pr-3.5"
          } ${error ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-blue-400 focus:ring-blue-100"}`}
          {...inputProps}
        />
        {trailing}
      </div>
      {error ? <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p> : hint ? <p className="mt-1.5 text-xs text-slate-400">{hint}</p> : null}
    </div>
  );
}

function PasswordField({ id, label, value, onChange, autoComplete, error, hint }) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      id={id}
      label={label}
      icon={Lock}
      type={visible ? "text" : "password"}
      value={value}
      onChange={onChange}
      autoComplete={autoComplete}
      placeholder="••••••••"
      error={error}
      hint={hint}
      required
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-slate-400 hover:text-slate-700"
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      }
    />
  );
}

function SubmitButton({ loading, children, loadingText }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-wait disabled:bg-blue-400"
    >
      {loading && <LoaderCircle size={17} className="animate-spin" />}
      {loading ? loadingText : children}
    </button>
  );
}

function FormError({ message }) {
  if (!message) return null;
  return <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">{message}</p>;
}

function LoginForm({ onSuccess, onNeedsVerification, switchTo }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (response.status === 429) throw new Error("Too many attempts. Please wait a minute and try again.");
      if (!response.ok) throw new Error("Invalid email or password. Please try again.");
      const result = await response.json();
      if (!result?.user || !result.token) throw new Error("Something went wrong. Please try again.");

      if (!result.user.is_verified) {
        onNeedsVerification({ token: result.token, user: result.user, event: "user_logged_in" });
        return;
      }
      captureEvent("user_logged_in");
      trackPlatformEvent("user_logged_in");
      storeSession(result.token, result.user);
      onSuccess();
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormError message={error} />
      <TextField
        id="login-email"
        label="Email address"
        icon={Mail}
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        required
      />
      <div>
        <PasswordField
          id="login-password"
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
        <div className="mt-1.5 text-right">
          <Link to="/forgot-password" className="text-xs font-semibold text-blue-600 hover:underline">
            Forgot password?
          </Link>
        </div>
      </div>
      <SubmitButton loading={loading} loadingText="Signing in…">Sign in</SubmitButton>
      <p className="text-center text-sm text-slate-600">
        New to Blue Space?{" "}
        <button type="button" onClick={switchTo} className="cursor-pointer font-semibold text-blue-600 hover:underline">
          Create a free store
        </button>
      </p>
    </form>
  );
}

const STEP_ONE_FIELDS = ["business_name", "first_name", "last_name", "phone_number"];

// Mirrors Laravel's Str::slug, which the backend uses to build the store link.
const storeSlug = (name) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/_/g, "-")
    .replace(/@/g, "-at-")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Two short steps so the form never needs scrolling: the store first, then the login details.
 */
function SignUpForm({ onNeedsVerification, switchTo, step, setStep }) {
  const [form, setForm] = useState({
    role: "SELLER",
    business_name: "",
    first_name: "",
    last_name: "",
    phone_number: "",
    email: "",
    password: "",
    password_confirmation: "",
  });
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  function validateStepOne() {
    const next = {};
    if (!form.business_name.trim()) next.business_name = "Enter your store name";
    if (!form.first_name.trim()) next.first_name = "Required";
    if (!form.last_name.trim()) next.last_name = "Required";
    if (!/^(0\d{9}|233\d{9})$/.test(form.phone_number.replace(/[\s\-+()]/g, ""))) {
      next.phone_number = "Enter a valid Ghana number, e.g. 024 123 4567";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function validateStepTwo() {
    const next = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Enter a valid email address";
    if (form.password.length < 8) next.password = "Use at least 8 characters";
    if (!form.password_confirmation) next.password_confirmation = "Re-enter your password";
    else if (form.password_confirmation !== form.password) next.password_confirmation = "Passwords don't match";
    if (!agreed) next.terms = "Please accept the terms to continue";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (step === 1) {
      if (validateStepOne()) {
        setFormError("");
        setStep(2);
      }
      return;
    }
    if (!validateStepTwo()) return;

    setLoading(true);
    setFormError("");
    try {
      const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 422 && result?.errors) {
        const fieldErrors = Object.fromEntries(Object.entries(result.errors).map(([key, value]) => [key, value[0]]));
        setErrors(fieldErrors);
        // A problem with a store detail (e.g. phone already used) sends them back to step 1.
        if (Object.keys(fieldErrors).some((key) => STEP_ONE_FIELDS.includes(key))) setStep(1);
        throw new Error("Please fix the highlighted fields.");
      }
      if (response.status === 429) throw new Error("Too many attempts. Please try again later.");
      if (!response.ok || !result?.token || !result?.user) throw new Error(result?.message || "Something went wrong. Please try again.");

      captureEvent("user_signed_up");
      trackPlatformEvent(form.store_type === "MICRO_STORE" ? "reseller_registered" : "seller_registered");
      onNeedsVerification({ token: result.token, user: result.user, phone: form.phone_number });
    } catch (err) {
      setFormError(err.message);
      setLoading(false);
    }
  }

  const slug = storeSlug(form.business_name);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
      <FormError message={formError} />

      {step === 1 ? (
        <>
          <TextField
            id="signup-business"
            label="Store name"
            icon={Building2}
            autoComplete="organization"
            value={form.business_name}
            onChange={update("business_name")}
            placeholder="Ama Crafts"
            error={errors.business_name}
            hint={`Your link: bluespace.live/store/${slug || "your-store"}`}
            autoFocus
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField id="signup-first" label="First name" icon={User} autoComplete="given-name" value={form.first_name} onChange={update("first_name")} placeholder="Ama" error={errors.first_name} />
            <TextField id="signup-last" label="Last name" icon={User} autoComplete="family-name" value={form.last_name} onChange={update("last_name")} placeholder="Mensah" error={errors.last_name} />
          </div>
          <TextField
            id="signup-phone"
            label="Phone number"
            icon={Phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={form.phone_number}
            onChange={update("phone_number")}
            placeholder="024 123 4567"
            error={errors.phone_number}
            hint="For order alerts. We'll text you a code to verify it."
          />
          <SubmitButton loading={false}>Continue</SubmitButton>
        </>
      ) : (
        <>
          <TextField
            id="signup-email"
            label="Email address"
            icon={Mail}
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={update("email")}
            placeholder="you@example.com"
            error={errors.email}
            autoFocus
          />
          <PasswordField
            id="signup-password"
            label="Password"
            value={form.password}
            onChange={update("password")}
            autoComplete="new-password"
            error={errors.password}
            hint="At least 8 characters."
          />
          <PasswordField
            id="signup-confirm"
            label="Confirm password"
            value={form.password_confirmation}
            onChange={update("password_confirmation")}
            autoComplete="new-password"
            error={errors.password_confirmation}
          />
          <div>
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => {
                  setAgreed(e.target.checked);
                  setErrors((prev) => ({ ...prev, terms: undefined }));
                }}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>
                I agree to the{" "}
                <Link to="/terms" target="_blank" className="font-medium text-blue-600 hover:underline">Terms</Link>{" "}
                and{" "}
                <Link to="/privacy" target="_blank" className="font-medium text-blue-600 hover:underline">Privacy Policy</Link>
              </span>
            </label>
            {errors.terms && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.terms}</p>}
          </div>
          <SubmitButton loading={loading} loadingText="Creating your store…">Create my store</SubmitButton>
          <button
            type="button"
            onClick={() => {
              setStep(1);
              setFormError("");
            }}
            className="w-full cursor-pointer text-center text-sm font-medium text-slate-500 hover:text-slate-800"
          >
            ← Back to store details
          </button>
        </>
      )}

      {step === 1 && (
        <p className="text-center text-sm text-slate-600">
          Already have a store?{" "}
          <button type="button" onClick={switchTo} className="cursor-pointer font-semibold text-blue-600 hover:underline">
            Sign in
          </button>
        </p>
      )}
    </form>
  );
}

/**
 * Sign in / create store modal shown over the landing page at /login and /register.
 */
function AuthModal({ mode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(null); // account awaiting phone verification
  const [signupStep, setSignupStep] = useState(1);

  const redirectTo = location.state?.from && location.state.from !== "/login" ? location.state.from : "/dashboard";

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") navigate("/", { replace: true });
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [navigate]);

  const close = () => navigate("/", { replace: true });
  const switchMode = (next) => {
    setSignupStep(1);
    navigate(next === "login" ? "/login" : "/register", { replace: true, state: location.state });
  };
  const finish = () => navigate(redirectTo, { replace: true });

  function handleVerified() {
    if (pending.event) captureEvent(pending.event);
    storeSession(pending.token, pending.user);
    finish();
  }

  const isLogin = mode === "login";
  useEffect(() => {
    if (mode === "register") trackPlatformEvent("seller_registration_started");
  }, [mode]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-modal-in sm:max-w-md sm:rounded-3xl"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid h-9 w-9 cursor-pointer place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <X size={18} />
        </button>

        <div className="overflow-y-auto px-6 pb-6 pt-6 sm:px-8 sm:pb-7">
          {pending ? (
            <VerifyAccount phone={pending.user.phone_number || pending.phone} onVerified={handleVerified} />
          ) : (
            <>
              <p className="text-sm font-extrabold tracking-tight text-blue-700">Blue Space</p>
              <h2 id="auth-title" className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                {isLogin ? "Welcome back" : "Create your free store"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {isLogin
                  ? "Sign in to manage your store, orders and payouts."
                  : signupStep === 1
                    ? "Step 1 of 2 · Tell us about your store"
                    : "Step 2 of 2 · Set up your login"}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Account">
                {[
                  { value: "login", label: "Sign in" },
                  { value: "register", label: "Create store" },
                ].map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={mode === tab.value}
                    onClick={() => switchMode(tab.value)}
                    className={`h-9 cursor-pointer rounded-lg text-sm font-semibold transition ${
                      mode === tab.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="mt-5">
                {isLogin ? (
                  <LoginForm onSuccess={finish} onNeedsVerification={setPending} switchTo={() => switchMode("register")} />
                ) : (
                  <SignUpForm
                    onNeedsVerification={setPending}
                    switchTo={() => switchMode("login")}
                    step={signupStep}
                    setStep={setSignupStep}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AuthModal;
