import { useState } from "react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { API_URL } from "../config";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const phoneNumber = searchParams.get("phone");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");

    if (!token || !phoneNumber) {
      setErrorMessage("This password reset link is invalid. Request a new link using your phone number.");
      return;
    }
    if (password !== passwordConfirmation) {
      setErrorMessage("Your passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("Your password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          token,
          phone_number: phoneNumber,
          password,
          password_confirmation: passwordConfirmation,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        const validationMessage = result.errors && Object.values(result.errors).flat()[0];
        throw new Error(validationMessage || result.message || "Unable to reset your password. Request a new link.");
      }
      setSuccessMessage(result.message || "Your password has been reset successfully.");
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
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Choose a new password</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Create a new password for your Blue Space account.</p>

          {errorMessage && (
            <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">
              {errorMessage}
            </div>
          )}
          {successMessage && (
            <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-start gap-3 text-sm leading-6 text-emerald-900">
                <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                <p>{successMessage}</p>
              </div>
              <Link to="/login" className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800">
                Continue to sign in
              </Link>
            </div>
          )}

          {!successMessage && (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="new-password" className="mb-2 block text-sm font-semibold text-slate-800">New password</label>
                <input
                  id="new-password"
                  className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  placeholder="At least 8 characters"
                  type={showPasswords ? "text" : "password"}
                  name="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="confirm-password" className="mb-2 block text-sm font-semibold text-slate-800">Confirm new password</label>
                <input
                  id="confirm-password"
                  className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  placeholder="Enter your new password again"
                  type={showPasswords ? "text" : "password"}
                  name="password_confirmation"
                  autoComplete="new-password"
                  minLength={8}
                  value={passwordConfirmation}
                  onChange={(event) => setPasswordConfirmation(event.target.value)}
                  required
                />
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords((visible) => !visible)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-blue-700"
              >
                {showPasswords ? <EyeOff size={15} /> : <Eye size={15} />}
                {showPasswords ? "Hide passwords" : "Show passwords"}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Updating password…" : "Update password"}
              </button>
            </form>
          )}

          <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5 text-xs leading-5 text-slate-600">
            <ShieldCheck size={17} className="mt-0.5 shrink-0 text-blue-600" aria-hidden="true" />
            <p>Your reset link expires after one hour and works only once.</p>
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

export default ResetPassword;
