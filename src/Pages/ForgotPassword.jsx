import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { API_URL } from "../config";

function ForgotPassword() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ phone_number: phoneNumber.trim() }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const validationMessage = result.errors && Object.values(result.errors).flat()[0];
        throw new Error(validationMessage || result.message || "Unable to send a reset link. Please try again.");
      }

      if (result.success) {
        setSuccessMessage(result.message);
      } else {
        setErrorMessage(result.message || "Unable to send a reset link. Please try again.");
      }
    } catch (error) {
      setErrorMessage(error.message || "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10 text-slate-900">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 -z-10 h-96 w-96 rounded-full bg-blue-500/30 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-20 -z-10 h-96 w-96 rounded-full bg-cyan-400/20 blur-3xl" />

      <section className="w-full max-w-md overflow-hidden rounded-3xl border border-white/60 bg-white shadow-2xl shadow-blue-950/30">
        <div className="h-1.5 bg-gradient-to-r from-blue-600 via-sky-400 to-cyan-300" />
        <div className="p-6 sm:p-9">
          <Link to="/" className="text-lg font-extrabold tracking-tight text-blue-700">Blue Space</Link>
          <div className="mt-8 grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-100">
            <KeyRound size={25} aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Reset your password</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Enter the phone number on your account. We’ll text you a secure, time-limited reset link.
          </p>

          {errorMessage && (
            <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {errorMessage}
            </div>
          )}
          {successMessage && (
            <div role="status" className="mt-5 flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="reset-phone" className="mb-2 block text-sm font-semibold text-slate-800">Phone number</label>
              <input
                id="reset-phone"
                className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                placeholder="024 123 4567"
                type="tel"
                name="phone_number"
                autoComplete="tel"
                inputMode="tel"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                required
              />
              <p className="mt-2 text-xs text-slate-500">Use the same number you use to sign in.</p>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Sending secure link…" : "Send reset link"}
              {!loading && <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </form>

          <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5 text-xs leading-5 text-slate-600">
            <ShieldCheck size={17} className="mt-0.5 shrink-0 text-blue-600" aria-hidden="true" />
            <p>For your security, reset links expire after one hour and can only be used once.</p>
          </div>

          <Link to="/login" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-700">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to sign in
          </Link>
        </div>
      </section>
    </main>
  );
}

export default ForgotPassword;
