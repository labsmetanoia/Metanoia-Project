#!/usr/bin/env node
/* The Pack · Test Lab tracks content: structure and arithmetic check.
 *   node scripts/testlab/check-plus.js
 * Structure: every option of every item has its reason, keys are in range, rankings are a permutation of
 * 1 to 5, ids are unique, there are no em dashes, inventories have balanced scales. Arithmetic: each
 * numeric item's key is recomputed from its exhibit figures below and must match the keyed option. */
'use strict';
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', '..', 'prototype', 'data', 'pack', 'testlab-plus.js'));
const D = window.MT_TESTLAB_PLUS_DATA, errs = [];
const ids = new Set();
const txt = o => JSON.stringify(o);
D.items.forEach(it => {
  if (ids.has(it.id)) errs.push('duplicate id ' + it.id); ids.add(it.id);
  if (!it.stem.en || !it.stem.id) errs.push(it.id + ': stem needs both languages');
  if (!it.why || it.why.length !== it.options.length) errs.push(it.id + ': every option needs its reason');
  (it.why || []).forEach((w, i) => { if (!w.en || !w.id) errs.push(it.id + ': reason ' + i + ' needs both languages'); });
  it.options.forEach((o, i) => { if (!o.en || !o.id) errs.push(it.id + ': option ' + i + ' needs both languages'); });
  if (it.format === 'ranked5') { if (it.weights.slice().sort().join() !== '1,2,3,4,5') errs.push(it.id + ': weights must be 1 to 5 once each'); }
  else if (!(it.answer >= 0 && it.answer < it.options.length)) errs.push(it.id + ': key out of range');
  if (/—/.test(txt(it))) errs.push(it.id + ': em dash');
});
/* the arithmetic, recomputed */
const num = s => parseFloat(String(s).replace(/[^0-9,.\-−]/g, '').replace(/\./g, '').replace(',', '.').replace('−', '-'));
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
const checks = {
  'total loans growth %': [r1(23 / 260 * 100), 'Berapa persen pertumbuhan total kredit'],
  'SME NPL Rp tn': [r2(69 * 0.03), 'kredit bermasalah (NPL) segmen UMKM'],
  'overall NPL %': [r1((130 * 0.015 + 69 * 0.03 + 84 * 0.02) / 283 * 100), 'rasio NPL keseluruhan'],
  'Mie Kriuk share %': [r1((40 + 44 + 50 + 46) / 370 * 100), 'pangsa Mie Kriuk'],
  'promotion net Rp bn': [r2((24 - 15) * 0.35 - 3), 'kontribusi bersih promosi'],
  'Teh Segar average': [(25 + 30 + 35 + 30) / 4, 'rata-rata penjualan kuartalan Teh Segar'],
  'group margin %': [r1(15 / 100 * 100), 'margin operasi grup secara keseluruhan'],
  'automotive profit share %': [r1(4 / 15 * 100), 'pangsa laba operasi grup'],
  'property profit next year': [r1(10 * 1.2 * 0.25), 'pendapatan properti tumbuh 20%'],
  'energy per unit kWh': [450000 / 10000, 'energi yang dipakai per unit'],
  'half-year defect rate %': [r2((160 + 90 + 135 + 170 + 95 + 110) / (8000 + 7500 + 9000 + 8500 + 9500 + 10000) * 100), 'tingkat cacat untuk seluruh semester'],
  'production growth %': [(10000 - 8000) / 8000 * 100, 'pertumbuhan produksi bulanan'],
  'September conversion %': [r1(7920 / 240000 * 100), 'tingkat konversi dari pengunjung menjadi pesanan'],
  'August revenue Rp mn': [6750 * 140000 / 1e6, 'pendapatan pada bulan Agustus'],
  'revenue growth Aug-Sep %': [r1((7920 * 145000) / (6750 * 140000) * 100 - 100), 'pertumbuhan pendapatan dari Agustus ke September'],
  'inflation %': [3, 'Indeks harga konsumen naik'],
  'real rate %': [6 - 2.5, 'suku bunga riilnya'],
  'CAR %': [15 / 100 * 100, 'rasio kecukupan modalnya'],
  'LDR %': [90 / 100 * 100, 'loan-to-deposit ratio']
};
Object.keys(checks).forEach(k => {
  const [want, stemPart] = checks[k];
  const it = D.items.find(x => x.stem.id.indexOf(stemPart) >= 0);
  if (!it) { errs.push('no item for check: ' + k); return; }
  const got = num(it.options[it.answer].id);
  if (Math.abs(got - want) > 1e-9) errs.push(k + ': key says ' + got + ', computed ' + want + ' (' + it.id + ')');
});
/* inventories */
Object.keys(D.inventories).forEach(k => {
  const inv = D.inventories[k], per = {};
  inv.items.forEach(s => { if (!inv.scales[s.s]) errs.push(k + ': unknown scale ' + s.s); per[s.s] = (per[s.s] || 0) + 1; });
  const counts = Object.values(per); if (Math.min(...counts) !== Math.max(...counts)) errs.push(k + ': scales are unbalanced ' + JSON.stringify(per));
  Object.keys(inv.scales).forEach(sc => { if (!per[sc]) errs.push(k + ': scale ' + sc + ' has no items'); });
});
console.log(D.items.length + ' items (' + D.items.filter(i => i.format === 'ranked5').length + ' ranked), ' + Object.keys(checks).length + ' sums recomputed, ' + Object.keys(D.inventories).map(k => k + ' ' + D.inventories[k].items.length).join(', '));
if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
console.log('ok');
