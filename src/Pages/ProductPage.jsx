/* eslint-disable react-hooks/set-state-in-effect */
import Header from "../Components/Header";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpDown,
  Eye,
  PackageOpen,
  Pencil,
  Plus,
  Search,
  Store,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "../toast";
import { API_URL } from "../config";
import ViewProduct from "./ViewProduct";
import DeletePrompt from "../Components/Prompts/DeletePrompt";
import EditProduct from "./EditProduct";
import AddProductModal from "../Components/AddProductModal";
import Pagination from "../Components/Pagination";
import ViewToggle from "../Components/ViewToggle";
import { useSavedView } from "../hooks/useSavedView";

const LOW_STOCK_LIMIT = 5;
const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "stock-asc", label: "Stock: lowest first" },
  { value: "name-asc", label: "Name: A to Z" },
];

const formatCategory = (category) => (category ? category.replaceAll("&", " & ") : "Uncategorised");

const formatPrice = (price) =>
  `GH₵ ${Number(price || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function stockState(product) {
  const quantity = Number(product.quantity) || 0;
  if (product.status === "OUT_OF_STOCK" || quantity === 0) return "out";
  if (quantity <= LOW_STOCK_LIMIT) return "low";
  return "in";
}

const STOCK_BADGES = {
  in: { label: "In stock", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  low: { label: "Low stock", className: "bg-amber-50 text-amber-700 ring-amber-600/20" },
  out: { label: "Out of stock", className: "bg-red-50 text-red-700 ring-red-600/20" },
};

function StockBadge({ product }) {
  const badge = STOCK_BADGES[stockState(product)];
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${badge.className}`}>
      {badge.label}
    </span>
  );
}

function ActionButton({ label, onClick, icon: Icon, tone }) {
  const tones = {
    blue: "text-gray-500 hover:bg-blue-50 hover:text-blue-600",
    green: "text-gray-500 hover:bg-emerald-50 hover:text-emerald-600",
    red: "text-gray-500 hover:bg-red-50 hover:text-red-600",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid h-9 w-9 cursor-pointer place-items-center rounded-lg transition ${tones[tone]}`}
    >
      <Icon size={17} />
    </button>
  );
}

// addOpen: the Add product modal is open (route /add-products).
function ProductPage({ addOpen = false }) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [id, setId] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [productName, setProductName] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [view, setView] = useSavedView("products_view");
  const [productDetails, setProductDetails] = useState({
    id: "",
    product_name: "",
    description: "",
    price: "",
    quantity: "",
    img: "",
    status: "",
    date: "",
  });

  const token = localStorage.getItem("token");

  const fetchProducts = useCallback(() => {
    if (!token) {
      setProducts([]);
      setIsRefreshing(false);
      return;
    }

    setIsRefreshing(true);
    fetch(`${API_URL}/products`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((res) => {
        setProducts(res.products || []);
        setIsRefreshing(false);
      })
      .catch(() => {
        toast.error("Failed to fetch products");
        setIsRefreshing(false);
      });
  }, [token]);

  // Load the current vendor's products on mount.
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    const interval = window.setInterval(fetchProducts, 30000);
    window.addEventListener("focus", fetchProducts);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", fetchProducts);
    };
  }, [fetchProducts]);

  function DeleteProduct(id) {
    fetch(`${API_URL}/delete-product?id=${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then(() => {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        toast.success("Product deleted successfully");
      })
      .catch(() => {
        toast.error("Failed to delete product");
      });
  }

  const stockCounts = useMemo(() => {
    const counts = { all: products.length, in: 0, low: 0, out: 0 };
    products.forEach((product) => {
      counts[stockState(product)] += 1;
    });
    return counts;
  }, [products]);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))].sort(),
    [products],
  );

  const visibleProducts = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    const filtered = products.filter((product) => {
      if (query && !`${product.product_name} ${product.description || ""}`.toLowerCase().includes(query)) return false;
      if (stockFilter !== "all" && stockState(product) !== stockFilter) return false;
      if (categoryFilter !== "all" && product.category !== categoryFilter) return false;
      return true;
    });

    const byDate = (product) => new Date(product.created_at).getTime() || 0;
    const sorters = {
      newest: (a, b) => byDate(b) - byDate(a),
      oldest: (a, b) => byDate(a) - byDate(b),
      "price-asc": (a, b) => Number(a.price) - Number(b.price),
      "price-desc": (a, b) => Number(b.price) - Number(a.price),
      "stock-asc": (a, b) => (Number(a.quantity) || 0) - (Number(b.quantity) || 0),
      "name-asc": (a, b) => a.product_name.localeCompare(b.product_name),
    };
    return [...filtered].sort(sorters[sortBy]);
  }, [products, searchText, stockFilter, categoryFilter, sortBy]);

  const hasActiveFilters = searchText.trim() !== "" || stockFilter !== "all" || categoryFilter !== "all";
  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedProducts = visibleProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  // Any filter change sends the seller back to the first page of results.
  function applyFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  function clearFilters() {
    setSearchText("");
    setStockFilter("all");
    setCategoryFilter("all");
    setPage(1);
  }

  const openEdit = (product) => {
    setEditOpen(true);
    setProductDetails(product);
  };
  const openView = (product) => {
    setViewOpen(true);
    setProductDetails(product);
  };
  const openDelete = (product) => {
    setDeleteOpen(true);
    setId(product.id);
    setProductName(product.product_name);
  };

  const stockTabs = [
    { value: "all", label: "All" },
    { value: "in", label: "In stock" },
    { value: "low", label: "Low stock" },
    { value: "out", label: "Out of stock" },
  ];

  const emptyState = products.length === 0 ? (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
        <PackageOpen size={26} />
      </span>
      <h3 className="mt-4 text-base font-semibold text-gray-900">No products yet</h3>
      <p className="mt-1 max-w-sm text-sm text-gray-500">Add your first product so shoppers have something to buy in your store.</p>
      <Link
        to="/add-products"
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
      >
        <Plus size={16} /> Add product
      </Link>
    </div>
  ) : (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gray-100 text-gray-500">
        <Search size={24} />
      </span>
      <h3 className="mt-4 text-base font-semibold text-gray-900">No products match your filters</h3>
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

  return (
    <div className="bg-gray-100 min-h-screen">
      <Header />

      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
        {/* Page header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between animate-fade-in-up">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Products</h1>
            <p className="mt-1 text-sm text-gray-500">
              {products.length} {products.length === 1 ? "product" : "products"} in your store
              {stockCounts.out > 0 && ` · ${stockCounts.out} out of stock`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/stock-up"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100"
            >
              <Store size={17} /> Stock Up marketplace
            </Link>
            <Link
              to="/add-products"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <Plus size={18} /> Add product
            </Link>
          </div>
        </div>

        <section className="surface-card overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm animate-fade-in-up">
          {/* Stock tabs */}
          <div className="flex gap-1 overflow-x-auto border-b border-gray-100 px-3 pt-3" role="tablist" aria-label="Filter by stock">
            {stockTabs.map((tab) => {
              const active = stockFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => applyFilter(setStockFilter, tab.value)}
                  className={`flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1 text-sm font-semibold transition ${
                    active ? "border-blue-600 text-blue-700" : "border-transparent text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {tab.label}
                  <span className={`rounded-full px-2 py-0.5 text-xs ${active ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-600"}`}>
                    {stockCounts[tab.value]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Toolbar */}
          <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
            <label className="relative flex-1">
              <span className="sr-only">Search products</span>
              <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => applyFilter(setSearchText, e.target.value)}
                placeholder="Search by name or description"
                className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-9 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => applyFilter(setSearchText, "")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                >
                  <X size={14} />
                </button>
              )}
            </label>

            <div className="grid grid-cols-2 gap-3 sm:flex">
              <label className="relative">
                <span className="sr-only">Category</span>
                <Tag size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <select
                  value={categoryFilter}
                  onChange={(e) => applyFilter(setCategoryFilter, e.target.value)}
                  className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white pl-9 pr-9 text-sm text-gray-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-52"
                >
                  <option value="all">All categories</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>{formatCategory(category)}</option>
                  ))}
                </select>
              </label>

              <label className="relative">
                <span className="sr-only">Sort by</span>
                <ArrowUpDown size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white pl-9 pr-9 text-sm text-gray-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-48"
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
            <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/60 px-4 py-2 text-sm">
              <span className="text-gray-600">
                Showing <span className="font-semibold text-gray-900">{visibleProducts.length}</span> of {products.length}
              </span>
              <button type="button" onClick={clearFilters} className="font-semibold text-blue-600 hover:text-blue-700">
                Clear filters
              </button>
            </div>
          )}

          {view === "grid" ? (
            <div className="border-t border-gray-100 p-4">
              {isRefreshing ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} className="overflow-hidden rounded-2xl border border-gray-100">
                      <div className="aspect-square animate-pulse bg-gray-100" />
                      <div className="space-y-2 p-3">
                        <div className="h-4 w-3/4 animate-pulse rounded bg-gray-100" />
                        <div className="h-4 w-1/3 animate-pulse rounded bg-gray-100" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : visibleProducts.length === 0 ? (
                emptyState
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                  {paginatedProducts.map((data) => (
                    <article
                      key={data.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition hover:border-blue-200 hover:shadow-md"
                    >
                      <button
                        type="button"
                        onClick={() => openView(data)}
                        className="relative block aspect-square overflow-hidden bg-gray-100"
                        aria-label={`View ${data.product_name}`}
                      >
                        <img
                          src={data.img}
                          alt=""
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <span className="absolute left-2 top-2">
                          <StockBadge product={data} />
                        </span>
                      </button>
                      <div className="flex flex-1 flex-col p-3">
                        <p className="truncate font-semibold text-gray-900">{data.product_name}</p>
                        <p className="mt-0.5 truncate text-xs text-gray-500">
                          {formatCategory(data.category)} · {Number(data.quantity) || 0} left
                        </p>
                        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                          <p className="font-bold text-blue-700">{formatPrice(data.price)}</p>
                          <div className="flex">
                            <ActionButton label={`Edit ${data.product_name}`} icon={Pencil} tone="blue" onClick={() => openEdit(data)} />
                            <ActionButton label={`Delete ${data.product_name}`} icon={Trash2} tone="red" onClick={() => openDelete(data)} />
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : (
          <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-y border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Added</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isRefreshing ? (
                  Array.from({ length: 4 }, (_, i) => (
                    <tr key={i}>
                      <td colSpan="5" className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 animate-pulse rounded-xl bg-gray-100" />
                          <div className="h-4 w-48 animate-pulse rounded bg-gray-100" />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : visibleProducts.length === 0 ? (
                  <tr>
                    <td colSpan="5">{emptyState}</td>
                  </tr>
                ) : (
                  paginatedProducts.map((data) => (
                    <tr key={data.id} className="transition hover:bg-gray-50/70">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={data.img}
                            alt=""
                            className="h-12 w-12 shrink-0 rounded-xl bg-gray-100 object-cover ring-1 ring-gray-200"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900">{data.product_name}</p>
                            <p className="mt-0.5 text-xs text-gray-500">{formatCategory(data.category)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-900">{formatPrice(data.price)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <StockBadge product={data} />
                          <span className="text-xs text-gray-500">{Number(data.quantity) || 0} left</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {new Date(data.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <ActionButton label={`View ${data.product_name}`} icon={Eye} tone="green" onClick={() => openView(data)} />
                          <ActionButton label={`Edit ${data.product_name}`} icon={Pencil} tone="blue" onClick={() => openEdit(data)} />
                          <ActionButton label={`Delete ${data.product_name}`} icon={Trash2} tone="red" onClick={() => openDelete(data)} />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-gray-100 border-t border-gray-100 md:hidden">
            {isRefreshing ? (
              Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex gap-3 p-4">
                  <div className="h-16 w-16 animate-pulse rounded-xl bg-gray-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-gray-100" />
                    <div className="h-4 w-1/3 animate-pulse rounded bg-gray-100" />
                  </div>
                </div>
              ))
            ) : visibleProducts.length === 0 ? (
              emptyState
            ) : (
              paginatedProducts.map((data) => (
                <div key={data.id} className="p-4">
                  <div className="flex gap-3">
                    <img
                      src={data.img}
                      alt=""
                      className="h-16 w-16 shrink-0 rounded-xl bg-gray-100 object-cover ring-1 ring-gray-200"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-semibold text-gray-900">{data.product_name}</p>
                        <StockBadge product={data} />
                      </div>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {formatCategory(data.category)} · {Number(data.quantity) || 0} left
                      </p>
                      <p className="mt-1 font-bold text-blue-700">{formatPrice(data.price)}</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <button type="button" onClick={() => openView(data)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-50 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100">
                      <Eye size={14} /> View
                    </button>
                    <button type="button" onClick={() => openEdit(data)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-50 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100">
                      <Pencil size={14} /> Edit
                    </button>
                    <button type="button" onClick={() => openDelete(data)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-50 py-2 text-xs font-semibold text-red-700 hover:bg-red-100">
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          </>
          )}

          {!isRefreshing && visibleProducts.length > 0 && (
            <Pagination
              page={currentPage}
              pageSize={pageSize}
              totalItems={visibleProducts.length}
              onPageChange={setPage}
              onPageSizeChange={(size) => applyFilter(setPageSize, size)}
            />
          )}
        </section>
      </div>

      {/* Modals */}
      {viewOpen && (
        <ViewProduct
          productDetails={productDetails}
          setViewOpen={setViewOpen}
          onEdit={() => {
            setViewOpen(false);
            openEdit(productDetails);
          }}
        />
      )}

      {editOpen && (
        <EditProduct
          setEditOpen={setEditOpen}
          productDetails={productDetails}
          onProductRefresh={fetchProducts}
        />
      )}

      {addOpen && (
        <AddProductModal onClose={() => navigate("/products")} onCreated={fetchProducts} />
      )}

      {deleteOpen && (
        <DeletePrompt
          id={id}
          productName={productName}
          deleteProduct={DeleteProduct}
          setDeleteOpen={setDeleteOpen}
        />
      )}
    </div>
  );
}

export default ProductPage;
