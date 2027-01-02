import { API_URL } from "./config";

let pending;

// Share an in-flight request across routes. The browser handles freshness
// after it settles using the public shelf's Cache-Control header.
export function getMarketProducts() {
  if (!pending) {
    pending = fetch(`${API_URL}/market-products?view=shelf`, {
      headers: { Accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Marketplace unavailable");
        const products = await response.json();
        if (!Array.isArray(products)) throw new Error("Invalid product list");
        return products;
      })
      .finally(() => { pending = undefined; });
  }
  return pending;
}
