import process from 'node:process';

const SITE_URL = process.env.PUBLIC_SITE_URL || 'https://www.bluespace.live';
const BACKEND_API = process.env.BACKEND_API || 'https://makola-pzk5.onrender.com/api';

const escapeHtml = (value) => String(value || '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

function setMeta(html, attribute, key, tag) {
  const pattern = new RegExp(`<meta\\b(?=[^>]*\\b${attribute}=["']${key}["'])[^>]*>`, 'i');
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `  ${tag}\n</head>`);
}

export default async function handler(req, res) {
  const slug = String(req.query?.slug || '').trim();
  try {
    const origin = new URL(SITE_URL).origin;
    const shellResponse = await fetch(`${origin}/index.html`, { headers: { Accept: 'text/html' } });
    if (!shellResponse.ok) throw new Error('Frontend shell unavailable');
    let html = await shellResponse.text();
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store');

    // This route must always serve the SPA. Store data is only needed to enrich
    // social metadata; the browser loads the store through the normal API path.
    if (!slug || slug.length > 255 || slug.includes('/')) return res.status(200).send(html);
    const storeResponse = await fetch(`${BACKEND_API}/show-products?link=${encodeURIComponent(slug)}`, { signal: AbortSignal.timeout(6500), headers: { Accept: 'application/json' } }).catch(() => null);
    if (!storeResponse?.ok) return res.status(200).send(html);
    const store = await storeResponse.json();
    const name = store.business_name || 'Blue Space store';
    const title = `${name} | Shop on Blue Space`;
    const description = `Explore products and shop directly from ${name} on Blue Space.`;
    const image = store.banner || store.profile_picture || store.products?.[0]?.img || `${SITE_URL}/social-preview.jpg`;
    const imageUrl = new URL(image, SITE_URL).href;
    const canonical = `${SITE_URL}/store/${encodeURIComponent(slug)}`;
    html = html.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
    html = setMeta(html, 'name', 'description', `<meta name="description" content="${escapeHtml(description)}">`);
    html = setMeta(html, 'property', 'og:title', `<meta property="og:title" content="${escapeHtml(title)}">`);
    html = setMeta(html, 'property', 'og:description', `<meta property="og:description" content="${escapeHtml(description)}">`);
    html = setMeta(html, 'property', 'og:type', `<meta property="og:type" content="website">`);
    html = setMeta(html, 'property', 'og:url', `<meta property="og:url" content="${escapeHtml(canonical)}">`);
    html = setMeta(html, 'property', 'og:image', `<meta property="og:image" content="${escapeHtml(imageUrl)}">`);
    html = setMeta(html, 'name', 'twitter:card', `<meta name="twitter:card" content="summary_large_image">`);
    html = setMeta(html, 'name', 'twitter:title', `<meta name="twitter:title" content="${escapeHtml(title)}">`);
    html = setMeta(html, 'name', 'twitter:description', `<meta name="twitter:description" content="${escapeHtml(description)}">`);
    html = setMeta(html, 'name', 'twitter:image', `<meta name="twitter:image" content="${escapeHtml(imageUrl)}">`);
    html = html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${escapeHtml(canonical)}">`);
    return res.status(200).send(html);
  } catch {
    try {
      const origin = new URL(SITE_URL).origin;
      const fallback = await fetch(`${origin}/index.html`, { headers: { Accept: 'text/html' } });
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'private, no-store');
      return res.status(200).send(await fallback.text());
    } catch {
      return res.status(502).send('Blue Space is temporarily unavailable.');
    }
  }
}
