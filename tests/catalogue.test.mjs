import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import preview from "../api/store-preview.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("store visits skip the metadata API while link previews still match", () => {
  const { rewrites } = JSON.parse(read("../vercel.json"));
  const store = rewrites.find((rule) => rule.source === "/store/:slug");
  const pattern = new RegExp(store.has[0].value);
  assert.equal(pattern.test("Mozilla/5.0 Chrome/131.0 Safari/537.36"), false);
  for (const agent of ["WhatsApp/2", "facebookexternalhit/1.1", "Googlebot/2.1"]) {
    assert.ok(pattern.test(agent));
  }
  assert.equal(rewrites.at(-1).destination, "/index.html");
});

test("metadata uses the configured origin and returns the shell on API failure", async (t) => {
  const shell = read("../index.html");
  const urls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    urls.push(url);
    if (url.endsWith("/index.html")) return new Response(shell);
    throw new Error("offline");
  });
  const headers = {};
  let body;
  const res = {
    setHeader(key, value) { headers[key] = value; },
    status(code) { assert.equal(code, 200); return this; },
    send(html) { body = html; },
  };
  await preview({ query: { slug: "shop" }, url: "https://external.invalid" }, res);
  assert.equal(urls.length, 2);
  assert.ok(!urls[0].includes("external.invalid"));
  assert.equal(body, shell);
  assert.equal(headers["Cache-Control"], "private, no-store");
});

test("service worker never intercepts API requests or stores private navigations", async () => {
  const origin = "https://www.bluespace.live";
  const listeners = {};
  let writes = 0;
  runInNewContext(read("../public/service-worker.js"), {
    self: { location: { origin }, addEventListener: (name, cb) => { listeners[name] = cb; } },
    URL, Response, fetch: async () => new Response("<html></html>"),
    caches: { open: async () => ({ put: () => { writes++; } }) },
  });
  for (const path of ["/api/orders", "/api/user", "/api/moolre/latest", "/api/shared-carts/test",
    "/dashboard", "/confirm-order/test", "/buy-for-me/test", "/?token=example", "/"]) {
    let result;
    listeners.fetch({
      request: { url: origin + path, mode: "navigate", method: "GET", headers: new Headers() },
      respondWith(promise) { result = promise; },
    });
    if (path.startsWith("/api/")) assert.equal(result, undefined);
    await result;
    assert.equal(writes, path === "/" ? 1 : 0);
  }
});
