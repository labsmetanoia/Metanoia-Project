/**
 * COMMERCIAL MODEL — SINGLE SOURCE OF TRUTH FOR PRICING COPY
 * ----------------------------------------------------------
 * /pricing is canonical. Every other page that describes what is free, what
 * an edition membership includes, or what anything costs must render the
 * strings below rather than carry its own wording — that is how three pages
 * came to describe three different commercial models.
 *
 * Pages mark an element data-commercial="<key>" and keep the same text inside it as the static fallback;
 * this file writes the canonical EN/ID text into every marked element, and scripts/check-commercial.js
 * fails the build when the static text drifts from it.
 *
 * The model: Basecamp is free; a membership pass (everything, or one product) opens the rest.
 */
(function () {
  'use strict';

  var EDITIONS = {
    'student':             { en: 'Student',             id: 'Mahasiswa' },
    'fresh-graduate':      { en: 'Fresh Graduate',      id: 'Fresh Graduate' },
    'early-professional':  { en: 'Early Professional',  id: 'Profesional Muda' },
    'mature-professional': { en: 'Mature Professional', id: 'Profesional Berpengalaman' }
  };

  var STRINGS = {
    /* The one answer to "Is Metanoia Labs free to use?" — identical on /help and the portal. */
    'free-answer': {
      en: 'Basecamp is free, always: the full Career Map assessment, your readiness score across five dimensions, the complete Gauntlet guide, your 90-day route outline, and community access. The first lesson of every product is free too. Beyond that, the products open with a membership pass, paid once by QRIS with no automatic renewal. Members who joined during the beta keep free access until paid membership starts and for a period after it, and are told by e-mail first. Passes and prices are on our <a href="/pricing">pricing page</a>.',
      id: 'Basecamp gratis, selamanya: asesmen Career Map lengkap, skor kesiapanmu di lima dimensi, panduan Gauntlet lengkap, kerangka rute 90 harimu, dan akses komunitas. Pelajaran pertama setiap produk juga gratis. Di luar itu, produk terbuka dengan paket keanggotaan, dibayar sekali lewat QRIS tanpa perpanjangan otomatis. Anggota yang bergabung saat beta tetap mendapat akses gratis sampai keanggotaan berbayar dimulai dan selama beberapa waktu setelahnya, dan diberi tahu lewat email lebih dulu. Paket dan harganya ada di <a href="/pricing">halaman harga</a> kami.'
    },
    'free-tier-name': { en: 'Basecamp', id: 'Basecamp' },
    'free-tier-line': { en: 'Basecamp (free)', id: 'Basecamp (gratis)' },
    /* Product-page gate: what a member without a pass sees. */
    'gate-title':  { en: '{product} opens with a membership pass', id: '{product} terbuka dengan paket keanggotaan' },
    'gate-cta':    { en: 'See the passes →', id: 'Lihat paket →' },
    /* Audience pages: the line under each product card. */
    'included':    { en: 'Opens with a membership pass', id: 'Terbuka dengan paket keanggotaan' }
  };

  function fill(tpl, ed, product) {
    var e = EDITIONS[ed] || { en: ed || 'edition', id: ed || 'edisi' };
    return {
      en: tpl.en.replace('{edition}', e.en).replace('{product}', product || ''),
      id: tpl.id.replace('{edition}', e.id).replace('{product}', product || '')
    };
  }

  function get(key, edition, product) {
    var s = STRINGS[key];
    if (!s) return null;
    return fill(s, edition, product);
  }

  function lang() { try { return localStorage.getItem('mtLang') === 'id' ? 'id' : 'en'; } catch (e) { return 'en'; } }

  function hydrate(root) {
    var nodes = (root || document).querySelectorAll('[data-commercial]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var v = get(el.getAttribute('data-commercial'), el.getAttribute('data-edition') || '', el.getAttribute('data-product') || '');
      if (!v) continue;
      el.setAttribute('data-en', v.en);
      el.setAttribute('data-id', v.id);
      el.innerHTML = lang() === 'id' ? v.id : v.en;
    }
  }

  window.MT_COMMERCIAL = { EDITIONS: EDITIONS, STRINGS: STRINGS, get: get, hydrate: hydrate };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { hydrate(); });
  else hydrate();
})();
