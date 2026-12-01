import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, LoaderCircle, MessageSquareText } from "lucide-react";
import { API_URL } from "../config";
import { StarRating } from "./Stars";

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Public ratings for a store: summary, star breakdown and verified buyer reviews. */
function StoreReviews({ store, storeName }) {
  const [summary, setSummary] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [nextPage, setNextPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const loadPage = useCallback(
    async (page) => {
      setLoading(true);
      try {
        const response = await fetch(`${API_URL}/stores/${encodeURIComponent(store)}/reviews?page=${page}&per_page=5`, {
          headers: { Accept: "application/json" },
        });
        if (!response.ok) return;
        const result = await response.json();
        setSummary(result.summary);
        setReviews((prev) => (page === 1 ? result.reviews : [...prev, ...result.reviews]));
        setNextPage(result.next_page);
      } catch {
        // Reviews are optional; the storefront still works without them.
      } finally {
        setLoading(false);
      }
    },
    [store],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPage(1);
  }, [loadPage]);

  if (!summary) return null;

  return (
    <section id="reviews" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h2 className="text-xl font-bold text-slate-900">Customer reviews</h2>

        {summary.count === 0 ? (
          <div className="mt-4 flex items-center gap-3 text-sm text-slate-500">
            <MessageSquareText size={20} className="text-slate-400" />
            No reviews yet. Buyers can rate {storeName || "this store"} after their order is delivered.
          </div>
        ) : (
          <div className="mt-5 grid gap-8 lg:grid-cols-[260px_1fr]">
            {/* Summary */}
            <div>
              <div className="flex items-end gap-3">
                <p className="text-5xl font-bold tracking-tight text-slate-900">{summary.average.toFixed(1)}</p>
                <div className="pb-1.5">
                  <StarRating value={summary.average} size={18} />
                  <p className="mt-1 text-xs text-slate-500">
                    {summary.count} {summary.count === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
              <ul className="mt-5 space-y-1.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const total = summary.breakdown?.[star] || 0;
                  const percent = summary.count ? (total / summary.count) * 100 : 0;
                  return (
                    <li key={star} className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="w-3 text-right">{star}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <span className="block h-full rounded-full bg-amber-400" style={{ width: `${percent}%` }} />
                      </span>
                      <span className="w-6 text-right text-slate-400">{total}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Reviews */}
            <div>
              <ul className="divide-y divide-slate-100">
                {reviews.map((review) => (
                  <li key={review.id} className="py-4 first:pt-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <StarRating value={review.rating} size={15} />
                      <span className="text-sm font-semibold text-slate-900">{review.reviewer_name}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <BadgeCheck size={14} /> Verified purchase
                      </span>
                      <span className="text-xs text-slate-400">{formatDate(review.created_at)}</span>
                    </div>
                    {review.comment && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">{review.comment}</p>}
                    {review.products?.length > 0 && (
                      <p className="mt-1.5 text-xs text-slate-400">Bought: {review.products.join(", ")}</p>
                    )}
                  </li>
                ))}
              </ul>
              {nextPage && (
                <button
                  type="button"
                  onClick={() => loadPage(nextPage)}
                  disabled={loading}
                  className="mt-2 inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {loading && <LoaderCircle size={15} className="animate-spin" />}
                  Show more reviews
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default StoreReviews;
