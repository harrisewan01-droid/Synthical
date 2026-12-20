// POST /api/checkout { items: [{ variantId, quantity }], returnPath }
// Creates a Novinzo prepared checkout for the cart and answers { url } of the store's pay page.
// NOVINZO_STORE_KEY must be a store API key (novinzo_sk_...) that is not read-only; it never leaves the server.
const { storeUrl } = require('./_novinzo');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_QTY = 99;
const MAX_LINES = 50;
let storeId = null;

function siteOrigin(req) {
	if (process.env.SITE_URL) { return process.env.SITE_URL.trim().replace(/\/+$/, ''); }
	return 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
}

// Only same-site paths such as "/store.html", never "//other.site".
function safePath(path) {
	return typeof path === 'string' && /^\/(?!\/)[\w\-./]*$/.test(path) ? path : '/store.html';
}

async function getStoreId() {
	if (!storeId) {
		const res = await fetch(storeUrl('/api/store'), { headers: { accept: 'application/json' } });
		if (!res.ok) { throw new Error('/api/store answered ' + res.status); }
		storeId = (await res.json()).id;
	}
	return storeId;
}

module.exports = async (req, res) => {
	res.setHeader('Cache-Control', 'no-store');
	if (req.method !== 'POST') {
		res.setHeader('Allow', 'POST');
		return res.status(405).json({ error: 'Method not allowed' });
	}
	const apiKey = process.env.NOVINZO_STORE_KEY;
	if (!apiKey) {
		console.error('Novinzo checkout: NOVINZO_STORE_KEY is not set');
		return res.status(500).json({ error: 'Checkout is not set up yet.' });
	}

	let body = req.body || {};
	if (typeof body === 'string') {
		try { body = JSON.parse(body); } catch (err) { body = {}; }
	}

	// Novinzo wants one line per variant.
	const lines = new Map();
	for (const item of Array.isArray(body.items) ? body.items : []) {
		const qty = Number(item && item.quantity);
		if (!item || !UUID.test(String(item.variantId)) || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
			return res.status(400).json({ error: 'Your cart has an item that can\'t be bought. Remove it and try again.' });
		}
		lines.set(item.variantId, Math.min(MAX_QTY, (lines.get(item.variantId) || 0) + qty));
	}
	if (!lines.size) { return res.status(400).json({ error: 'Your cart is empty.' }); }
	if (lines.size > MAX_LINES) { return res.status(400).json({ error: 'Your cart has too many different items for one checkout.' }); }

	const back = siteOrigin(req) + safePath(body.returnPath);
	try {
		const request = {
			_tag: 'Request',
			id: '1',
			tag: 'PreparedCheckoutCreate',
			headers: [],
			payload: {
				items: Array.from(lines, ([variantId, quantity]) => ({ variantId, quantity })),
				attributes: {},
				successUrl: back + '?checkout=success',
				cancelUrl: back + '?checkout=cancelled'
			}
		};
		const r = await fetch('https://dashboard.novinzo.com/api/rpc', {
			method: 'POST',
			headers: {
				Authorization: 'Bearer ' + apiKey,
				'Content-Type': 'application/ndjson',
				'x-store-id': await getStoreId()
			},
			body: JSON.stringify(request) + '\n'
		});
		const text = await r.text();
		let answer = {};
		try { answer = JSON.parse(text.trim().split('\n')[0]); } catch (err) { answer = {}; }
		const exit = answer.exit || {};
		if (exit._tag === 'Success' && exit.value && exit.value.url) {
			return res.status(200).json({ url: exit.value.url });
		}

		console.error('Novinzo checkout:', r.status, text);
		const cause = JSON.stringify(exit.cause || '');
		if (/Unavailable|OutOfStock|NotFound|Lines/i.test(cause)) {
			return res.status(422).json({ error: 'Some items in your cart can\'t be bought right now (sold out or no longer sold). Remove them and try again.' });
		}
		return res.status(502).json({ error: 'Checkout is unavailable right now.' });
	} catch (err) {
		console.error('Novinzo checkout:', err);
		return res.status(502).json({ error: 'Checkout is unavailable right now.' });
	}
};
