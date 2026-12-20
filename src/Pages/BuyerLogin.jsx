import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { API_URL } from "../config";

export default function BuyerLogin() {
  const location = useLocation();
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [fullName, setFullName] = useState("");
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const requestedReturn = new URLSearchParams(location.search).get("return");
  const returnTo = location.state?.from || (requestedReturn?.startsWith("/") ? requestedReturn : "/my-orders");

  function normalizedPhone() {
    const digits = phone.replace(/[\s\-+()]/g, "");
    return digits.startsWith("0") && digits.length === 10 ? `233${digits.slice(1)}` : digits;
  }

  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const registering = mode === "register";
      const nameParts = fullName.trim().split(/\s+/).filter(Boolean);
      const phoneNumber = normalizedPhone();
      if (!/^233\d{9}$/.test(phoneNumber)) throw new Error("Enter a Ghana phone number, e.g. 024 123 4567.");
      if (registering && nameParts.length < 2) throw new Error("Enter your first and last name.");
      if (registering && password !== passwordConfirmation) throw new Error("Your passwords do not match.");

      const response = await fetch(`${API_URL}${registering ? "/buyer/register" : "/buyer/login"}`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(registering
          ? { first_name: nameParts[0], last_name: nameParts.slice(1).join(" "), phone_number: phoneNumber, password, password_confirmation: passwordConfirmation }
          : { phone_number: phoneNumber, password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const validationMessage = result?.errors && Object.values(result.errors).flat()[0];
        throw new Error(validationMessage || result?.message || "Unable to continue.");
      }

      localStorage.setItem("token", result.token);
      localStorage.setItem("role", "BUYER");
      localStorage.setItem("first_name", result.user?.first_name || "");
      localStorage.setItem("slug", "");
      localStorage.setItem("business", "");
      navigate(returnTo, { replace: true });
    } catch (requestError) {
      setError(requestError.message || "Unable to continue.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link to="/marketplace" className="text-lg font-extrabold text-blue-700">Blue Space</Link>
        <p className="mt-7 text-sm font-medium text-blue-700">Buyer account</p>
        <h1 className="mt-1 text-2xl font-bold">{mode === "register" ? "Create your buyer account" : "Sign in to continue"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{mode === "register" ? "Create an account to keep your orders together and continue shopping at this store." : "Sign in with the phone number and password you used when placing your order."}</p>
        <div className="mt-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
          {["login", "register"].map((item) => (
            <button key={item} type="button" onClick={() => { setMode(item); setError(""); }} className={`h-9 rounded-lg capitalize transition ${mode === item ? "bg-white text-blue-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
              {item === "login" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "register" && (
            <label className="block text-sm font-medium text-slate-700">
              Full name
              <input type="text" autoComplete="name" required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="e.g. Ama Mensah" className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3.5 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
            </label>
          )}
          <label className="block text-sm font-medium text-slate-700">
            Phone number
            <input type="tel" autoComplete="tel-national" required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="0241234567" pattern="0[0-9]{9}" title="Enter a Ghana phone number in the format 0XXXXXXXXX" className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3.5 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} required minLength={mode === "register" ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === "register" ? "At least 8 characters" : "Enter your password"} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3.5 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
          </label>
          {mode === "register" && (
            <label className="block text-sm font-medium text-slate-700">
              Confirm password
              <input type="password" autoComplete="new-password" required minLength={8} value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} placeholder="Re-enter your password" className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3.5 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
            </label>
          )}
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <button type="submit" disabled={loading} className="h-11 w-full rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {loading ? "Please wait…" : mode === "register" ? "Create buyer account" : "Sign in"}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">
          {mode === "register" ? "Already have an account? " : "New buyer? "}
          <button type="button" onClick={() => { setMode(mode === "register" ? "login" : "register"); setError(""); }} className="font-semibold text-blue-700 hover:underline">{mode === "register" ? "Sign in" : "Create an account"}</button>
        </p>
      </section>
    </main>
  );
}
