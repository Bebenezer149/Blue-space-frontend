import { Link } from "react-router-dom";
import { Check, ShoppingCart, Store } from "lucide-react";

const LOW_STOCK_LIMIT = 5;

const formatPrice = (price) =>
  `GH₵ ${Number(price || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Product card for the storefront and the marketplace shelf.
 * Storefront: pass onAddToCart/onOpen/onViewCart. Once the product is in the cart the
 * button switches to "Added to cart" and opens the cart, where the quantity is changed.
 * Marketplace: without onAddToCart the card links to the seller's store instead.
 */
function ProductCard({ product, cartQuantity = 0, onAddToCart, onOpen, onViewCart }) {
  const stock = Math.max(0, Number(product.quantity) || 0);
  const isOutOfStock = product.status === "OUT_OF_STOCK" || stock === 0;
  const isLowStock = !isOutOfStock && stock <= LOW_STOCK_LIMIT;
  const inCart = cartQuantity > 0;
  const storeLink = product.user?.link
    ? `/store/${encodeURIComponent(product.user.link)}?ref=marketplace`
    : null;
  const open = () => (onOpen ? onOpen(product) : null);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/5">
      <MediaWrapper
        onOpen={onOpen && open}
        storeLink={storeLink}
        label={`View details for ${product.product_name}`}
      >
        <img
          src={product.img}
          alt=""
          loading="lazy"
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${isOutOfStock ? "opacity-60 grayscale" : ""}`}
        />
        {isOutOfStock ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            Sold out
          </span>
        ) : isLowStock ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-amber-500/95 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            Only {stock} left
          </span>
        ) : null}
        {inCart && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-blue-600 px-2 py-1 text-[11px] font-semibold text-white shadow">
            <Check size={12} strokeWidth={3} /> {cartQuantity} in cart
          </span>
        )}
      </MediaWrapper>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {product.category && (
          <p className="truncate text-[11px] font-medium uppercase tracking-wide text-slate-400">
            {product.category.replaceAll("&", " & ")}
          </p>
        )}
        <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-5 text-slate-900 sm:text-base">
          {onOpen ? (
            <button type="button" onClick={open} className="cursor-pointer text-left hover:text-blue-700">
              {product.product_name}
            </button>
          ) : (
            product.product_name
          )}
        </h3>
        <p className="mt-1.5 text-base font-bold text-slate-900 sm:text-lg">{formatPrice(product.price)}</p>

        <div className="mt-auto pt-3">
          {!onAddToCart ? (
            storeLink && (
              <Link
                to={storeLink}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 truncate rounded-xl border border-blue-200 bg-blue-50 px-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 sm:text-sm"
              >
                <Store size={16} className="shrink-0" />
                <span className="truncate">Visit {product.user.business_name || "store"}</span>
              </Link>
            )
          ) : inCart ? (
            <button
              type="button"
              onClick={onViewCart}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 sm:text-sm"
            >
              <Check size={16} strokeWidth={2.5} /> Added to cart
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              disabled={isOutOfStock}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none sm:text-sm"
            >
              <ShoppingCart size={16} /> {isOutOfStock ? "Sold out" : "Add to cart"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function MediaWrapper({ onOpen, storeLink, label, children }) {
  const className = "relative block aspect-square cursor-pointer overflow-hidden bg-slate-100";
  if (onOpen) {
    return (
      <button type="button" onClick={onOpen} className={className} aria-label={label}>
        {children}
      </button>
    );
  }
  if (storeLink) {
    return (
      <Link to={storeLink} className={className} aria-label={label}>
        {children}
      </Link>
    );
  }
  return <div className={className}>{children}</div>;
}

export default ProductCard;
