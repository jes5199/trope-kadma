# Notice: what the MIT licence covers

The MIT licence in `LICENSE` covers the code and documentation written for Trope Kadma (this repository's own work).

It does **not** cover the third-party materials below. They are included or used under their own terms and remain their
owners' property. Nothing here grants any right to them.

| Path | What | Owner / terms |
|---|---|---|
| `vendor/dectalk/` | DECtalk 5.00 engine (`US002.ttt`, i.e. `dtUS.dll`), Hebrew letter-to-sound module `dtalk_hb.dll`, `dtalk_hb.dic`, copied unchanged from TropeTrainer 6 | Fonix (DECtalk is a trademark of Fonix); not MIT |
| `tests/fixtures/` (the captures, golden speak strings, MIDI logs and screenshots in it), `docs/evidence/` | Output data and screenshots recorded from the original TropeTrainer 6 (reference strings, timings, screenshots) | The original program's rightsholders; not MIT |
| The original program's content data (readings, melodies, lessons), loaded at build/run time from `TT_DATA_DIR` and derived files generated from it | TropeTrainer 6's input files | The original program's rightsholders; not MIT |
| `public/fonts/` | Ezra SIL and the TT Ink / TT Hebrew Centred fonts derived from it, Noto Music (SIL Open Font License 1.1); Stam Ashkenaz CLM and the Culmus candidates (GNU GPL 2 with the font exception); the other candidate fonts under their own licences | See `public/fonts/LICENSES/README.txt` and `public/fonts/candidates/licences/` |
| `public/soundfont/TimGM6mb.sf2` | General MIDI sound set by Tim Brechbill | GNU GPL 2; `public/soundfont/LICENSE-TimGM6mb.txt` |
| `public/soundfont/` (spessasynth) | SoundFont synthesizer | See `public/soundfont/LICENSE-spessasynth.txt` |
| `src/core/versification.ts` | Verse-count and English-to-Masoretic verse mapping tables, generated from the Copenhagen Alliance versification data | Copenhagen Alliance versification data; CC BY-SA 4.0; not MIT |

Details on each component: `docs/THIRD-PARTY.md`.

Trope Kadma is not affiliated with Hazzan Solutions or with Kinnor Software.
