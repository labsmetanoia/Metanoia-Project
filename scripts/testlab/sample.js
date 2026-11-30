/**
 * TEST LAB · SAMPLE BANK
 * Builds prototype/data/pack/testlab-sample.js from the page bundle: the first SAMPLE_PER items of each sub-type.
 * Called by scripts/testlab/build.js; `node scripts/testlab/sample.js` rebuilds it from the bundle already on disk.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const SAMPLE_PER = 2;

function build(bundle) {
  const seen = {}, items = [];
  bundle.items.forEach((it) => { const k = it.family + '/' + it.subtype; seen[k] = (seen[k] || 0) + 1; if (seen[k] <= SAMPLE_PER) items.push(it); });
  const out = Object.assign({}, bundle, { items, mirror: (bundle.mirror || []).slice(0, 2), sample: { items: items.length, of: bundle.items.length, per_subtype: SAMPLE_PER } });
  return '/* THE PACK · TEST LAB SAMPLE (built by scripts/testlab/sample.js; do not edit)\n   ' + items.length + ' of ' + bundle.items.length +
    ' Metanoia practice items: ' + SAMPLE_PER + ' per sub-type. The full bank opens with access to The Pack. */\nwindow.MT_TESTLAB = ' + JSON.stringify(out) + ';\n';
}
module.exports = { build, SAMPLE_PER };

if (require.main === module) {
  const dir = path.join(__dirname, '..', '..', 'prototype', 'data', 'pack');
  const sandbox = { window: {} };
  new Function('window', fs.readFileSync(path.join(dir, 'testlab.js'), 'utf8'))(sandbox.window);
  const js = build(sandbox.window.MT_TESTLAB);
  fs.writeFileSync(path.join(dir, 'testlab-sample.js'), js);
  console.log('testlab sample: ' + Math.round(js.length / 1024) + ' KB');
}
