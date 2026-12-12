# Brand film

A thirty-second introduction to Metanoia Labs, in Indonesian and English, cut from the site's own footage
with type from the social design system (`../social/design-system/`) and an original score.

| File | What it is |
|---|---|
| `film.js` | The cut, the words in both languages, the page that draws each frame, and the render |
| `score.py` | The score, synthesised from scratch with numpy: no samples, no third-party audio |
| `page.js` | Writes `out/index.html`, a page for watching and sharing the film |

```
node marketing/film/film.js             # both languages → out/metanoia-labs-intro-<lang>.mp4 and -web.mp4
node marketing/film/film.js id          # one language
node marketing/film/film.js id still    # a frame every half second, for review
node marketing/film/page.js
```

Needs Playwright with Chromium, ffmpeg, and python3 with numpy. A render takes about ten minutes per language.

Each language comes out twice: the master (about 40 MB) for uploading, and a `-web.mp4` under 15 MB of the same
picture for a web page.

## The reference, and what was taken from it

The reference was a thirty-second brand film for an Indonesian learning app. What it does, and what this
film does with it:

| The reference | This film |
|---|---|
| Opens cold on one object in the dark (a globe) | Opens on the compass |
| A person in their own world, then the product arrives as a glowing icon | A graduate, then silence after the applications; the glyph draws itself in gold |
| Three proof points set large in gold over the action | Three true figures: 5 products, 7 practice tools, 186 lesson films |
| The product seen in use between the proof points | The Map, The Pack, The Rope, The Route named over the expedition |
| A three-way split screen of the people it is for | Students, graduates, early professionals |
| A wall of alumni portraits that pulls back | A wall of the lesson films' title cards that pulls back to the glyph |
| A light end card: logo, a line whose last word rotates, one action | Paper end card: lockup, "Untuk pelajar / lulusan baru / profesional muda / kamu", the address |
| Letterboxed, a cut about every 1.7 seconds, on the beat | The same frame; fourteen cuts, each on a beat of the 120 bpm score |

What was not taken: its voice-over, its claims of users and alumni (Metanoia Labs states only what is
true of it today), its colours and type.

## The cut

| Time | Picture | Words (Indonesian) |
|---|---|---|
| 0.0 | The compass in the dark | |
| 1.5 | Graduation | Kamu lulus. |
| 3.0 | At home with the letters | Puluhan lamaran. Tanpa kabar. |
| 5.0 | Head in hand | Kamu tidak gagal. |
| 6.5 | The glyph draws itself | Kamu belum diberi petanya. |
| 8.5 | A walker with a map, the range behind | Persiapan karier, sebagai satu ekspedisi. |
| 10.0 | The same walk, closer | 5 produk, satu sistem |
| 11.5 | The team over the map | Kenali dirimu. Siapkan CV-mu. |
| 13.0 | A mentor at the table | 7 alat latihan |
| 14.5 | The climb | Latihan wawancara, sampai tawaran. |
| 16.0 | Basecamp at night | 186 film pelajaran, dua bahasa |
| 17.5 | Three panels | Pelajar · Lulusan baru · Profesional muda |
| 19.5 | The summit at sunrise | Sampai 90 hari pertamamu bekerja. |
| 22.5 | The wall of lesson films | Lima produk. Satu peta. |
| 26.0 | End card | Untuk kamu. Peta karier yang tidak pernah kamu terima. metanoialabs.net |

## Things to know

- There is no voice-over. The lesson films carry no recorded voice either; a voice can be added over the
  score if one is recorded.
- The footage is the site's own (`prototype/assets/*.mp4`). It shows people; its licence and release
  records in `prototype/assets/asset-manifest.json` are still to be completed, as for the site itself.
- Four clips (`for-mentor`, `02-prep`, `04-basecamp`, and `03-climb` lower still) carry a small four-point star
  low on the right, the kind of mark a video generator leaves. Those shots sit 95px lower in the frame so the
  mark falls behind the letterbox. The site shows the same clips uncropped.
- The grain over the footage is kept light: at full strength it multiplied the file size several times over.
- Every figure in the film can be counted in the repository: five products, seven tools, 186 films.
