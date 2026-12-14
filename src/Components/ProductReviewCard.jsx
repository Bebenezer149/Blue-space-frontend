import { useState } from "react";
import { CheckCircle2, LoaderCircle, Pencil } from "lucide-react";
import { API_URL } from "../config";
import { StarInput, StarRating } from "./Stars";

function ProductReviewCard({ token, item, existingReview }) {
  const name = item?.product?.product_name || item?.product_name || item?.name || "this product";
  const [review, setReview] = useState(existingReview || null);
  const [editing, setEditing] = useState(!existingReview);
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [comment, setComment] = useState(existingReview?.comment || "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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
      const response = await fetch(`${API_URL}/product-reviews`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
        body: JSON.stringify({ token, order_item_id: item.id, rating, comment: comment.trim() }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || "Couldn't save your review. Please try again.");
      setReview(result.review);
      setEditing(false);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (review && !editing) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-500" />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-slate-900">Your review of {name}</h3>
            <StarRating value={review.rating} size={16} className="mt-1.5" />
            {review.comment && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{review.comment}</p>}
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="mt-3 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Pencil size={13} /> Edit review
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-slate-900">Rate {name}</h3>
      <p className="mt-1 text-xs text-slate-500">Share a rating and optional comment about this product.</p>
      <div className="mt-3">
        <StarInput value={rating} onChange={(value) => { setRating(value); setError(""); }} size={28} />
      </div>
      <label htmlFor={`product-review-${item.id}`} className="mt-2 block text-sm font-medium text-slate-700">
        Comment <span className="font-normal text-slate-400">(optional)</span>
      </label>
      <textarea
        id={`product-review-${item.id}`}
        rows={2}
        maxLength={1000}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="What did you think of the product?"
        className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
      />
      {error && <p className="mt-2 text-sm font-medium text-red-600" role="alert">{error}</p>}
      <div className="mt-3 flex gap-2">
        {review && (
          <button type="button" onClick={() => { setEditing(false); setError(""); }} className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700">
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-blue-400"
        >
          {submitting && <LoaderCircle size={15} className="animate-spin" />}
          {review ? "Update review" : "Submit review"}
        </button>
      </div>
    </form>
  );
}

export default ProductReviewCard;
