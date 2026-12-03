import { useState } from "react";
import { LoaderCircle, Send } from "lucide-react";
import { apiFetch } from "../api";

const REASONS = [
  ["account", "Account"],
  ["products", "Products"],
  ["orders", "Orders"],
  ["payments", "Payments"],
  ["technical", "Technical issue"],
  ["other", "Other"],
];

function SellerReportForm() {
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");

    try {
      const result = await apiFetch("/seller/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, message: message.trim() }),
      });
      setReference(result.reference);
      setReason("");
      setMessage("");
    } catch (submitError) {
      setError(submitError.message || "Couldn't send your report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Contact Blue Space</h2>
        <p className="mt-1 text-sm text-gray-600">
          Send a report to our team. Active administrators will be notified by SMS.
        </p>
      </div>

      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-[200px_1fr_auto] sm:items-start">
        <label className="sr-only" htmlFor="seller-report-reason">Report topic</label>
        <select
          id="seller-report-reason"
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">Choose a topic</option>
          {REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>

        <label className="sr-only" htmlFor="seller-report-message">Describe your issue</label>
        <textarea
          id="seller-report-message"
          required
          minLength={10}
          maxLength={2000}
          rows={2}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Describe how we can help (10–2000 characters)"
          className="min-h-11 resize-y rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        />

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
        >
          {submitting ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
          {submitting ? "Sending…" : "Send report"}
        </button>
      </form>

      {error && <p className="mt-3 text-sm font-medium text-red-600" role="alert">{error}</p>}
      {reference && (
        <p className="mt-3 text-sm font-medium text-emerald-700" role="status">
          Report sent. Reference: {reference}
        </p>
      )}
    </section>
  );
}

export default SellerReportForm;
