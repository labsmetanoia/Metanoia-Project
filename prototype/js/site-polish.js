/* Motion for the audience pages (css/site-polish.css holds the keyframes and says what each part is for).
   The page works without this file: nothing is hidden until the script has decided it can show it again.
   It adds .sp to <html> only when scrolling can be observed and the reader has not asked for less motion. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  if (!('IntersectionObserver' in window) || !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SKIP = 'nav,footer,header.nav,.mob-footer,.mega,.mega-grid,[hidden],dialog,.modal,script,style,svg';
  var pending = [];

  function start() {
    root.classList.add('sp');

    /* 1 · the hero */
    var hero = d.querySelector('.hero-content') || d.querySelector('.ab-hero .wrap');
    if (hero) {
      hero.classList.add('sp-hero');
      var i = 0;
      [].forEach.call(hero.children, function (c) {
        if (c.matches('.hero-scroll-cue,script,style')) return;
        if (c.matches('h1') && c.querySelector('.hl')) { [].forEach.call(c.querySelectorAll('.hl'), function (l) { l.style.setProperty('--sp-i', i++); }); return; }
        c.style.setProperty('--sp-i', i++);
      });
      var box = hero.closest('section,header,.hero,.ab-hero') || hero;
      var onScroll = function () { var h = box.offsetHeight || innerHeight, p = Math.max(0, Math.min(1, scrollY / (h * 0.85))); hero.style.setProperty('--sp-p', p.toFixed(3)); };
      tick(onScroll);
    }

    /* 2 · reading progress */
    var bar = d.createElement('div'); bar.className = 'sp-progress'; bar.setAttribute('aria-hidden', 'true'); d.body.appendChild(bar);
    tick(function () { var max = root.scrollHeight - innerHeight; bar.style.setProperty('--sp-read', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0); });

    /* 3 · headings: every large heading outside the hero, the navigation and the footer */
    [].forEach.call(d.querySelectorAll('h2,h3'), function (h) {
      if (h.closest(SKIP) || h.closest('.sp-hero') || h.classList.contains('sp-h')) return;
      if (parseFloat(getComputedStyle(h).fontSize) < 26) return;
      h.classList.add('sp-h'); watch(h);
    });

    /* 4 · rows of like cards: three or more siblings that share their first class, laid out as a grid or a row */
    [].forEach.call(d.querySelectorAll('main *, body > section *, body > div *'), function (el) {
      if (el.children.length < 3 || el.closest(SKIP) || el.closest('.sp-hero') || el.classList.contains('sp-grid')) return;
      var kids = [].filter.call(el.children, function (c) { return !/^(SCRIPT|STYLE|BR|svg)$/i.test(c.tagName); });
      var k0 = kids[0] && typeof kids[0].className === 'string' ? kids[0].className.split(' ')[0] : '';
      if (!k0) return;
      var same = kids.filter(function (k) { return typeof k.className === 'string' && k.className.split(' ')[0] === k0; });
      if (same.length < 3 || same.length < kids.length - 1) return;
      if (!/grid|flex/.test(getComputedStyle(el).display)) return;
      var r = same[0].getBoundingClientRect();
      if (r.width && (r.width < 120 || r.height < 56)) return;   /* chips and dots are not cards */
      if (same.some(function (k) { return k.classList.contains('reveal'); })) return;   /* the page already brings these in one by one */
      el.classList.add('sp-grid');
      same.forEach(function (k, n) { k.classList.add('sp-kid'); k.style.setProperty('--sp-i', Math.min(n, 7)); });
      watch(el);
    });

    /* 5 · pictures inside a frame that clips them */
    [].forEach.call(d.querySelectorAll('img'), function (im) {
      if (im.closest(SKIP) || im.closest('.sp-hero') || !im.parentElement) return;
      if ((im.getAttribute('width') && +im.getAttribute('width') < 160) || getComputedStyle(im.parentElement).overflow === 'visible') return;
      im.classList.add('sp-img'); watch(im);
    });

    /* 6 · large figures count up from zero the first time they are seen */
    [].forEach.call(d.querySelectorAll('main *, section *'), function (el) {
      if (el.children.length || el.closest(SKIP) || el.closest('.sp-hero')) return;
      var t = (el.textContent || '').trim(), m = /^([^\d]{0,4})(\d[\d.,]*)([^\d]{0,4})$/.exec(t);
      if (!m || t.length > 10 || parseFloat(getComputedStyle(el).fontSize) < 26) return;
      var raw = m[2], sep = /[.,]\d{3}\b/.test(raw) ? raw.match(/[.,](?=\d{3}\b)/)[0] : '', num = parseFloat(sep ? raw.split(sep).join('') : raw.replace(',', '.'));
      if (/^0\d/.test(raw) || !(num >= 10 || (num > 1 && m[3].trim())) || num > 1e7 || (num > 1900 && num < 2100 && !sep)) return;   /* step numbers (02) and years stay as they are */
      var dec = !sep && /[.,]\d+$/.test(raw) ? raw.split(/[.,]/)[1].length : 0, dsep = dec ? raw.match(/[.,]/)[0] : '';
      el.spCount = { pre: m[1], post: m[3], num: num, sep: sep, dec: dec, dsep: dsep, text: t };
      el.classList.add('sp-num'); watch(el);
    });

    /* anything the observer misses (a slide that was hidden, a panel that opens later) is picked up here */
    setInterval(sweep, 1400); addEventListener('load', sweep); addEventListener('pageshow', sweep);
  }

  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) show(e.target); }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  function watch(el) { pending.push(el); io.observe(el); }
  function show(el) {
    if (el.classList.contains('sp-in')) return;
    el.classList.add('sp-in'); io.unobserve(el);
    var n = pending.indexOf(el); if (n >= 0) pending.splice(n, 1);
    if (el.spCount) count(el);
  }
  function sweep() {
    var vh = innerHeight;
    pending.slice().forEach(function (el) { var r = el.getBoundingClientRect(); if ((r.width || r.height) && r.top < vh * 0.94 && r.bottom > 0 && r.left < innerWidth && r.right > 0) show(el); });   /* a slide parked to the side waits for its turn */
  }
  function count(el) {
    var c = el.spCount, t0 = performance.now(), dur = 1300;
    function fmt(v) { var s = c.dec ? v.toFixed(c.dec) : String(Math.round(v)); if (c.dec) s = s.replace('.', c.dsep); if (c.sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, c.sep); return c.pre + s + c.post; }
    (function step(now) {
      if ((el.textContent || '').trim() !== el.spShown && el.spShown !== undefined) return;   /* the text was changed by the page (language switch): leave it */
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.spShown = p < 1 ? fmt(c.num * e) : c.text; el.textContent = el.spShown;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  /* one scroll listener for everything that follows the scroll position */
  var jobs = [], queued = false;
  function tick(fn) { jobs.push(fn); fn(); }
  addEventListener('scroll', function () { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; jobs.forEach(function (f) { f(); }); }); }, { passive: true });
  addEventListener('resize', function () { jobs.forEach(function (f) { f(); }); });

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();
