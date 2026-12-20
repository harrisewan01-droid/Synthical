(function () {
	"use strict";
	var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-faq-tab]'));
	if (!tabs.length) { return; }
	var show = function (tab, focus) {
		tabs.forEach(function (other) {
			var on = other === tab;
			other.classList.toggle('active', on);
			other.setAttribute('aria-selected', on ? 'true' : 'false');
			other.tabIndex = on ? 0 : -1;
			document.getElementById('faq-panel-' + other.getAttribute('data-faq-tab')).hidden = !on;
		});
		if (focus) { tab.focus(); }
	};
	tabs.forEach(function (tab, i) {
		tab.addEventListener('click', function () { show(tab, false); });
		tab.addEventListener('keydown', function (e) {
			if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(e.key) === -1) { return; }
			e.preventDefault();
			var next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
			show(tabs[next], true);
		});
	});
})();
(function () {
	if (window.tcComposerReady || !document.querySelector('[data-composer]')) {
		return;
	}
	window.tcComposerReady = true;
	var allowed = /\.(png|jpe?g|gif|webp|txt|log|pdf)$/i;
	var stores = new WeakMap();
	var setup = function (box) {
		if (stores.has(box)) {
			return stores.get(box);
		}
		var state = { files: [], box: box };
		stores.set(box, state);
		return state;
	};
	var size = function (bytes) {
		return bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
	};
	var sync = function (state) {
		var box = state.box;
		var input = box.querySelector('[data-composer-input]');
		var transfer = new DataTransfer();
		state.files.forEach(function (file) {
			transfer.items.add(file);
		});
		input.files = transfer.files;
		var list = box.querySelector('[data-composer-list]');
		list.innerHTML = '';
		state.files.forEach(function (file, index) {
			var chip = document.createElement('span');
			chip.className = 'composer-file';
			if (/^image\//.test(file.type)) {
				var img = document.createElement('img');
				img.alt = '';
				img.src = URL.createObjectURL(file);
				chip.appendChild(img);
			}
			var name = document.createElement('span');
			name.textContent = file.name + ' · ' + size(file.size);
			chip.appendChild(name);
			var remove = document.createElement('button');
			remove.type = 'button';
			remove.textContent = '×';
			remove.setAttribute('aria-label', 'Remove');
			remove.addEventListener('click', function () {
				state.files.splice(index, 1);
				sync(state);
			});
			chip.appendChild(remove);
			list.appendChild(chip);
		});
	};
	var add = function (state, incoming) {
		var box = state.box;
		var error = box.querySelector('[data-composer-error]');
		var message = '';
		Array.prototype.forEach.call(incoming, function (file) {
			if (!allowed.test(file.name)) {
				message = box.getAttribute('data-error-type');
			} else if (file.size > parseInt(box.getAttribute('data-max-bytes'), 10)) {
				message = box.getAttribute('data-error-size');
			} else if (state.files.length >= parseInt(box.getAttribute('data-max-files'), 10)) {
				message = box.getAttribute('data-error-count');
			} else {
				state.files.push(file);
			}
		});
		error.textContent = message;
		error.hidden = message === '';
		sync(state);
	};
	document.addEventListener('change', function (e) {
		if (!e.target.matches('[data-composer-input]')) {
			return;
		}
		var state = setup(e.target.closest('[data-composer]'));
		var picked = Array.prototype.slice.call(e.target.files);
		add(state, picked.filter(function (file) {
			return state.files.indexOf(file) === -1;
		}));
	});
	document.addEventListener('paste', function (e) {
		var text = e.target.closest && e.target.closest('[data-composer-text]');
		if (!text || !e.clipboardData) {
			return;
		}
		var pasted = [];
		Array.prototype.forEach.call(e.clipboardData.items, function (item) {
			if (item.kind === 'file' && /^image\/(png|jpeg|gif|webp)$/.test(item.type)) {
				var file = item.getAsFile();
				var ext = item.type.split('/')[1].replace('jpeg', 'jpg');
				pasted.push(new File([file], 'screenshot-' + Date.now() + '.' + ext, { type: item.type }));
			}
		});
		if (pasted.length) {
			e.preventDefault();
			add(setup(text.closest('[data-composer]')), pasted);
		}
	});
	var dropBox = function (e) {
		var box = e.target.closest && e.target.closest('[data-composer] .composer-box');
		return box && e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1 ? box : null;
	};
	document.addEventListener('dragover', function (e) {
		var box = dropBox(e);
		if (box) {
			e.preventDefault();
			box.classList.add('is-drop');
		}
	});
	document.addEventListener('dragleave', function (e) {
		var box = e.target.closest && e.target.closest('.composer-box');
		if (box && !box.contains(e.relatedTarget)) {
			box.classList.remove('is-drop');
		}
	});
	document.addEventListener('drop', function (e) {
		var box = dropBox(e);
		if (!box) {
			return;
		}
		e.preventDefault();
		box.classList.remove('is-drop');
		add(setup(box.closest('[data-composer]')), Array.prototype.slice.call(e.dataTransfer.files));
	});
	document.addEventListener('keydown', function (e) {
		var area = e.target.closest && e.target.closest('[data-composer-text]');
		if (!area || e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || !area.form || !area.form.querySelector('.composer-send')) {
			return;
		}
		e.preventDefault();
		area.form.querySelector('.composer-send').click();
	});
	document.addEventListener('click', function (e) {
		var toggle = e.target.closest('[data-composer-emoji]');
		if (toggle) {
			var panel = toggle.closest('[data-composer]').querySelector('[data-composer-panel]');
			panel.hidden = !panel.hidden;
			toggle.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
			return;
		}
		var emoji = e.target.closest('[data-emoji]');
		if (emoji) {
			var area = emoji.closest('[data-composer]').querySelector('[data-composer-text]');
			var start = area.selectionStart || 0;
			var end = area.selectionEnd || 0;
			var value = emoji.getAttribute('data-emoji');
			area.value = area.value.slice(0, start) + value + area.value.slice(end);
			area.focus();
			area.selectionStart = area.selectionEnd = start + value.length;
		}
	});
})();
(function () {
	var form = document.querySelector('[data-ticket-close]');
	var link = document.querySelector('[data-ticket-close-link]');
	if (!form || !link) { return; }
	link.addEventListener('click', function (event) {
		event.preventDefault();
		if (!window.ips || !ips.ui || !ips.ui.alert) { form.submit(); return; }
		ips.ui.alert.show({ type: 'confirm', icon: 'warn', message: ips.getString('generic_confirm'), callbacks: { ok: function () { form.submit(); } } });
	});
})();
(function () {
	"use strict";
	if (!document.querySelector('.order-page.order-pending')) { return; }
	setTimeout(function () { window.location.reload(); }, 20000);
})();
(function () {
	"use strict";
	var cart = document.querySelector('[data-controller="nexus.front.store.cartReview"]');
	if (!cart) { return; }
	function send(form) {
		if (form.requestSubmit) { form.requestSubmit(); } else { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }
	}
	cart.addEventListener('click', function (e) {
		var btn = e.target.closest('[data-qty]');
		if (!btn) { return; }
		e.preventDefault();
		var form = btn.closest('form');
		var input = form.querySelector('input[type="number"]');
		var current = parseInt(input.value, 10) || 1;
		var next = Math.max(1, current + parseInt(btn.getAttribute('data-qty'), 10));
		if (next === current) { return; }
		input.value = next;
		send(form);
	});
	cart.addEventListener('change', function (e) {
		if (!e.target.matches('.cart-qty input[type="number"]')) { return; }
		if (!(parseInt(e.target.value, 10) >= 1)) { e.target.value = 1; }
		send(e.target.closest('form'));
	});
})();
(function () {
	"use strict";
	var ready = new WeakSet();
	var setup = function () {
		var box = document.querySelector('[data-role="paymentMethods"]');
		if (!box || ready.has(box)) { return; }
		ready.add(box);
		var change = box.querySelector('[data-role="changeMethod"]');
		if (change) {
			change.addEventListener('click', function () {
				box.classList.remove('has-preferred');
				change.hidden = true;
			});
		}
		var preferred = box.querySelector('input[data-preferred]');
		if (preferred) {
			var pick = function () {
				if (!box.classList.contains('has-preferred') || preferred.checked) { return; }
				preferred.checked = true;
				preferred.dispatchEvent(new Event('change', { bubbles: true }));
				if (window.jQuery) { window.jQuery(preferred).trigger('change'); }
			};
			window.addEventListener('load', function () { pick(); setTimeout(pick, 400); });
		}
	};
	setup();
	if (window.jQuery) { window.jQuery(document).on('contentChange', setup); }
})();
(function () {
	"use strict";
	var links = document.querySelectorAll('[data-vrhelpful]');
	if (!links.length) { return; }
	Array.prototype.forEach.call(links, function (link) {
		link.addEventListener('click', function (event) {
			event.preventDefault();
			if (link.classList.contains('is-voted') || link.classList.contains('is-busy')) {
				return;
			}
			link.classList.add('is-busy');
			fetch(link.href, { credentials: 'same-origin', headers: { 'X-Requested-With': 'XMLHttpRequest' } }).then(function (response) {
				link.classList.remove('is-busy');
				if (response.ok) {
					var n = link.querySelector('[data-vrhelpfuln]');
					n.textContent = String((parseInt(n.textContent, 10) || 0) + 1);
				}
				if (response.ok || response.status === 403) {
					link.classList.add('is-voted');
					link.setAttribute('aria-disabled', 'true');
					link.setAttribute('title', link.getAttribute('data-vrdonetitle'));
					var label = link.querySelector('[data-vrhelpfullabel]');
					if (label) { label.textContent = link.getAttribute('data-vrdone'); }
				}
			}).catch(function () {
				link.classList.remove('is-busy');
			});
		});
	});
})();
