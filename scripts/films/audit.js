#!/usr/bin/env node
/* Audits every lesson film the four registries name, and every film file on disk:
     - each film has its seven files (two videos, two subtitle files, two posters, the script);
     - the video is H.264 at 1280 x 720 with AAC sound that is not silent, 35 to 200 seconds long;
     - the subtitles have the same number of lines in both languages, no empty, overlapping or marked-up line,
       and none that runs past the end of the film;
     - the registry entry has src, poster, captions and title per language, and a duration that matches the film;
     - no film file is left that no lesson shows.
   Needs ffmpeg. About four minutes.      node scripts/films/audit.js                                          */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', 'prototype'), FILMS = path.join(ROOT, 'assets', 'lms', 'films');
const win = { MT_LMS: {} }; const ctx = vm.createContext({ window: win });
for (const p of ['the-map', 'the-pack', 'the-rope', 'the-route']) vm.runInContext(fs.readFileSync(`${ROOT}/data/lms/${p}.js`, 'utf8'), ctx);
const issues = [], note = (id, m) => issues.push(id + ': ' + m);
const probe = f => { const o = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_name,codec_type,width,height', '-of', 'json', f]).toString()); return { dur: +o.format.duration, v: o.streams.find(s => s.codec_type === 'video'), a: o.streams.find(s => s.codec_type === 'audio') }; };
const vol = f => { const e = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-vn', '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; const m = /mean_volume: (-?[\d.]+) dB/.exec(e); return m ? +m[1] : null; };
const cues = f => fs.readFileSync(f, 'utf8').replace(/\r/g, '').split(/\n\n+/).map(b => /(\d+):(\d+):(\d+)\.(\d+) --> (\d+):(\d+):(\d+)\.(\d+)\n([\s\S]+)/.exec(b)).filter(Boolean).map(m => ({ s: +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000, e: +m[5] * 3600 + +m[6] * 60 + +m[7] + +m[8] / 1000, t: m[9].trim() }));
const mmss = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const seen = {}; const perProduct = {};
function walkLessons(reg) { const out = []; (reg.modules || []).forEach(m => (m.lessons || []).forEach(l => out.push({ m, l }))); return out; }
for (const prod of Object.keys(win.MT_LMS)) {
  const reg = win.MT_LMS[prod]; const ls = walkLessons(reg); perProduct[prod] = { lessons: ls.length, withFilm: 0, without: [] };
  for (const { l } of ls) {
    const vids = (l.videos || []).filter(v => v.src && /assets\/lms\/films\//.test(JSON.stringify(v.src)));
    if (vids.length) perProduct[prod].withFilm++; else perProduct[prod].without.push(l.n);
    for (const v of vids) {
      const id = /films\/(.+?)-en\.mp4/.exec(v.src.en || '')?.[1]; if (!id) { note(prod + ' ' + l.n, 'film src not per language: ' + JSON.stringify(v.src)); continue; }
      seen[id] = (seen[id] || 0) + 1; const tag = `${prod} ${l.n} ${id}`;
      for (const lang of ['en', 'id']) {
        const want = { src: `../../assets/lms/films/${id}-${lang}.mp4`, poster: `../../assets/lms/films/${id}-${lang}-poster.jpg`, captions: `../../assets/lms/films/${id}-${lang}.vtt` };
        for (const k of Object.keys(want)) { const got = v[k] && v[k][lang]; if (!got) note(tag, `registry has no ${k}.${lang}`); else if (got !== want[k]) note(tag, `registry ${k}.${lang} = ${got}`); }
        if (!v.title || !v.title[lang]) note(tag, 'no title.' + lang);
        const f = `${FILMS}/${id}-${lang}.mp4`; if (!fs.existsSync(f)) { note(tag, 'missing ' + path.basename(f)); continue; }
        const p = probe(f);
        if (!p.v || p.v.codec_name !== 'h264' || p.v.width !== 1280 || p.v.height !== 720) note(tag, lang + ' video stream ' + JSON.stringify(p.v));
        if (!p.a || p.a.codec_name !== 'aac') note(tag, lang + ' audio stream ' + JSON.stringify(p.a));
        if (p.dur < 35 || p.dur > 200) note(tag, lang + ' duration ' + p.dur.toFixed(1));
        const dreg = v.dur && (v.dur[lang] || v.dur); if (typeof dreg !== 'string' || dreg !== mmss(p.dur)) { const [a, b] = String(dreg).split(':').map(Number); if (!(Math.abs(a * 60 + b - p.dur) <= 1.01)) note(tag, `${lang} registry dur ${JSON.stringify(dreg)} but film is ${mmss(p.dur)}`); }
        const mv = vol(f); if (mv == null || mv < -45) note(tag, lang + ' sound is silent or missing: mean ' + mv + ' dB');
        const vt = `${FILMS}/${id}-${lang}.vtt`; if (!fs.existsSync(vt)) { note(tag, 'missing vtt ' + lang); continue; }
        const c = cues(vt); v['_c' + lang] = c;
        if (c.length < 4) note(tag, lang + ' only ' + c.length + ' subtitle cues');
        c.forEach((x, i) => { if (!x.t) note(tag, lang + ' empty cue ' + (i + 1)); if (x.e <= x.s) note(tag, lang + ' cue ' + (i + 1) + ' ends before it starts'); if (i && x.s < c[i - 1].e - 0.01) note(tag, lang + ' cue ' + (i + 1) + ' overlaps the one before'); if (/[—]/.test(x.t)) note(tag, lang + ' em dash in cue ' + (i + 1)); if (/\*|~|<|>|\{|\}|undefined|\[object/.test(x.t)) note(tag, lang + ' markup in cue ' + (i + 1) + ': ' + x.t.slice(0, 60)); });
        if (c.length && c[c.length - 1].e > p.dur + 0.6) note(tag, `${lang} last cue ends ${c[c.length - 1].e.toFixed(1)} after film end ${p.dur.toFixed(1)}`);
        if (c.length && p.dur - c[c.length - 1].e > 12) note(tag, `${lang} ${(p.dur - c[c.length - 1].e).toFixed(0)} s of film after the last subtitle`);
        const po = `${FILMS}/${id}-${lang}-poster.jpg`; if (!fs.existsSync(po) || fs.statSync(po).size < 15000) note(tag, 'poster missing or tiny ' + lang);
      }
      if (v._cen && v._cid && v._cen.length !== v._cid.length) note(tag, `cue count differs: en ${v._cen.length}, id ${v._cid.length}`);
      if (v._cen && v._cid) { const same = v._cen.filter((x, i) => v._cid[i] && x.t === v._cid[i].t && x.t.split(' ').length > 3).length; if (same > 1) note(tag, same + ' Indonesian cues are identical to English'); }
      const sc = `${FILMS}/${id}-script.md`; if (!fs.existsSync(sc)) note(tag, 'missing script.md'); else { const s = fs.readFileSync(sc, 'utf8'); if (!/## English/.test(s) || !/## Bahasa Indonesia/.test(s)) note(tag, 'script.md lacks a language'); }
    }
  }
}
// files on disk that no registry names, and incomplete sets
const ids = {}; fs.readdirSync(FILMS).forEach(f => { const m = /^(.+?)-(?:(en|id)(-poster)?\.(mp4|vtt|jpg)|script\.md)$/.exec(f); if (!m) { note('disk', 'unexpected file ' + f); return; } (ids[m[1]] = ids[m[1]] || []).push(f); });
for (const id of Object.keys(ids)) { if (ids[id].length !== 7) note('disk ' + id, 'has ' + ids[id].length + ' files, expected 7'); if (!seen[id]) note('disk ' + id, 'no registry lesson shows this film'); }
for (const id of Object.keys(seen)) if (seen[id] > 1) note(id, 'shown in ' + seen[id] + ' lessons');
Object.keys(perProduct).forEach(p => console.log(p + ': ' + perProduct[p].withFilm + ' of ' + perProduct[p].lessons + ' lessons have a film' + (perProduct[p].without.length ? ' (without: ' + perProduct[p].without.join(' ') + ')' : '')));
console.log('films in registries:', Object.keys(seen).length, '| film ids on disk:', Object.keys(ids).length);
console.log('issues:', issues.length); issues.forEach(i => console.log(' -', i));
if (issues.length) process.exit(1);
