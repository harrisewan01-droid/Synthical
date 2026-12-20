(function () {
	"use strict";
	var $ = function (sel, root) { return (root || document).querySelector(sel); };
	var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
	var esc = function (s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
	var money = function (n) { return '$' + Number(n).toFixed(2); };
	var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

	var root = $('[data-product-root]');
	var products = window.SYNTHICAL_PRODUCTS || [];
	if (!root) { return; }

	var id = new URLSearchParams(window.location.search).get('p');
	var product = id ? products.filter(function (p) { return p.id === id; })[0] : products[0];
	if (!product) {
		root.innerHTML = '<section class="theme-sec product-missing"><div class="wrap"><div class="page-heading center-heading">' +
			'<h1>Product not found</h1><p>This product isn\'t available right now.</p>' +
			'<a class="btn" href="store.html">Browse products</a></div></div></section>';
		return;
	}
	var STATUS_LABELS = { undetected: 'Undetected', testing: 'Testing', maintenance: 'Maintenance', down: 'Down', development: 'In Development', planned: 'Planned' };
	var statusLabel = STATUS_LABELS[product.status] || product.status;
	var AVATAR_COLORS = ['c4627d', 'c4bc62', '62c486', '6264c4', 'c46282', '9062c4', 'c49162'];
	var VISIBLE_FEATURES = 4;
	var HERO_FEATURES = 20;

	document.title = product.name + ' | Synthical Software';

	var icon = function (paths) { return '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">' + paths + '</svg>'; };
	var ICONS = {
		monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
		shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/>',
		eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
		check: '<path d="m5 12 4 4L19 6"/>',
		star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
		arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
		bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-8z"/>',
		zoom: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
		chev: '<path d="m9 6 6 6-6 6"/>'
	};
	var planCheck = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>';
	var avatar = function (name, i) {
		var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" style="background:#' + AVATAR_COLORS[i % AVATAR_COLORS.length] + '"><text text-anchor="middle" dy=".35em" x="512" y="512" fill="#ffffff" font-size="700" font-family="-apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif">' + esc(String(name).charAt(0).toUpperCase()) + '</text></svg>';
		return 'data:image/svg+xml,' + encodeURIComponent(svg);
	};
	var faStars = function (rating, size) {
		var out = '<span class="vrStars vrStars--' + size + '" role="img" aria-label="Rated ' + rating + ' out of 5">';
		for (var i = 1; i <= 5; i++) { out += '<i class="fa fa-star' + (i <= Math.round(rating) ? ' is-on' : '') + '" aria-hidden="true"></i>'; }
		return out + '</span>';
	};
	var perDay = function (plan) {
		var m = /^(\d+)\s*(day|week|month)/i.exec(plan.name);
		if (!m) { return ''; }
		var days = parseInt(m[1], 10) * ({ day: 1, week: 7, month: 30 })[m[2].toLowerCase()];
		return days > 1 ? money(plan.price / days) + ' per day' : '';
	};

	var plansHtml = product.plans.map(function (plan, i) {
		var sub = plan.sub || perDay(plan);
		return '<label class="plan-card' + (plan.note ? ' noted' : '') + '">' +
			'<input type="radio" name="variant" value="' + i + '" data-label="' + esc(plan.name) + '" data-price="' + money(plan.price) + '"' + (i === 0 ? ' checked' : '') + ' required>' +
			'<span class="plan-check" aria-hidden="true">' + planCheck + '</span>' +
			'<span class="plan-head"><span class="plan-name">' + esc(plan.name) + '</span>' + (plan.note ? '<em class="plan-note">' + esc(plan.note) + '</em>' : '') + '</span>' +
			'<strong class="plan-price">' + money(plan.price) + '</strong>' +
			(sub ? '<span class="plan-sub">' + esc(sub) + '</span>' : '') +
			'</label>';
	}).join('');

	var shotsHtml = (product.screenshots || []).map(function (src, i) {
		return '<button type="button" class="showcase-shot" data-src="' + esc(src) + '" aria-label="Image ' + (i + 1) + '"><img src="' + esc(src) + '" alt="" loading="lazy" width="1280" height="720"><span>' + icon(ICONS.zoom) + '</span></button>';
	}).join('');

	// Novinzo descriptions may be plain text or simple HTML; show them as plain paragraphs.
	var aboutHtml = (function (text) {
		if (/<[a-z][\s\S]*>/i.test(text)) {
			text = text.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h[1-6])>/gi, '\n\n');
			text = new DOMParser().parseFromString(text, 'text/html').body.textContent || '';
		}
		return text.split(/\n\s*\n/).map(function (para) { return para.trim(); }).filter(Boolean).map(function (para) {
			return '<p>' + esc(para).replace(/\n/g, '<br>') + '</p>';
		}).join('');
	})(product.description || '');

	var techHtml = (product.tech || []).map(function (t) {
		return '<article class="info-tile"><span class="info-tile-icon">' + icon(ICONS[t.icon] || ICONS.check) + '</span><h3>' + esc(t.title) + '</h3><p>' + esc(t.text) + '</p></article>';
	}).join('');

	var totalFeatures = 0;
	var featuresHtml = (product.features || []).map(function (group, gi) {
		totalFeatures += group.items.length;
		var isHero = gi === 0;
		var limit = isHero ? HERO_FEATURES : VISIBLE_FEATURES;
		var extra = Math.max(0, group.items.length - limit);
		var items = group.items.map(function (item, ii) {
			var hidden = ii >= limit;
			return '<li' + (hidden ? ' class="is-extra" hidden' : '') + '>' + icon(ICONS.check) + '<span>' + esc(item) + '</span></li>';
		}).join('');
		return '<article class="theme-fb-card' + (isHero ? ' is-hero' : '') + '">' +
			'<span class="theme-fb-beam" aria-hidden="true"></span>' +
			'<header class="theme-fb-top">' +
				'<span class="theme-tile-icon theme-fb-icon"><svg class="icon"><use href="#ico-info"/></svg></span>' +
				'<div class="theme-fb-id"><span class="theme-fb-kicker">' + esc(group.kicker) + '</span><h3>' + esc(group.title) + '</h3></div>' +
				'<span class="theme-fb-num">' + (gi < 9 ? '0' : '') + (gi + 1) + '</span>' +
			'</header>' +
			'<p class="theme-fb-desc">' + esc(group.desc) + '</p>' +
			'<ul class="theme-fb-list' + (isHero ? ' is-cols' : '') + '">' + items + '</ul>' +
			(extra ? '<button type="button" class="theme-fb-more" data-fb-more aria-expanded="false" data-more-label="+' + extra + ' more" data-less-label="Show less">+' + extra + ' more</button>' : '') +
			'</article>';
	}).join('');

	var reviews = window.SYNTHICAL_REVIEWS || [];
	var reviewsHtml = reviews.map(function (r, i) {
		return '<article class="vrEmbed__item" data-vr-rating="' + r.rating + '">' +
			'<header class="vrEmbed__head">' + faStars(r.rating, 'sm') + '<a class="vrEmbed__product" href="#buy">' + esc(product.name + ' ' + r.plan) + '</a></header>' +
			'<p class="vrEmbed__text">' + esc(r.text) + '</p>' +
			'<footer class="vrEmbed__foot">' +
				'<span class="vrEmbed__avatar"><span class="ipsUserPhoto ipsUserPhoto_tiny"><img src="' + avatar(r.name, i) + '" alt="' + esc(r.name) + '" loading="lazy"></span></span>' +
				'<span class="vrEmbed__who"><span class="vrEmbed__author">' + esc(r.name) + '</span><span class="vrEmbed__verified">' + icon(ICONS.check) + 'Verified Buyer</span></span>' +
				'<time class="vrEmbed__date">' + esc(r.date) + '</time>' +
			'</footer></article>';
	}).join('');

	var relatedHtml = products.filter(function (p) { return p.id !== product.id; }).slice(0, 3).map(function (p, i) {
		var from = Math.min.apply(null, p.plans.map(function (pl) { return pl.price; }));
		return '<a class="theme-pick" href="product.html?p=' + esc(p.id) + '">' +
			'<div class="theme-pick-art"><img src="' + esc(p.image) + '" alt="" loading="lazy" width="960" height="1200"></div>' +
			(p.reviewCount ? '<span class="theme-pick-tag is-star">' + icon(ICONS.star) + '<b>' + p.rating.toFixed(1) + '</b><small>' + p.reviewCount + ' Reviews</small></span>' : '') +
			'<span class="theme-pick-index geist-mono">0' + (i + 1) + '</span>' +
			'<div class="theme-pick-body">' +
				'<span class="theme-pill is-status tone-st-' + esc(p.status) + '">' + icon(ICONS.check) + esc(STATUS_LABELS[p.status] || p.status) + '</span>' +
				'<h3>' + esc(p.name) + '</h3>' +
				'<div class="theme-pick-row"><span class="theme-pick-label">From</span><span class="theme-pick-price">' + money(from) + '</span></div>' +
				'<span class="theme-pick-button"><span>Explore product</span><i>' + icon(ICONS.arrow) + '</i></span>' +
			'</div></a>';
	}).join('');

	var hero = product.hero || product.image;
	var embed = product.video ? 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(product.video) : '';
	var gallery = (product.gallery && product.gallery.length) ? product.gallery : [product.image];
	var galleryHtml =
		'<div class="product-gallery" data-role="gallery">' +
			'<div class="product-gallery-main">' +
				(gallery[0] ? '<img src="' + esc(gallery[0]) + '" alt="' + esc(product.name) + '" fetchpriority="high" data-role="galleryMain">' :
					'<span class="product-gallery-empty">Add product images</span>') +
			'</div>' +
			(gallery.length > 1 ? '<div class="product-gallery-thumbs">' + gallery.map(function (src, i) {
				return '<button type="button" class="product-gallery-thumb' + (i === 0 ? ' active' : '') + '" data-src="' + esc(src) + '" aria-label="Image ' + (i + 1) + '"><img src="' + esc(src) + '" alt="" loading="lazy"></button>';
			}).join('') + '</div>' : '') +
		'</div>';

	root.innerHTML =
	'<div class="product-page">' +
		'<section class="product-hero has-dots">' +
			'<div class="product-hero-dots" aria-hidden="true"><div id="FlickerGrid" class="theme-flicker-grid"><canvas id="FlickerCanvas" width="5000" height="850"></canvas></div></div>' +
			(embed ? '<div class="product-hero-theater" data-role="heroTheater" data-embed="' + embed + '" data-title="' + esc(product.name) + ' video" aria-hidden="true"></div>' +
				'<button type="button" class="theme-play-close" data-role="heroClose" aria-label="Close video" tabindex="-1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' : '') +
			'<div class="wrap product-hero-inner">' +
				'<div class="product-hero-copy">' +
					'<span class="badge status-badge tone-st-' + esc(product.status) + '"><i></i>' + esc(statusLabel) + '</span>' +
					'<h1>' + esc(product.name) + '</h1>' +
					'<div class="product-hero-actions">' +
						(embed ? '<button type="button" class="theme-play" data-role="heroPlay" aria-label="Video"><span class="theme-play-ring" aria-hidden="true"></span><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><em>Watch gameplay</em></button>' : '') +
					'</div>' +
					'<form class="plan-form product-hero-plans" id="buy" data-role="buyBox" novalidate>' +
						'<div class="plan-grid" role="radiogroup" aria-label="Choose your access">' + plansHtml + '</div>' +
						'<div class="plan-actions">' +
							'<button type="submit" class="btn plan-buy">' + icon(ICONS.bolt) + 'Purchase now</button>' +
							'<button type="button" class="btn secondary plan-cart"><svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 2 2 2 12h12l2-9H6"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></svg>Add to cart</button>' +
							'<span class="plan-sep" aria-hidden="true"></span>' +
							'<div class="plan-qty" data-role="qty">' +
								'<span class="plan-qty-label">Quantity</span>' +
								'<button type="button" class="qty-btn" data-qty="-1" aria-label="Fewer"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M5 12h14"/></svg></button>' +
								'<input type="number" name="quantity" value="1" min="1" max="99" step="1" inputmode="numeric" aria-label="Quantity">' +
								'<button type="button" class="qty-btn" data-qty="1" aria-label="More"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>' +
							'</div>' +
						'</div>' +
					'</form>' +
				'</div>' +
				galleryHtml +
			'</div>' +
		'</section>' +
		'<div class="wrap">' +
			(shotsHtml ? '<section class="landing-section" id="showcase"><div class="showcase-slider" data-role="shots">' +
				'<button type="button" class="shots-nav prev" data-shots="-1" aria-label="Prev"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg></button>' +
				'<div class="shots-track" data-role="shotsTrack">' + shotsHtml + '</div>' +
				'<button type="button" class="shots-nav next" data-shots="1" aria-label="Next"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></button>' +
			'</div></section>' : '') +
			(aboutHtml ? '<section class="landing-section product-about" id="about">' +
				'<div class="landing-head"><h2>About ' + esc(product.name) + '</h2></div>' +
				'<div class="product-about-text">' + aboutHtml + '</div>' +
			'</section>' : '') +
			(techHtml || featuresHtml ? '<div id="features"><div class="edition-panel">' +
				(techHtml ? '<section class="landing-section requirements-section" id="requirements">' +
					'<div class="landing-head"><h2>Technical Details</h2><p>A quick look at compatibility, setup, and requirements.</p></div>' +
					'<div class="info-tiles">' + techHtml + '</div>' +
				'</section>' : '') +
				(featuresHtml ? '<section class="landing-section features-section theme-fb">' +
					'<div class="theme-fb-head">' +
						'<div><div class="eyebrow">Included with your access</div><h2>Powerful Features. Complete Control.<br><span>Everything you need to dominate ' + esc(product.game) + '.</span></h2></div>' +
						'<div class="theme-fb-stats"><div><strong>' + product.features.length + '</strong><span>feature groups</span></div><i aria-hidden="true"></i><div><strong>' + totalFeatures + '</strong><span>features total</span></div></div>' +
					'</div>' +
					'<div class="theme-fb-grid">' + featuresHtml + '</div>' +
				'</section>' : '') +
			'</div></div>' : '') +
			(reviewsHtml ? '<section class="landing-section product-reviews" id="reviews">' +
				'<div class="review-head">' +
					'<div><div class="eyebrow">From verified buyers</div><h2>Reviews</h2></div>' +
					'<div class="review-side">' +
						'<div class="review-summary"><strong>' + product.rating.toFixed(1) + '</strong><div>' + faStars(product.rating, 'big') + '<span>' + product.reviewCount + ' reviews</span></div></div>' +
						'<div class="review-nav">' +
							'<button type="button" class="theme-arrow" data-review-prev aria-label="Previous"><svg class="icon flip" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">' + ICONS.chev + '</svg></button>' +
							'<button type="button" class="theme-arrow" data-review-next aria-label="Next">' + icon(ICONS.chev) + '</button>' +
						'</div>' +
					'</div>' +
				'</div>' +
				'<div class="review-list is-slider" data-role="reviewList"><div class="vrEmbed">' + reviewsHtml + '</div></div>' +
				'<p class="review-note">Showing the ' + reviews.length + ' most helpful of ' + product.reviewCount + ' reviews.</p>' +
			'</section>' : '') +
		'</div>' +
		'<section class="theme-sec theme-related"><div class="wrap">' +
			'<div class="section-head"><div><div class="eyebrow">More to explore</div><h2>Find your next fit.</h2></div>' +
				'<a href="store.html" class="text-link">The full collection <svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg></a></div>' +
			'<div class="theme-store-cards theme-related-grid">' + relatedHtml + '</div>' +
		'</div></section>' +
		'<section class="product-cta">' +
			'<div class="product-cta-media"><img src="' + esc(hero) + '" alt="" loading="lazy" width="1920" height="1080"></div>' +
			'<div class="wrap"><h2>Get ' + esc(product.name) + ' today.</h2><p>Choose your plan and you are set up in minutes.</p>' +
				'<a class="btn" href="#buy">' + icon(ICONS.bolt) + 'Purchase now</a></div>' +
		'</section>' +
		(shotsHtml ? '<div class="lightbox" data-role="lightbox" role="dialog" aria-modal="true" hidden>' +
			'<button type="button" class="lightbox-close" data-action="close" aria-label="Close"><svg class="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>' +
			'<button type="button" class="lightbox-nav prev" data-action="prev" aria-label="Prev">' + icon(ICONS.chev) + '</button>' +
			'<img src="" alt="">' +
			'<div class="lightbox-foot"><span class="lightbox-count" data-role="lbCount"></span><div class="lightbox-thumbs" data-role="lbThumbs"></div></div>' +
			'<button type="button" class="lightbox-nav next" data-action="next" aria-label="Next">' + icon(ICONS.chev) + '</button>' +
		'</div>' : '') +
	'</div>';

	$$('[data-fb-more]').forEach(function (btn) {
		btn.addEventListener('click', function () {
			var card = btn.closest('.theme-fb-card');
			var open = btn.getAttribute('aria-expanded') === 'true';
			$$('.is-extra', card).forEach(function (li) { li.hidden = open; });
			btn.setAttribute('aria-expanded', String(!open));
			btn.textContent = open ? btn.getAttribute('data-more-label') : btn.getAttribute('data-less-label');
		});
	});

	var galleryMain = $('[data-role="galleryMain"]');
	$$('.product-gallery-thumb').forEach(function (thumb, i, all) {
		thumb.addEventListener('click', function () {
			galleryMain.src = thumb.getAttribute('data-src');
			all.forEach(function (t) { t.classList.toggle('active', t === thumb); });
		});
	});

	var shots = $$('.showcase-shot');
	var lightbox = $('[data-role="lightbox"]');
	if (shots.length && lightbox) {
		var big = $('img', lightbox);
		var lbCount = $('[data-role="lbCount"]', lightbox);
		var lbThumbs = $('[data-role="lbThumbs"]', lightbox);
		var shotAt = 0;
		var showShot = function (i) {
			shotAt = (i + shots.length) % shots.length;
			big.src = shots[shotAt].getAttribute('data-src');
			lbCount.textContent = (shotAt + 1) + ' / ' + shots.length;
			$$('.lightbox-thumb', lbThumbs).forEach(function (t, n) { t.classList.toggle('active', n === shotAt); });
		};
		shots.forEach(function (shot, i) {
			var t = document.createElement('button');
			t.type = 'button';
			t.className = 'lightbox-thumb';
			t.innerHTML = '<img src="' + esc(shot.getAttribute('data-src')) + '" alt="" loading="lazy">';
			t.addEventListener('click', function (e) { e.stopPropagation(); showShot(i); });
			lbThumbs.appendChild(t);
			shot.addEventListener('click', function () { showShot(i); lightbox.hidden = false; });
		});
		lightbox.addEventListener('click', function (e) {
			var action = e.target.closest('[data-action]');
			if (action && action.getAttribute('data-action') === 'prev') { showShot(shotAt - 1); return; }
			if (action && action.getAttribute('data-action') === 'next') { showShot(shotAt + 1); return; }
			if (e.target.closest('.lightbox-foot')) { return; }
			if (e.target !== big) { lightbox.hidden = true; }
		});
		document.addEventListener('keydown', function (e) {
			if (lightbox.hidden) { return; }
			if (e.key === 'Escape') { lightbox.hidden = true; }
			if (e.key === 'ArrowLeft') { showShot(shotAt - 1); }
			if (e.key === 'ArrowRight') { showShot(shotAt + 1); }
		});
	}

	var shotsTrack = $('[data-role="shotsTrack"]');
	if (shotsTrack) {
		var shotNavs = $$('[data-shots]');
		shotNavs.forEach(function (btn) {
			btn.addEventListener('click', function () { shotsTrack.scrollBy({ left: parseInt(btn.getAttribute('data-shots'), 10) * (shotsTrack.clientWidth * 0.8), behavior: 'smooth' }); });
		});
		var updateShotNavs = function () {
			var overflows = shotsTrack.scrollWidth > shotsTrack.clientWidth + 4;
			shotNavs.forEach(function (btn) { btn.hidden = !overflows; });
			shotsTrack.classList.toggle('shots-static', !overflows);
		};
		updateShotNavs();
		window.addEventListener('resize', updateShotNavs);
	}

	var reviewTrack = $('[data-role="reviewList"] .vrEmbed');
	var reviewPrev = $('[data-review-prev]');
	var reviewNext = $('[data-review-next]');
	if (reviewTrack && reviewPrev && reviewNext) {
		var reviewStep = function () {
			var items = reviewTrack.children;
			return items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft : reviewTrack.clientWidth;
		};
		var syncReviews = function () {
			var max = reviewTrack.scrollWidth - reviewTrack.clientWidth;
			reviewPrev.disabled = reviewTrack.scrollLeft <= 2;
			reviewNext.disabled = reviewTrack.scrollLeft >= max - 2;
		};
		reviewPrev.addEventListener('click', function () { reviewTrack.scrollBy({ left: -reviewStep(), behavior: 'smooth' }); });
		reviewNext.addEventListener('click', function () { reviewTrack.scrollBy({ left: reviewStep(), behavior: 'smooth' }); });
		reviewTrack.addEventListener('scroll', syncReviews, { passive: true });
		window.addEventListener('resize', syncReviews);
		syncReviews();
	}

	var qty = $('[data-role="qty"]');
	var qtyInput = qty ? $('input', qty) : null;
	if (qty) {
		var clampQty = function () {
			var v = parseInt(qtyInput.value, 10);
			if (isNaN(v)) { v = 1; }
			qtyInput.value = Math.max(1, Math.min(99, v));
		};
		$$('[data-qty]', qty).forEach(function (btn) {
			btn.addEventListener('click', function () { qtyInput.value = (parseInt(qtyInput.value, 10) || 1) + parseInt(btn.getAttribute('data-qty'), 10); clampQty(); });
		});
		qtyInput.addEventListener('change', clampQty);
	}

	var productHero = $('.product-hero');
	var theater = $('[data-role="heroTheater"]');
	var theaterPlay = $('[data-role="heroPlay"]');
	var theaterClose = $('[data-role="heroClose"]');
	if (productHero && theater && theaterPlay && theaterClose) {
		var stopVideo = function () {
			productHero.classList.remove('is-playing');
			theaterClose.tabIndex = -1;
			window.setTimeout(function () { theater.innerHTML = ''; theater.setAttribute('aria-hidden', 'true'); }, 650);
			theaterPlay.focus();
		};
		theaterPlay.addEventListener('click', function () {
			var player = document.createElement('iframe');
			player.src = theater.getAttribute('data-embed') + '?autoplay=1&rel=0';
			player.title = theater.getAttribute('data-title') || '';
			player.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
			player.setAttribute('allowfullscreen', '');
			theater.innerHTML = '';
			theater.appendChild(player);
			theater.setAttribute('aria-hidden', 'false');
			theaterClose.tabIndex = 0;
			window.requestAnimationFrame(function () { productHero.classList.add('is-playing'); });
		});
		theaterClose.addEventListener('click', stopVideo);
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && productHero.classList.contains('is-playing')) { stopVideo(); } });
	}

	var cart = window.SynthicalCart;
	var cartLink = $('[data-cart-link]');

	var toastEl = null, toastTimer = null;
	var toast = function (title, item) {
		if (toastEl) { toastEl.remove(); }
		window.clearTimeout(toastTimer);
		toastEl = document.createElement('div');
		toastEl.className = 'cart-toast';
		toastEl.setAttribute('role', 'status');
		toastEl.innerHTML = '<span class="cart-toast-icon">' + planCheck.replace(/11/g, '16') + '</span><div><strong>' + esc(title) + '</strong><small>' + esc(item) + '</small></div>';
		document.body.appendChild(toastEl);
		window.requestAnimationFrame(function () { toastEl.classList.add('is-in'); });
		var current = toastEl;
		toastTimer = window.setTimeout(function () {
			current.classList.remove('is-in');
			window.setTimeout(function () { current.remove(); }, 400);
		}, 4200);
	};

	var buyBox = $('[data-role="buyBox"]');
	var chosenPlan = function () {
		var radio = $('input[name="variant"]:checked', buyBox);
		return product.plans[radio ? parseInt(radio.value, 10) : 0];
	};
	var quantity = function () { return qtyInput ? parseInt(qtyInput.value, 10) || 1 : 1; };

	var addChosen = function () {
		var plan = chosenPlan();
		cart.add({ id: product.id, product: product.name, plan: plan.name, price: plan.price, image: product.image }, quantity());
		return plan;
	};

	$('.plan-cart', buyBox).addEventListener('click', function () {
		var plan = addChosen();
		if (cartLink && !reduceMotion) {
			cartLink.classList.remove('is-bump');
			void cartLink.offsetWidth;
			cartLink.classList.add('is-bump');
		}
		toast('Added to cart', product.name + ' · ' + plan.name + ' × ' + quantity());
	});

	buyBox.addEventListener('submit', function (e) {
		e.preventDefault();
		addChosen();
		cart.open();
	});
})();
