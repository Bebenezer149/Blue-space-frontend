import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";

const formatMoney = (value) =>
  `GH₵ ${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function BuyerOrders() {
  const [orders, setOrders] = useState([]);
  const [links, setLinks] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retrieving, setRetrieving] = useState(null);

  useEffect(() => {
    apiFetch("/buyer/orders")
      .then((result) => setOrders(result?.orders || []))
      .catch((requestError) => setError(requestError.message || "Unable to load your orders."))
      .finally(() => setLoading(false));
  }, []);

  async function retrieveLink(orderId) {
    setRetrieving(orderId);
    setError("");
    try {
      const result = await apiFetch(`/buyer/orders/${orderId}/confirmation-link`, { method: "POST" });
      setLinks((current) => ({ ...current, [orderId]: result.confirmation_url }));
    } catch (requestError) {
      setError(requestError.message || "Unable to retrieve the confirmation link.");
    } finally {
      setRetrieving(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link to="/marketplace" className="text-xl font-extrabold text-blue-700">Blue Space</Link>
        <div className="mt-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-blue-700">Buyer account</p>
            <h1 className="mt-1 text-2xl font-bold">Your orders</h1>
          </div>
          <Link to="/marketplace" className="text-sm font-semibold text-blue-700 hover:underline">Continue shopping</Link>
        </div>

        {error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        {loading ? (
          <p className="mt-8 text-sm text-slate-500" role="status">Loading your orders…</p>
        ) : orders.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">You haven’t placed any orders yet.</p>
        ) : (
          <ul className="mt-6 space-y-4">
            {orders.map((order) => {
              const confirmationUrl = links[order.id] || order.confirmation_url;
              const canRetrieve = order.status === "CONFIRMED" && order.payment_method === "MOMO";
              return (
                <li key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold">Order #{order.id}</h2>
                      <p className="mt-1 text-sm text-slate-500">{order.created_at ? new Date(order.created_at).toLocaleDateString() : ""}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatMoney(order.total_amount)}</p>
                      <p className="mt-1 text-sm text-slate-500">{order.status}</p>
                    </div>
                  </div>
                  {canRetrieve && (
                    <div className="mt-4 border-t border-slate-100 pt-4">
                      {confirmationUrl ? (
                        <a href={confirmationUrl} className="text-sm font-semibold text-blue-700 hover:underline">Open delivery confirmation</a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => retrieveLink(order.id)}
                          disabled={retrieving === order.id}
                          className="text-sm font-semibold text-blue-700 hover:underline disabled:opacity-50"
                        >
                          {retrieving === order.id ? "Retrieving link…" : "Retrieve delivery confirmation link"}
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
