/*
  Reviews page data.
  - SYNTHICAL_REVIEW_SUMMARY: the numbers in the summary card at the top (kept separate so they can include older reviews).
  - SYNTHICAL_REVIEWS: newest first. `product` is a product id from products-data.js, `plan` is the plan name shown on the badge.
*/
window.SYNTHICAL_REVIEW_SUMMARY = {
	average: 4.8,
	total: 399,
	breakdown: { 5: 341, 4: 30, 3: 23, 2: 0, 1: 5 }
};

window.SYNTHICAL_REVIEWS = [
	{ name: 'monn', rating: 5, product: 'rob-run-external', plan: '3 Day', time: '2026-12-20T11:57:06Z', text: 'Very, very good. I only got banned because I was being blatant' },
	{ name: 'monn', rating: 5, product: 'reported-hwid-spoofer', plan: '3 Day', time: '2026-12-20T11:56:07Z', text: 'does what it needs to do perfectly but i do wish i only needed to do it once' },
	{ name: 'nnn', rating: 5, product: 'rust-external', plan: '1 Week', time: '2026-12-20T11:07:36Z', text: 'rust dose not work for me idky  but i have a rob run it was good i use it for a week and did not get banned' },
	{ name: 'Space2115', rating: 5, product: 'rob-run-external', plan: 'Lifetime', time: '2026-12-20T09:10:45Z', text: 'very good, pls make skin changer for car', helpful: 1 },
	{ name: 'johndle234532', rating: 5, product: 'rust-internal', plan: '1 Day', time: '2026-12-20T06:06:59Z', text: 'fun to use' },
	{ name: 'm5v1ctor', rating: 5, product: 'rob-run-external', plan: '1 Month', time: '2026-12-20T03:53:05Z', text: 'spent over 100$ here really good cheat' },
	{ name: 'Hubciu', rating: 5, product: 'rob-run-external', plan: '1 Day', time: '2026-12-19T20:24:28Z', text: 'good cheat' },
	{ name: 'matis', rating: 5, product: 'rob-run-external', plan: '1 Day', time: '2026-12-19T20:10:58Z', text: 'Very great cheats, my friend used some free slop got banned in 10 mins im using this no config 10h+ no ban at all. Recommend.' },
	{ name: 'Yzuka', rating: 5, product: 'fortnite-external', plan: 'Lifetime', time: '2026-12-19T19:16:33Z', text: 'Literally the safest and best cheeto on the market, ive been using it for months and I won\'t regret buying lifetime muhahah' },
	{ name: 'ImBou', rating: 5, product: 'rob-run-external', plan: '1 Day', time: '2026-12-19T18:54:53Z', text: 'JUST best External now 120h + with this cheat and still no ban fast update every time.', helpful: 1 }
];

(function () {
	'use strict';

	var root = document.querySelector('[data-reviews]');
	if (!root) { return; }

	var PER_PAGE = 10;
	var summary = window.SYNTHICAL_REVIEW_SUMMARY || { average: 0, total: 0, breakdown: {} };
	var reviews = (window.SYNTHICAL_REVIEWS || []).map(function (r, i) { r.id = i; return r; });
	var products = window.SYNTHICAL_PRODUCTS || [];

	var STAR = '<svg class="dx-i" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg>';
	var SEG_STAR = '<svg class="dx-i vrSegStar" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg>';
	var CHECK = '<svg class="dx-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
	var BOX = '<svg class="dx-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/></svg>';
	var THUMB = '<svg class="dx-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v11H3V10zM7 10l4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.1 21H7"/></svg>';
	var CHEVRON = '<svg class="dx-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
	var NEXT = '<svg class="dx-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
	var PREV = '<svg class="dx-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>';

	var esc = function (value) {
		return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
	};
	var findProduct = function (id) {
		for (var i = 0; i < products.length; i++) { if (products[i].id === id) { return products[i]; } }
		return null;
	};
	var stars = function (rating, size) {
		var five = STAR + STAR + STAR + STAR + STAR;
		return '<span class="vrDxStars' + (size ? ' vrDxStars--' + size : '') + '" style="--vr-fill: ' + Math.round(rating / 5 * 100) + '%" role="img" aria-label="Rated ' + rating.toFixed(1) + ' out of 5">' +
			'<span class="vrDxStars__base">' + five + '</span><span class="vrDxStars__fill">' + five + '</span></span>';
	};
	var avatar = function (name) {
		var hash = 0;
		for (var i = 0; i < name.length; i++) { hash = (hash * 31 + name.charCodeAt(i)) % 360; }
		var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="hsl(' + hash + ',45%,55%)"/><text x="32" y="32" dy=".35em" text-anchor="middle" fill="#fff" font-size="34" font-family="Arial,sans-serif">' + esc(name.charAt(0).toUpperCase()) + '</text></svg>';
		return 'data:image/svg+xml,' + encodeURIComponent(svg);
	};
	var ago = function (date) {
		var secs = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
		var units = [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']];
		for (var i = 0; i < units.length; i++) {
			var n = Math.floor(secs / units[i][0]);
			if (n >= 1) { return n + ' ' + units[i][1] + (n > 1 ? 's' : '') + ' ago'; }
		}
		return 'Just now';
	};

	var voted = {};
	try { voted = JSON.parse(localStorage.getItem('synthicalHelpful') || '{}') || {}; } catch (err) { voted = {}; }

	var state = { rating: 0, product: '', sort: 'newest', page: 1 };
	var params = new URLSearchParams(window.location.search);
	if (params.get('rating')) { state.rating = parseInt(params.get('rating'), 10) || 0; }
	if (params.get('product')) { state.product = params.get('product'); }
	if (params.get('sort')) { state.sort = params.get('sort'); }

	var average = summary.average;
	var total = summary.total;
	var breakdown = summary.breakdown || {};
	var recommend = total ? Math.round(((breakdown[5] || 0) + (breakdown[4] || 0)) / total * 100) : 0;

	var bars = [5, 4, 3, 2, 1].map(function (n) {
		var c = breakdown[n] || 0;
		return '<a class="theme-reviews-bar" href="?rating=' + n + '" data-rating="' + n + '" style="--vr-w: ' + (total ? Math.round(c / total * 100) : 0) + '%" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '">' +
			'<span class="theme-reviews-bar-label">' + n + STAR + '</span>' +
			'<span class="theme-reviews-bar-track"><i></i></span>' +
			'<span class="theme-reviews-bar-count">' + c + '</span></a>';
	}).join('');

	var productOptions = products.map(function (p) {
		var n = reviews.filter(function (r) { return r.product === p.id; }).length;
		return n ? '<option value="' + esc(p.id) + '">' + esc(p.name) + ' (' + n + ')</option>' : '';
	}).join('');

	root.innerHTML =
		'<section class="theme-tile theme-reviews-summary">' +
			'<div class="theme-reviews-score">' +
				'<span class="theme-tile-eyebrow">Average rating</span>' +
				'<div class="theme-reviews-avg"><b>' + average.toFixed(1) + '</b><small>out of 5</small></div>' +
				stars(average, 'lg') +
				'<p>Based on ' + total + ' reviews</p>' +
			'</div>' +
			'<div class="theme-reviews-bars"><span class="theme-tile-eyebrow">Rating breakdown</span><div>' + bars + '</div></div>' +
			'<div class="theme-reviews-trust">' +
				'<span class="theme-tile-eyebrow">Would recommend</span>' +
				'<div class="theme-reviews-ring" style="--vr-p: ' + recommend + '"><i aria-hidden="true"></i><b>' + recommend + '<small>%</small></b></div>' +
				'<p>Gave 4 or 5 stars</p>' +
				'<span class="theme-reviews-verified">' + CHECK + 'Only people who bought the product can review it</span>' +
			'</div>' +
		'</section>' +
		'<section class="dx-card vrList">' +
			'<div class="dx-card__head vrList__head">' +
				'<nav class="dx-seg" aria-label="Filter by rating">' +
					'<button type="button" data-rating="0">All</button>' +
					[5, 4, 3, 2, 1].map(function (n) { return '<button type="button" data-rating="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '">' + n + ' ' + SEG_STAR + '</button>'; }).join('') +
				'</nav>' +
				'<div class="vrList__selects">' +
					'<label class="dx-select vrSelect"><select data-filter-product aria-label="Filter by product"><option value="">All Products</option>' + productOptions + '</select>' + CHEVRON + '</label>' +
					'<label class="dx-select vrSelect"><select data-filter-sort aria-label="Sort reviews">' +
						'<option value="helpful">Most Helpful First</option>' +
						'<option value="newest">Newest First</option>' +
						'<option value="highest">Highest Rating First</option>' +
						'<option value="lowest">Lowest Rating First</option>' +
					'</select>' + CHEVRON + '</label>' +
				'</div>' +
			'</div>' +
			'<div class="dx-rows" data-review-rows></div>' +
			'<div class="dx-pager" data-review-pager></div>' +
		'</section>';

	var rowsEl = root.querySelector('[data-review-rows]');
	var pagerEl = root.querySelector('[data-review-pager]');
	var productSelect = root.querySelector('[data-filter-product]');
	var sortSelect = root.querySelector('[data-filter-sort]');

	var helpfulCount = function (r) { return (r.helpful || 0) + (voted[r.id] ? 1 : 0); };

	var syncUrl = function () {
		if (!window.history || !window.history.replaceState) { return; }
		var q = new URLSearchParams();
		if (state.rating) { q.set('rating', state.rating); }
		if (state.product) { q.set('product', state.product); }
		if (state.sort !== 'newest') { q.set('sort', state.sort); }
		if (state.page > 1) { q.set('page', state.page); }
		var qs = q.toString();
		window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : ''));
	};

	var render = function () {
		Array.prototype.forEach.call(root.querySelectorAll('.dx-seg [data-rating]'), function (b) {
			var on = parseInt(b.getAttribute('data-rating'), 10) === state.rating;
			b.classList.toggle('is-active', on);
			b.setAttribute('aria-pressed', on ? 'true' : 'false');
		});
		productSelect.value = state.product;
		sortSelect.value = state.sort;

		var list = reviews.filter(function (r) {
			return (!state.rating || r.rating === state.rating) && (!state.product || r.product === state.product);
		});
		list.sort(function (a, b) {
			if (state.sort === 'highest' && b.rating !== a.rating) { return b.rating - a.rating; }
			if (state.sort === 'lowest' && a.rating !== b.rating) { return a.rating - b.rating; }
			if (state.sort === 'helpful' && helpfulCount(b) !== helpfulCount(a)) { return helpfulCount(b) - helpfulCount(a); }
			return new Date(b.time) - new Date(a.time);
		});

		var pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
		state.page = Math.min(Math.max(1, state.page), pages);
		var slice = list.slice((state.page - 1) * PER_PAGE, state.page * PER_PAGE);

		rowsEl.innerHTML = slice.length ? slice.map(function (r) {
			var p = findProduct(r.product);
			var label = (p ? p.name : r.product) + (r.plan ? ' ' + r.plan : '');
			var date = new Date(r.time);
			var n = helpfulCount(r);
			return '<article class="vrReview" id="vrReview' + r.id + '">' +
				'<div class="vrReview__avatar"><img src="' + avatar(r.name) + '" alt="' + esc(r.name) + '" loading="lazy"></div>' +
				'<div class="vrReview__main">' +
					'<div class="vrReview__top">' +
						'<span class="vrReview__name">' + esc(r.name) + '</span>' +
						'<span class="vrReview__verified">' + CHECK + ' Verified Buyer</span>' +
						'<span class="vrReview__date"><time datetime="' + esc(r.time) + '" title="' + date.toLocaleString() + '">' + ago(date) + '</time></span>' +
					'</div>' +
					'<div class="vrReview__meta">' + stars(r.rating) +
						(p ? '<a class="dx-badge vrReview__product" href="product.html?p=' + encodeURIComponent(p.id) + '">' + BOX + ' ' + esc(label) + '</a>' : '') +
					'</div>' +
					'<div class="vrReview__body">' + esc(r.text) + '</div>' +
					'<div class="vrReview__foot">' +
						'<button type="button" class="dx-btn vrHelpful' + (voted[r.id] ? ' is-voted' : '') + '" data-helpful="' + r.id + '" aria-pressed="' + (voted[r.id] ? 'true' : 'false') + '">' + THUMB + '<span>Helpful</span><span class="vrHelpful__n dx-num">' + (n || '') + '</span></button>' +
					'</div>' +
				'</div>' +
			'</article>';
		}).join('') : '<div class="vrEmpty">No reviews match these filters yet.</div>';

		pagerEl.innerHTML = '<span>Page ' + state.page + ' of ' + pages + '</span><div class="dx-pager__nav">' +
			(state.page > 1 ? '<button type="button" class="dx-btn" data-page="' + (state.page - 1) + '">' + PREV + ' Previous</button>' : '') +
			(state.page < pages ? '<button type="button" class="dx-btn" data-page="' + (state.page + 1) + '">Next ' + NEXT + '</button>' : '') +
			'</div>';
		syncUrl();
	};

	root.addEventListener('click', function (e) {
		var rate = e.target.closest('[data-rating]');
		if (rate) {
			e.preventDefault();
			state.rating = parseInt(rate.getAttribute('data-rating'), 10) || 0;
			state.page = 1;
			render();
			if (rate.classList.contains('theme-reviews-bar')) { root.querySelector('.vrList').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
			return;
		}
		var page = e.target.closest('[data-page]');
		if (page) {
			state.page = parseInt(page.getAttribute('data-page'), 10) || 1;
			render();
			root.querySelector('.vrList').scrollIntoView({ behavior: 'smooth', block: 'start' });
			return;
		}
		var helpful = e.target.closest('[data-helpful]');
		if (helpful) {
			var id = helpful.getAttribute('data-helpful');
			if (voted[id]) { delete voted[id]; } else { voted[id] = 1; }
			try { localStorage.setItem('synthicalHelpful', JSON.stringify(voted)); } catch (err) { }
			render();
		}
	});
	productSelect.addEventListener('change', function () { state.product = productSelect.value; state.page = 1; render(); });
	sortSelect.addEventListener('change', function () { state.sort = sortSelect.value; state.page = 1; render(); });

	if (params.get('page')) { state.page = parseInt(params.get('page'), 10) || 1; }
	render();
})();
