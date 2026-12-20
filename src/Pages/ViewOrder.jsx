import { useState, useEffect, useCallback } from "react";
// import { useParams } from "react-router-dom";
import { API_URL } from "../config";

function ViewOrder({ setIsOpen, orderDetails }) {
  const [order, setOrder] = useState({});
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(false);
  const [disable, setDisable] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [rejectLoading, setRejectLoading] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [handoffCode, setHandoffCode] = useState("");
  const [handoffError, setHandoffError] = useState("");
  const [handoffLoading, setHandoffLoading] = useState(false);
  const [regeneratingLink, setRegeneratingLink] = useState(false);
  const [confirmationLink, setConfirmationLink] = useState("");

  const token = localStorage.getItem("token");

  // Fetch order details
  const fetchOrderDetails = useCallback(() => {
      fetch(`${API_URL}/get-one-order?id=${orderDetails.id}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((res) => {
        setOrder(res.order_details);
        setStatus(res.order_details.status);

        // Get items from response
        const itemsData = res.order_details?.items || [];

        if (Array.isArray(itemsData) && itemsData.length > 0) {
          setItems(itemsData);
        } else {
          setItems([]);
        }
      })
      .catch(() => {
        setError(true);
        setMessage("Unable to load this order. Please refresh and try again.");
      });
  }, [orderDetails.id, token]);

  useEffect(() => {
    fetchOrderDetails();
  }, [fetchOrderDetails]);

  // Update disable state when status changes
  useEffect(() => {
    if (status !== 'PENDING') {
      setDisable(true);
    } else {
      setDisable(false);
    }
  }, [status]);

  // Clear messages after 5 seconds
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess(false);
        setError(false);
        setMessage("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  function confirmStatus() {
    const estimatedReadyTime = window.prompt("When will this order be ready for delivery? (Example: Today at 4:30 PM)");
    if (!estimatedReadyTime?.trim()) return;
    setConfirmLoading(true);
    setSuccess(false);
    setError(false);
    
    const confirmedStatus = {
      id: orderDetails.id,
      status: "CONFIRMED",
      estimated_ready_time: estimatedReadyTime.trim(),
    };
    
    fetch(`${API_URL}/update-status?id=${orderDetails.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(confirmedStatus)
    })
      .then((res) => res.json())
      .then((res) => {
        if (res.message) {
          setSuccess(true);
          setMessage(res.message || "Order Confirmed Successfully");
          setStatus("CONFIRMED");
          fetchOrderDetails();
        }
      })
      .catch(() => {
        setError(true);
        setMessage("Something went wrong. Please try again.");
      })
      .finally(() => {
        setConfirmLoading(false);
      });
  }

  function cancelledStatus() {
    setRejectLoading(true);
    setSuccess(false);
    setError(false);
    
    const cancelledStatus = {
      id: orderDetails.id,
      status: "CANCELLED"
    };
    
    fetch(`${API_URL}/update-status?id=${orderDetails.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(cancelledStatus)
    })
      .then((res) => res.json())
      .then((res) => {
        if (res.message) {
          setSuccess(true);
          setMessage(res.message || "Order Cancelled Successfully");
          setStatus("CANCELLED");
          fetchOrderDetails();
        }
      })
      .catch(() => {
        setError(true);
        setMessage("Something went wrong. Please try again.");
      })
      .finally(() => {
        setRejectLoading(false);
      });
  }

  async function verifyCodHandoff(event) {
    event.preventDefault();
    if (handoffLoading) return;
    setHandoffLoading(true);
    setHandoffError("");
    try {
      const response = await fetch(`${API_URL}/orders/${order.id}/cod-handoff`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code: handoffCode }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const validationMessage = result?.errors && Object.values(result.errors).flat()[0];
        throw new Error(validationMessage || result?.message || "Unable to verify the handoff code.");
      }

      setShowCodeModal(false);
      setHandoffCode("");
      setSuccess(true);
      setMessage(result.message || "Handoff confirmed.");
      setStatus("DELIVERED");
      fetchOrderDetails();
    } catch (requestError) {
      setHandoffError(requestError.message || "Unable to verify the handoff code.");
    } finally {
      setHandoffLoading(false);
    }
  }

  async function regenerateConfirmationLink() {
    if (regeneratingLink) return;
    setRegeneratingLink(true);
    setError(false);
    setSuccess(false);
    try {
      const response = await fetch(`${API_URL}/orders/${order.id}/confirmation-link`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result?.message || "Unable to regenerate the delivery link.");
      }

      setConfirmationLink(result.confirmation_url);
      setSuccess(true);
      setMessage(result.message);
    } catch (requestError) {
      setError(true);
      setMessage(requestError.message || "Unable to regenerate the delivery link.");
    } finally {
      setRegeneratingLink(false);
    }
  }

  async function copyConfirmationLink() {
    try {
      await navigator.clipboard.writeText(confirmationLink);
      setSuccess(true);
      setMessage("Delivery confirmation link copied.");
    } catch {
      setError(true);
      setMessage("Could not copy the link. Select and copy it manually.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-modal-in">
        {/* Header */}
        <div className="flex justify-between items-center p-5 sm:p-6 border-b border-gray-100 sticky top-0 bg-white rounded-t-2xl">
          <h1 className="font-bold text-xl sm:text-2xl text-gray-800">Order Details</h1>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="size-6 text-gray-500 hover:text-gray-700"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18 18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="p-5 sm:p-6">
        {/* Status Badge */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-6 p-3 bg-gray-50 rounded-lg">
          <span className="text-sm font-medium text-gray-600 truncate">
            Order #ORD-{order.id}
          </span>
          <span
            className={`px-4 py-2 rounded-full text-sm font-semibold ${
              status === "PENDING"
                ? "bg-yellow-100 text-yellow-700"
                : status === "CONFIRMED"
                  ? "bg-blue-100 text-blue-700"
                  : status === "DELIVERED"
                    ? "bg-green-100 text-green-700"
                    : status === "CANCELLED"
                      ? "bg-red-100 text-red-700"
                      : "bg-gray-100 text-gray-700"
            }`}
          >
            {status || "PENDING"}
          </span>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded-lg">
            {message}
          </div>
        )}
        
        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {message}
          </div>
        )}

        {/* Order Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Customer Name
            </label>
            <p className="text-gray-800 font-medium mt-1">
              {order.customer_name}
            </p>
          </div>

          {order.payment_method === "CASH" && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 sm:col-span-2">
              <p className="text-sm font-semibold text-amber-900">Pay on Delivery</p>
              <p className="mt-1 text-sm leading-6 text-amber-800">
                Buyer pays the displayed total, including the 2% buyer service fee, directly to you at handoff. Your separate 3% commission is recorded as Pay on Delivery debt after code verification.
              </p>
              <p className="mt-2 text-sm font-semibold text-amber-900">
                Amount to collect: GH₵ {order.cod_amount_due_at_handoff || order.subtotal_amount || "0.00"}
              </p>
            </div>
          )}

          <div className="bg-gray-50 rounded-lg p-4">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Phone Number
            </label>
            <p className="text-gray-800 font-medium mt-1">
              {order.phone_number}
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Total Amount
            </label>
            <p className="text-blue-600 font-bold text-lg mt-1">
              GH₵ {!order.total_amount ? 0 : order.total_amount}
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Date
            </label>
            <p className="text-gray-800 font-medium mt-1">
              {order.created_at
                ? new Date(order.created_at).toLocaleString()
                : "Date Loading..."}
            </p>
          </div>

          {/* Payment Method */}
          <div className="bg-gray-50 rounded-lg p-4">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Payment Method
            </label>
            <p className="text-gray-800 font-medium mt-1">
              {order.payment_method || "Not specified"}
            </p>
          </div>

          {/* Delivery Location */}
          <div className="bg-gray-50 rounded-lg p-4">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Delivery Location
            </label>
            <p className="text-gray-800 font-medium mt-1">
              {order.delivery_to || "Not specified"}
            </p>
          </div>

          {/* Items Bought */}
          <div className="bg-gray-50 rounded-lg p-4 sm:col-span-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Items Bought
            </label>
            <div className="mt-3">
              {items && items.length > 0 ? (
                <ul className="space-y-3">
                  {items.map((item, index) => (
                    <li key={item.id || item.product_id || index} className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-gray-100">
                        <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-gray-400" aria-hidden="true">
                          {(item.product?.product_name || item.name || item.product_name || "I").charAt(0).toUpperCase()}
                        </div>
                        {(item.product?.img || item.img || item.product_image) && (
                          <img
                            src={item.product?.img || item.img || item.product_image}
                            alt={item.product?.product_name || item.name || item.product_name || `Item ${index + 1}`}
                            className="absolute inset-0 h-full w-full object-cover"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-gray-800">
                          {item.product?.product_name || item.name || item.product_name || `Item ${index + 1}`}
                        </p>
                        <p className="mt-0.5 text-sm text-gray-500">
                          Quantity: <span className="font-semibold text-gray-700">{item.quantity ?? item.qty ?? item.pivot?.quantity ?? 1}</span>
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500">No items found</p>
              )}
            </div>
          </div>

          {/* Additional Notes */}
          <div className="bg-gray-50 rounded-lg p-4 sm:col-span-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Additional Notes
            </label>
            <p className="text-gray-800 font-medium mt-1">
              {order.additional_notes || "No additional notes"}
            </p>
          </div>
        </div>

        {order.payment_method === "MOMO" && status === "CONFIRMED" && (
          <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-sm leading-6 text-blue-900">
              If the buyer did not receive their delivery link, generate a fresh link and send it by SMS. This replaces the previous link.
            </p>
            <button
              type="button"
              onClick={regenerateConfirmationLink}
              disabled={regeneratingLink}
              className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60"
            >
              {regeneratingLink ? "Generating link…" : "Regenerate and resend buyer link"}
            </button>
            {confirmationLink && (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  readOnly
                  aria-label="Regenerated delivery confirmation link"
                  value={confirmationLink}
                  className="min-w-0 flex-1 rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-700"
                />
                <button
                  type="button"
                  onClick={copyConfirmationLink}
                  className="rounded-lg border border-blue-300 bg-white px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100"
                >
                  Copy link
                </button>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-gray-200">
          <button
            onClick={cancelledStatus}
            disabled={disable || rejectLoading || confirmLoading}
            className={`px-6 py-2 border rounded-lg transition-colors cursor-pointer font-medium ${
              disable || rejectLoading || confirmLoading
                ? "border-gray-300 text-gray-400 cursor-not-allowed"
                : "border-red-300 text-red-600 hover:bg-red-50"
            }`}
          >
            {rejectLoading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Rejecting...
              </span>
            ) : (
              "Reject"
            )}
          </button>
          
          <button
            disabled={disable || confirmLoading || rejectLoading}
            onClick={confirmStatus}
            className={`px-6 py-2 rounded-lg transition-colors cursor-pointer font-medium ${
              disable || confirmLoading || rejectLoading
                ? "bg-gray-400 cursor-not-allowed text-white"
                : "bg-green-600 hover:bg-green-700 text-white"
            }`}
          >
            {confirmLoading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Confirming...
              </span>
            ) : (
              "Confirm Order"
            )}
          </button>
          {order.payment_method === "CASH" && status === "CONFIRMED" && (
            <button
              type="button"
              onClick={() => { setShowCodeModal(true); setHandoffError(""); }}
              className="px-6 py-2 rounded-lg bg-blue-600 text-white font-medium transition-colors hover:bg-blue-700"
            >
              Enter buyer's 6-digit code
            </button>
          )}
        </div>
        </div>
      </div>
      {showCodeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={verifyCodHandoff} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-bold text-slate-900">Verify delivery code</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Ask the buyer to provide the code from their account or SMS only after they have received the order and paid you directly.
            </p>
            <label htmlFor="cod-handoff-code" className="mt-5 block text-sm font-medium text-slate-700">6-digit buyer code</label>
            <input
              id="cod-handoff-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={handoffCode}
              onChange={(event) => setHandoffCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-4 text-center text-2xl font-bold tracking-[0.4em] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              required
            />
            {handoffError && <p className="mt-2 text-sm text-red-700" role="alert">{handoffError}</p>}
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setShowCodeModal(false)}
                className="h-11 flex-1 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={handoffLoading || handoffCode.length !== 6}
                className="h-11 flex-1 rounded-xl bg-blue-600 text-sm font-semibold text-white disabled:opacity-50"
              >
                {handoffLoading ? "Verifying…" : "Verify and complete"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default ViewOrder;
