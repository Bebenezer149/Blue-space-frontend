import process from 'node:process';

const SITE_URL = process.env.PUBLIC_SITE_URL || 'https://www.bluespace.live';
const BACKEND_API = process.env.BACKEND_API || 'https://makola-pzk5.onrender.com/api';

const xmlEscape = (value) => String(value || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

export default async function handler(req, res) {
  try {
    const first = await fetch(`${BACKEND_API}/market-sellers?page=1`, { headers: { Accept: 'application/json' } });
    if (!first.ok) throw new Error('Seller list unavailable');
    const firstPage = await first.json();
    const sellers = Array.isArray(firstPage.data) ? [...firstPage.data] : [];
    const lastPage = Math.min(Number(firstPage.last_page) || 1, 100);
    const remaining = await Promise.all(Array.from({ length: lastPage - 1 }, (_, index) => fetch(`${BACKEND_API}/market-sellers?page=${index + 2}`, { headers: { Accept: 'application/json' } }).then((response) => response.ok ? response.json() : { data: [] })));
    for (const page of remaining) sellers.push(...(Array.isArray(page.data) ? page.data : []));
    const staticPaths = ['/', '/marketplace'];
    const urls = [...staticPaths.map((path) => `${SITE_URL}${path}`), ...sellers.filter((seller) => seller.link).map((seller) => `${SITE_URL}/store/${encodeURIComponent(seller.link)}`)];
    const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${xmlEscape(url)}</loc></url>`).join('\n')}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).send(body);
  } catch {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE_URL}/</loc></url><url><loc>${SITE_URL}/marketplace</loc></url></urlset>`);
  }
}
