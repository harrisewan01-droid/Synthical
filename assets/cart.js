/*
  Shared cart, stored in localStorage. Checkout sends it to Novinzo's pay page through novinzo.js.
  - window.SynthicalCart.add({ id, product, plan, price, image }, qty) adds an item and opens nothing.
  - Clicking any [data-cart-link] or [data-cart-open] opens the cart drawer.
  - Coming back from the pay page with ?checkout=success empties the cart; ?checkout=cancelled reopens it.
*/
(function () {
	'use strict';

	var CART_KEY = 'synthicalCart';
	var MAX_QTY = 99;

	var esc = function (value) {
		return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
	};
	var money = function (n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); };
	var clamp = function (n) { n = parseInt(n, 10); return isNaN(n) ? 1 : Math.max(1, Math.min(MAX_QTY, n)); };

	var read = function () {
		try {
			var items = JSON.parse(localStorage.getItem(CART_KEY)) || [];
			return Array.isArray(items) ? items.filter(function (x) { return x && x.key; }) : [];
		} catch (err) { return []; }
	};
	var listeners = [];
	var write = function (items) {
		try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (err) { }
		listeners.forEach(function (fn) { fn(items); });
	};

	var count = function (items) { return (items || read()).reduce(function (n, x) { return n + (x.qty || 1); }, 0); };
	var subtotal = function (items) { return (items || read()).reduce(function (n, x) { return n + x.price * (x.qty || 1); }, 0); };

	var imageFor = function (item) {
		if (item.image) { return item.image; }
		var list = window.SYNTHICAL_PRODUCTS || [];
		for (var i = 0; i < list.length; i++) {
			if (list[i].id === item.id || list[i].name === item.product) { return list[i].image; }
		}
		return 'assets/logo.png';
	};

	var api = {
		items: read,
		count: function () { return count(); },
		subtotal: function () { return subtotal(); },
		add: function (entry, qty) {
			justPaid = false;
			var items = read();
			var key = (entry.id || entry.product) + '|' + entry.plan;
			var found = items.filter(function (x) { return x.key === key; })[0];
			if (found) { found.qty = clamp((found.qty || 1) + (qty || 1)); }
			else { items.push({ key: key, id: entry.id, product: entry.product, plan: entry.plan, price: entry.price, image: entry.image, qty: clamp(qty || 1) }); }
			write(items);
		},
		setQty: function (key, qty) {
			write(read().map(function (x) { if (x.key === key) { x.qty = clamp(qty); } return x; }));
		},
		remove: function (key) { write(read().filter(function (x) { return x.key !== key; })); },
		clear: function () { write([]); },
		onChange: function (fn) { listeners.push(fn); },
		open: function () { openDrawer(); }
	};
	window.SynthicalCart = api;

	var syncBadges = function (items) {
		var n = count(items);
		Array.prototype.forEach.call(document.querySelectorAll('[data-cart-count]'), function (el) { el.textContent = n; });
		Array.prototype.forEach.call(document.querySelectorAll('[data-cart-link]'), function (el) {
			el.hidden = false;
			el.setAttribute('href', '#cart');
			el.setAttribute('aria-label', 'Shopping cart, ' + n + ' item' + (n === 1 ? '' : 's'));
			el.classList.toggle('is-empty', n === 0);
		});
	};

	var ICON_CLOSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
	var ICON_MINUS = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
	var ICON_PLUS = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
	var ICON_TRASH = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>';
	var ICON_CART = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 3 2 2 2 12h12l2-9H6"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></svg>';
	var ICON_BOLT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m13 2-9 12h7l-1 8 10-13h-8z"/></svg>';

	var drawer = null, lastFocus = null;

	var build = function () {
		drawer = document.createElement('div');
		drawer.className = 'cart-drawer';
		drawer.hidden = true;
		drawer.innerHTML =
			'<div class="cart-drawer-backdrop" data-cart-close></div>' +
			'<aside class="cart-drawer-panel" role="dialog" aria-modal="true" aria-labelledby="cartDrawerTitle" tabindex="-1">' +
				'<header class="cart-drawer-head">' +
					'<h2 id="cartDrawerTitle">Your cart <span class="cart-drawer-count" data-cart-drawer-count></span></h2>' +
					'<button type="button" class="cart-drawer-close" data-cart-close aria-label="Close cart">' + ICON_CLOSE + '</button>' +
				'</header>' +
				'<div class="cart-drawer-body" data-cart-body></div>' +
				'<footer class="cart-drawer-foot" data-cart-foot></footer>' +
			'</aside>';
		document.body.appendChild(drawer);

		drawer.addEventListener('click', function (e) {
			if (e.target.closest('[data-cart-close]')) { closeDrawer(); return; }
			var row = e.target.closest('[data-cart-key]');
			var key = row ? row.getAttribute('data-cart-key') : null;
			var step = e.target.closest('[data-cart-step]');
			if (step && key) {
				var item = read().filter(function (x) { return x.key === key; })[0];
				if (item) { api.setQty(key, (item.qty || 1) + parseInt(step.getAttribute('data-cart-step'), 10)); }
				return;
			}
			if (e.target.closest('[data-cart-remove]') && key) { api.remove(key); return; }
			if (e.target.closest('[data-cart-clear]')) { api.clear(); return; }
			var checkoutBtn = e.target.closest('[data-cart-checkout]');
			if (checkoutBtn) { checkout(checkoutBtn); }
		});
		drawer.addEventListener('change', function (e) {
			var input = e.target.closest('[data-cart-qty]');
			if (input) { api.setQty(input.closest('[data-cart-key]').getAttribute('data-cart-key'), input.value); }
		});
		drawer.addEventListener('keydown', function (e) {
			if (e.key === 'Escape') { closeDrawer(); return; }
			if (e.key !== 'Tab') { return; }
			var focusable = Array.prototype.filter.call(drawer.querySelectorAll('button, a[href], input'), function (el) { return !el.disabled && el.offsetParent !== null; });
			if (!focusable.length) { return; }
			var first = focusable[0], last = focusable[focusable.length - 1];
			if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
			else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
		});
	};

	var DISCORD = '<a href="https://discord.gg/synthicalcheats" target="_blank" rel="noopener">Discord</a>';
	var justPaid = false;

	var checkout = function (btn) {
		var note = drawer.querySelector('[data-cart-note]');
		var fail = function (message) {
			btn.disabled = false;
			btn.innerHTML = ICON_BOLT + 'Checkout';
			note.innerHTML = esc(message) + ' If this keeps happening, open a ticket in our ' + DISCORD + '.';
			note.hidden = false;
		};
		if (!window.SynthicalNovinzo) { fail('Online checkout isn\'t available on this page.'); return; }
		btn.disabled = true;
		btn.innerHTML = ICON_BOLT + 'Opening secure checkout…';
		note.hidden = true;
		window.SynthicalNovinzo.checkout(read()).then(function (url) {
			window.location.href = url;
		}, function (err) { fail(err && err.message ? err.message : 'Checkout is unavailable right now.'); });
	};

	// Keep cart prices in line with Novinzo, and drop plans it no longer sells.
	var reprice = function () {
		var nz = window.SynthicalNovinzo;
		if (!nz || !nz.loaded()) { return; }
		var items = read(), changed = false;
		items = items.filter(function (x) {
			var plan = nz.planFor(x.id, x.plan);
			if (!plan) { changed = true; return false; }
			if (plan.price !== x.price) { x.price = plan.price; changed = true; }
			return true;
		});
		if (changed) { write(items); }
	};

	var render = function () {
		if (!drawer) { return; }
		var items = read();
		var n = count(items);
		drawer.querySelector('[data-cart-drawer-count]').textContent = n ? '(' + n + ')' : '';
		var body = drawer.querySelector('[data-cart-body]');
		var foot = drawer.querySelector('[data-cart-foot]');

		if (!items.length && justPaid) {
			body.innerHTML = '<div class="cart-empty is-paid">' + ICON_BOLT.replace(/16/g, '34') + '<strong>Thanks for your order!</strong><p>Once your payment is confirmed you\'ll get an email with your order and delivery details. Need help? Open a ticket in our ' + DISCORD + '.</p><a class="btn" href="store.html">Keep browsing</a></div>';
			foot.innerHTML = '';
			foot.hidden = true;
			return;
		}
		if (!items.length) {
			body.innerHTML = '<div class="cart-empty">' + ICON_CART + '<strong>Your cart is empty</strong><p>Pick a product and plan to get started.</p><a class="btn" href="store.html">Browse products</a></div>';
			foot.innerHTML = '';
			foot.hidden = true;
			return;
		}

		body.innerHTML = '<ul class="cart-lines">' + items.map(function (x) {
			var qty = x.qty || 1;
			var href = x.id ? 'product.html?p=' + encodeURIComponent(x.id) : '#';
			return '<li class="cart-line" data-cart-key="' + esc(x.key) + '">' +
				'<a class="cart-line-art" href="' + href + '"><img src="' + esc(imageFor(x)) + '" alt="" loading="lazy"></a>' +
				'<div class="cart-line-info">' +
					'<a class="cart-line-name" href="' + href + '">' + esc(x.product) + '</a>' +
					'<span class="cart-line-plan">' + esc(x.plan) + ' &middot; ' + money(x.price) + ' each</span>' +
					'<div class="cart-line-controls">' +
						'<div class="cart-qty">' +
							'<button type="button" data-cart-step="-1" aria-label="Decrease quantity"' + (qty <= 1 ? ' disabled' : '') + '>' + ICON_MINUS + '</button>' +
							'<input type="number" min="1" max="' + MAX_QTY + '" value="' + qty + '" inputmode="numeric" aria-label="Quantity" data-cart-qty>' +
							'<button type="button" data-cart-step="1" aria-label="Increase quantity"' + (qty >= MAX_QTY ? ' disabled' : '') + '>' + ICON_PLUS + '</button>' +
						'</div>' +
						'<button type="button" class="cart-line-remove" data-cart-remove aria-label="Remove ' + esc(x.product + ' ' + x.plan) + '">' + ICON_TRASH + '<span>Remove</span></button>' +
					'</div>' +
				'</div>' +
				'<strong class="cart-line-total">' + money(x.price * qty) + '</strong>' +
			'</li>';
		}).join('') + '</ul>';

		var sub = subtotal(items);
		foot.hidden = false;
		foot.innerHTML =
			'<dl class="cart-sums">' +
				'<div class="is-total"><dt>Total</dt><dd>' + money(sub) + '</dd></div>' +
			'</dl>' +
			'<button type="button" class="btn cart-checkout" data-cart-checkout>' + ICON_BOLT + 'Checkout</button>' +
			'<p class="cart-note" data-cart-note role="alert" hidden></p>' +
			'<button type="button" class="cart-clear" data-cart-clear>Clear cart</button>';
	};

	var openDrawer = function () {
		if (!drawer) { build(); }
		render();
		lastFocus = document.activeElement;
		drawer.hidden = false;
		document.documentElement.classList.add('cart-open');
		window.requestAnimationFrame(function () {
			drawer.classList.add('is-open');
			drawer.querySelector('.cart-drawer-panel').focus();
		});
	};
	var closeDrawer = function () {
		if (!drawer || drawer.hidden) { return; }
		drawer.classList.remove('is-open');
		document.documentElement.classList.remove('cart-open');
		window.setTimeout(function () { drawer.hidden = true; }, 280);
		if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
	};

	api.onChange(function (items) { syncBadges(items); render(); });

	document.addEventListener('click', function (e) {
		var trigger = e.target.closest ? e.target.closest('[data-cart-link], [data-cart-open]') : null;
		if (!trigger) { return; }
		e.preventDefault();
		openDrawer();
	});
	window.addEventListener('storage', function (e) { if (e.key === CART_KEY) { syncBadges(); render(); } });

	var init = function () {
		try { localStorage.removeItem('synthicalCartCode'); } catch (err) { }
		reprice();
		syncBadges();
		var params = new URLSearchParams(window.location.search);
		var outcome = params.get('checkout');
		if (outcome) {
			params.delete('checkout');
			params.delete('session');
			var query = params.toString();
			window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
		}
		if (outcome === 'success') {
			justPaid = true;
			api.clear();
			openDrawer();
		} else if (outcome === 'cancelled' || window.location.hash === '#cart') {
			openDrawer();
		}
	};
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
