// Shared helpers for the Vercel functions in /api. Files starting with "_" are not routes.
const STORE_DOMAIN = (process.env.NOVINZO_STORE_DOMAIN || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');

function storeUrl(path) {
	if (!STORE_DOMAIN) { throw new Error('NOVINZO_STORE_DOMAIN is not set'); }
	return 'https://' + STORE_DOMAIN + path;
}

// Novinzo sends money as a string of minor units ("1499" = 14.99).
function toPrice(money) {
	const n = Number(money && money.amountMinorUnits);
	return Number.isFinite(n) ? n / 100 : null;
}

module.exports = { storeUrl, toPrice };
