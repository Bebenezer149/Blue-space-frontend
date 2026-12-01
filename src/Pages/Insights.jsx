import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Eye,
  Lightbulb,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import Header from "../Components/Header";
import { apiFetch } from "../api";
import ShareStoreLinks from "../Components/ShareStoreLinks";
import { StarRating } from "../Components/Stars";

const PERIODS = [7, 30, 90];

const formatMoney = (value) =>
  `GH₵${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const INSIGHT_STYLES = {
  warning: { icon: AlertTriangle, box: "border-amber-200 bg-amber-50", iconBox: "bg-amber-100 text-amber-700" },
  positive: { icon: Sparkles, box: "border-emerald-200 bg-emerald-50", iconBox: "bg-emerald-100 text-emerald-700" },
  tip: { icon: Lightbulb, box: "border-blue-200 bg-blue-50", iconBox: "bg-blue-100 text-blue-700" },
};

function ChangeBadge({ value }) {
  if (value === null || value === undefined) {
    return <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">New</span>;
  }
  const up = value > 0;
  const down = value < 0;
  const Icon = down ? TrendingDown : TrendingUp;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        up ? "bg-green-50 text-green-700" : down ? "bg-red-50 text-red-700" : "bg-gray-100 text-gray-600"
      }`}
    >
      <Icon size={12} />
      {up ? "+" : ""}
      {value}%
    </span>
  );
}

function MetricCard({ icon: Icon, label, value, change, hint }) {
  return (
    <div className="surface-card rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600">
          <Icon size={20} />
        </span>
        {change !== undefined && <ChangeBadge value={change} />}
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-gray-900">{value}</p>
      <p className="mt-1 text-sm text-gray-500">{label}</p>
      {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

function VisitsChart({ daily }) {
  const width = 720;
  const height = 200;
  const padding = { top: 16, right: 12, bottom: 28, left: 12 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maxValue = Math.max(...daily.map((d) => d.views), 1);
  const step = daily.length > 1 ? chartWidth / (daily.length - 1) : 0;
  const coords = daily.map((d, i) => [
    padding.left + step * i,
    padding.top + chartHeight - (d.views / maxValue) * chartHeight,
  ]);
  const points = coords.map(([x, y]) => `${x},${y}`).join(" ");
  const labelEvery = Math.ceil(daily.length / 7);
  const totalViews = daily.reduce((sum, d) => sum + d.views, 0);

  return (
    <div className="h-[200px]" role="img" aria-label={`Store visits: ${totalViews} over ${daily.length} days`}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full overflow-visible" preserveAspectRatio="none">
        <defs>
          <linearGradient id="visits-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((level) => (
          <line
            key={level}
            x1={padding.left}
            x2={width - padding.right}
            y1={padding.top + chartHeight * level}
            y2={padding.top + chartHeight * level}
            stroke="#e5e7eb"
            strokeDasharray="4 4"
          />
        ))}
        <polygon
          points={`${padding.left},${padding.top + chartHeight} ${points} ${width - padding.right},${padding.top + chartHeight}`}
          fill="url(#visits-fill)"
        />
        <polyline
          points={points}
          fill="none"
          stroke="#2563eb"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {coords.map(([x, y], i) => (
          <circle key={daily[i].date} cx={x} cy={y} r="3" fill="white" stroke="#2563eb" strokeWidth="2" vectorEffect="non-scaling-stroke">
            <title>{`${daily[i].date}: ${daily[i].views} visits, ${daily[i].orders} orders`}</title>
          </circle>
        ))}
        {daily.map((d, i) =>
          i % labelEvery === 0 || i === daily.length - 1 ? (
            <text key={d.date} x={coords[i][0]} y={height - 6} textAnchor="middle" fill="#6b7280" fontSize="11">
              {new Date(`${d.date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </text>
          ) : null,
        )}
      </svg>
    </div>
  );
}

function Funnel({ steps: funnel }) {
  const steps = funnel.map((step) => ({ label: step.label, value: step.visitors }));
  const max = Math.max(...steps.map((s) => s.value), 1);

  return (
    <ul className="space-y-3">
      {steps.map((step) => (
        <li key={step.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-gray-600">{step.label}</span>
            <span className="font-semibold text-gray-900">{step.value}</span>
          </div>
          <div className="h-2.5 rounded-full bg-gray-100">
            <div
              className="h-2.5 rounded-full bg-blue-600 transition-all"
              style={{ width: `${(step.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Insights() {
  const slug = localStorage.getItem("slug");
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError("");
    apiFetch(`/store-insights?days=${days}`)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Unable to load insights.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [days]);

  const totals = data?.totals;
  const changes = data?.changes || {};
  const products = (data?.products || []).slice(0, 5);
  const sources = data?.sources || [];
  const maxSource = Math.max(...sources.map((s) => s.visitors), 1);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-600">Your store</p>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Insights</h1>
            <p className="mt-1 text-sm text-gray-500">How shoppers find and use your store.</p>
          </div>
          <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm" role="group" aria-label="Time period">
            {PERIODS.map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setDays(period)}
                aria-pressed={days === period}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  days === period ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {period} days
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
        )}

        {loading && !data ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl bg-gray-100" />
            ))}
          </div>
        ) : totals ? (
          <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard icon={Eye} label="Store visits" value={totals.store_views} change={changes.store_views} />
              <MetricCard icon={Users} label="Unique visitors" value={totals.unique_visitors} change={changes.unique_visitors} />
              <MetricCard
                icon={ShoppingBag}
                label="Paid orders"
                value={totals.orders}
                change={changes.orders}
                hint={`${totals.conversion_rate}% of visitors ordered`}
              />
              <MetricCard icon={Wallet} label="Sales" value={formatMoney(totals.revenue)} change={changes.revenue} />
            </div>

            {data.insights?.length > 0 && (
              <section className="surface-card rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="text-lg font-semibold text-gray-900">Suggestions for you</h2>
                <ul className="mt-4 grid gap-3 md:grid-cols-2">
                  {data.insights.map((insight) => {
                    const style = INSIGHT_STYLES[insight.type] || INSIGHT_STYLES.tip;
                    const Icon = style.icon;
                    return (
                      <li key={insight.title} className={`flex gap-3 rounded-xl border p-4 ${style.box}`}>
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${style.iconBox}`}>
                          <Icon size={18} />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{insight.title}</p>
                          <p className="mt-1 text-sm leading-6 text-gray-600">{insight.message}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
              <section className="surface-card rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Store visits</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Daily visits over the last {data.range.days} days
                      {data.busiest_day ? ` · busiest on ${data.busiest_day}s` : ""}
                    </p>
                  </div>
                </div>
                <VisitsChart daily={data.daily} />
              </section>

              <section className="surface-card rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="text-lg font-semibold text-gray-900">Shopper journey</h2>
                <p className="mb-5 mt-1 text-sm text-gray-500">How many shoppers reach each step</p>
                <Funnel steps={data.funnel || []} />
              </section>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <section className="surface-card overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:col-span-2">
                <div className="p-5 sm:p-6">
                  <h2 className="text-lg font-semibold text-gray-900">Most viewed products</h2>
                  <p className="mt-1 text-sm text-gray-500">Which products shoppers look at, add to cart and buy</p>
                </div>
                {products.length === 0 ? (
                  <p className="px-6 pb-6 text-sm text-gray-500">Add products to your store to see how they perform.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead className="border-y border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                        <tr>
                          <th className="px-6 py-3 font-medium">Product</th>
                          <th className="px-3 py-3 text-right font-medium">Views</th>
                          <th className="px-3 py-3 text-right font-medium">Added to cart</th>
                          <th className="px-3 py-3 text-right font-medium">Sold</th>
                          <th className="px-6 py-3 text-right font-medium">Stock</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {products.map((product) => (
                          <tr key={product.product_id}>
                            <td className="px-6 py-3">
                              <div className="flex items-center gap-3">
                                <img src={product.img} alt="" className="h-10 w-10 rounded-lg bg-gray-100 object-cover" />
                                <span className="font-medium text-gray-900">{product.product_name}</span>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right font-semibold text-gray-900">{product.views}</td>
                            <td className="px-3 py-3 text-right text-gray-700">
                              {product.add_to_carts}
                              {product.views > 0 && <span className="ml-1 text-xs text-gray-400">({product.cart_rate}%)</span>}
                            </td>
                            <td className="px-3 py-3 text-right text-gray-700">{product.units_sold}</td>
                            <td className="px-6 py-3 text-right">
                              {product.stock > 0 ? (
                                <span className="text-gray-700">{product.stock}</span>
                              ) : (
                                <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Out of stock</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="surface-card rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="text-lg font-semibold text-gray-900">Where visitors come from</h2>
                {sources.length === 0 ? (
                  <p className="mt-3 text-sm text-gray-500">No visits in this period yet.</p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {sources.map((source) => (
                      <li key={source.source}>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="text-gray-600">{source.label}</span>
                          <span className="font-semibold text-gray-900">{source.visitors}</span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-100">
                          <div className="h-2 rounded-full bg-sky-500" style={{ width: `${(source.visitors / maxSource) * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {slug && (
                  <div className="mt-6 border-t border-gray-100 pt-5">
                    <p className="text-sm font-medium text-gray-900">Track where you share</p>
                    <p className="mt-1 text-xs leading-5 text-gray-500">
                      Copy a tagged store link so visits are credited to the right channel.
                    </p>
                    <ShareStoreLinks slug={slug} className="mt-3" />
                  </div>
                )}
              </section>
            </div>

            <section className="surface-card rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Customer rating</h2>
                  <p className="mt-1 text-sm text-gray-500">From verified buyers after delivery, all time.</p>
                </div>
                {data.rating?.count > 0 && (
                  <div className="flex items-center gap-3">
                    <p className="text-3xl font-bold text-gray-900">{data.rating.average.toFixed(1)}</p>
                    <div>
                      <StarRating value={data.rating.average} size={16} />
                      <p className="mt-0.5 text-xs text-gray-500">
                        {data.rating.count} {data.rating.count === 1 ? "review" : "reviews"}
                      </p>
                    </div>
                  </div>
                )}
              </div>
              {data.recent_reviews?.length > 0 ? (
                <ul className="mt-4 grid gap-3 md:grid-cols-2">
                  {data.recent_reviews.map((review) => (
                    <li key={review.id} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <StarRating value={review.rating} size={14} />
                        <span className="text-xs text-gray-400">
                          {new Date(review.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-gray-700">{review.comment || <span className="italic text-gray-400">No comment</span>}</p>
                      <p className="mt-1.5 text-xs font-medium text-gray-500">{review.reviewer_name}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-gray-500">
                  No ratings yet. Buyers are asked to rate you on their delivery confirmation page.
                </p>
              )}
            </section>
          </div>
        ) : null}
      </main>
    </div>
  );
}

export default Insights;
