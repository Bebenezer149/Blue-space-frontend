/* eslint-disable react-hooks/set-state-in-effect */
import Header from "../Components/Header";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  CalendarDays,
  Check,
  Eye,
  Inbox,
  LoaderCircle,
  MapPin,
  Phone,
  Search,
  X,
} from "lucide-react";
import ViewOrder from "./ViewOrder";
import Pagination from "../Components/Pagination";
import ViewToggle from "../Components/ViewToggle";
import { useSavedView } from "../hooks/useSavedView";
import { API_URL } from "../config";
import { toast } from "../toast";

const STATUS_STYLES = {
  PENDING: { label: "Pending", className: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  CONFIRMED: { label: "Confirmed", className: "bg-blue-50 text-blue-700 ring-blue-600/20", dot: "bg-blue-500" },
  DELIVERED: { label: "Delivered", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  CANCELLED: { label: "Cancelled", className: "bg-red-50 text-red-700 ring-red-600/20", dot: "bg-red-500" },
};

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "PENDING", label: "Pending", hint: "Waiting for you to confirm" },
  { value: "CONFIRMED", label: "Confirmed", hint: "Waiting for delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

const DATE_OPTIONS = [
  { value: "all", label: "All time" },
  { value: "today", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "amount-desc", label: "Amount: high to low" },
  { value: "amount-asc", label: "Amount: low to high" },
];

const normaliseStatus = (status) => String(status || "").toUpperCase();

// What the seller earns from the order (the customer also paid Blue Space's service fee).
const orderAmount = (order) => Number(order.subtotal_amount ?? order.total_amount) || 0;

const formatMoney = (value) =>
  `GH₵ ${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const formatTime = (value) =>
  new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function itemsSummary(order) {
  const items = order.items || [];
  if (items.length === 0) return "No items";
  const first = items[0]?.product?.product_name || "Item";
  const units = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  return items.length === 1
    ? `${first}${units > 1 ? ` × ${units}` : ""}`
    : `${first} + ${items.length - 1} more`;
}

function StatusBadge({ status }) {
  const style = STATUS_STYLES[normaliseStatus(status)] || {
    label: status || "Unknown",
    className: "bg-gray-100 text-gray-700 ring-gray-500/20",
    dot: "bg-gray-400",
  };
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style.className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

function ItemThumbs({ order }) {
  const items = (order.items || []).slice(0, 3);
  if (items.length === 0) {
    return <span className="grid h-9 w-9 place-items-center rounded-lg bg-gray-100 text-gray-400"><Inbox size={16} /></span>;
  }
  return (
    <div className="flex -space-x-2">
      {items.map((item, index) => (
        <img
          key={item.id ?? index}
          src={item.product?.img}
          alt=""
          className="h-9 w-9 rounded-lg bg-gray-100 object-cover ring-2 ring-white"
        />
      ))}
    </div>
  );
}

function OrderActions({ order, onView, onConfirm, confirming, compact = false }) {
  const isPending = normaliseStatus(order.status) === "PENDING";
  return (
    <div className={`flex items-center gap-2 ${compact ? "" : "justify-end"}`}>
      <button
        type="button"
        onClick={() => onView(order)}
        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
      >
        <Eye size={15} /> View
      </button>
      {isPending && (
        <button
          type="button"
          onClick={() => onConfirm(order)}
          disabled={confirming}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
        >
          {confirming ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />}
          {confirming ? "Confirming" : "Confirm"}
        </button>
      )}
    </div>
  );
}

function OrderManager() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [view, setView] = useSavedView("orders_view");
  const [isOpen, setIsOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [confirmingId, setConfirmingId] = useState(null);
  const [orderDetails, setOrderDetails] = useState({
    id: "",
    customer_name: "",
    phone_number: "",
    total_amount: "",
    payment_method: "",
    additional_notes: "",
    created_at: "",
    status: "",
    items: [],
  });

  const token = localStorage.getItem("token");

  const fetchOrders = useCallback(() => {
    setIsRefreshing(true);
    fetch(`${API_URL}/orders`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((res) => {
        setOrders(res.order || []);
        setIsRefreshing(false);
      })
      .catch(() => {
        toast.error("Failed to load orders");
        setIsRefreshing(false);
      });
  }, [token]);

  // Refresh after the details modal closes so status changes are reflected.
  useEffect(() => {
    if (!isOpen) fetchOrders();
  }, [fetchOrders, isOpen]);

  async function confirmOrder(order) {
    if (confirmingId) return;
    const estimatedReadyTime = window.prompt("When will this order be ready for delivery? (Example: Today at 4:30 PM)");
    if (!estimatedReadyTime?.trim()) return;
    setConfirmingId(order.id);
    try {
      const response = await fetch(`${API_URL}/update-status?id=${order.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id: order.id, status: "CONFIRMED", estimated_ready_time: estimatedReadyTime.trim() }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || "Failed to confirm the order");

      setOrders((prev) => prev.map((item) => (item.id === order.id ? { ...item, status: "CONFIRMED" } : item)));
      toast.success(`Order #${order.id} confirmed — ${order.customer_name} has been notified`);
    } catch (error) {
      toast.error(error.message || "Failed to confirm the order");
    } finally {
      setConfirmingId(null);
    }
  }

  function openOrder(order) {
    setOrderDetails(order);
    setIsOpen(true);
  }

  const statusCounts = useMemo(() => {
    const counts = { all: orders.length, PENDING: 0, CONFIRMED: 0, DELIVERED: 0, CANCELLED: 0 };
    orders.forEach((order) => {
      const status = normaliseStatus(order.status);
      if (status in counts) counts[status] += 1;
    });
    return counts;
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    let since = null;
    if (dateFilter === "today") {
      since = new Date();
      since.setHours(0, 0, 0, 0);
    } else if (dateFilter !== "all") {
      since = new Date();
      since.setHours(0, 0, 0, 0);
      since.setDate(since.getDate() - (Number(dateFilter) - 1));
    }

    const filtered = orders.filter((order) => {
      if (statusFilter !== "all" && normaliseStatus(order.status) !== statusFilter) return false;
      if (since && new Date(order.created_at) < since) return false;
      if (query) {
        const haystack = [
          order.customer_name,
          order.phone_number,
          order.delivery_to,
          `#${order.id}`,
          String(order.id),
          ...(order.items || []).map((item) => item.product?.product_name),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const byDate = (order) => new Date(order.created_at).getTime() || 0;
    const sorters = {
      newest: (a, b) => byDate(b) - byDate(a),
      oldest: (a, b) => byDate(a) - byDate(b),
      "amount-desc": (a, b) => orderAmount(b) - orderAmount(a),
      "amount-asc": (a, b) => orderAmount(a) - orderAmount(b),
    };
    return [...filtered].sort(sorters[sortBy]);
  }, [orders, search, statusFilter, dateFilter, sortBy]);

  const hasActiveFilters = search.trim() !== "" || statusFilter !== "all" || dateFilter !== "all";
  const totalPages = Math.max(1, Math.ceil(visibleOrders.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedOrders = visibleOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const visibleValue = visibleOrders.reduce((sum, order) => sum + orderAmount(order), 0);

  // Any filter change sends the seller back to the first page of results.
  function applyFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setDateFilter("all");
    setPage(1);
  }

  const emptyState = orders.length === 0 ? (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
        <Inbox size={26} />
      </span>
      <h3 className="mt-4 text-base font-semibold text-gray-900">No orders yet</h3>
      <p className="mt-1 max-w-sm text-sm text-gray-500">
        Paid orders from your store will show up here. Share your store link to start getting orders.
      </p>
    </div>
  ) : (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gray-100 text-gray-500">
        <Search size={24} />
      </span>
      <h3 className="mt-4 text-base font-semibold text-gray-900">No orders match your filters</h3>
      <p className="mt-1 text-sm text-gray-500">Try a different search or clear the filters.</p>
      <button
        type="button"
        onClick={clearFilters}
        className="mt-5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
      >
        Clear filters
      </button>
    </div>
  );

  const loadingRows = (
    <div className="space-y-3 p-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <div className="h-10 w-10 animate-pulse rounded-lg bg-gray-100" />
          <div className="h-4 flex-1 animate-pulse rounded bg-gray-100" />
          <div className="h-4 w-24 animate-pulse rounded bg-gray-100" />
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      <Header />

      <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
        {/* Page header */}
        <div className="animate-fade-in-up">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Orders</h1>
          <p className="mt-1 text-sm text-gray-500">
            {orders.length} paid {orders.length === 1 ? "order" : "orders"}
            {statusCounts.PENDING > 0 && (
              <>
                {" · "}
                <button
                  type="button"
                  onClick={() => applyFilter(setStatusFilter, "PENDING")}
                  className="font-semibold text-amber-700 hover:underline"
                >
                  {statusCounts.PENDING} waiting for you to confirm
                </button>
              </>
            )}
          </p>
        </div>

        <section className="surface-card overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm animate-fade-in-up">
          {/* Status tabs */}
          <div className="flex gap-1 overflow-x-auto border-b border-gray-100 px-3 pt-3" role="tablist" aria-label="Filter by status">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  title={tab.hint}
                  onClick={() => applyFilter(setStatusFilter, tab.value)}
                  className={`flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1 text-sm font-semibold transition ${
                    active ? "border-blue-600 text-blue-700" : "border-transparent text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      active
                        ? "bg-blue-50 text-blue-700"
                        : tab.value === "PENDING" && statusCounts.PENDING > 0
                          ? "bg-amber-100 text-amber-800"
                          : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {statusCounts[tab.value]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Toolbar */}
          <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
            <label className="relative flex-1">
              <span className="sr-only">Search orders</span>
              <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => applyFilter(setSearch, e.target.value)}
                placeholder="Search customer, phone, order # or product"
                className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-9 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => applyFilter(setSearch, "")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                >
                  <X size={14} />
                </button>
              )}
            </label>

            <div className="grid grid-cols-2 gap-3 sm:flex">
              <label className="relative">
                <span className="sr-only">Date range</span>
                <CalendarDays size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <select
                  value={dateFilter}
                  onChange={(e) => applyFilter(setDateFilter, e.target.value)}
                  className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white pl-9 pr-9 text-sm text-gray-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-44"
                >
                  {DATE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>

              <label className="relative">
                <span className="sr-only">Sort by</span>
                <ArrowUpDown size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white pl-9 pr-9 text-sm text-gray-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-52"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>

              <ViewToggle view={view} onChange={setView} className="col-span-2 sm:col-span-1" />
            </div>
          </div>

          {hasActiveFilters && !isRefreshing && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/60 px-4 py-2 text-sm">
              <span className="text-gray-600">
                Showing <span className="font-semibold text-gray-900">{visibleOrders.length}</span> of {orders.length} orders
                {visibleOrders.length > 0 && <> · worth <span className="font-semibold text-gray-900">{formatMoney(visibleValue)}</span></>}
              </span>
              <button type="button" onClick={clearFilters} className="font-semibold text-blue-600 hover:text-blue-700">
                Clear filters
              </button>
            </div>
          )}

          {isRefreshing && orders.length === 0 ? (
            <div className="border-t border-gray-100">{loadingRows}</div>
          ) : visibleOrders.length === 0 ? (
            <div className="border-t border-gray-100">{emptyState}</div>
          ) : view === "grid" ? (
            <div className="grid gap-3 border-t border-gray-100 p-4 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {paginatedOrders.map((order) => (
                <article
                  key={order.id}
                  className="flex flex-col rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-blue-200 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-gray-900">Order #{order.id}</p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {formatDate(order.created_at)} · {formatTime(order.created_at)}
                      </p>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <ItemThumbs order={order} />
                    <p className="min-w-0 truncate text-sm text-gray-700">{itemsSummary(order)}</p>
                  </div>

                  <div className="mt-4 space-y-1.5 rounded-xl bg-gray-50 p-3 text-sm">
                    <p className="font-semibold text-gray-900">{order.customer_name}</p>
                    <p className="flex items-center gap-1.5 text-gray-600">
                      <Phone size={13} className="shrink-0 text-gray-400" /> {order.phone_number}
                    </p>
                    <p className="flex items-center gap-1.5 text-gray-600">
                      <MapPin size={13} className="shrink-0 text-gray-400" />
                      <span className="truncate">{order.delivery_to}</span>
                    </p>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                    <div>
                      <p className="text-xs text-gray-500">You earn</p>
                      <p className="text-lg font-bold text-gray-900">{formatMoney(orderAmount(order))}</p>
                    </div>
                    <OrderActions
                      order={order}
                      onView={openOrder}
                      onConfirm={confirmOrder}
                      confirming={confirmingId === order.id}
                      compact
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-y border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Order</th>
                      <th className="px-4 py-3 font-medium">Customer</th>
                      <th className="px-4 py-3 font-medium">Items</th>
                      <th className="px-4 py-3 text-right font-medium" title="Order value after the Blue Space service fee paid by the customer">You earn</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {paginatedOrders.map((order) => (
                      <tr key={order.id} className="transition hover:bg-gray-50/70">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-gray-900">#{order.id}</p>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {formatDate(order.created_at)} · {formatTime(order.created_at)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900">{order.customer_name}</p>
                          <p className="mt-0.5 text-xs text-gray-500">{order.phone_number}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <ItemThumbs order={order} />
                            <span className="max-w-[12rem] truncate text-gray-700">{itemsSummary(order)}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatMoney(orderAmount(order))}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-5 py-3">
                          <OrderActions
                            order={order}
                            onView={openOrder}
                            onConfirm={confirmOrder}
                            confirming={confirmingId === order.id}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile list */}
              <div className="divide-y divide-gray-100 border-t border-gray-100 md:hidden">
                {paginatedOrders.map((order) => (
                  <div key={order.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900">
                          #{order.id} · {order.customer_name}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {formatDate(order.created_at)} · {formatTime(order.created_at)}
                        </p>
                      </div>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <ItemThumbs order={order} />
                      <p className="min-w-0 flex-1 truncate text-sm text-gray-700">{itemsSummary(order)}</p>
                      <p className="font-bold text-gray-900">{formatMoney(orderAmount(order))}</p>
                    </div>
                    <div className="mt-3">
                      <OrderActions
                        order={order}
                        onView={openOrder}
                        onConfirm={confirmOrder}
                        confirming={confirmingId === order.id}
                        compact
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {visibleOrders.length > 0 && (
            <Pagination
              page={currentPage}
              pageSize={pageSize}
              totalItems={visibleOrders.length}
              onPageChange={setPage}
              onPageSizeChange={(size) => applyFilter(setPageSize, size)}
            />
          )}
        </section>
      </div>

      {/* View Order Modal */}
      {isOpen && <ViewOrder setIsOpen={setIsOpen} orderDetails={orderDetails} />}
    </div>
  );
}

export default OrderManager;
