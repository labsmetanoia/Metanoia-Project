/* Helpers for the life-skills modules of The Map (modules 7 and 8; docs/26-the-map-life-skills.md).
   A lesson file exports one lesson object in the registry's own shape (prototype/data/lms/README.md);
   these helpers only shorten the writing. Nothing here is read by the site. */
'use strict';
const p = (en, id) => ({ en, id });
const FILMS = '../../assets/lms/films/';

/* a Read-first deck: the plain slides (h, points) and the composed slides the player draws, from one list.
   slide: { h, pt, t, em, lay, items, band?, img? }  h heading · pt the one-line point · t action title with
   the phrase `em` inside it · lay compare|flow|grid|list|pillars · items the body · band the takeaway line */
function deck({ n, title, lessonTitle, module, intro, bg, slides }) {
  for (const s of slides) for (const l of ['en', 'id']) if (s.t[l].indexOf(s.em[l]) < 0) throw new Error(`deck ${n}: "${s.em[l]}" is not in "${s.t[l]}"`);
  return {
    kicker: p(`Read first · ${slides.length} slides`, `Baca dulu · ${slides.length} slide`), title, intro,
    slides: slides.map(s => ({ h: s.h, points: [s.pt] })),
    compose: {
      bg, module, lesson: { n, title: lessonTitle }, product: p('The Map', 'The Map'),
      story: slides.map(s => s.t),
      takes: slides.map(s => ({ h: s.h, p: s.band || s.pt })),
      slides: slides.map(s => Object.assign({ kind: 'body', t: s.t, em: s.em, layout: s.lay, items: s.items }, s.band ? { band: s.band } : {}, s.img ? { img: s.img } : {}))
    }
  };
}

/* the lesson film made by scripts/films/collage (one file per language); dur is the length of the rendered film,
   one string for both languages or p(en, id) when they differ (scripts/films/audit.js compares it with the file) */
const film = (id, dur, title) => [{
  src: p(`${FILMS}${id}-en.mp4`, `${FILMS}${id}-id.mp4`), poster: p(`${FILMS}${id}-en-poster.jpg`, `${FILMS}${id}-id-poster.jpg`),
  captions: p(`${FILMS}${id}-en.vtt`, `${FILMS}${id}-id.vtt`), dur: typeof dur === 'string' ? p(dur, dur) : dur, title
}];
const FILM_KICKER = p('Watch next · Lesson film', 'Tonton berikutnya · Film pelajaran');

module.exports = { p, deck, film, FILM_KICKER };
