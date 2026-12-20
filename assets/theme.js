(function () {
	"use strict";
	var $ = function (sel, root) { return (root || document).querySelector(sel); };
	var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
	var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// Edit reviews here. rating is 1-5.
	var REVIEWS = [
		{ name: 'Kyro', rating: 5, product: 'Rust External 1 Week', when: '2 hours ago', text: 'Setup took two minutes and it has been smooth every wipe since. Support answered in under ten minutes.' },
		{ name: 'Mav', rating: 5, product: 'ROB RUN External Lifetime', when: '4 hours ago', text: 'Clean menu, great ESP and the updates land fast after every patch.' },
		{ name: 'Juno', rating: 5, product: 'Reported HWID Spoofer 7 Day', when: '6 hours ago', text: 'Does exactly what it says. Easy to use and the guide walks you through everything.' },
		{ name: 'Rex', rating: 4, product: 'Fortnite External 1 Day', when: '9 hours ago', text: 'Works well, menu took a second to figure out but staff helped me in Discord.' },
		{ name: 'Nova', rating: 5, product: 'Wardogs External 3 Day', when: '1 day ago', text: 'Key was delivered instantly after payment. Would buy again.' },
		{ name: 'Sol', rating: 5, product: 'Rust Internal 1 Month', when: '2 days ago', text: 'Best value I have found. Status page is always accurate too.' }
	];
	var AVATAR_COLORS = ['62c486', '9062c4', 'c49962', '62a4c4', 'c46262', '7a62c4'];

	var announcement = $('[data-announcement]');
	if (announcement) {
		try { if (localStorage.getItem('announcementDismissed') === '1') { announcement.parentNode.remove(); } } catch (err) { }
		var dismiss = $('[data-role="dismissAnnouncement"]', announcement);
		if (dismiss) {
			dismiss.addEventListener('click', function (e) {
				e.preventDefault();
				announcement.parentNode.remove();
				try { localStorage.setItem('announcementDismissed', '1'); } catch (err) { }
			});
		}
	}

	var voicesTrackEl = $('[data-voices-track]');
	var voicesDashesEl = $('[data-voices-dashes]');
	if (voicesTrackEl && voicesDashesEl) {
		var star = '<i%OFF%><svg class="icon"><use href="#ico-star"/></svg></i>';
		var esc = function (s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
		var avatar = function (name, i) {
			var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" style="background:#' + AVATAR_COLORS[i % AVATAR_COLORS.length] + '"><text text-anchor="middle" dy=".35em" x="512" y="512" fill="#ffffff" font-size="700" font-family="-apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif">' + esc(name.charAt(0).toUpperCase()) + '</text></svg>';
			return 'data:image/svg+xml,' + encodeURIComponent(svg);
		};
		voicesTrackEl.innerHTML = REVIEWS.map(function (r, i) {
			var stars = '';
			for (var s = 1; s <= 5; s++) { stars += star.replace('%OFF%', s > r.rating ? ' class="off"' : ''); }
			return '<div class="theme-quote-slide' + (i === 0 ? ' is-active' : '') + '" data-voices-slide>' +
				'<span class="stars" role="img" aria-label="' + r.rating + '/5">' + stars + '</span>' +
				'<blockquote>' + esc(r.text) + '</blockquote>' +
				'<footer><span class="avatar is-photo"><span class="ipsUserPhoto ipsUserPhoto_tiny"><img src="' + avatar(r.name, i) + '" alt="' + esc(r.name) + '"></span></span>' +
				'<div><b>' + esc(r.name) + '</b><small>' + esc(r.product) + ' &middot; <time>' + esc(r.when) + '</time></small></div></footer>' +
				'</div>';
		}).join('');
		voicesDashesEl.innerHTML = REVIEWS.map(function (r, i) { return i === 0 ? '<i class="is-active"></i>' : '<i></i>'; }).join('');
	}

	var toggle = $('.mobile-toggle');
	var links = document.getElementById('navlinks');
	if (toggle && links) {
		toggle.addEventListener('click', function () {
			var open = toggle.getAttribute('aria-expanded') !== 'true';
			toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
			toggle.setAttribute('aria-label', toggle.getAttribute(open ? 'data-menu-close' : 'data-menu-open'));
			links.classList.toggle('open', open);
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { toggle.click(); toggle.focus(); }
		});
		$$('a', links).forEach(function (a) {
			a.addEventListener('click', function () { if (toggle.getAttribute('aria-expanded') === 'true') { toggle.click(); } });
		});
	}

	var navBar = document.getElementById('navlinks');
	var navMore = $('[data-nav-more]');
	if (navBar && navMore) {
		var moreList = $('[data-nav-more-list]', navMore);
		var moreTrigger = $('[data-nav-trigger]', navMore);
		var narrow = matchMedia('(max-width: 979px)');
		var navEntries = $$(':scope > a:not(.mobile-only), :scope > .theme-nav-menu:not([data-nav-more])', navBar);
		var addSub = function (source) {
			var link = document.createElement('a');
			link.className = 'theme-nav-sub';
			link.href = source.getAttribute('href') || '#';
			if (source.getAttribute('target')) { link.target = source.getAttribute('target'); link.rel = source.getAttribute('rel') || ''; }
			link.textContent = source.textContent.trim();
			moreList.appendChild(link);
		};
		var fitNav = function () {
			moreTrigger.setAttribute('aria-expanded', 'false');
			$('.theme-nav-dropdown', navMore).hidden = true;
			navEntries.forEach(function (entry) { entry.hidden = false; });
			moreList.innerHTML = '';
			navMore.hidden = true;
			moreTrigger.classList.remove('active');
			if (narrow.matches || navBar.scrollWidth <= navBar.clientWidth + 1) { return; }
			navMore.hidden = false;
			var hiddenEntries = [];
			for (var i = navEntries.length - 1; i >= 0 && navBar.scrollWidth > navBar.clientWidth + 1; i--) {
				navEntries[i].hidden = true;
				hiddenEntries.unshift(navEntries[i]);
			}
			hiddenEntries.forEach(function (entry) {
				addSub(entry);
				if (entry.classList.contains('active')) { moreTrigger.classList.add('active'); }
			});
		};
		var fitTimer = null;
		var fitWidth = window.innerWidth;
		window.addEventListener('resize', function () {
			if (window.innerWidth === fitWidth) { return; }
			fitWidth = window.innerWidth;
			window.clearTimeout(fitTimer);
			fitTimer = window.setTimeout(fitNav, 120);
		});
		if (narrow.addEventListener) { narrow.addEventListener('change', fitNav); }
		if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fitNav); }
		fitNav();
	}

	var navMenus = $$('[data-nav-menu]');
	if (navMenus.length) {
		var closeNavMenus = function (except) {
			navMenus.forEach(function (menu) {
				if (menu === except) { return; }
				var trigger = $('[data-nav-trigger]', menu);
				var drop = $('.theme-nav-dropdown', menu);
				if (trigger && drop) { trigger.setAttribute('aria-expanded', 'false'); drop.hidden = true; }
			});
		};
		navMenus.forEach(function (menu) {
			var trigger = $('[data-nav-trigger]', menu);
			var drop = $('.theme-nav-dropdown', menu);
			if (!trigger || !drop) { return; }
			trigger.addEventListener('click', function (e) {
				e.preventDefault();
				var open = drop.hidden;
				closeNavMenus(menu);
				drop.hidden = !open;
				trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
			});
		});
		document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('[data-nav-menu]')) { closeNavMenus(null); } });
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeNavMenus(null); } });
	}

	var lazyVids = $$('[data-lazy-video]');
	var mountVideo = function (vid) {
		if (vid.src) { return; }
		vid.src = vid.getAttribute('data-lazy-video');
		var playing = vid.play();
		if (playing && playing.catch) { playing.catch(function () {}); }
	};
	if (lazyVids.length) {
		if ('IntersectionObserver' in window) {
			var vidObserver = new IntersectionObserver(function (entries) {
				entries.forEach(function (entry) {
					if (entry.isIntersecting) {
						vidObserver.unobserve(entry.target);
						mountVideo(entry.target);
					}
				});
			}, { rootMargin: '600px 0px' });
			lazyVids.forEach(function (vid) { vidObserver.observe(vid); });
		} else {
			lazyVids.forEach(mountVideo);
		}
	}

	var backTop = $('[data-back-top]');
	if (backTop) { backTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); }); }

	var fallbackCopy = function (value) {
		var area = document.createElement('textarea');
		area.value = value; area.setAttribute('readonly', ''); area.style.position = 'fixed'; area.style.top = '-1000px';
		document.body.appendChild(area); area.select();
		try { document.execCommand('copy'); } catch (err) { }
		document.body.removeChild(area);
	};
	document.addEventListener('click', function (e) {
		var button = e.target.closest ? e.target.closest('[data-copy]') : null;
		if (!button) { return; }
		var raw = button.getAttribute('data-copy') || '';
		var value = raw.charAt(0) === '#' ? (window.location.href.split('#')[0] + raw) : raw;
		var done = function () {
			var label = $('.copy-label', button);
			var copied = button.getAttribute('data-copied') || 'Copied';
			var original = button.getAttribute('data-original') || (label ? label.innerHTML : (button.getAttribute('aria-label') || ''));
			button.setAttribute('data-original', original);
			button.classList.add('is-copied');
			if (label) { label.textContent = copied; } else { button.setAttribute('aria-label', copied); }
			setTimeout(function () { button.classList.remove('is-copied'); if (label) { label.innerHTML = original; } else { button.setAttribute('aria-label', original); } }, 1800);
		};
		if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(value).then(done, function () { fallbackCopy(value); done(); }); }
		else { fallbackCopy(value); done(); }
	});

	var statusTabs = $$('[data-status-tab]');
	if (statusTabs.length) {
		var statusPanels = $$('[data-status-panel]');
		var showStatusTab = function (name) {
			statusTabs.forEach(function (tab) {
				var on = tab.getAttribute('data-status-tab') === name;
				tab.classList.toggle('is-active', on);
				tab.setAttribute('aria-selected', on ? 'true' : 'false');
			});
			statusPanels.forEach(function (panel) { panel.hidden = panel.getAttribute('data-status-panel') !== name; });
		};
		statusTabs.forEach(function (tab) {
			tab.addEventListener('click', function (e) {
				e.preventDefault();
				var name = tab.getAttribute('data-status-tab');
				showStatusTab(name);
				if (window.history && window.history.replaceState) { window.history.replaceState(null, '', name === 'updates' ? '#updates' : window.location.pathname + window.location.search); }
			});
		});
		if (window.location.hash === '#updates' || window.location.hash === '#recentUpdates') { showStatusTab('updates'); }
	}

	var updateBadge = $('[data-update-count]');
	if (updateBadge) {
		var updateSeenKey = 'statusUpdatesSeen';
		var updateSeen = 0;
		try { updateSeen = parseInt(window.localStorage.getItem(updateSeenKey), 10) || 0; } catch (err) { }
		if (!updateSeen) { updateSeen = Math.floor(Date.now() / 1000) - 604800; }
		var updateTotal = updateBadge.textContent;
		var updateFresh = Array.prototype.filter.call($$('[data-update-time]'), function (row) { return parseInt(row.getAttribute('data-update-time'), 10) > updateSeen; });
		var markUpdatesRead = function () {
			try { window.localStorage.setItem(updateSeenKey, String(Math.floor(Date.now() / 1000))); } catch (err) { }
			updateBadge.classList.remove('is-new');
			updateBadge.textContent = updateTotal;
			updateBadge.removeAttribute('aria-label');
		};
		if (updateFresh.length) {
			updateFresh.forEach(function (row) { row.classList.add('is-new'); });
			updateBadge.classList.add('is-new');
			updateBadge.textContent = String(updateFresh.length);
			updateBadge.setAttribute('aria-label', updateFresh.length + ' ' + (updateBadge.getAttribute('data-new-label') || ''));
			var updatesTab = $('[data-status-tab="updates"]');
			if (updatesTab) { updatesTab.addEventListener('click', markUpdatesRead); }
			if (window.location.hash === '#updates' || window.location.hash === '#recentUpdates') { markUpdatesRead(); }
		}
	}

	var statusTip = $('[data-status-tip]');
	if (statusTip) {
		var tipDay = $('[data-tip-day]', statusTip);
		var tipLabel = $('[data-tip-label]', statusTip);
		var tipNote = $('[data-tip-note]', statusTip);
		var tipTone = '';
		var showStatusTip = function (bar) {
			var home = statusTip.parentNode.getBoundingClientRect();
			var box = bar.getBoundingClientRect();
			tipDay.textContent = bar.getAttribute('data-bar-day') || '';
			tipLabel.textContent = bar.getAttribute('data-bar-label') || '';
			tipNote.textContent = bar.getAttribute('data-bar-note') || '';
			tipNote.hidden = !tipNote.textContent;
			if (tipTone) { statusTip.classList.remove(tipTone); }
			tipTone = bar.getAttribute('data-bar-tone') || '';
			if (tipTone) { statusTip.classList.add(tipTone); }
			statusTip.hidden = false;
			var left = box.left - home.left + box.width / 2 - statusTip.offsetWidth / 2;
			left = Math.max(0, Math.min(left, home.width - statusTip.offsetWidth));
			statusTip.style.left = left + 'px';
			statusTip.style.top = (box.top - home.top - statusTip.offsetHeight - 10) + 'px';
		};
		var hideStatusTip = function () { statusTip.hidden = true; };
		['mouseover', 'focusin'].forEach(function (name) {
			document.addEventListener(name, function (e) {
				var bar = e.target.closest ? e.target.closest('[data-bar-label]') : null;
				if (bar) { showStatusTip(bar); }
			});
		});
		['mouseout', 'focusout'].forEach(function (name) {
			document.addEventListener(name, function (e) {
				if (e.target.closest && e.target.closest('[data-bar-label]')) { hideStatusTip(); }
			});
		});
	}

	var heroStage = $('[data-hero-stage]');
	if (heroStage) {
		var heroVideo = $('video', heroStage);
		if (heroVideo) {
			var heroReady = function () { heroStage.classList.add('is-playing'); };
			heroVideo.muted = true;
			if (heroVideo.readyState >= 2) { heroReady(); } else { heroVideo.addEventListener('loadeddata', heroReady, { once: true }); }
			var started = heroVideo.play();
			if (started && started.catch) { started.catch(function () {}); }
		}
	}

	var picks = $('[data-picks]');
	if (picks) {
		var picksPrev = $('[data-picks-prev]');
		var picksNext = $('[data-picks-next]');
		var picksBar = $('[data-picks-bar]');
		var cards = picks.children;
		var picksTarget = null;
		var picksSettle = null;
		var picksStops = function () {
			var max = Math.max(0, picks.scrollWidth - picks.clientWidth);
			var base = cards.length ? cards[0].offsetLeft : 0;
			var list = [];
			for (var i = 0; i < cards.length; i++) {
				var offset = cards[i].offsetLeft - base;
				if (offset < max - 2) { list.push(offset); }
			}
			list.push(max);
			return list;
		};
		var picksNearest = function (list) {
			var best = 0;
			for (var i = 1; i < list.length; i++) {
				if (Math.abs(list[i] - picks.scrollLeft) < Math.abs(list[best] - picks.scrollLeft)) { best = i; }
			}
			return best;
		};
		var syncPicks = function () {
			var list = picksStops();
			var at = picksNearest(list);
			var left = picks.scrollLeft;
			var fits = list.length < 2;
			if (picksBar) {
				var span = picks.scrollWidth || 1;
				picksBar.style.width = (fits ? 100 : picks.clientWidth / span * 100) + '%';
				picksBar.style.transform = 'translateX(' + (fits ? 0 : left / picks.clientWidth * 100) + '%)';
			}
			picksPrev.disabled = at === 0;
			picksNext.disabled = at >= list.length - 1;
			picksPrev.style.display = fits ? 'none' : '';
			picksNext.style.display = fits ? 'none' : '';
		};
		var goPicks = function (direction) {
			var list = picksStops();
			var from = picksTarget !== null ? picksTarget : picksNearest(list);
			picksTarget = Math.max(0, Math.min(list.length - 1, from + direction));
			picks.scrollTo({ left: list[picksTarget], behavior: 'smooth' });
		};
		picksPrev.addEventListener('click', function () { goPicks(-1); });
		picksNext.addEventListener('click', function () { goPicks(1); });
		picks.addEventListener('scroll', function () {
			syncPicks();
			window.clearTimeout(picksSettle);
			picksSettle = window.setTimeout(function () { picksTarget = null; }, 180);
		}, { passive: true });
		window.addEventListener('resize', function () { picksTarget = null; syncPicks(); });
		syncPicks();
	}

	var boardToggle = $('[data-board-toggle]');
	var boardList = $('[data-board-list]');
	if (boardToggle && boardList) {
		boardToggle.addEventListener('change', function () {
			$$('li:not(.tone-st-undetected)', boardList).forEach(function (row) { row.hidden = boardToggle.checked; });
		});
	}

	var voices = $('[data-voices]');
	if (voices) {
		var slides = $$('[data-voices-slide]', voices);
		var dashes = $$('[data-voices-dashes] i', voices);
		var at = 0, busy = false;
		var showSlide = function (n, back) {
			if (busy || slides.length < 2) { return; }
			busy = true;
			var from = at;
			at = (n + slides.length) % slides.length;
			voices.classList.toggle('is-back', !!back);
			slides[from].classList.remove('is-active');
			slides[from].classList.add('is-leaving');
			slides[at].classList.add('is-active');
			dashes.forEach(function (dash, i) { dash.classList.toggle('is-active', i === at); });
			window.setTimeout(function () { slides[from].classList.remove('is-leaving'); busy = false; }, 520);
		};
		var voicesTrack = $('[data-voices-track]', voices);
		var voicesSwipe = window.matchMedia('(max-width: 760px)');
		var voicesStep = function () { return slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : voicesTrack.clientWidth; };
		var voicesMove = function (dir) {
			if (voicesTrack && voicesSwipe.matches) {
				voicesTrack.scrollBy({ left: dir * voicesStep(), behavior: 'smooth' });
				return;
			}
			showSlide(at + dir, dir < 0);
		};
		$('[data-voices-prev]', voices).addEventListener('click', function () { voicesMove(-1); });
		$('[data-voices-next]', voices).addEventListener('click', function () { voicesMove(1); });
		if (voicesTrack) {
			voicesTrack.addEventListener('scroll', function () {
				if (!voicesSwipe.matches) { return; }
				var max = voicesTrack.scrollWidth - voicesTrack.clientWidth;
				var i = voicesTrack.scrollLeft >= max - 2 ? slides.length - 1 : Math.round(voicesTrack.scrollLeft / voicesStep());
				at = Math.max(0, Math.min(slides.length - 1, i));
				dashes.forEach(function (dash, n) { dash.classList.toggle('is-active', n === at); });
			}, { passive: true });
		}
		var voicesTouch = null;
		voices.addEventListener('touchstart', function (e) { voicesTouch = voicesSwipe.matches ? null : e.touches[0].clientX; }, { passive: true });
		voices.addEventListener('touchend', function (e) {
			if (voicesTouch === null) { return; }
			var dx = e.changedTouches[0].clientX - voicesTouch;
			voicesTouch = null;
			if (Math.abs(dx) > 40) { showSlide(at + (dx < 0 ? 1 : -1), dx > 0); }
		}, { passive: true });
		if (!reduceMotion) {
			window.setInterval(function () { if (!document.hidden && !voicesSwipe.matches) { showSlide(at + 1, false); } }, 7000);
		}
	}

	var flickerCanvas = document.getElementById('FlickerCanvas');
	var flickerContext = flickerCanvas && flickerCanvas.getContext ? flickerCanvas.getContext('2d') : null;
	if (flickerContext) {
		var squareSize = 2, gridGap = 10, flickerChance = 0.25, maxOpacity = 0.9, canvasWidth = 5000, canvasHeight = 850;
		var gridStep = squareSize + gridGap;
		var rows = Math.floor(canvasHeight / gridStep);
		var squares = new Float32Array(0), firstCol = 0, gridShift = 0, gridWidth = 0, frameGap = 0;
		var frame = 0, flickerTimer = 0, lastTime = 0, flickerRunning = false, flickerReady = false, flickerSeen = !('IntersectionObserver' in window);
		var paintSquare = function (i) {
			var x = (firstCol + Math.floor(i / rows)) * gridStep - gridShift, y = (i % rows) * gridStep;
			flickerContext.clearRect(x - 1, y - 1, squareSize + 2, squareSize + 2);
			flickerContext.globalAlpha = squares[i];
			flickerContext.fillRect(x, y, squareSize, squareSize);
		};
		var buildSquares = function (box) {
			var width = Math.min(canvasWidth, Math.round(box));
			if (!width || width === gridWidth) { return; }
			var phone = matchMedia('(max-width: 979px)').matches;
			var dpr = phone ? 1 : window.devicePixelRatio || 1;
			gridWidth = width;
			gridShift = canvasWidth - width;
			firstCol = Math.floor(gridShift / gridStep);
			squares = new Float32Array((Math.min(Math.floor(canvasWidth / gridStep), Math.ceil((gridShift + width) / gridStep)) - firstCol) * rows);
			frameGap = 1000 / (phone ? 15 : 30);
			flickerCanvas.width = Math.round(width * dpr);
			flickerCanvas.height = Math.round(canvasHeight * dpr);
			flickerContext.setTransform(dpr, 0, 0, dpr, 0, 0);
			flickerContext.fillStyle = 'rgb(156, 44, 253)';
			for (var s = 0; s < squares.length; s++) {
				squares[s] = Math.random() * maxOpacity;
				paintSquare(s);
			}
		};
		var nextFlicker = function () { frame = window.requestAnimationFrame(animate); };
		var animate = function (time) {
			var chance = flickerChance * Math.max(0, time - lastTime) / 1000;
			lastTime = time;
			for (var i = 0; i < squares.length; i++) {
				if (Math.random() < chance) {
					squares[i] = Math.random() * maxOpacity;
					paintSquare(i);
				}
			}
			flickerTimer = window.setTimeout(nextFlicker, frameGap - 8 - (performance.now() - time));
		};
		var syncFlicker = function () {
			var run = flickerReady && flickerSeen && !document.hidden;
			if (run === flickerRunning) { return; }
			flickerRunning = run;
			if (run) {
				lastTime = performance.now();
				nextFlicker();
			} else {
				window.clearTimeout(flickerTimer);
				window.cancelAnimationFrame(frame);
			}
		};
		var flickerIdle = function () { flickerReady = true; syncFlicker(); };
		var flickerLater = function () {
			if (window.requestIdleCallback) { window.requestIdleCallback(flickerIdle, { timeout: 3000 }); } else { window.setTimeout(flickerIdle, 200); }
		};
		if ('ResizeObserver' in window) {
			new ResizeObserver(function (entries) { buildSquares(entries[entries.length - 1].contentRect.width); }).observe(flickerCanvas);
		} else {
			buildSquares(flickerCanvas.clientWidth);
			window.addEventListener('resize', function () { buildSquares(flickerCanvas.clientWidth); });
		}
		if (!reduceMotion) {
			document.addEventListener('visibilitychange', syncFlicker);
			if (!flickerSeen) {
				new IntersectionObserver(function (entries) { flickerSeen = entries[entries.length - 1].isIntersecting; syncFlicker(); }, { threshold: 0 }).observe(flickerCanvas);
			}
			if (document.readyState === 'complete') { flickerLater(); } else { window.addEventListener('load', flickerLater); }
		}
	}
})();
