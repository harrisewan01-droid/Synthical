/*
  Novinzo catalog. Load after products-data.js and before anything that reads window.SYNTHICAL_PRODUCTS.
  - Every product, plan (variant), price, image and category comes from the Novinzo store through /api/catalog.
  - The last answer is kept in localStorage so pages render straight away; it is refreshed in the background and
    the page reloads once when something changed. The very first visit waits for the catalog before rendering.
  - Site-only details Novinzo has no field for (status, features, video...) go in SYNTHICAL_PRODUCT_EXTRAS.
  - window.SynthicalNovinzo.checkout(cartItems) sends the cart to /api/checkout and resolves the pay page URL.
*/
(function () {
	'use strict';

	var CACHE_KEY = 'synthicalCatalog';
	var RELOAD_KEY = 'synthicalCatalogReloads';
	var online = /^https?:$/.test(window.location.protocol);
	var extras = window.SYNTHICAL_PRODUCT_EXTRAS || {};
	var products = window.SYNTHICAL_PRODUCTS = [];
	var categories = window.SYNTHICAL_CATEGORIES = [];
	var loaded = false;

	var norm = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); };
	var parse = function (text) {
		try { var c = JSON.parse(text); return c && Array.isArray(c.products) ? c : null; } catch (err) { return null; }
	};

	var toProduct = function (r) {
		var x = extras[r.slug] || {};
		var planExtras = x.plans || {};
		var images = r.images || [];
		var image = x.image || images[0] || 'assets/logo.png';
		return {
			id: r.slug,
			name: r.name,
			description: r.description || '',
			category: r.category || null,
			game: x.game || (r.category ? r.category.name : ''),
			status: x.status || 'undetected',
			rating: x.rating || 0,
			reviewCount: x.reviewCount || 0,
			image: image,
			hero: x.hero || image,
			gallery: x.gallery || (images.length ? images : [image]),
			video: x.video || '',
			screenshots: x.screenshots || [],
			tech: x.tech || [],
			features: x.features || [],
			plans: r.variants.map(function (v) {
				var px = planExtras[v.name] || {};
				return { name: v.name, price: v.price, variantId: v.id, note: px.note, sub: px.sub || v.description || '' };
			})
		};
	};

	var load = function (catalog) {
		products.length = 0;
		categories.length = 0;
		catalog.products.forEach(function (r) {
			if (r.slug && r.variants && r.variants.length) { products.push(toProduct(r)); }
		});
		(catalog.categories || []).forEach(function (c) {
			var used = products.some(function (p) { return p.category && p.category.slug === c.slug; });
			if (used) { categories.push(c); }
		});
		loaded = true;
	};
	var save = function (text) { try { localStorage.setItem(CACHE_KEY, text); } catch (err) { } };

	var cachedText = null;
	try { cachedText = localStorage.getItem(CACHE_KEY); } catch (err) { }
	var cached = parse(cachedText);
	var ready;

	if (cached) {
		load(cached);
		ready = !online ? Promise.resolve() : fetch('/api/catalog', { headers: { accept: 'application/json' } })
			.then(function (r) { return r.ok ? r.text() : null; })
			.then(function (text) {
				var fresh = parse(text);
				if (!fresh || text === cachedText) { return; }
				save(text);
				load(fresh);
				var reloads = 0;
				try { reloads = parseInt(sessionStorage.getItem(RELOAD_KEY), 10) || 0; sessionStorage.setItem(RELOAD_KEY, String(reloads + 1)); } catch (err) { reloads = 99; }
				if (reloads < 3) { window.location.reload(); }
			})
			.catch(function () { });
	} else {
		// First visit: nothing cached, and the pages render products as they load, so wait for the catalog here.
		if (online) {
			try {
				var xhr = new XMLHttpRequest();
				xhr.open('GET', '/api/catalog', false);
				xhr.setRequestHeader('accept', 'application/json');
				xhr.send();
				var first = xhr.status === 200 ? parse(xhr.responseText) : null;
				if (first) { save(xhr.responseText); load(first); }
			} catch (err) { }
		}
		ready = Promise.resolve();
	}

	// Footer "Supported Games": one link per category, or per product when the store has no categories.
	var fillFooter = function () {
		var esc = function (value) {
			return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
		};
		var links = categories.length
			? categories.map(function (c) { return '<li><a href="store.html?category=' + encodeURIComponent(c.slug) + '">' + esc(c.name) + '</a></li>'; })
			: products.map(function (p) { return '<li><a href="product.html?p=' + encodeURIComponent(p.id) + '">' + esc(p.name) + '</a></li>'; });
		if (!links.length) { return; }
		Array.prototype.forEach.call(document.querySelectorAll('[data-foot-categories]'), function (ul) { ul.innerHTML = links.join(''); });
	};
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', fillFooter); } else { fillFooter(); }

	var planFor = function (id, planName) {
		var p = products.filter(function (x) { return x.id === id; })[0];
		return p ? p.plans.filter(function (pl) { return norm(pl.name) === norm(planName); })[0] || null : null;
	};

	window.SynthicalNovinzo = {
		loaded: function () { return loaded; },
		ready: function () { return ready; },
		planFor: planFor,
		checkout: function (cartItems) {
			if (!online) { return Promise.reject(new Error('Online checkout only works on the live site.')); }
			var lines = [], missing = [];
			(cartItems || []).forEach(function (x) {
				var plan = planFor(x.id, x.plan);
				if (plan && plan.variantId) { lines.push({ variantId: plan.variantId, quantity: x.qty || 1 }); }
				else { missing.push(x.product + ' (' + x.plan + ')'); }
			});
			if (missing.length) {
				return Promise.reject(new Error(missing.join(', ') + (missing.length > 1 ? ' aren\'t' : ' isn\'t') + ' available to buy online right now. Remove ' + (missing.length > 1 ? 'them' : 'it') + ' and try again.'));
			}
			return fetch('/api/checkout', {
				method: 'POST',
				headers: { 'content-type': 'application/json', accept: 'application/json' },
				body: JSON.stringify({ items: lines, returnPath: window.location.pathname })
			}).then(function (r) {
				return r.json().catch(function () { return {}; }).then(function (body) {
					if (!r.ok || !body.url) { throw new Error(body.error || 'Checkout is unavailable right now.'); }
					return body.url;
				});
			});
		}
	};
})();
