import { useState } from "react";
import { Star } from "lucide-react";

/** Read-only star rating, supports halves visually by rounding to the nearest star. */
export function StarRating({ value = 0, size = 16, className = "" }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={`${Number(value || 0).toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          className={star <= rounded ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"}
        />
      ))}
    </span>
  );
}

const LABELS = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very good", 5: "Excellent" };

/** Clickable 1–5 star input. */
export function StarInput({ value, onChange, size = 34 }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div>
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? "" : "s"}, ${LABELS[star]}`}
            onClick={() => onChange(star)}
            onMouseEnter={() => setHover(star)}
            className="cursor-pointer rounded-md p-0.5 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <Star
              size={size}
              className={star <= shown ? "fill-amber-400 text-amber-400" : "fill-slate-100 text-slate-300"}
            />
          </button>
        ))}
      </div>
      <p className="mt-1 h-5 text-sm font-medium text-slate-600">{shown ? LABELS[shown] : ""}</p>
    </div>
  );
}
