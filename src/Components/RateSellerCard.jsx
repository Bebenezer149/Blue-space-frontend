import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, LoaderCircle, Pencil } from "lucide-react";
import { API_URL } from "../config";
import { StarInput, StarRating } from "./Stars";

/**
 * Shown to a buyer after delivery: rate the seller (1–5 stars + optional comment).
 * The order's confirmation token proves the purchase, so only real buyers can rate.
 */
function RateSellerCard({ token, store, existingReview }) {
  const [review, setReview] = useState(existingReview || null);
  const [editing, setEditing] = useState(!existingReview);
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [comment, setComment] = useState(existingReview?.comment || "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const storeName = store?.name || "this seller";

  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    if (!rating) {
      setError("Tap a star to choose your rating.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/reviews`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
        body: JSON.stringify({ token, rating, comment: comment.trim() }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || "Couldn't save your rating. Please try again.");
      setReview(result.review);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (review && !editing) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-emerald-500" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-slate-900">Thanks for rating {storeName}!</h2>
            <StarRating value={review.rating} size={18} className="mt-2" />
            {review.comment && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">“{review.comment}”</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Pencil size={14} /> Edit rating
              </button>
              {store?.link && (
                <Link
                  to={`/store/${encodeURIComponent(store.link)}`}
                  className="inline-flex h-9 items-center rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Shop again
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-lg font-semibold text-slate-900">How was your experience with {storeName}?</h2>
      <p className="mt-1 text-sm text-slate-500">Your rating helps other shoppers. It shows your first name and last initial only.</p>

      <div className="mt-4">
        <StarInput
          value={rating}
          onChange={(value) => {
            setRating(value);
            setError("");
          }}
        />
      </div>

      <label htmlFor="review-comment" className="mt-3 flex items-baseline justify-between text-sm font-medium text-slate-700">
        Tell others about it
        <span className="text-xs font-normal text-slate-400">Optional</span>
      </label>
      <textarea
        id="review-comment"
        rows={3}
        maxLength={1000}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Product quality, delivery, how the seller communicated…"
        className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
      />

      {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}

      <div className="mt-4 flex gap-2">
        {review && (
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setRating(review.rating);
              setComment(review.comment || "");
              setError("");
            }}
            className="h-11 cursor-pointer rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-400"
        >
          {submitting && <LoaderCircle size={16} className="animate-spin" />}
          {review ? "Update rating" : "Submit rating"}
        </button>
      </div>
    </form>
  );
}

export default RateSellerCard;
