/*
  Status page data.
  - Products come from Novinzo; their current status is `status` in SYNTHICAL_PRODUCT_EXTRAS (products-data.js).
  - SYNTHICAL_STATUS_HISTORY: override individual days on the 30-day bar, keyed by Novinzo URL slug then YYYY-MM-DD.
      e.g. 'rust-external': { '2026-12-14': { status: 'maintenance', note: 'Game update, back within 6 hours' } }
  - SYNTHICAL_UPDATES: newest first. `product` is a Novinzo URL slug (leave '' for general news), `comp` is optional compensation text.
      e.g. { product: 'rust-external', time: '2026-12-19T07:32:29Z', text: 'Updated for the latest game version.', comp: '+24 Hours Compensation' }
*/
window.SYNTHICAL_STATUS_HISTORY = {};

window.SYNTHICAL_UPDATES = [
	{ product: 'robrun-external', time: '2026-12-22T15:20:00Z', text: 'Pushed a small update for Rob Run. Fixed the menu not opening for some people after the last game patch. If it still acts up for you, let us know in Discord.' },
	{ product: 'synthical-fornite-private-external', time: '2026-12-21T18:05:00Z', text: 'Fortnite got its update today so we went through everything again. All good on our end, just restart the game before you load in.' },
	{ product: '', title: 'Holiday support hours', time: '2026-12-20T12:00:00Z', text: 'Support might be a bit slower over the next few days. Tickets in Discord will still get answered, just give us a little extra time.' },
	{ product: 'robrun-external', time: '2026-12-18T20:40:00Z', text: 'Cleaned up ESP so it stops flickering on some setups. Also tweaked the default settings so it feels smoother out of the box.' },
	{ product: 'synthical-fornite-private-external', time: '2026-12-16T14:10:00Z', text: 'Small fix for the loader hanging on startup. Should launch quicker now. Reinstall the latest loader from your library if you had issues.' }
];

(function () {
	'use strict';

	var products = window.SYNTHICAL_PRODUCTS || [];
	var history = window.SYNTHICAL_STATUS_HISTORY || {};
	var updates = window.SYNTHICAL_UPDATES || [];
	var LABELS = { undetected: 'Undetected', testing: 'Testing', maintenance: 'Maintenance', down: 'Down', development: 'In Development', planned: 'Planned' };
	var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
	var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
	var ICON_CHECK = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
	var ICON_ARROW = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>';
	var ICON_CLOCK = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
	var ICON_GIFT = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>';
	var ICON_NEWS = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5"/></svg>';

	var esc = function (value) {
		return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
	};
	var pad = function (n) { return n < 10 ? '0' + n : String(n); };
	var findProduct = function (id) {
		for (var i = 0; i < products.length; i++) { if (products[i].id === id) { return products[i]; } }
		return null;
	};

	var board = document.querySelector('[data-status-board]');
	if (board) {
		var today = new Date();
		var rows = products.map(function (p) {
			var bars = '';
			for (var d = 29; d >= 0; d--) {
				var day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - d);
				var key = day.getFullYear() + '-' + pad(day.getMonth() + 1) + '-' + pad(day.getDate());
				var entry = (history[p.id] && history[p.id][key]) || {};
				var state = d === 0 ? p.status : (entry.status || 'undetected');
				var tone = 'tone-st-' + state;
				bars += '<i class="' + tone + '" tabindex="0" data-bar-tone="' + tone + '" data-bar-day="' + MONTHS[day.getMonth()] + ' ' + day.getDate() + ', ' + day.getFullYear() + '" data-bar-label="' + esc(LABELS[state] || state) + '" data-bar-note="' + esc(entry.note || '') + '"></i>';
			}
			var href = 'product.html?p=' + encodeURIComponent(p.id);
			return '<div class="theme-status-row" data-status="' + esc(p.status) + '">' +
				'<a class="theme-status-product" href="' + href + '">' +
					'<img src="' + esc(p.image) + '" alt="" loading="lazy" width="88" height="88">' +
					'<span><strong>' + esc(p.name) + '</strong><small>' + esc(p.game ? p.game + ' Software' : 'Software') + '</small></span>' +
				'</a>' +
				'<span><span class="theme-pill is-status tone-st-' + esc(p.status) + '">' + ICON_CHECK + esc(LABELS[p.status] || p.status) + '</span></span>' +
				'<span class="theme-status-bars" role="img" aria-label="' + esc(LABELS[p.status] || p.status) + '">' + bars + '</span>' +
				'<span class="theme-status-link"><a class="theme-status-go" href="' + href + '"><span>Product details</span>' + ICON_ARROW + '</a></span>' +
			'</div>';
		});
		board.insertAdjacentHTML('beforeend', rows.length ? rows.join('') : '<p class="theme-store-empty">No products yet.</p>');
		var count = document.querySelector('[data-status-total]');
		if (count) { count.textContent = products.length + ' products'; }
	}

	var list = document.querySelector('[data-update-list]');
	if (list) {
		var now = new Date();
		var startOfDay = function (date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime(); };
		var when = function (date) {
			var diff = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
			var time = pad(date.getHours()) + ':' + pad(date.getMinutes());
			if (diff === 0) { return 'Today at ' + time; }
			if (diff === 1) { return 'Yesterday at ' + time; }
			if (diff < 7) { return DAYS[date.getDay()] + ' at ' + time; }
			return MONTHS[date.getMonth()] + ' ' + date.getDate() + (date.getFullYear() !== now.getFullYear() ? ', ' + date.getFullYear() : '');
		};
		list.innerHTML = updates.map(function (u) {
			var p = findProduct(u.product);
			var date = new Date(u.time);
			var art = p
				? '<img class="theme-update-art" src="' + esc(p.image) + '" alt="" loading="lazy" width="112" height="112">'
				: '<span class="theme-update-art is-plain" aria-hidden="true">' + ICON_NEWS + '</span>';
			var title = p ? '<a href="product.html?p=' + encodeURIComponent(p.id) + '">' + esc(p.name) + '</a>' : esc(u.title || 'Announcement');
			return '<article class="theme-update-row" data-update-time="' + Math.floor(date.getTime() / 1000) + '">' + art +
				'<div class="theme-update-main">' +
					'<div class="theme-update-head"><h3>' + title + '</h3>' +
					'<time class="theme-update-when" datetime="' + esc(u.time) + '" title="' + date.toLocaleString() + '">' + ICON_CLOCK + when(date) + '</time></div>' +
					'<p class="theme-update-text">' + esc(u.text) + '</p>' +
					(u.comp ? '<div class="theme-update-tags"><span class="theme-pill is-status is-comp">' + ICON_GIFT + esc(u.comp) + '</span></div>' : '') +
				'</div>' +
			'</article>';
		}).join('') || '<p class="theme-store-empty">No updates yet.</p>';
		var badge = document.querySelector('[data-update-count]');
		if (badge) { badge.textContent = String(updates.length); }
	}
})();
