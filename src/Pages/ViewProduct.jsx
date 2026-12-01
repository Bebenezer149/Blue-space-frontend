import { useEffect, useState } from "react";
import { CalendarDays, Check, Flag, Package, Pencil, ShoppingCart, Tag, X } from "lucide-react";

function getVariantImages(productDetails) {
  if (Array.isArray(productDetails.product_image)) {
    return productDetails.product_image
      .map((image) => image?.secondary_url)
      .filter((image) => typeof image === "string" && image);
  }

  const images = productDetails.variant ?? productDetails.images ?? [];
  if (Array.isArray(images)) {
    return images.filter((image) => typeof image === "string" && image);
  }

  if (typeof images === "string" && images) {
    try {
      const parsedImages = JSON.parse(images);
      if (Array.isArray(parsedImages)) {
        return parsedImages.filter((image) => typeof image === "string" && image);
      }
    } catch {
      return [images];
    }
  }

  return [];
}

const LOW_STOCK_LIMIT = 5;

function stockInfo(productDetails) {
  const quantity = Number(productDetails.quantity) || 0;
  if (productDetails.status === "OUT_OF_STOCK" || quantity === 0) {
    return { label: "Out of stock", detail: "Currently unavailable", className: "bg-red-50 text-red-700 ring-red-600/20", dot: "bg-red-500", available: false };
  }
  if (quantity <= LOW_STOCK_LIMIT) {
    return { label: "Low stock", detail: `Only ${quantity} left`, className: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500", available: true };
  }
  return { label: "In stock", detail: `${quantity} available`, className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500", available: true };
}

const formatPrice = (price) =>
  `GH₵ ${Number(price || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Product details modal, shared by the seller's Products page and the public storefront.
 * Pass `onEdit` (seller) or `onAddToCart` (shopper) to show the matching footer action.
 * Shoppers whose cart already holds the product (`cartQuantity`) get a "View cart" action.
 */
function ViewProduct({ productDetails, setViewOpen, onEdit, onAddToCart, cartQuantity = 0, onViewCart, onReport }) {
  const variantImages = getVariantImages(productDetails);
  const images = [productDetails.img, ...variantImages].filter(Boolean);
  const [selectedImage, setSelectedImage] = useState(productDetails.img);
  const activeImage = images.includes(selectedImage) ? selectedImage : productDetails.img;
  const stock = stockInfo(productDetails);
  const name = productDetails.product_name || "Product";
  const close = () => setViewOpen(false);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") setViewOpen(false);
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [setViewOpen]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-product-title"
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-modal-in sm:rounded-3xl"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-white/90 text-gray-600 shadow-sm ring-1 ring-gray-200 backdrop-blur transition hover:bg-white hover:text-gray-900"
        >
          <X size={18} />
        </button>

        <div className="grid overflow-y-auto md:grid-cols-2">
          {/* Gallery */}
          <div className="bg-gray-50 p-4 sm:p-6">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-gray-100 ring-1 ring-gray-200">
              <img src={activeImage} alt={`${name} image`} className="h-full w-full object-cover" />
              <span className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset backdrop-blur ${stock.className}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${stock.dot}`} />
                {stock.label}
              </span>
            </div>

            {images.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {images.map((image, index) => {
                  const active = activeImage === image;
                  return (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(image)}
                      aria-label={`Show product image ${index + 1}`}
                      aria-pressed={active}
                      className={`h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl ring-2 transition ${
                        active ? "ring-blue-600" : "ring-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img src={image} alt="" className="h-full w-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col p-5 sm:p-7">
            {productDetails.category && (
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                <Tag size={12} />
                {productDetails.category.replaceAll("&", " & ")}
              </span>
            )}

            <h2 id="view-product-title" className="mt-3 pr-8 text-2xl font-bold leading-tight tracking-tight text-gray-900 sm:text-3xl">
              {name}
            </h2>

            <p className="mt-3 text-3xl font-bold tracking-tight text-blue-700">{formatPrice(productDetails.price)}</p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-gray-100 bg-gray-50 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                  <Package size={14} /> Availability
                </p>
                <p className="mt-1 text-sm font-semibold text-gray-900">{stock.detail}</p>
              </div>
              <div className="rounded-2xl border border-gray-100 bg-gray-50 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                  <CalendarDays size={14} /> Added
                </p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {productDetails.created_at
                    ? new Date(productDetails.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
                    : "—"}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-semibold text-gray-900">Description</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-600">
                {productDetails.description || "No description provided."}
              </p>
              {onReport && (
                <button
                  type="button"
                  onClick={onReport}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-red-600"
                >
                  <Flag size={12} /> Report this product
                </button>
              )}
            </div>

            {(onEdit || onAddToCart) && (
              <div className="mt-auto flex flex-col-reverse gap-3 pt-7 sm:flex-row">
                <button
                  type="button"
                  onClick={close}
                  className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Close
                </button>
                {onEdit && (
                  <button
                    type="button"
                    onClick={onEdit}
                    className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700"
                  >
                    <Pencil size={16} /> Edit product
                  </button>
                )}
                {onAddToCart && cartQuantity > 0 && onViewCart && (
                  <button
                    type="button"
                    onClick={onViewCart}
                    className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    <Check size={16} strokeWidth={2.5} /> In cart ({cartQuantity}) · View
                  </button>
                )}
                {onAddToCart && !(cartQuantity > 0 && onViewCart) && (
                  <button
                    type="button"
                    onClick={onAddToCart}
                    disabled={!stock.available}
                    className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300 disabled:shadow-none"
                  >
                    <ShoppingCart size={16} /> {stock.available ? "Add to cart" : "Out of stock"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ViewProduct;
