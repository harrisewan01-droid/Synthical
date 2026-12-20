// GET /api/catalog: every live product of the Novinzo store with its variants, prices, images and category.
// Products come from the store's public storefront API. Categories need NOVINZO_STORE_KEY (a read-only
// novinzo_sk_ store key); without it the catalog is answered with no categories.
const { storeUrl, toPrice } = require('./_novinzo');

const DASHBOARD = 'https://dashboard.novinzo.com/api/plugins/categories/admin';

async function getJson(url, init) {
	const res = await fetch(url, Object.assign({ headers: { accept: 'application/json' } }, init));
	if (!res.ok) { throw new Error(url + ' answered ' + res.status); }
	return res.json();
}

async function loadCategories(productIds) {
	const key = process.env.NOVINZO_STORE_KEY;
	if (!key || !productIds.length) { return { list: [], byProduct: {} }; }
	const post = (path, body) => getJson(DASHBOARD + path, {
		method: 'POST',
		headers: { accept: 'application/json', 'content-type': 'application/json', authorization: 'Bearer ' + key },
		body: JSON.stringify(body)
	});
	try {
		const [list, links] = await Promise.all([post('/list', {}), post('/core/products/data', productIds)]);
		const byProduct = {};
		(links || []).forEach(([productId, c]) => { if (c) { byProduct[productId] = { slug: c.slug, name: c.name }; } });
		const categories = (list || []).map((x) => x.category).filter(Boolean)
			.map((c) => ({ slug: c.slug, name: c.name, description: c.description || '' }));
		return { list: categories, byProduct };
	} catch (err) {
		console.error('Novinzo categories:', err);
		return { list: [], byProduct: {} };
	}
}

module.exports = async (req, res) => {
	if (req.method !== 'GET') {
		res.setHeader('Allow', 'GET');
		return res.status(405).json({ error: 'Method not allowed' });
	}
	try {
		const slugs = [];
		for (let page = 1; page <= 10; page++) {
			const list = await getJson(storeUrl('/api/products?page=' + page + '&pageSize=100'));
			(list.items || []).forEach((p) => { if (p.urlSlug) { slugs.push(p.urlSlug); } });
			if (!list.pagination || !list.pagination.hasNextPage) { break; }
		}
		const details = await Promise.all(slugs.map((slug) => getJson(storeUrl('/api/products/' + encodeURIComponent(slug)))));
		const categories = await loadCategories(details.map((p) => p.id).filter(Boolean));

		const products = details.map((p) => ({
			id: p.id,
			slug: p.urlSlug,
			name: String(p.name || '').trim(),
			description: p.description || '',
			category: categories.byProduct[p.id] || null,
			images: (p.images || []).slice().sort((a, b) => (a.position || 0) - (b.position || 0)).map((img) => img.url).filter(Boolean),
			variants: (p.variants || [])
				.slice()
				.sort((a, b) => (a.sortIndex || 0) - (b.sortIndex || 0))
				.map((v) => ({ id: v.id, name: String(v.name || '').trim(), description: v.description || '', price: toPrice(v.unitPrice), availability: v.availability || null }))
				.filter((v) => v.price !== null)
		}));
		res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=600');
		return res.status(200).json({ products, categories: categories.list });
	} catch (err) {
		console.error('Novinzo catalog:', err);
		res.setHeader('Cache-Control', 'no-store');
		return res.status(502).json({ error: 'Could not load products from Novinzo.' });
	}
};
