import { useEffect, useState } from "react";
import { CheckCircle2, Flag, LifeBuoy, LoaderCircle, X } from "lucide-react";
import { API_URL } from "../config";

const REPORT_REASONS = [
  { value: "scam", label: "Scam or fraud" },
  { value: "counterfeit", label: "Fake or counterfeit item" },
  { value: "prohibited_item", label: "Prohibited or illegal item" },
  { value: "offensive", label: "Offensive or inappropriate content" },
  { value: "not_delivered", label: "Paid but never received my order" },
  { value: "other", label: "Something else" },
];

const SUPPORT_TOPICS = [
  { value: "order", label: "My order" },
  { value: "payment", label: "Payment" },
  { value: "delivery", label: "Delivery" },
  { value: "refund", label: "Refund" },
  { value: "other", label: "Something else" },
];

/**
 * "Contact support" / "Report abuse" form for shoppers. Messages go to the
 * Blue Space team, never to the seller.
 */
function StoreHelpDialog({ store, storeName, initialMode = "support", product, onClose }) {
  const [mode, setMode] = useState(initialMode);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState(null);

  const isReport = mode === "report";
  const options = isReport ? REPORT_REASONS : SUPPORT_TOPICS;

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setReason("");
    setErrors({});
  }

  function validate() {
    const next = {};
    if (!reason) next.reason = isReport ? "Choose what's wrong." : "Choose a topic.";
    if (message.trim().length < 10) next.message = "Please describe the issue in a little more detail.";
    if (!isReport && !contact.trim()) next.contact = "Add an email or phone number so we can get back to you.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting || !validate()) return;
    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/store-reports`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          store,
          type: mode,
          reason,
          message: message.trim(),
          contact: contact.trim() || null,
          product_id: isReport && product ? product.id : null,
        }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 429) throw new Error("You've sent several messages already. Please try again later.");
      if (!response.ok) {
        const fieldErrors = result?.errors || {};
        setErrors(Object.fromEntries(Object.entries(fieldErrors).map(([key, value]) => [key, value[0]])));
        throw new Error(result?.message || "Couldn't send your message. Please try again.");
      }
      setReference(result.reference);
    } catch (error) {
      setErrors((prev) => ({ ...prev, form: error.message }));
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass = (hasError) =>
    `w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
      hasError ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-blue-400 focus:ring-blue-100"
    }`;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="store-help-title"
        className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-modal-in sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 id="store-help-title" className="text-lg font-bold text-slate-900">
              {reference ? "Message sent" : isReport ? "Report a problem" : "Contact Blue Space support"}
            </h2>
            {!reference && (
              <p className="mt-0.5 text-xs text-slate-500">
                Goes to the Blue Space team — {storeName || "the seller"} won't see your details.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>

        {reference ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <CheckCircle2 size={44} className="text-emerald-500" />
            <p className="mt-4 text-base font-semibold text-slate-900">
              {isReport ? "Thanks for letting us know." : "We've got your message."}
            </p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {isReport
                ? "Our team will review this store. If you shared contact details we may follow up."
                : "Our support team will get back to you as soon as possible."}
            </p>
            <p className="mt-4 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              Reference: {reference}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 cursor-pointer rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="space-y-4 overflow-y-auto px-5 py-4">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="What do you need?">
                {[
                  { value: "support", label: "Get help", icon: LifeBuoy },
                  { value: "report", label: "Report abuse", icon: Flag },
                ].map((option) => {
                  const Icon = option.icon;
                  const active = mode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => switchMode(option.value)}
                      aria-pressed={active}
                      className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition ${
                        active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <Icon size={15} /> {option.label}
                    </button>
                  );
                })}
              </div>

              {isReport && product && (
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5">
                  <img src={product.img} alt="" className="h-10 w-10 rounded-lg object-cover" />
                  <p className="min-w-0 truncate text-sm text-slate-700">
                    Reporting <span className="font-semibold text-slate-900">{product.product_name}</span>
                  </p>
                </div>
              )}

              <div>
                <label htmlFor="help-reason" className="mb-1.5 block text-sm font-medium text-slate-700">
                  {isReport ? "What's wrong?" : "What do you need help with?"}
                </label>
                <select
                  id="help-reason"
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setErrors((prev) => ({ ...prev, reason: undefined }));
                  }}
                  className={`${fieldClass(errors.reason)} h-11 cursor-pointer pr-9`}
                >
                  <option value="">Choose one</option>
                  {options.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                {errors.reason && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.reason}</p>}
              </div>

              <div>
                <label htmlFor="help-message" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Tell us more
                </label>
                <textarea
                  id="help-message"
                  rows={4}
                  maxLength={2000}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setErrors((prev) => ({ ...prev, message: undefined }));
                  }}
                  placeholder={
                    isReport
                      ? "What happened? Include an order reference if you have one."
                      : "Describe your question. Include your order reference if you have one."
                  }
                  className={`${fieldClass(errors.message)} resize-none py-2.5`}
                />
                {errors.message && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.message}</p>}
              </div>

              <div>
                <label htmlFor="help-contact" className="mb-1.5 flex items-baseline justify-between text-sm font-medium text-slate-700">
                  Your email or phone
                  {isReport && <span className="text-xs font-normal text-slate-400">Optional</span>}
                </label>
                <input
                  id="help-contact"
                  type="text"
                  autoComplete="email"
                  value={contact}
                  onChange={(e) => {
                    setContact(e.target.value);
                    setErrors((prev) => ({ ...prev, contact: undefined }));
                  }}
                  placeholder="you@example.com or 024 123 4567"
                  className={`${fieldClass(errors.contact)} h-11`}
                />
                {errors.contact && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.contact}</p>}
              </div>

              {errors.form && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{errors.form}</p>
              )}
            </div>

            <div className="border-t border-slate-100 px-5 py-4">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-400"
              >
                {submitting && <LoaderCircle size={16} className="animate-spin" />}
                {submitting ? "Sending" : isReport ? "Send report" : "Send message"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default StoreHelpDialog;
