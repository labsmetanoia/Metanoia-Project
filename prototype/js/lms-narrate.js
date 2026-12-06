/**
 * LESSON FILMS · VOICE-OVER NARRATION (loaded by js/lms-player.js when a narratable film is on screen)
 * ---------------------------------------------------------------------------------------------------
 * The module films of The Pack, The Rope and The Route carry music and subtitles but no voice. This reads
 * each subtitle aloud as it appears, with the speech engine of the member's own browser or device (no
 * service, no cost, nothing uploaded):
 *   - the voice follows the subtitle language (or the page language when subtitles are off), and picks
 *     the most natural voice the device has for it;
 *   - the speaking rate is fitted to each line's time on screen, within a comfortable range;
 *   - if a line still needs time when its subtitle ends, the film holds on that frame until the narrator
 *     finishes, so the voice and the picture never drift apart;
 *   - the music dips under the voice and comes back between lines;
 *   - pausing, seeking or changing film stops the voice; resuming picks up at the next line.
 *
 *   var N = MT_NARRATE.attach({ video, captionsFor: function (lang) → url, lang: function () → 'en'|'id', onState: fn })
 *   N.setOn(bool)  N.reload()  N.supported()  N.hasVoice(lang)  N.stop()
 */
(function () {
  'use strict';
  if (window.MT_NARRATE) return;
  var synth = window.speechSynthesis || null, U = window.SpeechSynthesisUtterance || null;

  function parse(text) {
    var out = [];
    String(text || '').replace(/\r/g, '').split(/\n\n+/).forEach(function (b) {
      var m = /(\d+:)?(\d+):(\d+)[.,](\d+)\s*-->\s*(\d+:)?(\d+):(\d+)[.,](\d+)/.exec(b);
      if (!m) return;
      var sec = function (h, mi, s, ms) { return (h ? parseInt(h, 10) * 3600 : 0) + parseInt(mi, 10) * 60 + parseInt(s, 10) + parseInt(ms, 10) / 1000; };
      var body = b.slice(b.indexOf(m[0]) + m[0].length).replace(/^[^\n]*\n/, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (body) out.push({ start: sec(m[1], m[2], m[3], m[4]), end: sec(m[5], m[6], m[7], m[8]), text: body });
    });
    return out;
  }
  /* the most natural voice the device offers for the language */
  function voiceFor(lang) {
    if (!synth) return null;
    var vs = synth.getVoices() || [], want = lang === 'id' ? /^(id|in)([-_]|$)/i : /^en([-_]|$)/i;
    var c = vs.filter(function (v) { return want.test(v.lang || ''); });
    if (!c.length) return null;
    var score = function (v) { var n = (v.name || '') + ' ' + (v.voiceURI || ''); return (/natural|neural|online|enhanced|premium/i.test(n) ? 4 : 0) + (/google|microsoft|siri|samantha|daniel/i.test(n) ? 2 : 0) + (lang === 'en' && /en[-_](GB|US)/i.test(v.lang) ? 1 : 0) + (v.localService === false ? 1 : 0); };
    return c.sort(function (a, b) { return score(b) - score(a); })[0];
  }
  var BASE_WPS = { en: 2.55, id: 2.35 };   /* words a second at rate 1, roughly, for the common voices */

  function attach(o) {
    var v = o.video, on = true, cues = [], cuesFor = null, cur = null, last = null, speaking = false, holding = false, raf = 0, vol0 = null, token = 0;
    function L() { return o.lang ? o.lang() : 'en'; }
    function state() { if (o.onState) o.onState({ on: on, speaking: speaking, holding: holding, voice: !!voiceFor(L()), supported: !!(synth && U) }); }
    function load() {
      var lg = L(), url = o.captionsFor ? o.captionsFor(lg) : null, key = lg + '|' + url;
      if (key === cuesFor) return; cuesFor = key; cues = []; last = null;
      if (!url) return;
      fetch(url).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { if (cuesFor === key) cues = parse(t); }).catch(function () {});
    }
    function duckOn() { if (vol0 == null) vol0 = v.volume; v.volume = Math.min(vol0, 0.28); }
    function duckOff() { if (vol0 != null) { v.volume = vol0; vol0 = null; } }
    function silence() { token++; if (!holding) delete v.dataset.narrHold; speaking = false; cur = null; if (v.playbackRate !== 1) v.playbackRate = 1; if (synth && (synth.speaking || synth.pending)) synth.cancel(); duckOff(); }
    function speak(c) {
      if (!synth || !U) return;
      var lg = L(), voice = voiceFor(lg);
      if (!voice) { state(); return; }
      silence();
      var my = ++token, u = new U(c.text), words = c.text.split(/\s+/).length, room = Math.max(0.8, (c.end - c.start) * 0.94);
      u.voice = voice; u.lang = voice.lang;
      /* a comfortable pace first: if the line needs more time than its subtitle has, the film slows a little
         (never below 0.8×) rather than freezing; a hold at the end of the line remains the last resort */
      var base = BASE_WPS[lg] || 2.5, need = words / (base * 1.22), pr = need > room ? Math.max(0.8, room / need) : 1;
      v.playbackRate = pr;
      u.rate = Math.max(0.92, Math.min(1.3, words / (room / pr) / base));
      u.pitch = 1; u.volume = 1;
      u.onstart = function () { if (my !== token) return; speaking = true; duckOn(); state(); };
      var done = function () {
        if (my !== token) return;
        speaking = false; cur = null; duckOff(); v.playbackRate = 1;
        if (holding) { holding = false; v.play().catch(function () {}).then(function () { delete v.dataset.narrHold; }); }
        state();
      };
      u.onend = done; u.onerror = done;
      cur = c;
      setTimeout(function () { if (my === token) synth.speak(u); }, 25);   /* some engines drop a line spoken in the same tick as a cancel */
    }
    function loop() {
      cancelAnimationFrame(raf);
      if (!v.isConnected) { silence(); return; }
      if (!v.paused && !v.ended) {
        var t = v.currentTime, c = null;
        for (var i = 0; i < cues.length; i++) if (t >= cues[i].start && t < cues[i].end) { c = cues[i]; break; }
        if (c !== last) { last = c; if (c && on && t - c.start < 1.2) speak(c); }
        /* the line is not finished but its subtitle is ending: hold the frame for the narrator */
        if (on && cur && (speaking || (synth && synth.pending)) && t >= cur.end - 0.12 && !holding) { holding = true; v.dataset.narrHold = '1'; v.pause(); state(); }
        raf = requestAnimationFrame(loop);
      }
    }
    v.addEventListener('play', function () { if (!holding) last = null; holding = false; load(); loop(); });
    v.addEventListener('pause', function () { if (!holding) { silence(); state(); } });
    v.addEventListener('seeking', function () { holding = false; last = null; silence(); state(); });
    v.addEventListener('ended', function () { holding = false; silence(); state(); });
    v.addEventListener('emptied', function () { holding = false; last = null; silence(); cuesFor = null; });
    window.addEventListener('pagehide', silence);
    document.addEventListener('visibilitychange', function () { if (document.hidden && speaking) { holding = false; v.pause(); silence(); } });
    if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', state);
    load(); state();
    return {
      setOn: function (b) { on = !!b; if (!on) { if (holding) { holding = false; silence(); v.play().catch(function () {}); } else silence(); } else { last = null; load(); } state(); },
      reload: function () { cuesFor = null; last = null; silence(); load(); state(); },
      supported: function () { return !!(synth && U); },
      hasVoice: function (lg) { return !!voiceFor(lg || L()); },
      stop: silence,
      _cues: function () { return cues; }
    };
  }

  window.MT_NARRATE = { attach: attach, parse: parse, voiceFor: voiceFor };
})();
