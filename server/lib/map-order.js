/* The Map's modules changed places in December 2026: Judgement and Self-Discipline became Module 6 (it was 7),
   Money Skills became Module 7 (it was 8) and the bonus module, Virtual Job Simulations, became Module 8 (it
   was 6). A member's lesson record ('mt-lms:the-map') written since then carries "_order": 2 next to the
   lesson numbers (prototype/js/lms-player.js, applyOrder). A record without it still has the old numbers, and
   everything on the server that reads lesson completion reads it through this file. */
const MOVED = { 6: 8, 7: 6, 8: 7 };

/* a lesson number saved before the change, as it is numbered now */
export function mapOrderN(n) {
  const m = /^([678])\.(\d+)$/.exec(String(n));
  return m ? MOVED[m[1]] + '.' + m[2] : String(n);
}

/* a product's lesson record ({ "1.1": true, … }) as it reads today, without the mark */
export function lessonRecord(product, record) {
  if (!record || typeof record !== 'object') return record;
  const out = {};
  const old = product === 'the-map' && !record._order;
  for (const k of Object.keys(record)) if (k[0] !== '_') out[old ? mapOrderN(k) : k] = record[k];
  return out;
}

/* SQL: the lesson number of one row `je` of json_each(record), where `doc` is the record's JSON */
export function lessonKeySql(product, doc) {
  if (product !== 'the-map') return 'je.key';
  return `CASE WHEN json_extract(${doc}, '$._order') IS NOT NULL THEN je.key WHEN je.key LIKE '6.%' THEN '8.' || substr(je.key, 3) WHEN je.key LIKE '7.%' THEN '6.' || substr(je.key, 3) WHEN je.key LIKE '8.%' THEN '7.' || substr(je.key, 3) ELSE je.key END`;
}
