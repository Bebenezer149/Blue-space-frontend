import { API_URL } from "./config";

// Anonymous storefront analytics that power the seller's Insights page.
// Only a random per-browser id is sent — no names, phone numbers or IP-based tracking.
const VISITOR_KEY = "bs_visitor_id";

export function getVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

// Sellers can tag shared links, e.g. /store/my-shop?ref=whatsapp
function getCampaignSource() {
  const params = new URLSearchParams(window.location.search);
  return params.get("utm_source") || params.get("ref") || null;
}

export function trackStoreEvent(store, event, productId) {
  if (!store) return;

  // Don't count sellers browsing their own store.
  if (localStorage.getItem("slug") === store) return;

  const body = {
    store,
    event,
    visitor_id: getVisitorId(),
    referrer: document.referrer || null,
    source: getCampaignSource(),
  };
  if (productId) body.product_id = productId;

  const token = localStorage.getItem("token");

  fetch(`${API_URL}/track`, {
    method: "POST",
    keepalive: true,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  }).catch(() => {});
  const platformName = { store_view: "store_viewed", product_view: "product_viewed", add_to_cart: "product_added_to_cart", checkout_started: "checkout_started" }[event];
  if (platformName) trackPlatformEvent(platformName);
}

export function trackPlatformEvent(event) {
  fetch(`${API_URL}/admin/platform-events`, {
    method: "POST",
    keepalive: true,
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ event, visitor_id: getVisitorId() }),
  }).catch(() => {});
}
