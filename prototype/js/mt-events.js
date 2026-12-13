/**
 * MT.track(name, props) — first-party product events + optional Cloudflare
 * Web Analytics.
 *
 * Event names follow docs/13-event-dictionary.md: `area.object.action`
 * (lower-case, underscores). Events batch to /api/events when the API is
 * reachable (js/mt-api.js); otherwise they are dropped — never queued to a
 * third party by accident. The Web Analytics beacon (cookieless, served by
 * Cloudflare) loads only when data/analytics.js carries a real site token
 * and the visitor has not opted out. Every page records one
 * `site.page.viewed` on load.
 */
(function () {
  'use strict';
  if (window.MT && window.MT.track) return;
  var CFG = window.MT_ANALYTICS || {};
  var A = window.MT_API;
  var queue = [], timer = null, anon = null;

  function dnt() {
    try { if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return true; } catch (e) {}
    try { return localStorage.getItem('mt-consent-analytics') === '0'; } catch (e) { return false; }
  }
  function anonId() {
    if (anon) return anon;
    try {
      anon = localStorage.getItem('mt-anon');
      if (!anon || !/^[A-Za-z0-9_-]{16,64}$/.test(anon)) {
        var a = new Uint8Array(18); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); });
        anon = btoa(String.fromCharCode.apply(null, a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        localStorage.setItem('mt-anon', anon);
      }
    } catch (e) { anon = 'ephemeral_' + Math.random().toString(36).slice(2, 18); }
    return anon;
  }
  function audience() {
    try { return localStorage.getItem('mt-audience') || (JSON.parse(localStorage.getItem('metanoia_session') || 'null') || {}).audience || undefined; } catch (e) { return undefined; }
  }
  function page() { return location.pathname + location.hash.slice(0, 80); }

  /* ── Tagged links and invitations (docs/25-growth.md) ──
     ?src=<tag> (or utm_source, with utm_campaign) names the post or message a visitor came by. The tag is kept
     for 30 days and sent with this browser's events, so the owner can count visits per link; it is not kept
     when analytics is declined. ?ref=<code> is a member's invitation: it is kept for 14 days and handed to the
     server once the visitor has an account, which opens the free week (at once, or when the address is confirmed). */
  var SRC_KEY = 'mt-src', REF_KEY = 'mt-ref', DAY = 86400000;
  function tagOf(v) {
    v = String(v || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^[-_]+|[-_]+$/g, '').slice(0, 40).replace(/[-_]+$/, '');
    return /^[a-z0-9][a-z0-9_-]{0,39}$/.test(v) ? v : '';
  }
  function kept(key, days) {
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); if (v && v.v && Date.now() - v.at < days * DAY) return v; } catch (e) {}
    return null;
  }
  function keep(key, v) { try { if (v) localStorage.setItem(key, JSON.stringify(v)); else localStorage.removeItem(key); } catch (e) {} }
  (function arrival() {
    var q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
    var t = tagOf(q.get('src')) || tagOf([q.get('utm_source'), q.get('utm_campaign')].filter(Boolean).join('-'));
    if (t && !dnt()) keep(SRC_KEY, { v: t, at: Date.now() });
    var r = String(q.get('ref') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (r.length === 8) keep(REF_KEY, { v: r, at: Date.now() });
  })();
  function src() { if (dnt()) return ''; var v = kept(SRC_KEY, 30); return v ? v.v : ''; }
  function signedIn() { try { var u = JSON.parse(localStorage.getItem('metanoia_session') || 'null'); return !!(u && u.provider === 'api'); } catch (e) { return false; } }
  function note(en, id) {
    var l = 'en'; try { l = localStorage.getItem('mtLang') || document.documentElement.lang || 'en'; } catch (e) {}
    var b = document.createElement('div'); b.setAttribute('role', 'status'); b.textContent = l === 'id' ? id : en;
    b.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483000;max-width:min(92vw,460px);padding:13px 18px;border-radius:12px;background:#12161f;color:#fff;border:1px solid rgba(201,168,76,.55);font:600 14px/1.45 system-ui,sans-serif;box-shadow:0 12px 34px rgba(0,0,0,.35);text-align:center';
    document.body.appendChild(b); setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 9000);
  }
  /* once the visitor has an account: hand over the tag (once) and the invitation (until it has a final answer) */
  function handOver(known) {
    if (!A) return;
    if (!known && !signedIn()) {
      /* the sign-in marker is written by js/mt-auth.js once it has asked the server; on a page that loads it (the portal,
         sign-in, a product), wait for that answer instead of missing a member who has just come back from a sign-in link */
      var au = window.MT_AUTH;
      if (au && au.ready && au.ready.then) au.ready.then(function (u) { if (u) handOver(true); });
      return;
    }
    var s = kept(SRC_KEY, 30), r = kept(REF_KEY, 14), body = {};
    if (s && !s.sent && !dnt()) body.src = s.v;
    if (r && !(r.asked && Date.now() - r.asked < 600000)) body.ref = r.v;   /* asked again only while the server could not answer */
    if (!body.src && !body.ref) return;
    A.available().then(function (ok) {
      if (!ok) return;
      A.post('/growth/arrive', body).then(function (x) {
        if (!x.ok || !x.data) return;
        if (body.src && x.data.src && x.data.src !== 'pending') { s.sent = 1; keep(SRC_KEY, s); }
        var f = x.data.referral;
        if (!body.ref || !f) return;
        if (f.final) keep(REF_KEY, null); else { r.asked = Date.now(); keep(REF_KEY, r); }
        if (f.status === 'waiting') note('Your invitation is saved. Confirm your e-mail address and every product opens to you for ' + f.days + ' days.', 'Undanganmu tersimpan. Konfirmasi alamat emailmu dan semua produk terbuka untukmu selama ' + f.days + ' hari.');
        if (f.status === 'granted') {
          note('Your invitation is in: every product is open to you for ' + f.days + ' days.', 'Undanganmu sudah berlaku: semua produk terbuka untukmu selama ' + f.days + ' hari.');
          try { document.dispatchEvent(new CustomEvent('mt:referral', { detail: f })); } catch (e) {}
        }
      });
    });
  }

  /* Cloudflare Web Analytics: real site tokens only, never behind Do-Not-Track or a declined consent */
  var cf = typeof CFG.cfToken === 'string' && /^[a-f0-9]{32}$/.test(CFG.cfToken) ? CFG.cfToken : '';
  if (cf && !dnt() && !document.querySelector('script[data-cf-beacon]')) {
    var s = document.createElement('script'); s.defer = true; s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', JSON.stringify({ token: cf }));
    document.head.appendChild(s);
  }

  function flush(beacon) {
    if (!queue.length || !A) return;
    var batch = queue.splice(0, 50);
    var body = { anon_id: anonId(), audience: audience(), locale: A.locale(), events: batch };
    var tag = src(); if (tag) body.src = tag;
    if (A.availableSync() === false) return;             /* known offline: drop quietly */
    if (beacon && navigator.sendBeacon) {
      try { navigator.sendBeacon(A.base + '/events', new Blob([JSON.stringify(body)], { type: 'application/json' })); return; } catch (e) {}
    }
    A.available().then(function (ok) { if (ok) A.post('/events', body, { keepalive: true }); });
  }
  function schedule() { if (!timer) timer = setTimeout(function () { timer = null; flush(false); }, 4000); }

  function track(name, props) {
    if (typeof name !== 'string') return;
    /* legacy snake_case names from the Career Map become `assessment.career_map.<action>` */
    if (name.indexOf('.') < 0) name = 'assessment.career_map.' + name.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
    props = props && typeof props === 'object' ? props : {};
    if (dnt() || (CFG.firstParty === false)) return;
    queue.push({ name: name, props: props, ts: new Date().toISOString(), page: page() });
    if (queue.length >= 20) flush(false); else schedule();
    if (location.hostname === 'localhost' || location.protocol === 'file:') { try { console.log('[MT.track]', name, props); } catch (e) {} }
  }

  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(true); });
  window.addEventListener('pagehide', function () { flush(true); });

  window.MT = window.MT || {};
  window.MT.track = track;
  window.MT.anonId = anonId;
  window.MT.flush = flush;
  window.MT.src = src;
  window.MT.invited = function () { var r = kept(REF_KEY, 14); return r ? r.v : ''; };
  handOver();

  /* one page view per load: language and the referring site, never the full referrer URL */
  var ref = '';
  try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
  if (ref === location.hostname) ref = '';
  track('site.page.viewed', { lang: (document.documentElement.lang || 'en').slice(0, 2), referrer: ref || 'direct' });
})();
