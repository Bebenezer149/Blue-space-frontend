import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { API_URL } from "../config";

export default function BuyerLogin() {
  const location = useLocation();
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const returnTo = location.state?.from || "/my-orders";

  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/buyer/login`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ phone_number: phone.trim(), password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || "Unable to sign in.");

      localStorage.setItem("token", result.token);
      localStorage.setItem("role", "BUYER");
      localStorage.setItem("first_name", result.user?.first_name || "");
      localStorage.setItem("slug", "");
      localStorage.setItem("business", "");
      navigate(returnTo, { replace: true });
    } catch (loginError) {
      setError(loginError.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link to="/marketplace" className="text-lg font-extrabold text-blue-700">Blue Space</Link>
        <p className="mt-7 text-sm font-medium text-blue-700">Buyer account</p>
        <h1 className="mt-1 text-2xl font-bold">Sign in to continue</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Sign in with the phone number and password you used when placing your order.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Phone number
            <input
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3.5 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3.5 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </label>
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <button type="submit" disabled={loading} className="h-11 w-full rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">
          New buyer? <Link to="/marketplace" className="font-semibold text-blue-700 hover:underline">Create an account during checkout</Link>
        </p>
      </section>
    </main>
  );
}
