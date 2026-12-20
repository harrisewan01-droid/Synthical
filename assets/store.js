/*
  Product cards from the Novinzo catalog (window.SYNTHICAL_PRODUCTS). Load after novinzo.js and before theme.js.
  - [data-product-grid]: filled with product cards; data-limit="6" shows only the first six.
  - [data-category-filter]: category buttons for the grid on the same page (?category=<slug> preselects one).
  - [data-board-products]: the home page status list (first six products).
  - [data-featured-*]: the home page banner, filled from the first product.
*/
(function () {
	'use strict';

	var products = window.SYNTHICAL_PRODUCTS || [];
	var categories = window.SYNTHICAL_CATEGORIES || [];
	var LABELS = { undetected: 'Undetected', testing: 'Testing', maintenance: 'Maintenance', down: 'Down', development: 'In Development', planned: 'Planned' };
	var ICON_STAR = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg>';
	var ICON_CHECK = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
	var ICON_ARROW = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>';

	var esc = function (value) {
		return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
	};
	var money = function (n) { return '$' + Number(n).toFixed(2); };
	var fromPrice = function (p) { return Math.min.apply(null, p.plans.map(function (pl) { return pl.price; })); };
	var pill = function (p) { return '<span class="theme-pill is-status tone-st-' + esc(p.status) + '">' + ICON_CHECK + esc(LABELS[p.status] || p.status) + '</span>'; };

	var card = function (p, i) {
		return '<a class="theme-pick" href="product.html?p=' + encodeURIComponent(p.id) + '" data-category="' + esc(p.category ? p.category.slug : '') + '">' +
			'<div class="theme-pick-art"><img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy" width="960" height="1200"></div>' +
			(p.reviewCount ? '<span class="theme-pick-tag is-star">' + ICON_STAR + '<b>' + p.rating.toFixed(1) + '</b><small>' + p.reviewCount + ' Reviews</small></span>' : '') +
			'<span class="theme-pick-index geist-mono">' + (i < 9 ? '0' : '') + (i + 1) + '</span>' +
			'<div class="theme-pick-body">' + pill(p) +
				'<h3>' + esc(p.name) + '</h3>' +
				'<div class="theme-pick-row"><span class="theme-pick-label">From</span><span class="theme-pick-price">' + money(fromPrice(p)) + '</span></div>' +
				'<span class="theme-pick-button"><span>Explore product</span><i>' + ICON_ARROW + '</i></span>' +
			'</div></a>';
	};
	var EMPTY = '<p class="theme-store-empty">No products yet. Check back soon or ask in our <a href="https://discord.gg/synthicalcheats" target="_blank" rel="noopener">Discord</a>.</p>';

	Array.prototype.forEach.call(document.querySelectorAll('[data-product-grid]'), function (grid) {
		var limit = parseInt(grid.getAttribute('data-limit'), 10) || products.length;
		var list = products.slice(0, limit);
		grid.innerHTML = list.length ? list.map(card).join('') : EMPTY;
	});

	var filter = document.querySelector('[data-category-filter]');
	var grid = document.querySelector('[data-product-grid]');
	if (filter && grid && categories.length) {
		var count = function (slug) { return products.filter(function (p) { return !slug || (p.category && p.category.slug === slug); }).length; };
		filter.innerHTML = [{ slug: '', name: 'All' }].concat(categories).map(function (c) {
			return '<button type="button" class="theme-store-cat" data-category-slug="' + esc(c.slug) + '" aria-pressed="false">' + esc(c.name) + '<span>' + count(c.slug) + '</span></button>';
		}).join('');
		filter.hidden = false;

		var choose = function (slug) {
			if (!categories.some(function (c) { return c.slug === slug; })) { slug = ''; }
			Array.prototype.forEach.call(filter.querySelectorAll('[data-category-slug]'), function (btn) {
				btn.setAttribute('aria-pressed', String(btn.getAttribute('data-category-slug') === slug));
			});
			Array.prototype.forEach.call(grid.querySelectorAll('.theme-pick'), function (el) {
				el.hidden = !!slug && el.getAttribute('data-category') !== slug;
			});
			var params = new URLSearchParams(window.location.search);
			if (slug) { params.set('category', slug); } else { params.delete('category'); }
			var query = params.toString();
			window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
		};
		filter.addEventListener('click', function (e) {
			var btn = e.target.closest('[data-category-slug]');
			if (btn) { choose(btn.getAttribute('data-category-slug')); }
		});
		choose(new URLSearchParams(window.location.search).get('category') || '');
	}

	var board = document.querySelector('[data-board-products]');
	if (board) {
		board.innerHTML = products.length ? products.slice(0, 6).map(function (p) {
			return '<li class="tone-st-' + esc(p.status) + '"><a href="product.html?p=' + encodeURIComponent(p.id) + '"><img src="' + esc(p.image) + '" alt="" loading="lazy" width="52" height="52"><span>' + esc(p.name) + '</span></a>' +
				'<span class="theme-board-status"><i></i>' + esc(LABELS[p.status] || p.status) + '</span></li>';
		}).join('') : '<li class="tone-st-undetected"><span>No products yet.</span></li>';
	}

	var featured = products[0];
	var setText = function (sel, text) { var el = document.querySelector(sel); if (el) { el.textContent = text; } };
	if (featured) {
		setText('[data-featured-title]', 'Get ' + featured.name + ' today.');
		setText('[data-featured-from]', 'From ' + money(fromPrice(featured)) + '.');
		setText('[data-featured-name]', featured.name);
		var image = document.querySelector('[data-featured-image]');
		if (image) { image.setAttribute('src', featured.image); }
		var status = document.querySelector('[data-featured-status]');
		if (status) { status.outerHTML = pill(featured); }
		var buy = document.querySelector('[data-featured-buy]');
		if (buy) { buy.setAttribute('href', 'product.html?p=' + encodeURIComponent(featured.id) + '#buy'); }
	} else {
		var statusEl = document.querySelector('[data-featured-status]');
		if (statusEl) { statusEl.remove(); }
	}
})();
