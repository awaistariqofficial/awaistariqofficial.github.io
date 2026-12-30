(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }

  /* theme */
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var redrawTrace = function () {};
  function isDark() {
    var t = root.getAttribute('data-theme');
    if (t) return t === 'dark';
    return !(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
  }
  function syncTheme() {
    document.querySelectorAll('.theme-toggle').forEach(function (b) { b.innerHTML = isDark() ? MOON : SUN; });
  }
  try { var st = localStorage.getItem('theme'); if (st === 'dark' || st === 'light') root.setAttribute('data-theme', st); } catch (e) {}
  function applyTheme(next) {
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncTheme(); redrawTrace();
  }
  document.querySelectorAll('.theme-toggle').forEach(function (b) {
    b.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      var r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (document.startViewTransition && !reduce) {
        var rad = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        try {
          root.classList.add('theme-vt');
          var vt = document.startViewTransition(function () { applyTheme(next); });
          vt.ready.then(function () {
            root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + rad + 'px at ' + x + 'px ' + y + 'px)'] },
              { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
          }, function () {});
          vt.finished.finally(function () { root.classList.remove('theme-vt'); });
          return;
        } catch (e) { root.classList.remove('theme-vt'); }
      }
      if (!reduce) { root.classList.add('theming'); setTimeout(function () { root.classList.remove('theming'); }, 700); }
      applyTheme(next);
    });
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: light)');
    if (mq.addEventListener) mq.addEventListener('change', function () { syncTheme(); redrawTrace(); });
  }
  syncTheme();

  /* menu */
  var menu = $('menu'), menuBtn = $('menuBtn'), menuClose = $('menuClose');
  function openMenu() {
    if (!menu || !menuBtn) return;
    menu.hidden = false; root.classList.add('lock'); menuBtn.setAttribute('aria-expanded', 'true');
    if (menuClose) menuClose.focus();
  }
  function closeMenu() {
    if (!menu || !menuBtn) return;
    menu.hidden = true; root.classList.remove('lock'); menuBtn.setAttribute('aria-expanded', 'false');
  }
  if (menuBtn) menuBtn.addEventListener('click', openMenu);
  if (menuClose) menuClose.addEventListener('click', closeMenu);
  if (menu) {
    menu.querySelectorAll('ol a').forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); if (menuBtn) menuBtn.focus(); } });
  }

  /* clock, Lahore time */
  var fmt;
  try { fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Karachi' }); } catch (e) {}
  function tick() {
    var t = fmt ? fmt.format(new Date()) : '--:--';
    if ($('clock')) $('clock').textContent = t;
    if ($('clock2')) $('clock2').textContent = t;
  }
  tick(); setInterval(tick, 20000);

  /* marquees */
  document.querySelectorAll('.track').forEach(function (tr) {
    var g = tr.querySelector('.group'); if (!g) return;
    var c = g.cloneNode(true); tr.appendChild(c);
    if (g.children.length < 4) { var d = g.cloneNode(true); tr.insertBefore(d, c); var e = g.cloneNode(true); tr.appendChild(e); }
  });

  /* shrink-to-fit for giant text */
  function fitAll() {
    document.querySelectorAll('[data-fit]').forEach(function (el) { el.style.fontSize = ''; });
    document.querySelectorAll('[data-fit]').forEach(function (el) {
      var w = el.clientWidth, sw = el.scrollWidth;
      if (sw > w + 1) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * (w / sw) * 0.985) + 'px';
    });
    var stage = $('stage'), name = $('heroName');
    if (stage && name) {
      stage.style.fontSize = '';
      var w2 = stage.clientWidth, s2 = name.scrollWidth;
      if (s2 > w2 + 1) stage.style.fontSize = (parseFloat(getComputedStyle(stage).fontSize) * (w2 / s2) * 0.985) + 'px';
    }
  }
  fitAll();
  window.addEventListener('resize', fitAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);

  /* motion */
  var portrait = document.querySelector('.portrait'), nameEl = $('heroName'), topEl = document.querySelector('.top');
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function belowFold(el) { return el.getBoundingClientRect().top > window.innerHeight * 0.92; }
  if (!reduce) {
    function splitChars(el) {
      var txt = el.textContent.trim(), i = 0;
      el.setAttribute('aria-label', txt); el.textContent = '';
      txt.split(' ').forEach(function (word, wi, arr) {
        var w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
        word.split('').forEach(function (chr) {
          var c = document.createElement('span'); c.className = 'ch'; c.style.setProperty('--i', i++); c.textContent = chr; w.appendChild(c);
        });
        el.appendChild(w);
        if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
      });
    }
    if (nameEl) splitChars(nameEl);
    var heads = [].slice.call(document.querySelectorAll('h2.giant'));
    heads.forEach(splitChars);

    if ('IntersectionObserver' in window) {
      var io2 = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
      heads.forEach(function (h) { if (belowFold(h)) { h.classList.add('split'); io2.observe(h); } });
      var sel = ['.do-row', '.work-item', '.step', '.paper', '.two > div', '.exp-now', '.year .num', '.role', '.edu > div', '.edu > ul',
                 '.tools', '.rec > div', '.track-card', '.news-row', '.how-lead', '.panel .lead', '.cta .face', '.cta .sub', '.big-pill', '.mailrow', '.open-to', '.cta .links'];
      var groups = [];
      document.querySelectorAll(sel.join(',')).forEach(function (el) {
        if (!belowFold(el)) return;
        el.classList.add('rv'); io2.observe(el);
        var par = el.parentElement, g = groups.filter(function (x) { return x.p === par; })[0];
        if (!g) { g = { p: par, n: 0 }; groups.push(g); }
        el.style.setProperty('--d', Math.min(g.n, 4) * 90 + 'ms'); g.n++;
      });
      var code = document.querySelector('.code');
      if (code) {
        code.innerHTML = code.innerHTML.split('\n').map(function (l, i) { return '<span class="ln" style="--i:' + i + '">' + l + '</span>'; }).join('');
        if (belowFold(code)) { code.classList.add('pend'); io2.observe(code); }
      }
      var bigs = document.querySelectorAll('.rec .big');
      if (bigs.length >= 2) {
        [{ i: 0, pre: 'Top ', n: 5, suf: '%' }, { i: 1, pre: '', n: 6, suf: ' × 4.00' }].forEach(function (c) {
          var el = bigs[c.i]; if (!el) return;
          var cio = new IntersectionObserver(function (es) {
            if (!es[0].isIntersecting) return; cio.disconnect();
            var t0 = null;
            (function f(ts) {
              if (t0 === null) t0 = ts;
              var p = Math.min((ts - t0) / 900, 1), e = 1 - Math.pow(1 - p, 3);
              el.textContent = c.pre + Math.round(c.n * e) + c.suf;
              if (p < 1) requestAnimationFrame(f);
            })(performance.now());
          }, { threshold: 0.7 });
          cio.observe(el);
        });
      }
    }

    var st = document.querySelector('.statement'), words = [];
    if (st) {
      (function splitWords(node) {
        [].slice.call(node.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
              else { var sp = document.createElement('span'); sp.className = 'sw'; sp.textContent = part; words.push(sp); frag.appendChild(sp); }
            });
            node.replaceChild(frag, n);
          } else if (n.nodeType === 1) splitWords(n);
        });
      })(st);
    }
    function fillStatement() {
      if (!st) return;
      var r = st.getBoundingClientRect(), vh = window.innerHeight;
      var p = clamp((vh * 0.88 - r.top) / (r.height + vh * 0.3), 0, 1), n = Math.round(p * words.length);
      words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    }

    var lastY = window.scrollY, ticking = false;
    function onFrameScroll() {
      ticking = false;
      var y = window.scrollY, dy = y - lastY;
      if (topEl && Math.abs(dy) > 6) {
        if (dy > 0 && y > 260 && (!menu || menu.hidden)) topEl.classList.add('hide'); else if (dy < 0) topEl.classList.remove('hide');
        lastY = y;
      }
      if (topEl && y <= 260) topEl.classList.remove('hide');
      if (y < 1400 && nameEl && portrait) {
        nameEl.style.setProperty('--ny', (y * 0.18).toFixed(1) + 'px');
        portrait.style.setProperty('--ty', (-y * 0.05).toFixed(1) + 'px');
      }
      fillStatement();
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onFrameScroll); } }, { passive: true });
    window.addEventListener('resize', fillStatement);
    fillStatement();

    var tracks = [].slice.call(document.querySelectorAll('.track')).map(function (tr, i) {
      var o = { el: tr, x: 0, dir: i % 2 === 0 ? -1 : 1, on: true, base: 0.55 };
      if (o.dir > 0) o.x = -(tr.firstElementChild ? tr.firstElementChild.offsetWidth : 0) / 2;
      tr._m = o; return o;
    });
    if (tracks.length) {
      root.classList.add('marq');
      if ('IntersectionObserver' in window) {
        var mio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target._m.on = e.isIntersecting; }); });
        tracks.forEach(function (o) { mio.observe(o.el); });
      }
      var lastScroll = window.scrollY, boost = 0;
      (function marq() {
        var y = window.scrollY; boost += ((y - lastScroll) - boost) * 0.12; lastScroll = y;
        if (!document.hidden) {
          tracks.forEach(function (o) {
            if (!o.on) return;
            var per = o.el.firstElementChild ? o.el.firstElementChild.offsetWidth : 0; if (!per) return;
            o.x += o.dir * (o.base + clamp(boost, -40, 40) * 0.35);
            while (o.x <= -per) o.x += per;
            while (o.x > 0) o.x -= per;
            o.el.style.transform = 'translate3d(' + o.x.toFixed(1) + 'px,0,0)';
          });
        }
        requestAnimationFrame(marq);
      })();
    }
    fitAll();
  }

  /* progress bar */
  var prog = $('progress');
  if (prog) {
    var onScroll = function () {
      var h = root.scrollHeight - window.innerHeight;
      prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(window.scrollY / h, 1) : 0) + ')';
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* avatar comments */
  var bubble = $('bubble'), lastQ = '', bt;
  if (bubble && 'IntersectionObserver' in window) {
    var say = function (t) {
      if (!t || t === lastQ) return;
      lastQ = t; bubble.textContent = t; bubble.classList.add('on');
      clearTimeout(bt); bt = setTimeout(function () { bubble.classList.remove('on'); }, 3800);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting && window.scrollY > 120) say(e.target.getAttribute('data-quip')); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    document.querySelectorAll('[data-quip]').forEach(function (el) { io.observe(el); });
  }

  /* copy email */
  var copyBtn = $('copyBtn');
  if (copyBtn && $('addr')) {
    copyBtn.addEventListener('click', function () {
      var addr = $('addr');
      var done = function () { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1800); };
      var fallback = function () {
        var r = document.createRange(); r.selectNodeContents(addr);
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        copyBtn.textContent = 'Selected';
        setTimeout(function () { copyBtn.textContent = 'Copy'; }, 2200);
      };
      try { navigator.clipboard.writeText(addr.textContent).then(done, fallback); } catch (e) { fallback(); }
    });
  }

  /* flashcard demo (home) */
  var fcard = $('fcard'), fWord = $('fWord'), fHint = $('fHint'), fNext = $('fNext');
  if (fcard && fWord && fHint && fNext) {
    var flipped = false, level = -1, steps = ['1 day', '3 days', '7 days', '16 days', '40 days'];
    var showCard = function () {
      fWord.textContent = flipped ? 'the apple' : 'der Apfel';
      fHint.textContent = flipped ? 'How well did you know it?' : 'Tap to reveal';
      if (!reduce) { fWord.classList.remove('pop'); void fWord.offsetWidth; fWord.classList.add('pop'); }
    };
    fcard.addEventListener('click', function () { flipped = !flipped; showCard(); });
    if ($('fGood')) $('fGood').addEventListener('click', function () {
      level = Math.min(level + 1, steps.length - 1);
      fNext.textContent = 'Next review: in ' + steps[level]; flipped = false; showCard();
    });
    if ($('fAgain')) $('fAgain').addEventListener('click', function () {
      level = -1; fNext.textContent = 'Next review: in 10 min'; flipped = false; showCard();
    });
  }

  /* simulated soil-moisture trace (home) */
  var cv = $('trace'), rdMoist = $('rdMoist'), rdValve = $('rdValve');
  if (cv && rdMoist && rdValve) {
    var ctx = cv.getContext('2d');
    var N = 150, LOW = 30, HIGH = 50, YMIN = 20, YMAX = 60, data = [], m = 46, valve = false;
    var step = function () {
      m += valve ? 0.85 + Math.random() * 0.25 : -(0.3 + Math.random() * 0.15);
      if (!valve && m < LOW) valve = true; else if (valve && m > HIGH) valve = false;
      data.push({ m: m, v: valve }); if (data.length > N) data.shift();
    };
    for (var i = 0; i < N; i++) step();
    var css = function (n) { return getComputedStyle(root).getPropertyValue(n).trim(); };
    redrawTrace = function () {
      var dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
      if (!W || !H) return;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var line = css('--line'), muted = css('--muted'), fg = css('--fg'), signal = css('--signal'), accent = css('--accent');
      var L = 28, R = 4, T = 8, B = 8, pw = W - L - R, ph = H - T - B;
      var x = function (k) { return L + (k / (N - 1)) * pw; };
      var y = function (v) { return T + (1 - (v - YMIN) / (YMAX - YMIN)) * ph; };
      ctx.font = '10px "JetBrains Mono", ui-monospace, monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
      [20, 40, 60].forEach(function (g) {
        ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L, y(g)); ctx.lineTo(W - R, y(g)); ctx.stroke();
        ctx.fillStyle = muted; ctx.fillText(g, L - 5, Math.min(Math.max(y(g), T + 6), H - B - 6));
      });
      ctx.fillStyle = signal; ctx.globalAlpha = 0.16;
      var s0 = -1;
      for (var k = 0; k <= data.length; k++) {
        var on = k < data.length && data[k].v;
        if (on && s0 < 0) s0 = k;
        if (!on && s0 >= 0) { ctx.fillRect(x(s0), T, Math.max(x(k - 1) - x(s0), 1), ph); s0 = -1; }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = signal; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(L, y(LOW)); ctx.lineTo(W - R, y(LOW)); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.beginPath();
      data.forEach(function (p, k) { if (k === 0) ctx.moveTo(x(k), y(p.m)); else ctx.lineTo(x(k), y(p.m)); });
      ctx.stroke();
      var last = data[data.length - 1];
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(x(data.length - 1), y(last.m), 3.5, 0, Math.PI * 2); ctx.fill();
      rdMoist.textContent = last.m.toFixed(1) + '%';
      rdValve.textContent = last.v ? 'OPEN' : 'CLOSED';
      rdValve.className = 'v' + (last.v ? ' open' : '');
    };
    redrawTrace();
    if (window.ResizeObserver) new ResizeObserver(redrawTrace).observe(cv); else window.addEventListener('resize', redrawTrace);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawTrace);
    if (!reduce) setInterval(function () { step(); redrawTrace(); }, 140);
  }

  /* CGPA count-up (experience page) */
  var num = $('gpaNum'), bar = $('gpaBar');
  if (num && bar && !reduce && 'IntersectionObserver' in window) {
    var played = false;
    new IntersectionObserver(function (entries, obs) {
      if (played || !entries[0].isIntersecting) return;
      played = true; obs.disconnect();
      var t0 = null, dur = 1100;
      if (bar.animate) bar.animate([{ width: '0%' }, { width: '96.5%' }], { duration: dur, easing: 'cubic-bezier(.2,.7,.2,1)' });
      (function frame(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min((ts - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        num.textContent = (3.86 * e).toFixed(2);
        if (p < 1) requestAnimationFrame(frame); else num.textContent = '3.86';
      })(performance.now());
    }, { threshold: 0.6 }).observe(num);
  }

  /* project category filter (projects page) */
  var filterBtns = document.querySelectorAll('.filter-btn');
  var workItems = document.querySelectorAll('.work-item[data-cat]');
  if (filterBtns.length && workItems.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-filter');
        filterBtns.forEach(function (b) { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        workItems.forEach(function (item) {
          var cats = (item.getAttribute('data-cat') || '').split(' ');
          var show = target === 'all' || cats.indexOf(target) !== -1;
          item.classList.toggle('is-hidden', !show);
        });
      });
    });
  }

  /* smooth page transition out for internal navigation + bfcache safety */
  window.addEventListener('pageshow', function () { root.classList.remove('leaving'); });
  if (!reduce) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var raw = a.getAttribute('href');
      if (!raw || raw.charAt(0) === '#' || raw.indexOf('mailto:') === 0 || raw.indexOf('tel:') === 0) return;
      var dest;
      try { dest = new URL(a.href, window.location.href); } catch (err) { return; }
      if (dest.origin !== window.location.origin) return;
      if (dest.pathname === window.location.pathname && dest.search === window.location.search) return;
      e.preventDefault();
      closeMenu();
      root.classList.add('leaving');
      setTimeout(function () { window.location.href = dest.href; }, 210);
    });
  }

  /* generic data-copy buttons (Research & Experience pages) */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var val = btn.getAttribute('data-copy');
      if (!val) return;
      var orig = btn.textContent;
      var done = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = orig; }, 1800); };
      try { navigator.clipboard.writeText(val).then(done, done); } catch (e) { done(); }
    });
  });

  /* Optional analytics: paste your awaiss.com Microsoft Clarity project ID below to enable */
  var CLARITY_ID = '101bbcajd2x';
  if (CLARITY_ID) {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CLARITY_ID);
  }
})();
