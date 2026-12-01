(function () {
	var root = document.documentElement;
	root.classList.add('js');
	var t = (window.i18n && window.i18n.t) || function (s) { return s; };

	// ---- Theme toggle (follows the OS until the visitor picks one) ----
	var toggle = document.querySelector('.theme-toggle');
	var mq = window.matchMedia('(prefers-color-scheme: dark)');
	function currentTheme() {
		return root.dataset.theme || (mq.matches ? 'dark' : 'light');
	}
	function syncToggle() {
		var dark = currentTheme() === 'dark';
		toggle.setAttribute('aria-pressed', String(dark));
		toggle.setAttribute('aria-label', t(dark ? 'Switch to light mode' : 'Switch to dark mode'));
	}
	toggle.addEventListener('click', function () {
		var next = currentTheme() === 'dark' ? 'light' : 'dark';
		root.dataset.theme = next;
		try { localStorage.setItem('theme', next); } catch (e) {}
		syncToggle();
	});
	mq.addEventListener && mq.addEventListener('change', syncToggle);
	document.addEventListener('langchange', syncToggle);
	syncToggle();

	// ---- "Nearly seven years": counted from data-since="YYYY-MM" ----
	var EN_NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
	var VI_NUM = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười', 'mười một', 'mười hai', 'mười ba', 'mười bốn', 'mười lăm', 'mười sáu', 'mười bảy', 'mười tám', 'mười chín', 'hai mươi'];
	function yearsPhrase(since, lang) {
		var p = since.split('-'), now = new Date();
		var months = (now.getFullYear() - +p[0]) * 12 + (now.getMonth() + 1 - +p[1]);
		var yrs = Math.floor(months / 12), rest = months % 12;
		var vi = lang === 'vi', num = vi ? VI_NUM : EN_NUM;
		function w(n) { return num[n] || String(n); }
		if (rest >= 9) return (vi ? 'gần ' : 'nearly ') + w(yrs + 1);
		if (rest <= 2) return w(yrs);
		return (vi ? 'hơn ' : 'over ') + w(yrs);
	}
	function updateYears() {
		var lang = (window.i18n && window.i18n.lang) || 'en';
		document.querySelectorAll('[data-since]').forEach(function (el) {
			var s = yearsPhrase(el.dataset.since, lang);
			if (el.hasAttribute('data-cap')) s = s.charAt(0).toUpperCase() + s.slice(1);
			el.textContent = s;
		});
	}
	document.addEventListener('langchange', updateYears);
	updateYears();

	// ---- Journey slideshow ----
	var journey = document.querySelector('[data-journey]');
	if (journey) {
		var slides = journey.querySelectorAll('.journey__slide');
		var steps = journey.querySelectorAll('.journey__step');
		var prev = journey.querySelector('.journey__prev');
		var next = journey.querySelector('.journey__next');
		var count = journey.querySelector('.journey__count');
		var cur = 0, n = slides.length;
		var go = function (i) {
			cur = Math.max(0, Math.min(n - 1, i));
			slides.forEach(function (s, k) {
				var on = k === cur;
				s.classList.toggle('is-active', on);
				s.setAttribute('aria-hidden', String(!on));
				s.inert = !on;
			});
			steps.forEach(function (b, k) {
				if (k === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
			});
			prev.disabled = cur === 0;
			next.disabled = cur === n - 1;
			count.textContent = (cur + 1) + ' / ' + n;
			var active = steps[cur], nav = active && active.parentElement;
			if (nav && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2, behavior: 'smooth' });
		};
		steps.forEach(function (b) { b.addEventListener('click', function () { go(+b.dataset.goto); }); });
		prev.addEventListener('click', function () { go(cur - 1); });
		next.addEventListener('click', function () { go(cur + 1); });
		journey.addEventListener('keydown', function (e) {
			if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
			if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
		});
		var track = journey.querySelector('.journey__track'), x0 = null, y0 = null;
		track.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
		track.addEventListener('touchend', function (e) {
			if (x0 === null) return;
			var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
			if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1));
			x0 = null;
		}, { passive: true });
		go(0);
	}

	// ---- Footer year ----
	var year = document.getElementById('year');
	if (year) year.textContent = new Date().getFullYear();

	// ---- Project lightbox ----
	var box = document.querySelector('.lightbox');
	if (box && typeof box.showModal === 'function') {
		var boxImg = box.querySelector('img');
		document.querySelectorAll('[data-lightbox]').forEach(function (btn) {
			btn.addEventListener('click', function () {
				boxImg.src = btn.dataset.lightbox;
				boxImg.alt = btn.dataset.alt || '';
				box.showModal();
			});
		});
		box.querySelector('.lightbox__close').addEventListener('click', function () { box.close(); });
		box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
	}

	// ---- Contact form: submit in place, fall back to normal POST ----
	var form = document.querySelector('.form');
	if (form && window.fetch) {
		var status = form.querySelector('.form__status');
		var submit = form.querySelector('[type="submit"]');
		form.addEventListener('submit', function (e) {
			e.preventDefault();
			status.className = 'form__status';
			status.textContent = t('Sending…');
			submit.disabled = true;
			fetch(form.action, {
				method: 'POST',
				body: new FormData(form),
				headers: { Accept: 'application/json' }
			}).then(function (res) {
				if (!res.ok) throw new Error(res.status);
				form.reset();
				status.classList.add('is-ok');
				status.textContent = t('Thanks! Your message is on its way. I’ll get back to you soon.');
			}).catch(function () {
				status.classList.add('is-err');
				status.innerHTML = t('Something went wrong. Please email me at') + ' <a href="mailto:mail@trungtruong.com">mail@trungtruong.com</a>.';
			}).finally(function () {
				submit.disabled = false;
			});
		});
	}

	// ---- Gentle reveal on scroll ----
	if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		var els = document.querySelectorAll('.section__head, .journey, .project, .mini, .toolbox, .realestate > *, .hobby, .contact > *');
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
			});
		}, { rootMargin: '0px 0px -8% 0px' });
		els.forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
	}
})();
