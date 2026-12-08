# Milestones after M2 (written 2026-12-03)

Goal: a complete web work-alike of TropeTrainer 6, private and local only (see the spec's constraints).
The original's toolbar is the feature checklist (the original app's main-window screenshot, received as an image):
Recent · Readings · Tutor · Calendar · What you see · What you hear · Print · Export · Play · Stop ·
Play (with options) · Speed · Volume (Voice / Instr.) · Help, plus the aliyah tabs (including Maftir), the staff
pane under the text, and the status bar.

## Done
- **M1 Reader**: catalog, notation → Unicode Hebrew (WLC-checked), picker, aliyah tabs, English/Hebrew panes,
  click a word → trope name, URL hash.
- **M2 Chant**: syllabifier, melody engine (7,644/7,644 golden marks), speak-string generator (byte-identical,
  7,832 marks), the original DECtalk DLL on our x86 interpreter, Play/Stop with word highlight, for any Torah
  reading in Ashkenazic Common Melody at the default speed.

## Still missing, in order
**Scope (owner request, 2026-12-04): "ultimately I want to port as much as possible".** The goal is the whole app.
Everything the original does is in scope, minor items included: nothing is dropped for being small. The only exception is
editions and activation. **No restrictions (owner request):** "I'm not really interested in replicating the old
restrictions. the goal is to have everything available". The port has no editions, tiers or locks: every feature and
all content (Megillot, Tehillim, prayers, every melody) is always available. **Order (owner request):** after M6 part 1, do M8 Tutor (the lessons) and Melody Help
(from M10) next, ahead of the M7 picker UI. M6 part 2 runs alongside them.

Each milestone keeps the M1–M2 gate style: the reference is the original app's own output (a captured string,
a screenshot or a live observation by the sibling reference), every gate is shown red once, and anything we could not
check is marked `UNVERIFIED` with a bead.

| # | Milestone | What works when it lands | Gate |
|---|---|---|---|
| M3 | **Staff view** | The melody drawn on a staff under the text (notes from the engine's pitch and duration letters, rests, slurs for melismas, syllable lyrics with the stressed syllable bold, verse labels), scrolling with playback and with the current note highlighted; clicking a word scrolls the staff to it. Also the **Maftir tab** that the original shows. | Note list derived from golden-gated events (pitch letter, duration letter = the golden ms/Hz); visual comparison with the original's staff screenshots; unit tests on the note-symbol mapping. |
| M4 | **Playback controls** | Speed slider (tempo → bpm), Voice and Instr. volumes, the **Instr.** track (Web Audio, from the same events), Play from the selected word, Play (with options): pick aliyot and repeat. | Speak strings captured from the original at non-default speeds must match byte for byte; Instr. timing equals the voice event timing. |
| M5 | **What you hear: every tradition and every reading type** | Melody style choice (the tropedef styles, incl. High Holiday), voice pitch (voiceAdj), and chant for Haftarah, the Megillot (`tropedef megillot.xml`) and Tehillim (`tropedef Tehillim.xml`); Tehillim stichographic layout; the `~yN` penultimate-verse repeat. | Golden speak strings from the original for one reading per type and at least three styles, byte-identical. |
| M6 | **What you see: colors and display options** | Trope-group colors and pausal-power colors, and the rest of the "What you see" options. | Match the sibling's live screenshots (Gen 1:1–5, Psalm 150), and confirm the group rule live. |
| M7 | **Calendar and Recent** | Date → this week's parasha and holiday readings (diaspora / Israel), open it in one click; Recent list (separate reading and tutorial lists). **Select Reading options** (reference #50550 item 3): Israel/Diaspora, triennial year 1/2/3 with auto-advance, "Use annual maftir", Today and ±year, the filters, Tehillim by day of month / day of week / chapter / book, the per-option verse breakdown. | Agree with the original's calendar for a sample of dates across two years, including leap years and holidays on Shabbat. |
| M8 | **Tutor** | The lessons in `training.xml` and `tutorials/` (text, trope examples that play), and flashcards. Sub-modes (item 6): lesson, example with a random "Next exercise", test with hidden names, blessings, charts. | Lesson list and content match the original; the examples chant through the same engine. |
| M9 | **Prayers (Deluxe)** | The prayer `<Song>`s with their stored note events, shown and chanted. | The decoded `<Elem>` notes play through the same voice path; a sample checked against the original. **Status (reference msgs 50706/50712, maintainer 50715):** neither TT6 build (.422, .428) has any prayer UI. The prayer files are 'Tefillah Trainer' data for a separate Kinnor product that TT6 ships but never opens. Part 1 (parser + chant) is kept; the prayer UI is ON HOLD (tt-co6), pending jes's choice between no UI (the default) and a port-only extra. |
| M10 | **Print, Export and Help** | Print the reading with or without the staff, with the print options (item 5: margins, alignment, highlight intensity, font scale, copies, page range, Hebrew and Music separately); export the chant as WAV, incl. multi-track export sessions (item 4: per section and per verse, several readings plus blessings, Wav/Intro.mas); the help pages, incl. Melody Help and the panels' Help (item 7). | The exported WAV is the same PCM as playback; print output is checked by eye. **Export decision (maintainer msg 50710, 2026-12-04; jes may redirect):** the original has no WAV export. Its Export dialog builds a track list (one track per verse, grouped by aliyah) for iTunes (AIFF) or CD burning (reference msg 50706). We keep the "Export readings" track-list dialog but produce downloadable audio (WAV per track, zipped, or one WAV); no iTunes/CD, no Pro-edition limits. |
| M11 | **Custom readings** (added 2026-12-04, owner request) | User-defined verse ranges, saved by name, reopened like any reading; teacher → student sharing as an exported FILE (melody, hide-music and Hebrew-in-music flags) that the student imports (drag onto the window or open). **Export format (maintainer msg 50625, 2026-12-04):** our own plain, documented, versioned JSON `.ttreading`; the original's encrypted payload to the vendor's (now dead) server is NOT replicated, and no payload bytes are taken. No licence or lock fields (everything available, owner request). Storage keeps the original's `custom sedrot.xml` schema. | Observed create/save/reopen flow and the export's fields match the original (reference screenshots); round-trip export → import test. |

**Folded into the milestones above** (reference msg 50550, the gap list; maintainer/owner request):
- **M4 follow-up: range select and repeat play** (item 2). Shift-click or shift+arrow selects a range that loops until
  Stop; hotkeys F5 Play, F2 Stop, F3 Repeat, F4 Play to end of aliyah, Space toggles; double-click plays a single word.
- **M5/M6: the 16 trope-name traditions** in tropenames3.xml (item 8), once the reference finds the UI that picks among them.
- **Small items** (item 11): minimum width 1024; the status bar's "special rules".
- **The splash screen** (item 9) is in scope too (M7 with Recent).
- **Skipped:** editions and activation (item 10): not replicated. Everything is always available (owner request).

Order rationale: M3–M5 finish the core loop (see it, hear it, adjust it) that every other screen reuses.
M6–M10 are separate screens, mostly independent of each other once M5 lands.
