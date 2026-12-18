# Observed behaviour of the original (from the reference, clean-room)

Screenshots and notes the sibling reference `tropetrainer-revival` sends across the wall. Images are in
`$TT_HANDOFF/shots/`, not committed. Each entry says which milestone it informs.

## 2026-12-03, batch 1 (reference msg 50356), B'reisheet / Shabbat, Gen 1:1–1:5

### Staff (M3): `m3a-breisheet-gen1_1-3-staff.png`, `m3a-breisheet-playback-t{4..24}s.png`
- Our staff layout matches the original's: treble clef per system, no key or time signature, flags, slurs under
  melismas, ` - ` hyphens, `__` extenders, bold stress, a gray verse label `1:1` on the lyric line.
- Lyrics as printed (Gen 1:1–1:5, `|` separates words, CAPS = bold):
  `B' rei SHIT | ba RA | e lo HIM | EIT | ha sha MA yim | v' EIT | ha A retz`
  `V' ha A __ __ __ __ retz | ha y' TAH | TO hu | va VO hu | v' CHO shech | al p' NEI | t' HOM | v' RU __ __ ach |`
  `e lo HIM | m' ra CHE fet | al p' NEI | ha MA yim` · `Va YO mer | e lo HIM | y' HI | OR | vay hi OR |`
  `Va YAR | e lo HIM | et ha OR | ki TOV` · `va yav DEIL | e lo HIM | BEIN | ha OR | u VEIN | ha CHO shech` ·
  `Va yik RA | e lo HIM | la OR | YOM`
  Notes: a final he after qamats is spelled `h` (`y'-tah`). Maqaf-joined words are one lyric word (`et-ha-or`,
  `ki-tov`). The first syllable of a verse is capitalised (`V'`, `Va`).
- **During playback** the gray box on the staff is on the **current note** and its syllable, not on the whole word.
  It moves note by note, and the staff auto-scrolls to keep the current system in view.
- **During playback the Hebrew pane** highlights the current **trope phrase** (the words up to and including the
  disjunctive), and the **English pane** highlights the matching English phrase (M6, needs trope groups).
- Status bar during playback follows the current word: `(GEN 1:1)  Trope: TIPCHA`. At 1:5 it read
  `Trope: [On Simchat Torah: Chanted with 'Festive' melody] TIPCHA` (a per-word note, M5/M6).

### Tabs and Maftir (M3): `picker-breisheet-*.png`
- The tab row is the option's aliyot followed by **Maftir** (label over range, `Maftir / Gen. 6:5-6:8`).
- The Maftir comes from the sedrot `TYPE="Maftir"` option with the same CYCLE: Shabbat and "Shishi at v5:1"
  (cycle 0) give 6:5-6:8; Triennial y1 gives 2:1-2:3, y2 gives 4:23-4:26 and y3 gives 6:5-6:8. "Shabbat afternoon"
  and "Weekday" have no Maftir.
- Picker option "Use annual maftir (end of annual reading)": a triennial reading gets the annual Maftir (6:5-6:8).
- The picker never lists Maftir options as separate choices.

### Readings picker (M7): `picker-breisheet-shabbat.png`, `picker-cycle-dropdown.png`
- A modal "Select reading". At the top: a dated range (From 13-Nov-2025, To 23-Dec-2027, with −/+ year buttons),
  Today and Calendar buttons, In Israel / In Diaspora, a cycle dropdown ("Annual (Complete) reading" /
  "Triennial reading - year 1/2/3"), and "Use annual maftir".
- Left column: readings grouped by book headers (maroon), each with its date; holidays in red (Sh'mini Atzeret,
  Simchat Torah, Rosh Chodesh …). Middle: "Torah readings (X)" options, then "Haftarah readings (X)". Right:
  a view-only Details pane listing every part and its range.
- Bottom: filter radios All Readings / Holidays only / Megillot only / Tehillim / Custom readings, Reopen recent
  ▾, Help, Open, Cancel. The haftarah for B'reisheet 2026 is "Shabbat Erev Rosh Chodesh" (1SA 20:18-42), so it is
  date-aware.
- With a triennial year chosen, the option is relabelled "Shabbat Triennial year N" and the Shishi variant
  disappears.

## 2026-12-03, batch 2 (reference msg 50377)

### Lyrics Gen 1:1–2:3 (M3, gate 3): `lyrics-gen1_1-2_3/m3-lyrics-gen1_1-2_3-p01..p23.png`
Images only. The reference would not OCR them, so they are app output, not a guessed dump. We transcribe them twice
independently and diff the copies to make the lyric golden. p23 runs into 2:4, where "Sheini" is printed small and red
above the verse number.

### Clicking (M3): `m3-click-*.png`
- **Clicking a staff note or syllable** selects that note (gray box). The Hebrew pane boxes the trope-group word
  run that contains it, the English pane boxes the matching phrase, and the status line shows that word's trope.
  No sound plays.
- **Clicking a Hebrew word** selects it, boxes its group and English phrase, and moves the staff box to **the
  stressed syllable's note** of that word: for וַיֹּאמֶר (1:3) it went to "yo", not the first note "Va".
- During playback both panes auto-scroll to keep the current note or word in view.

### Play from selection (M4): `m4-select-vayar-1_4.png`, `m4-play-from-selection-t{6,11}s.png`
- **Play starts at the selected word**, not at the aliyah start (Va-yar 1:4 selected → chant from there).
- Not original behaviour: under Wine with a null audio sink, Play after Stop hangs. Don't model it.

## 2026-12-03, batch 3 (reference msg 50393): staff by reading type (mostly M5)
Files: `m3b-pazer-gen1_21.png`, `m3b-telisha-gen1_12.png`, `m3c-psalm150-staff.png`, `m3d-esther-opening.png`,
`m3e-haftarah-noach-opening.png`, `notice-default-melody-*.png`, `picker-tehillim-by-chapter.png`, `picker-megillot.png`,
`picker-noach-haftarah-*.png`.
- **Melismas:** PAZER on ha-ro-*me*-set (1:21) gets five `__` extenders and **one slur over the whole run**. TELISHA
  GEDOLA is on Va-to-*tzei* (1:12). (Our staff draws one arc per pair of notes: bead tt-3k0.)
- **Barlines:** Psalms, Esther and Haftarah draw barlines between phrases. Torah has none. Psalm 150 ends with a
  double bar.
- **Accidentals** per note (♭, ♮ in Esther). No key signature on any staff seen.
- **"R1" marker:** a small red "R1" over the first verse label on Psalms, Esther and Haftarah (reading section 1).
  Torah shows the aliyah name the same way ("Sheini" over 2:4).
- **Tab labels by type:** Torah has one tab per aliyah; Esther has "Ch. 1" … "Ch. 10"; Psalm has "Ch. 150"; Haftarah
  has "Section 1 / Isa. 54:1-55:5".
- **Psalms:** the Hebrew is laid out poetically, a half-verse per line, centred with a "|" divider (bead tt-4lr).
- **Status line** uses the book code: `(PSA 150:1)`, `(EST 1:1)`, `(ISA 54:1)`.
- **Default melody per reading type.** On first open the app shows "You have not yet set a melody style for X. The "Y"
  style has been set for you." The defaults are: Torah "Ashkenazic - Common Melody"; Tehillim "Sephardic - Syrian";
  Esther "Ashkenazic - Binder: No detours " (with the trailing space, as shown); Haftarah "Ashkenazic - Common Melody".
- **Picker:** Tehillim groupings are "Daily Tehillim (complete each month)", "(complete each week)", "Tehillim by
  Chapter" and "Tehillim by Book". The daily ones are dated: today is "Tehillim Day 23" = PSA108:1-112:10. Megillot:
  Esther, Ruth, Shir HaShirim, Kohelet, Eichah. The Noach haftarah has two options, Most Ashkenazim (ISA54:1-55:5) and
  Sephardim and Chabad (ISA54:1-54:10).

## 2026-12-03, batch 4 (reference msgs 50412, 50417): M4 captures
Raw speak() strings are in `tests/fixtures/golden/m4-*.txt` and `m5-1-*.txt` (copies from `$TT_HANDOFF/speak/`).
- **Speed:** 14 positions (0–13 bars), default 4. Header `[:rate N]`: bars 0 → 90, 4 → 97, 6 → 120, 9 → 150,
  13 → 200. The per-phoneme durations change too.
- **Voice volume:** 6 bars, default 3. Only the header `[:volume att NN]` changes: 70 at default, 99 at max, 00 at min.
  `[:volume set 99]` is fixed.
- **Play from a selected word:** the full header (through `[jh-]`), then the full string from that word's first mark
  (marks not renumbered), running to the end of the **ticked** sections. Rishon-only from Va-yar runs marks
  94–1831 and ends at la-'a-*sot* 2:3 (`m4-3-play-from-vayar-1_4-rishon-only.txt`).
- **Ticks:** clicking a tab's checkbox opens a modal "Manage sections" dialog (`shots/m4/m4-manage-sections-dialog.png`):
  "Doubleclick to jump to a section:", a tree "B'reisheet: Shabbat:" with a checkbox per section ("Kohen:
  GEN1:1-2:3" … "Maftir: GEN6:5-6:8"), and buttons OK / Cancel / Help / "Check all boxes" / "Clear all boxes". The
  side text reads "Hide sections by unchecking the box next to the section you want to hide. Use this to hide
  sections you don't want printed. Press Ctrl-C or Command-C to copy list to clipboard." After OK, unticked tabs
  are greyed out and the reading jumps back to the start (1:1).
- Haftarah Noach (Most Ashkenazim), default style: `m5-1-haftarah-noach-ashk-default.txt`, with the same header as Torah.

## 2026-12-03, batch 5 (reference msg 50425): all speed and volume positions
- **Speed** (14 positions): header rate by bars: 0–3 → 90, 4 (default) → 97, 5 → 105, 6 → 120, 7 → 135, 8 → 145,
  9–12 → 150, 13 → 200. The durations differ even where the rate is the same: bars00 and bars01 are the same size
  but not identical; bars11 == bars12 (correction, docs/M4-SPEED.md: bars11 and bars12 are the same SIZE but differ, bpm 155 vs 180). Files `m4-1-speed-bars00..12.txt`, `-bars04-default.txt`, `-max.txt`.
- **Voice volume** (7 positions, 6 drawn bars): `[:volume att NN]` with 0 → 00, 1 → 50, 2 → 60, 3 (default) → 70,
  4 → 80, 5 → 90, 6 → 99. Header only.
- **Instr. volume never enters the string** (max and min are byte-identical to the default).

## 2026-12-03, batch 6 (reference msg 50427): other Torah styles; the "What you hear" panel
- Goldens: `m5-4-breisheet-binder-mod1.txt` ("Ashkenazic - Binder/Mod 1", marks 0–7623) and
  `m5-4-breisheet-sephardic-yerushalmi.txt` ("Sephardic - Yerushalmi", marks 0–9255). Both are the B'reisheet full
  call with all sections ticked, same header.
- The **Torah melody choice persists** across restarts. Speed, volume and ticks don't.
- **"What you hear" is a panel**, not a menu (`shots/m5/m5-7-whatyouhear-menu.png`). It closes when the pointer
  leaves. Contents:
  - Row 1: ☑ "Sing or Speak words" (default on); ☐ "Play instrument accompaniment" (piano icon, default off);
    "Melody:" dropdown.
  - Dropdowns: "Accent:" (blank by default; Ashkenazi Traditional, Ashkenazi Modern, Sephardi, Sephardi Traditional,
    U.S. Sephardi, Galician); "Voice:" (blank; Child, Soprano, Alto, Tenor, Baritone, Bass); "Pitch:" (blank;
    "+12 tones" … "+0 tones" … "-11 tones" …); "MIDI Instrument:" ("Acoustic Grand", the General MIDI list).
  - ☐ "Shorten trope pause between words".
  - ☑ "Put rising last note on next-to-last (accented) AND last (unaccented) syllable: (On words accented on their
    next-to-last syllable, when the last two notes of the trope melody are rising in pitch, chant the last note on
    both the accented syllable and repeat it on the final syllable. [This is the default.] Uncheck this box to
    chant the final note only on the unaccented final syllable.)"
  - Buttons "Melody Help ▾" and "Help ▾".
- The Melody list for Torah = the TYPE="Torah" TROPEDEFs in file order (32).
- **The Instr. track is MIDI**, default "Acoustic Grand", enabled by "Play instrument accompaniment" (default off).
- **Maftir display** (`bonus-maftir-tab-display.png`): above the repeated 6:5 the Hebrew pane shows "(Reading
  continues with an earlier verse:)", a vertical boxed Hebrew label מפטיר sits in the right margin, and on the
  staff a small red "Maftir" stands above "6:5".

## 2026-12-03, batch 7 (reference msg 50431): book ends and Simchat Torah
- `m16-b-vaychi-shvii-from-50_21.txt`: Vaychi, Play from Sh'vi'i (50:21), Common Melody, all ticked. Marks
  4351–4967; 50:21–26, then the Maftir 50:23–26 again. **No "chazak"** is chanted at the end of Genesis. On
  display, the staff ends with a final double barline. Nothing follows 50:26 in the Hebrew pane apart from a
  horizontal rule.
- **Simchat Torah, "Ashkenazim and some Sephardim"**: sections are Kohen DEU33:1-7, Levi 33:8-12, Shlishi 33:13-17,
  Revii 33:18-21, Chamishi 33:22-26, **Chatan HaTorah** DEU33:27-34:12, **Chatan Bereishit Bara** GEN1:1-2:3 and
  Maftir NUM29:35-30:1.
  - Capture: `m16-c-simchat-torah-from-chatan-hatorah-33_27.txt` (marks 1186–4197).
  - The Deut → Gen and Gen → Num seams are ordinary verse ends (`[JH<978,>-]`). There is no new header.
  - Display at a seam: a blue right-aligned "[Genesis ]" book heading. The section label (e.g. "חתן בראשית ברא") is
    dark red and inline at the right margin before the verse number. The staff label is red and has no spaces:
    "ChatanBereisheetBara", "ChatanHaTorah".
  - Ketiv/qere at Deut 33:2: the read form אֵשׁ דָּת is green, and the written form אשדת is smaller, in red, beside it.
- Esther chapter seams are ordinary: 1:22 ends `[JH<978,>-]` and 2:1 follows at once. Pause tokens across Esther are
  `[JH<N,>-]` with N ∈ {163, 245, 326, 489, 652, 978}; 978 marks verse ends and section, chapter and book seams.

## 2026-12-03, batch 8 (reference msg 50436): Rosh Hashanah
- Golden: `m5-5-rh-day1-shabbat-holidaymelody-rishon.txt`. Shabbat Rosh Hashanah Day 1, Holiday Melody, Rishon only
  (GEN21:1-4), marks 0–213. HiHoliday default style "Ashkenazic - Binder Hi Holiday (Mod)", the first HiHoliday
  TROPEDEF, as we guessed.
- **First-open notice, verbatim** (an info dialog with OK): `You have not yet set a melody style for HiHoliday. The
  "Ashkenazic - Binder Hi Holiday (Mod)" style has been set for you. If this is not correct, change the "Melody"
  setting by moving your mouse cursor over the "What you hear" button.` The X is the **raw TYPE name** (HiHoliday).
- The Rosh Hashanah picker lists the options (Shabbat Day 1 Holiday/Standard Melody, Reform, Mincha Ha'azinu, Day 2
  variants) and the haftarot (incl. "Alt: Nehemiah 7:72", "Alt: Isaiah 55:6").
- The HiHoliday staff uses flats (B♭).

## 2026-12-03, batch 9 (reference msg 50451): Eichah and Ruth (build 6.0.422, retail disc)
- Goldens: `m5-6-eichah-ch1-default.txt` (Eichah Ch. 1, only that tab ticked, marks 0–1598) and `m5-6-ruth-default.txt`
  (the whole of Ruth, one section, marks 0–5572).
- Default styles: Eichah "Ashkenazic - Spiro"; Ruth-Koheles-ShirHashirim "Ashkenazic - Spiro". Notices: "…for Eichah.",
  "…for Ruth-Koheles-ShirHashirim." (the raw TYPE name).
- **Ruth: no repeat.** 4:22 is chanted once and the text pane ends at 4:22. So the `~y23` row at rut 4:23 is NOT a
  displayed or chanted repeat (bead tt-kwx). Esther's chant also has no repeat after 10:3; its display is still
  pending.
- Eichah's sedrot has Reading section 2 = LAM5:21-5:21 after the book (the explicit repeat). Its string and
  display are pending.
- **Eichah and Ruth layout:** the Hebrew is one continuous paragraph, with verses flowing inline at a smaller size,
  not one verse per line. The Megillot picker has one "Megillot" entry with Esther, Ruth, Shir HaShirim, Kohelet and
  Eichah on the right.
- The Eichah staff has the "R1" marker on the first word and uses flats and naturals.
- **Build note:** everything captured so far is 6.0.422 (the retail disc). An archive.org Deluxe zip is the newer
  6.0.428 with revised data. Which build is the reference is with jes.
- **Build 6.0.428 data** (reference msg 50452) is in `$TT_HANDOFF/data-428/`: tropedef.xml, tropedef megillot.xml,
  sedrot.xml and training.xml. Decision (maintainer/jes): **6.0.422 stays the reference** (`TT_DATA_DIR`), and .428 is for
  later. Changes in .428: Esther passages are marked to be chanted in the Eichah melody (EST1:7, 2:6, 3:15, 4:1, …);
  sedrot corrections (e.g. HOS11:7-12:14 → 12:12, "Shabbat Chanukah+Rosh Chodesh", an added Maftir cycle option); a
  new training tutorial "Trope Chart (Sephardi tradition)"; in tropedef, "Sephardic - Moroccan - Casablanca" has
  PITCHBEND 4 → 0.

## 2026-12-03, batch 10 (reference msg 50483): repeated final verses, Psalm endings, Simchat Torah full
A repeat is a **second reading section** in sedrot (shown in the picker's Details pane).
- **Esther:** one section, no repeat in chant or display; the text ends at 10:3. **Ruth:** the same, ends at 4:22. So `~yN`
  rows are never shown.
- **Eichah:** R1 LAM1:1-5:22 and R2 LAM5:21-5:21. **There is no extra tab: the repeat belongs to the Ch. 5 tab.**
  - Chant (`m5-6-eichah-from-ch5.txt`, Play from 5:1): 5:1–22, then 5:21 again. The repeat is **not identical**: its
    last words take a closing cadence (e.g. ki-*dem* `EH<326>` → `EH<978>`; extra melisma and new pitches on two
    earlier words). Everything before those words is identical.
  - Display: after 5:22 comes a gap and then a small right-aligned "(Reading continues with an earlier verse:)",
    followed by 5:21 in full with its verse number.
- **Shabbat HaGadol haftarah** (M'tzora 17-Apr-2027, "Haftarah: Shabbat HaGadol"): R1 MAL3:4-3:24, R2 MAL3:23-3:23.
  - Chant (`m408-shabbat-hagadol-haftarah.txt`): 3:4–24 + 3:23. The repeat differs only in its last two phrases
    (a closing cadence on ha-ga-*dol* and v'-ha-no-*ra*).
  - Display: the same label, then 3:23.
- **Shavuot Day 2 haftarah:** R1 HAB2:20-2:20 and R2 HAB3:1-3:19, both as tabs ("Section 1", "Section 2").
  - Chant (`m408-shavuot-haftarah-day2.txt`): 2:20 + 3:1–19, **no repeat**.
  - Display: after 2:20 a small right-aligned note, "(Most congregations following the German and Italian rituals
    start here:)", then 3:1. The staff shows "R1" at 2:20 and "R2" at 3:1.
- **Psalm layout** (Psalm 1): one stich per line, right-aligned with a ragged left edge, not centred. **CORRECTED (reference
  msg 50494): it IS stepped.** Continuation rows are indented about 75 px and some third rows about 150 px (gaps in the
  data), with wide gaps inside rows. The
  verse number is at the right.
- **Psalm 150's extra "hallelujah":** it is in the CHANT and the STAFF ("…ha-l'lu-yah | ha-l'lu-yah", a barline,
  then the final double bar), but **not in the text** (הללויה is shown once) and is not a reading section. Each
  hallelujah is followed by `[JH<1304,>-]`. **Psalm 146 has none** (`m461-psalm146-default.txt`).
- `m461-simchat-torah-from-33_1-full.txt`: Simchat Torah from 33:1, all ticked, marks 0–4197. Its tail is identical
  to the from-33:27 capture.

## 2026-12-03, batch 11 (reference msg 50494): glyph details
- **Doubled pashta** (Gen 1:2 תֹהוּ, Deut 33:2): the **black** copy sits on the stressed letter and the **grey** copy
  on the final letter (the positional one). Checked in 2 cases only.
- Status-bar text at Esther 10:1 (cut off at the pane edge): "Trope: TELISHA KETANA always appears to left of a word. The TELISHA KETANA
  on the right indicates the syllable where the trope is sun…" (positional mark + stress mark, explained by the app).
- **A text row that doesn't fit entirely in the pane is drawn without niqqud and te'amim.** This holds in every shot
  checked, and the same verse is pointed when fully in view. Possibly a redraw shortcut (docs/UNICODE-DISPLAY.md G7, J3).

## 2026-12-03, batch 12 (reference msg 50515): What you hear options in the string; the original's audio
All runs: B'reisheet, Common Melody, all ticked, Play from 1:1, default speed/volume, baseline prefs before each run
(`tests/fixtures/golden/m428-*.txt`; each run's panel was checked in shots/m428/set-*.png).
- **Accent** (6 values): the header is unchanged and the BODY changes (phonemes; different token counts).
  Files: m428-accent-1..6 = Ashkenazi Traditional, Ashkenazi Modern, Sephardi, Sephardi Traditional, U.S. Sephardi, Galician.
- **Voice** (6 values): a voice block is added to the header (e.g. Child: `[:name dennis] [:dv hs 100 sx 1 ap 208 …]`;
  Bass: `[:name paul] [:dv hs 115]`), and the pitches change (Child about ×1.41, Bass about ×0.50, with small
  per-note variation). Files: m428-voice-1..6 = Child, Soprano, Alto, Tenor, Baritone, Bass.
- **Pitch:** only the pitch numbers change. +12 gives about ×2.00, +2 about ×1.12–1.126, −3 about ×0.84, so a
  "tone" is a semitone. Files: m428-pitch-plus12, -plus2, -minus3.
- **"Shorten trope pauses" ticked:** the string differs (m428-shorten-on).
- **"Put rising last note…" unticked:** byte-identical to the default for B'reisheet 1:1 onwards (it doesn't trigger
  there, or doesn't reach the string).
- **"Play instrument accompaniment" ticked:** byte-identical to the default.
- **"Sing or Speak words" off:** speak() IS still called with the full string. The only change is that the header's
  ` [:volume att 70] ` becomes `[:Vol att 0]` (capital V, no surrounding spaces). The audio is pure digital silence.
- A blank Accent, Voice or Pitch gives the default string (no voice block, base pitches).
- Decoded and gated byte for byte for every option: docs/M5-ACCENTS.md, tests/corpus/speak-hear.test.ts.
- **The original's audio** (`$TT_HANDOFF/audio/m499-*`; voice track, default settings, 11,025 Hz, about 247 s
  from Gen 1:1): **no per-note tap or transient**. The only broadband streaks are consonants, and note changes inside
  vowels are clean glides. The instrument track is unknown: the box has no MIDI device, and a trace is pending.

## 2026-12-04, batch m506 (reference): the ends of the books of Psalms, no coda
Speak strings `tests/fixtures/golden/m506-{ps41,ps72,ps106,ps148,book4}.txt` (shots in tt-handoff/shots/m506/),
"Sephardic - Syrian", all tabs ticked, Play from the first verse:
- Psalm 41 marks 0–429, Psalm 72 0–576, Psalm 106 0–1285, Psalm 148 0–375; "Tehillim by Book: Book 4" (PSA90:1–106:48,
  all 17 chapter tabs, Play from 90:1) 0–8729.
- **None has a coda.** Each string ends on the verse's last word, then `[:index mark N][JH<1304,>-]  [JH]`, as any
  reading does, whether the psalm ends a book of Psalms (41, 72, 106) or ends in halleluyah (106, 148). The repeated
  closing halleluyah is Psalm 150 only (batch 10). Gated in speak-m5-gates.test.ts (docs/M5-GATES.md P8).

## 2026-12-03, batch 13 (reference msg 50522): "What you see", trope colours, phrase box (M6)
Files: `shots/m6/` (the reference's list is quoted in the M6 brief; what follows adds what we read off the PNGs ourselves:
colours are exact pixel values, sampled with PIL).

### The "What you see" panel (`m6-whatyousee-panel.png`, `m6-customize-colors.png`, `m6-showdetails-dropdown.png`)
- A panel like "What you hear", dropping from its toolbar button. Defaults: Hebrew font ● "Vowels and Tropes" /
  ○ "STaM:Left<|>Tropes:Right" / ○ "Torah (STaM -- no vowels)"; ☐ "Show English translation"; ☐ "Show Hebrew on left,
  English on right"; ☐ "Stack major trope groups onto separate lines"; ☑ "Show Music score"; ☐ "Highlight trope groups
  colors on Trope text"; ☐ "… on STaM text"; ☐ "Color tropes to show pausal power"; ☑ "Underline words with special
  melodies"; ☐ "Put vowels under stems of Dalet and Resh"; ☑ "Preserve Torah text line formatting" (with its note);
  "Display Hebrew font size" 30, "Display translation font size" 15, "Number of spaces to add between words in music" 1,
  [Redraw Screen]; ☐ "Use Hebrew under music instead of English transliteration"; ☐ "Show tropes on English
  transliteration"; ☐ "Don't auto-popup this or audio windows"; [Help ▾]; "Customize highlight colors" [Show details ▾]
  (the button reads "Hide details" when open).
- The colour table, in display order: Sof Pasuk Aqua, Etnachta Fuchsia, Zakef Katon Yellow, Revia, Tevir / Segol,
  Geresh, Gershayim, Telisha Gedola, Zakef Gadol / Pazer, Shalshelet, Karne Fara (all White), End of Aliyah Blue, End of
  Book Gray. Buttons "Use Version 5 color defaults", "Use five default colors", "Use ten default colors" (what they set
  was not captured). The drop-down lists of colour names were not opened.
- **The names are not HTML colours.** Swatches and word backgrounds are Aqua 112,255,255; Fuchsia 255,144,255; Yellow
  255,255,112; Blue 112,112,255; Gray 192,192,192; White 255,255,255.

### Trope-group colours (`m6-gen-a-*`, `m6-esther-a-*`, `m6-ps150-a-*`)
- The whole word box (the word's cell, full line height) is filled; the letters stay black.
- **Extent:** a word takes the colour of the next word at or after it that carries a tropes of the table. TIPCHA,
  PASHTA, ZARKA, YETIV, legarmeh and the conjunctives close no group. Gen 1:2: והארץ is White (its own REVIA group),
  היתה תהו ובהו Yellow, וחשך על־פני תהום Fuchsia, ורוח אלהים Yellow, מרחפת על־פני המים Aqua. Gen 1:4 וירא אלהים is White
  (TEVIR); Gen 1:5 ויקרא אלהים ׀ לאור יום is Yellow (the mahpach + paseq does not close); Gen 1:7 ויעש אלהים את־הרקיע is
  White (SEGOL), ויבדל White (REVIA). Esther 1:2 כשבת ׀ המלך אחשורוש is one White group (munach legarmeh does not
  close); 1:5 has White groups at REVIA, PAZER, AZLA (61 after kadma), TEVIR and ZAKEF GADOL (בחצר alone).
- **Psalm 150** (emet accents): DECHI (150:3, 4, 6), REVIA with mugrash (הללוהו, 150:1–5) and the azla legarmeh of
  150:1 הללו יה ׀ close White groups. The chapter's last group, הללו־יה (150:6), is **Blue: End of Aliyah**.
- Per-word list for every visible word: `tests/fixtures/m6/observed.ts` (Gen 1:1 – the 12th word of 1:7; 1:8 is not in
  any shot; Esther 1:1–1:5; Psalm 150).

### Pausal power (`m6-*-b-pausal-*`): only the marks are coloured
- Red 238,11,22: sof pasuq ׃ and the silluq, ETNACHTA, ZAKEF KATON, ZAKEF GADOL, SEGOL, REVIA (prose).
  Orange 255,153,50: TIPCHA, PASHTA (the stress copy too), TEVIR, ZARKA, YETIV, PAZER, AZLA/GERESH, a munach legarmeh's
  munach **and its paseq** (Esth 1:2, 1:5); in Psalms REVIA (with mugrash), DECHI, the azla of an azla legarmeh.
  Green 51,153,102: MUNACH, MERCHA, DARGA, KADMA, MAPACH, TELISHA KETANA. Black: meteg, the paseq after a mahpach
  (Gen 1:5) or an azla legarmeh (Ps 150:1). Not seen: SHALSHELET, GERSHAYIM, TELISHA GEDOLA, KARNEI FARAH, OLEH.
- **Positional copies are grey 133,133,133 in every mode** (with colours off too): the final pashta of a doubled pashta
  (Gen 1:2 תהו, Esth 1:4 עשר), the mugrash of Psalms, and **a second segol**: Gen 1:7 את־הרקיע shows a grey segol over
  the last letter and a black (pausal: red) one over the stressed ק. Our data's stress copy of segol (31) is invisible in
  the WLC rulings, so we draw only the final one. **Since tt-woc (owner request): both, as the original** (31/24/44 drawn,
  the positional copy grey); "Show doubled accents once" in What you see keeps the WLC rendering.
- With "Highlight trope groups" on as well (`m6-gen-c-both-*`), both apply: coloured boxes and coloured marks.

### Selection: the phrase box (`sel-gen1_1-1_3/w00–w33`, `s00–s34`; `m6-english-*`; `m6-click-*`)
- Selected word 200,200,200; the rest of its phrase 229,229,229; the English span 200,200,200. **The light-grey phrase
  appears only with "Show English translation" on**: every shot with English off has only the selected word boxed
  (`m6-gen-0-default`, `m6-gen-b-pausal`), every shot with it on has the phrase.
- The 34 frames step Gen 1:1–1:4 word by word; their status bars name each word, so frame k is word k (s34 is 1:5
  KADMA). Phrases: 1:1 [בראשית ברא אלהים] [את … הארץ]; 1:2 [והארץ היתה תהו ובהו] [וחשך על־פני תהום] [ורוח אלהים]
  [מרחפת על־פני המים]; 1:3 [ויאמר … אור] [ויהי־אור]; 1:4 [וירא אלהים את־האור כי־טוב] [ויבדל אלהים] [בין … החשך]. The
  English spans are exactly the `^` chunks of `xlat`, one per phrase, the verse number inside the first.
- The `^` chunks are the translator's, not one trope level: over the Torah, the count of chunks equals the count of
  SOF/ETNACHTA/ZAKEF/SEGOL/SHALSHELET phrases in only 3,484 of 5,846 verses. Esther 1:1 has 4 chunks split also at a
  REVIA; Esther 1:5's 5 chunks split at REVIA, PAZER, AZLA and ETNACHTA but not at its ZAKEF GADOL.
- The status bar names the verse's last word "SILLUQ" (s06, s18, s23, s33), not the Common Names "SOF PASUK".
- **With colours on**, a click re-shades only the selected word: its group colour × 3/4 (Fuchsia → 191,108,191, Aqua →
  84,191,191, White → 191,191,191 in `m6-ps150-a-*-a`); the other words keep their colours, and a White word of the
  phrase turns 229,229,229 (Ps 150:1 יה ׀).

### The English pane (`m6-english-select-tohu.png`, `m6-esther-*-b.png`, `m6-ps150-*`)
- English on the left, Hebrew on the right; the Hebrew is set smaller to fit. Each English row starts level with a
  Hebrew line and holds the chunks of the phrases that **begin** on that line; a line on which no phrase begins has no
  English (Gen 1:5 ויהי־בקר יום אחד; Esther's wrapped בשושן, בחבלי־בוץ). A row too long for the line pushes the next
  row down. Labels: `(1)1:` at the chapter start, then `2:`, … (`(150)1:` in Psalms).
- A Hebrew line ending at a paragraph marker (Gen 1:5 `P`) ends there: 1:6 starts a new line, and the short line is
  right-aligned, not justified.

### Special melodies (`m6-gen-0-default-*`)
- A thin black underline runs under ויהי־ערב ויהי־בקר יום אחד (Gen 1:5 words 8–11), across the spaces between them:
  exactly the Common Melody's `MELODY LOC="GEN1:5" TYPE="TIP" STARTWORD="8" ENDWORD="11"` ("On Simchat Torah: Chanted
  with 'Festive' melody"), shown on Shabbat B'reisheet too.

### Ketiv/qere (`shots/m16/m16-c-simchat-torah-open.png`, Deut 33:2)
- The qere אש דת is green 0,118,0; the ketiv אשדת is red 238,11,22, about 0.6 of the text size, on the baseline, to the
  right of the qere (before it), pointed.

### Addendum (reference msg 50527, `shots/m523/`): the three palette buttons
- "Use Version 5 color defaults" ("Sets Version 5 default trope colors"): exactly the launch defaults.
- "Use five default colors" ("Sets Version 6 default highlight colors for four kinds of trope groups. Other groups
  remain white."): Sof Pasuk Red, Etnachta Blue, Zakef Katon Yellow, Revia Orange, End of Aliyah and End of Book Salmon.
- "Use ten default colors" ("Sets Version 6 default trope…", cut off): as five, plus Tevir Green, Segol Aqua, Geresh
  and Gershayim Fuchsia, Telisha Gedola and Pazer Pink, Zakef Gadol Orange; Shalshelet and Karne Fara White.
- Swatch RGB (our sampling): Red 255,128,128; the Version 6 "Blue" 127,179,255 (not the Version 5 Blue 112,112,255);
  Orange 255,191,128; Green 112,255,112; Pink 232,196,229; Salmon 255,202,191. The palette persists in prefs.
- Gen 1:1–1:7 with the ten palette (`m523-gen-highlight-ten-palette-a/b`) has the same group extents as the default
  palette, more of them coloured; the selected בראשית is 95,134,191 (the blue × 3/4).

## 2026-12-04, batch M7 (reference msgs 50598, 50599; `shots/m7/`): the Select reading picker
Captured on 4-Dec-2026 (24 Kislev 5787). Gated by `tests/unit/m7-picker.test.ts` (range, lists, R8) and
`tests/corpus/m7-picker.test.ts` (the R5/R6 golden rows, `tests/fixtures/m7-rows-{diaspora,israel}.json`, 154 rows each,
transcribed from `r5-*-rows/pgNN-rMM.png`: label, date column, preselected option). E2E: `scripts/m7-picker-e2e.ts`.

### Range and ±year (`r8-*-range.png`, `picker-breisheet-shabbat.png`)
- The range always spans 770 days. Default 14-Nov-2025 .. 24-Dec-2027 (on 3-Dec: 13-Nov-2025 .. 23-Dec-2027). After
  −1: 23-Nov-2024 .. 2-Jan-2027. Then +4 (offset +3): 12-Nov-2028 .. 22-Dec-2030. Then +6 (offset +9):
  6-Dec-2034 .. 14-Jan-2037. Labels read "14-Nov.-2025". Today resets the range.
- **Fitted rule (UNVERIFIED):** centre = RH(y+k) + (today − RH(y)), i.e. the same Hebrew-year offset k years on; the
  range is centre ± 385 days. It reproduces 0, +3, +9 and the 3-Dec range exactly. **Known gap:** for −1 it gives
  25-Nov-2024 .. 4-Jan-2027, two days later than the original. No rule tried fits all four points.

### The left list (`r1`, `r2`)
- Rows are dated readings whose every date falls inside the range and whose first date is before its last day
  (R-RANGE-END-FIRST-DAY, tt-well, 2026-12-11 below), sorted by first date. On a tie, a parasha comes
  before a holiday. Dates: one date, "a/b" for two, "a > b" for three or more.
- Maroon book headers ("B'reisheet/Genesis", "Sh'mot/Exodus", "Vayikra/Leviticus", "B'midbar/Numbers",
  "D'varim/Deuteronomy") stay pinned while the list scrolls. A holiday sits under the book of the latest parasha
  Shabbat on or before it.
- Holiday and Rosh Chodesh labels are red; parshiot and V'zot Hab'rachah are black.
- Spellings: Rosh Chodesh Shevat, Iyyar; "Fast of Tevet", "Fast of Tammuz". Fast days falling on Shabbat are listed on
  Sunday (Fast of Tammuz 13-Jul-2025, Tisha B'Av 3-Aug-2025).
- **V'zot Hab'rachah** row: "Mon,Thu+Shab from X", under D'varim. X is the first Monday or Thursday after the Ha'azinu
  Shabbat, before Sukkot and not Yom Kippur. Observed: 6-Oct-2025, 24-Sep-2026, 14-Oct-2027, 10-Oct-2030, 8-Oct-2035.
  There is no row in 2029 or 2036, when no such day exists.
- **Rosh Chodesh rows left out:**
  - A Rosh Chodesh whose every day is Shabbat (Shevat 9-Jan-2027) is not listed.
  - Rosh Chodesh Tevet (inside Chanukah) is listed only when one of its days is a Monday or Thursday. It is listed in
    2026, 2028 and 2035, and absent in 2024, 2025, 2029, 2034 and 2036. **UNVERIFIED:** this rule is fitted to those
    eight years.
- **Selected row on opening:** the open reading's row, when the list has it (B'reisheet in
  `picker-breisheet-shabbat.png`). After any change of range, mode or filter, and on Today, the first row on or after
  the range centre: Vayeishev 5-Dec-2026, Chanukah 2-Dec-2029, Chanukah 26-Dec-2035. In Holidays only, Chanukah
  5-Dec-2026. The selected row is scrolled to the middle of the list.
  **UNVERIFIED:** whether the open-reading rule applies only on the first open, and which occurrence it picks when the
  reading occurs twice in the range. We pick the one nearest the centre; the one capture cannot tell nearest from first.
- A holiday that runs past the end of the range is not listed (Chanukah 21-Dec-2030, where the range ends 22-Dec-2030).

### Filters
- **Holidays only** (`r3`) follows the mode. This is the reference's correction, msg 50599; the earlier "identical" capture was invalid.
  - It has one header, "Holidays", and no parshiot.
  - Israel: Pesach 2-Apr-2026 > 8-Apr and 22-Apr-2027 > 28-Apr; Shavuot one day (22-May-2026, 11-Jun-2027); no
    Simchat Torah row (Sh'mini Atzeret 3-Oct-2026 is followed by Rosh Chodesh Heshvan).
  - Sukkot is one row, 26-Sep > 1-Oct-2026, in both modes.
- **Tehillim** (`r4`): four undated rows: Daily (complete each month), Daily (complete each week), by Chapter, by Book.
  - Monthly: Day 1 … Day 28, "Day 29 (of 29)", "Day 29 (of 30)", Day 30.
  - The first open preselects today's day (Day 24). Clicking the row again gives Day 1.
  - Weekly preselects Sunday, Chapter preselects Chapter 1 and Book preselects Book 1.
- **Megillot only** (`r7`): one row "Megillot". The options, under "Megillah readings (Megillot)", are Megillat Esther,
  Megillat Ruth, Shir HaShirim (Song of Songs), Kohelet (Ecclesiastes) and Eichah (Lamentations). Esther is preselected.
- The mode and the filter are remembered.

### Options and Details (`r5`, `r6`)
- A parasha lists:
  - its Torah option, named by the week's special Maftir ("Shabbat Shekalim", "Shabbat: Chanukah Day 1") or by the
    three-Torah option ("Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6");
  - then "Shabbat afternoon (next parasha)" and "Weekday";
  - then the haftarot for the week's special, or the plain haftarah. Shabbat Shuva lists the four "Between Rosh
    Hashanah and Yom Kippur" haftarot.
  - Only the date's haftarot are listed, not all of the parasha's variants. Mishpatim 14-Feb-2026
    (`r5-diaspora-rows/pg02-r06.png`) lists the six Shekalim haftarot and not the plain Mishpatim one. We match this.
- A holiday lists:
  - the options for its days, in file order, for the mode;
  - the afternoon of the next parasha;
  - its haftarot and, where there is one, its megillah.
  - The first day's option is preselected.
- Details shows the label (prefixed "Reading: " unless it names the reading), the option type, a rule of 21 dashes, then
  one line per aliyah ("Kohen: EXO21:1-21:19" … "Maftir: …"; "Reading section n:" for undated readings). A special
  Maftir replaces the option's own.

### Divergence: the original's calendar error in Sep 2025 (not replicated)
- `r8-2025-diaspora/p05.png` and `r8-2025-israel/p05.png` (both modes) list "Nitzavim+Vayeilech 13-Sep-2025", then
  Nitzavim 20-Sep and Vayeilech 27-Sep. There is no Ki Tavo, and Nitzavim and Vayeilech appear twice.
- Rosh Hashanah 5786 falls on a Tuesday, so the two are read apart. Ki Tavo is 13-Sep, Nitzavim 20-Sep, and Vayeilech
  27-Sep (Shabbat Shuva).
- We list Ki Tavo 13-Sep. `tests/unit/m7-picker.test.ts` pins our sequence and that this is the only row that differs.
- The row lies outside the default range, so the golden gate has no exception to list. Its `DIVERGENCES` list is
  empty. No other calendar error was seen in r1–r8.

### Not built
- The cycle dropdown (triennial) and "Use annual maftir" are shown but disabled. No shot shows what they do (reference
  question tt-80b, then tt-0h9). Calendar, Custom readings, Reopen recent and Help are disabled too (tt-h5l).
- **PORT-ONLY, not in the original:** "Browse all readings…", under the dialog's bottom row, shows the whole catalogue
  (category / reading / option, as the old reading picker did). Without it, about 310 options were unreachable at any
  year offset: about 270 triennial options, the 8 Demo readings, and about 30 haftarot that no date selects (e.g.
  Vayakhel: Shabbat HaChodesh). `tests/corpus/m7-picker.test.ts` checks that every non-Maftir option with parts can be
  opened. The link goes away when the original's controls reach everything (tt-6xb).
- Keyboard (ours; the original's keys are not captured): both lists take focus, arrows, Home/End and PageUp/PageDown
  move the selection, and Enter opens the selected option. The dialog is modal, and Escape closes it.

### Opening a line with a special Maftir (bead tt-nhr)
- Open on a Torah line that carries a date-specific Maftir (Mishpatim 14-Feb-2026 "Shabbat Shekalim"; Mikeitz
  20-Dec-2025 "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6"; "Shabbat: Chanukah Day n"; "Shabbat Rosh
  Chodesh") opens that option with the special Maftir in place of its own. The tabs are the aliyot and then "Maftir"
  with the special range (Exo. 30:11-30:16), as Details lists them. The address gets a fourth component, the Maftir
  option's index (`#Mishpatim/0/KOHEN/15`). Three-part addresses open as before. An old address naming a date-specific
  Maftir option alone (`#Mishpatim/15/MAFTIR`, which the pre-M7 picker opened as a one-tab reading) becomes Shabbat with
  that Maftir, on the Maftir tab. Gate: `tests/unit/special-maftir.test.ts`.
- A haftarah line opens its own haftarah option, as before. The original's tab row for a Torah reading has no haftarah
  tab (B'reisheet: Rishon … Maftir), so the special haftarot are not added to the Torah tabs.
- **UNVERIFIED** (reference bead tt-0gv: no screenshot or speak() capture of an opened special Maftir exists): the title
  ("Mishpatim: Shabbat Shekalim", from the picker line), the tab label "Maftir", and the chant of that tab. Play of the
  special Maftir tab has no byte gate against the original yet. `tests/corpus/special-maftir-chant.test.ts` pins that
  each of the 44 special Maftir tabs gives the same speak() string as its Maftir option played alone. The control:
  the Standard Maftir gives a different string.
- An address written with leading zeros (`#Mishpatim/00/KOHEN/015`) opens the same reading, and the address bar is
  rewritten to the canonical form (`#Mishpatim/0/KOHEN/15`). An index too large to be exact is refused as unreadable.
- **Our choice (not observed): ticks.** The tabs ticked for playback (Manage sections) are kept per reading and option.
  The option opened with a special Maftir shares them with the plain option: the tab keys are the same, and only the
  Maftir's range differs. Unticking a tab on "Shabbat Shekalim" unticks it on the plain "Shabbat" too. Pinned in
  `tests/unit/special-maftir.test.ts` (store.ts `ticksKey`).

## 2026-12-04, M6 part 2: the "What you see" options that were stored only (bead tt-1q9)
Evidence: `shots/m6/m6-gen-d1-*` (STaM:Left<|>Tropes:Right), `m6-gen-d2-*` (with Highlight on STaM text), `m6-gen-d3-*`
(Torah STaM), `m6-whatyousee-panel.png`; and the original's **user's guide**, `help/ViewOptions.html` in the content data
(its pictures `View options_files/image060–071`, `image005/006`, `ViewOptions.fld/image003`: Balak, Num 22:2–4, an
older build). Nothing else in `shots/` (all folders grepped for stam/stack/left/font/size/dalet/resh/popup/space/translit)
shows these options. Ours: `scripts/m6-part2-e2e.ts --shots` writes `docs/evidence/m6p2-*.png`, each beside the
original's shot or the guide's picture. Gates: `tests/unit/m6-part2.test.ts`, the E2E (every gate seen red). **Reference answers (bead tt-6nr, msg 50732, `shots/6nr/`, 52 PNGs, SHA256SUMS verified):** `scripts/6nr-shots.ts` writes `docs/evidence/6nr-*.png`, ours beside each shot; the per-item results are in the table.

| Option | The original (evidence) | Ours |
|---|---|---|
| **STaM:Left<\|>Tropes:Right** ("Tikkun") | d1: two columns, STaM left, pointed right; each pair of lines holds the same words (Gen 1:1 on one line both sides); the selected word boxed in both; the special-melody underline in both; the STaM column has **no verse numbers, no maqaf** (על פני, כי טוב: a space), **no sof pasuq, no paseq**; the enlarged ב kept; letters with tagin. Guide: "The English translation is not displayed in this display mode" (image069). | Same (`ui/stam.ts`, ReadingView `.tikkun`): the STaM column is the same Unicode stripped to letters, in Stam Ashkenaz CLM, so it is selectable and copies as letters and spaces; each line pair gets the taller one's height. Both columns take one size, fitted to the column (tt-bt1, below): no line wraps. Without "Preserve Torah text line formatting": **fixed** (6nr 4b, bead tt-9ab) both columns flow across the verses as paired lines holding the same words, justified, the last start-aligned: each word's cell width is measured in both columns (`ReadingView` tikFlowMeasure, when the words, size or fonts change), then `layout.ts pairedWrap` breaks a line where EITHER column would overflow; a resize wraps the same widths again, a click measures nothing (`window.__tikkunFlows`). Browser (`scripts/jdj-9ab-shots.ts`, `docs/evidence/9ab-*.png`): Gen 1:1–2:3 84 = 84 lines, every pair the same words, no line wrapped by the browser, the pairs level; at 1100px 110 = 110, none wrapped; a click on 1.3 (pointed) or 2.1 (STaM) selects it in both; Preserve on unchanged (62 = 62). Left different: our STaM column draws its words at 1.5em (as with Preserve on), so it fills first and our lines hold ~5 words where v6's hold ~8; v6 also has the wider window. The STaM column is aria-hidden here (it repeats the text) and its words are not Tab stops; a click selects. |
| **Highlight trope groups colors on STaM text** | d2: the STaM words take the group colours (the same extents as the pointed text's), the pointed column stays white. Guide: "turns on highlighting colors only on Hebrew text in the STaM font." | Same; gated against the Gen 1:1–1:7 colour fixture. |
| **Torah (STaM -- no vowels)** | d3: STaM alone, one column, the same lines (filling the width; the size from the column width, tt-bt1), no verse numbers. With English on (6nr 5): the English LEFT, a chunk beside each STaM line. Guide image067: **hovering the selected word pops up the word with its vowels and tropes.** | Same; the hint is a CSS `::after` of the pointed word (never copied). English left: **CONFIRMED** (`6nr-5-stam-english.png`). |
| STaM ketiv/qere (6nr 1b, 1c) | Deut 33:2: Torah STaM and the STaM column show the ketiv as one word אשדת; the pointed column the qere אֵשׁ דָּת in green with the small red ketiv label. | **CONFIRMED** (unit test; `docs/evidence/6nr-1b-*`, `6nr-1c-*`). |
| STaM inverted nun (6nr 2a, 2b) | Num 10:35–36: V&T draws ׆ before 10:35 (before the verse number) and after 10:36; Torah STaM draws it before 10:35 (the crop does not reach after 10:36). | **Fixed**: our STaM dropped it; now kept before 10:35 and after 10:36 (after 10:36 in STaM UNVERIFIED, not in the crop), and 10:35's number follows the nun (`ui/layout.ts`). Stam Ashkenaz CLM's U+05C6 is an empty glyph, so the STaM draws a mirrored נ by a pseudo-element (copy keeps ׆); `6nr-2a-*`, `6nr-2b-*`. |
| STaM small letters (6nr 3) | Gen 2:4 בהבראם: the small he, about half height, its top level with the other letters. | **Fixed**: kept small (unit test) and now raised in the STaM (CSS); `6nr-3-stam-gen2-4.png`. Suspended letters: not seen. |
| **Stack major trope groups onto separate lines** | Guide image060/066: "inserts line breaks after important phrases… The English translation is formatted the same way": one phrase per line, its English chunk beside it, lines start-aligned, not justified, a new verse a new line; Preserve formatting does not apply ("Except in 'Stacked' display mode, Torah readings are formatted… with line breaks that match… Torah scrolls"). Num 22:2 [וירא בלק בן־צפור] [את כל־אשר־עשה ישראל לאמרי]; 22:3 [ויגר מואב מפני העם מאד] [כי רב־הוא] [ויקץ מואב] [מפני בני ישראל]. | One line per **phrase** (the M6 phrases: trope-group closers matched to the `^` chunks, as the selection box and English pane use), English row per line, the user's Hebrew size. **Fixed** (6nr 10a/10b/10c, the stacked lines of v6 itself): Num 22:1–4, Gen 1:1–1:8 and Esther 1:1–1:3 now match line for line. v6 broke Num 22:3 after מְאֹד (TIPCHA) and Gen 1:8 at שמים (ETNACHTA), where we took the nearer TEVIR; `versePhrases` now admits TIPCHA and weighs each boundary by rank (`STACK_PENALTY`), keeping every earlier English-row test (Esther 1:5/1:6). The phrases are shared, so the selection phrase and English highlight move with them. Left different: v6's פ/ס at a paragraph end (bead tt-eed), its blank line between verses and larger stacked text. |
| **Show Hebrew on left, English on right** | Guide image062 (stacked) and image071 (lines, colours on): the columns swapped. | Same, in the line, stacked and flow layouts. |
| **Put vowels under stems of Dalet and Resh** | Guide image005/006: ticked, the vowel sits under the right-hand stem of ד/ר (qamats in וָאֲדַבְּרָה); unticked (default), centred under the letter. 6nr 11-zoom: qamats and segol under ר move right (בָּרָא, הָאָרֶץ); patach and shva not seen. | **Stored only** ("(not yet)"): in real Unicode the vowel's place is the font's anchor; CSS cannot move one mark (UNICODE-DISPLAY.md G2), and Ezra SIL has no feature for it. Left different, bead tt-0id; patach/shva UNVERIFIED. |
| **Display Hebrew / translation font size, Redraw Screen** | Panel: "(Use for Haftarah texts. To enlarge Torah or Megillah texts, uncheck 'Preserve Torah text line formatting') [Default size: 30] (Click Redraw screen to see change)"; translation "[Default size: 15]". Guide: with Preserve on, the size comes from the window width. | Applied as typed (Redraw re-applies and redraws). Our px = the user's number in the flow and stacked layouts, ×25/30 in the paragraph layout; under Preserve the size is fitted to the column (tt-bt1, below) and the user's number scales the fit (30 = the fit): our deliberate difference, the original ignores it there. The original's number is a GDI point size. |
| **Number of spaces to add between words in music** | 6nr 8: the first system of Gen 1:1 holds about 11 words at 0, 10 at 1, 6.5 at 5; the extra room is between words (an extender sits midway in it). | **Fixed**: each space ±12px of word gap (was 4; 1 = our 10px), about 12% of a default word slot as in v6 (`6nr-8-spaces-0.png`, `-5.png`). **Re-measured (tt-3k0):** ±16px a space on a 22px default gap, see 2026-12-05 staff layout. |
| **Use Hebrew under music instead of English transliteration** | Guide ViewOptions.fld/image003: each syllable in Hebrew (pointed, no te'amim), syllables left to right: "v'-ra-chatz ba-ma-yim". It shows `->` under continuation notes. | The transliteration's syllables (same boundaries) as pointed Hebrew in Ezra SIL; a silent letter between two syllables (Issachar's second ש) rides on the syllable before it. 6nr 7: **fixed** continuation notes show `-->` (with room for it) and the verse's last syllable keeps ׃ (רֶץ׃). Left different (minor): v6 keeps the transliteration's note spacing (same systems as the English lyrics) and shows no bold; we lay out to the Hebrew widths and keep bold stress (`6nr-7-hebrew-under-music.png`). |
| **Show tropes on English transliteration** | 6nr 6: each word's accent glyphs, small, at the syllable carrying them (below-accents under it, above-accents over it), a colon after the verse's last syllable. Meteg drawn too (under 'vay' of vay-hi-or); tohu shows a mark over each syllable. | **Fixed** (bead tt-jdj; `core/staff/translitTropes.ts`, `docs/evidence/jdj-*.png`): each syllable's marks are the accents (U+0591–05AE) and meteg our reading view draws on the syllable's letters (the transliteration's syllables), in Ezra SIL on a no-break space, centred on the syllable: the Unicode below-accents and meteg/silluq under it, the rest over it; a ':' after the verse's last syllable when the verse ends in sof pasuq. Browser: Gen 1:1 tipcha/munach/etnachta/mercha/tipcha/mercha/meteg under shit/ra/him/eit/ma/eit/a, as v6; colons retz: yim: or: shech: chad:; off: no marks, no colon; a click on a lyric still selects and boxes the word on the staff and in the text. Left different: the first pashta of tohu is our renderer's U+05A8 (same shape); our above-marks sit a little higher over the lyric than v6's; our colon is a plain ':' in the lyric face (v6's looks like a sof pasuq); with Hebrew under music the option does nothing (not observed). |
| **Don't auto-popup this or audio windows** | Guide: the panel "pops up" on hover, hides on leaving. 6nr 9a–9d, ticked: hover opens neither panel; a click on What you see opens it; moving the pointer away closes it. | **Fixed** (leaving did not close): hover opens nothing, a click toggles, leaving closes (`ui/dropPanel.ts`; unit test and E2E gate H, both seen red). |

## 2026-12-04, batch M11 (reference msg 50622; `shots/m553c/`): Custom readings
Evidence: `shots/m553c/c01…c35`, the original's save file `data/custom/custom-sedrot-final.xml` (and
`custom-sedrot-after-first-save.xml`), the speak strings `speak/m553/m553c-custom-torahfull-play.txt` and
`m553c-custom-maftir-play.txt`. Ours: `docs/CUSTOM-READINGS.md`; `scripts/m11-custom-e2e.ts --shots` writes
`docs/evidence/m11-*.png` beside c01, c03-torah, c20.

| What | The original | Ours |
|---|---|---|
| The form | c01: name combo (placeholder "- Select reading or enter new name -"), Save, Delete; type radios; "Export custom reading..." and its note; slots with Edit/Clear (Torah: Rishon … Shvii, a gap, Maftir; Haftarah: Reading 1–6, c03-haftarah; Megillah 1–2); Open (disabled until a slot is set), Cancel, Help. | Same. The note under Export is our wording; "Import custom reading..." is ours. |
| Edit panel | c04–c07, c10: "Edit Rishon reading"; book, chapter : verse, To chapter : verse, two digits; Set, Cancel; the rest greyed. To chapter starts at the starting chapter, To verse at the starting verse in the same chapter. | Same. |
| Book lists | Torah 5 books; HH Torah Genesis, Numbers, Leviticus, Deuteronomy (c27-hh); Haftarah 19 books alphabetical (c22); Megillah 5 (c27-meg). | Same. |
| HH chapters | High Holidays Torah ▸ Edit: Genesis 01 02 03 04 18 21 22 50 (c41), Numbers 29, Leviticus 16 19, Deuteronomy 29 30 (c50-*, c51-*; reference msgs 50632, 50639). Verse lists are whole chapters (Gen 18: 01–33). Picking a book sets both chapters to its first listed one, verses 01; moving the Starting chapter down leaves To chapter as it was. | The same lists, as an explicit table (sedrot.xml's High Holiday readings reach Genesis 01 02 21 22 50 only). |
| Haftarah chapters | Isaiah: 01 06 07 09 … 66 (c25), exactly the chapters with text. **Hosea: 01 02 11 12 13 14 (c24)**. | From readings.jsonl: Isaiah the same; **Hosea 02 11 12 13 14**: our data has no Hosea 1 text, so 01 could not open. UNVERIFIED (R-CUSTOM-HOS1): where the original's 01 comes from. |
| Edit reopened | The panel shows what it last showed, not the slot's range. | **J3, an artefact: not replicated.** Edit loads the slot's range. |
| Slot text | `GEN1:1-1:5`, `NUM6:22-7:2` (c09, c19, c35). | Same. |
| Overlap | Rishon 1:1-1:5 and Sheini 1:5-1:7 are accepted (c11). | Same; 1:5 is chanted twice (gated). |
| Save | "Custom reading NAME was saved." OK (c12b). | Same. |
| Delete | "Do you want to delete the custom reading NAME?" Yes/No (c17), then "Custom reading NAME was deleted." (c18). | Same. |
| Placeholder as a name | With only the placeholder showing, Save saves a reading named after the placeholder text, and a name typed into it is spliced into the placeholder ("- Select reading or enter new nDoor test 1ame -": c12b, c15, c16, the first save file); Delete then says "Custom reading  was deleted." | **Artefacts: not replicated.** The placeholder is not text; Save and Delete are disabled while the name is empty. |
| Name list | All saved readings, every type mixed (c15, c28), in plain byte order ("Reference HH" before "Reference Haftarah", reference msg 50632); choosing one loads its slots and switches the type radio. | Same. |
| Save file | `<READINGS><READING NAME TYPE WRAPPED KOHEN …/>`, empty slots left out, readings in first-saved order (Reference Torah 1, Reference Torah full, Reference Haftarah). TYPE/WRAPPED: Torah `Torah`/TRUE, Haftarah `Haftarah`/FALSE, Megillah `Reading`/FALSE, High Holidays `HiHoliday`/TRUE (the regenerated file, reference msg 50632). | Stored in localStorage as that text; each of the reference's files round-trips byte for byte. |
| Open | c20: title "Reference Torah full", tabs "Rishon / Gen. 1:1-1:5" … "Maftir / Gen. 50:24-50:26", all ticked; c21 the Maftir tab. | Same. |
| Play on Rishon | **The reference's first description said Play from Rishon stops after Shvii, without Maftir. The capture says otherwise**: its marks 1199–1405 are Maftir (Gen 50:24 "Vayomer Yosef …"). 54,602 B, marks 0–1405 = Rishon … Shvii + Maftir. The reference then confirmed it on screen: playback runs into Maftir (c48-progress-a/b/c, reference msg 50632). | Follows the bytes (maintainer msg, M11): the call includes Maftir. Gated byte for byte. |
| Play on Maftir | 8,335 B, marks 1199–1405: the full call's header, then the full call from Maftir's first mark (not renumbered). | Same, gated. |
| Play on Shishi | c47, `m553c-custom-shishi-tab-play.txt`: 26,218 B, marks 739–1405, the full call's header and its tail from Shishi's first mark (reference msg 50632). | Same, gated. |
| Export | c34/c35: "Export custom reading info", "On recipient's computer:" Use my melody setting / Hide music / Use Hebrew text in music; From, To (e-mail), Cancel, Export. The Edit buttons grey, Clear stays live. | The same panel with **Download** (a `.ttreading` file, our format) in place of From/To/Export; the whole form greys. Import by file picker or drop (OURS). |
| Engine rule S1: sof pasuq `.` | m553c-custom-torahfull-play.txt: 1:5 sung twice (Rishon ends at 1:5, Sheini starts at 1:5): its first singing ends with `.` (mark 179). The Decalogue verses Ex 20:2, 20:3, 20:4 (no `00`, each ending on REVIA; 20:4 also ends a tab) end with ` ]` (marks 550, 577, 657). The tutor phrases (no `00`, ending on ETNACHTA or a blessing code) keep `.` (m591-*). **Confirmed and corrected by m663-4 (reference msg 50669)**: no `00` means no `.` whatever the last trope (Deut 5:9 ends on 92, mark 4497; 5:13 and 5:14 on 01, marks 4654, 4792), and no silluq either: Deut 5:9's L:/&O75N:)/F92Y sings ETNACHTA alone, its upbeats on L: SO N: at 138 Hz (marks 4494–4496; the 75 there is not a silluq and SO is unstressed). A `00` inside a row (the lower accentuation's `00]L`, Deut 5:17 T.,IR:CF75X00]L, T.I,N:)F75P00]L, T.,IG:NO75B00]L) is a verse end: silluq, `.` and its rest (from mark 4997). | **S5** (`src/core/speak/generate.ts`, `src/core/melody/units.ts endsVerse`): `.` on the last note of a word that has `00`; a silluq on such a word; a row with no `00` has neither. The tutor's chant path sets `phraseEnds` (`src/ui/tutor/exerciseChant.ts`): each phrase ends as a verse (silluq and `.` on its last word). The REVIA-only exception is gone. Gated: `tests/corpus/speak-m663.test.ts`, red with S5 reverted. |
| Engine rule L1: BEFORE=MUNACH | m553c Ex 20:4 WA/):A$E71R before B.A/M.A74YIM05 (MUNACH_LEGARMEH): MERCHA sings its BEFORE="MUNACH" context `^g g g` (marks 636–638). **Confirmed in a Haftarah style by m663-2** (1SA20:21, mark 160, reference msg 50669). | Every style: MERCHA, BEFORE=MUNACH, next MUNACH_LEGARMEH (`src/core/melody/context.ts`). Still that one trope pair. |
| Readings the two rules move (were UNVERIFIED) | Reference request from the coordinator after review (Vayeitzei mark 6712; 1SA20:18-42 haftarah mark 160; Rosh Chodesh Torah mark 145; Va'etchanan Deut 5 mark 4299). **Answered by the four m663 captures (reference msg 50669)**: Vayeitzei Shabbat (m663-1, marks 0–8320), the haftarah 1SA20:18-42 (m663-2, 0–1547), Rosh Chodesh (m663-3, 0–880, which already matched: the `.` at the tab boundary, mark 145, confirmed), Va'etchanan from R'vi'i (m663-4, 3939–8472). | **Confirmed**: (a) L1 at Vayeitzei 6712; (b) no `.` on the Decalogue's 00-less verses; (c) `.` at a tab boundary inside a verse (Rosh Chodesh 145). **Corrected**: L1 holds in Haftarah too (mark 160); S1 widened to S5 (above). All four gated byte for byte (`tests/corpus/speak-m663.test.ts`). |
| Play from a later tab (R-PLAY-LATER-TAB, was UNVERIFIED for ordinary readings) | m663-4: Va'etchanan, every tab ticked (m663-vaetchanan-tabs.png), Play on the R'vi'i tab: marks 3939–8472, the full call's header, then the call over all the ticked tabs from Rishon, from R'vi'i's first mark, not renumbered (reference msg 50669). | **Confirmed**: an ordinary reading plays as a custom one does (`src/ui/readerPlay.ts readerChant`: every ticked tab from the first, sliced at the shown tab). |
| Engine rules first shown by m663 | m663-2 1SA20:24 *(AL-HA/L.E73XEM (a ketiv with an accent of its own): a rest `[JH<326,>-]` where it stands (mark 341). 1SA20:38 )ET-*HA/X"CIY **HA74/XIC.I80YM: MUNACH's upbeat on the lent )ET sings e. 489 (mark 1251). m663-1 Gen 28:22 ):A(A&.:R/E71N.W.: no AL for the ayin after the hataf, `[AH<326,207> ]` (mark 790). | **K3** (`src/core/melody/events.ts`): the ketiv's accent keeps its rest (UNVERIFIED for a conjunctive). **K2** (`src/core/melody/allocate.ts`): when the qere has no pre-tonic syllable of its own, the upbeats on the lent prefix compress as k = 0 (Deut 33:9's k = 3 kept; UNVERIFIED beyond the two). **G3** (`src/core/speak/generate.ts intervocalic`): no AL after a hataf (a hataf after a full vowel keeps it: Gen 28:15 mark 376). |
| Name characters | (none captured) | OURS: XML 1.0 characters only (no lone surrogate, no U+FFFE/U+FFFF), so the save file always parses back. |
| Stored text that does not load | (ours) | Copied to `tt.customReadings.backup` (then `.backup.1` …) before any save, with a message; if the copy fails, nothing is saved that session. |
| Verse caps | (ours) | 300 verses in a slot, 750 in a reading (longest in the data: aliyah 72, haftarah 52, whole Kohelet 222, Torah reading 247). GEN1:1-50:26 is refused in the form and in an import. |
| Import over a saved name | (ours) | Asks "Do you want to replace it?" first (the form's message, or a confirm for a drop). |

## 2026-12-04, batch m591 (reference msg 50602): the Tutor, M8 part 2
Speak strings: `tt-handoff/speak/m591-*.txt` (copies in `tests/fixtures/golden/`, sha256 pinned); shots:
`shots/tutor/m591/`. Torah set, Common Melody unless noted, default speed and volume, 207 config. Gates:
`tests/corpus/speak-tutor.test.ts` (each also shown able to go red); panel rules: `tests/unit/tutor.test.ts`.

### 1. Byte gates of the tutor chant (all seven byte-identical, through the tutor's real chant path)
| Golden | Lesson, exercise | Marks |
|---|---|---|
| `m591-torah-2B-example-line1` | "The melody of Etnachta trope phrases" (2B), line 1: "meircha tipcha munach etnachta" | 0–12 |
| `m591-torah-2C-test-line1` | the 2C TWOLINE test, first pair, after Play: byte-identical to 2B | 0–12 |
| `m591-torah-2B-idelsohn` | 2B under "Sephardic - Moroccan - (Idelsohn)": "ma'arich tarcha shofar holeich atnach" | 0–14 |
| `m591-torah-16B-endofbook` | "The melody of End of Book phrases" (16B), line 1: three `]B` phrases | 0–57 |
| `m591-torah-3B-sofpasuk` | "The melody of Sof-Pasuk trope phrases" (3B), line 1 | 0–14 |
| `m591-torah-endofaliyah` | "The melody of End of Aliyah phrases" (13B), line 1: four `]S` phrases | 0–39 |
| `m591-torah-blessing-before` | "Blessing before Torah reading" (T18A, TorahBlessing "Ashkenazic - Binder"), the whole file | 0–95 |

The first six were byte-identical as soon as they were gated. The blessing was red (3 marks against 96: our engine
did not read the V-codes, tt-6jb), then red at marks 72–73 only, then green after two rules read off the golden:
- **B-S1** (`core/syllables/stress.ts`, `core/melody/units.ts`): a melody code (`V01`, `V:04`, `Vl15`, `V105`: `V`, then
  `:` or `l` or nothing, then digits, a TROPE name of the blessing styles) sits on the letter before it. Its notes go on
  that letter's syllable. The stress mark `'` goes there too when the code is inside the word
  (`):ELOH"YV13NW.` H 'EY), and when it is on the word's last letter it goes on the 35/95 letter if there is one
  (`ME95LEK:V14` M 'EH, `W:NF35TANV21` N 'AH, whose f still sounds on TAN), else on the last vowel.
- **B-REST** (`core/melody/tropeNames.ts melodyCodeRest`): a `V:` code takes a q. rest (978), a `Vl` code an e rest
  (326), a plain one none. A blessing word has no silluq: its 35/95 is the stress companion.
- The `{captions}` are not spoken, and the period `.` falls only where a phrase ends `P?`: T18A's fourth line ends `?`,
  so it runs on into the fifth (תּוֹרָתוֹ: `[T 'O <978,174> ]`, no period, then `[JH<978,>-]`).

### 2. Trope names follow the melody tradition (R-TUTOR-HEBNAME, settled)
Under Idelsohn the 2B line reads מַאֲרִיךְ טַרְחָא שׁוֹפָר־הוֹלֵךְ אַתְנָח, the staff changes, and so does the chant (gate above).
The page text follows too: "The ATNAKH Trope phrase symbols exercise" (`m591-torah-2B-idelsohn-after.png`). Ours
spells `%HEB_VALUE_X%` and `%X%` in the style's ENCODING (SEPHARDIC), from tropenames3.xml.

### 3. `]B` and `]S` (R-TUTOR-CLOSE, settled)
End of Book: sof pasuk with the long melisma, "pa" x3 at 277 Hz, "suk" 277/311/277/207. Plain sof pasuk (3B): "suk" 233
→ 185. End of Aliyah: "suk" 207 → 155. Ours: END_OF_BOOK, resp. END_OF_ALIYAH, on that phrase; gated.

### 4. A data line with several phrases is ONE exercise (R-TUTOR-PHRASES, settled)
16B's first line (three phrases) is drawn as three Hebrew lines (`m591-torah-16B-endofbook-before.png`), and one Play
speaks all three in one string: each phrase ends `.]` then `[JH<978,>-]`, marks numbered on. Ours: a panel line per
phrase and per `?` (`displayLines`), one call with a verse per phrase.
- **WRAPPED (R-TUTOR-WRAPPED):** the blessing (T18A, 5 lines) is shown whole and one Play chants all of it; 6B/6C show
  every line and chant them as one staff. In training.xml every multi-line R1 file of a `WRAPPED="TRUE"` lesson is one of
  these kinds (6B, 6C, the blessings, 20k, E20k), and none of a `"FALSE"` or `"MULTI"` lesson is. Ours: `WRAPPED="TRUE"`
  → the whole file is one exercise. UNVERIFIED for the files not shot (20k, E20k, H18*, Es18*).
- **The six @-files** (20, M20, Es20, H20, t19, Th20): each is one data line, so one exercise, a panel line per phrase
  (every phrase there starts `@` and ends `P?`); tested. UNVERIFIED (R-TUTOR-CAPTION): where the original puts a caption
  written after its word (Th20 `{Silluq by itself, e.g. after a disjunctive}`, 20 `{On one word: }`); ours: on a line of
  its own above the line holding its word.

### 5. The grey box after an exercise ends (R-TUTOR-CURSOR-END, UNVERIFIED)
It stayed on the LAST word (אֶתְנַחְתָּא) and on the staff's final rest, unchanged 60 s later (`t1-after-play*.png`), though
the lesson text says it returns to the first word. The reference's audio device is null, so the end-of-chant event may never
have fired there. Ours does the same: the box stays on the last word sung (and its note on the staff) until another
exercise or page.

### 6. Tips, 6B and 6C: LESSON pages with exercise lines (R-TUTOR-LESSON-R1, settled)
They show the right-hand Hebrew panel and staff, with "Exercise Controls: Play, Stop" and NO "Next exercise"
(`torah-tips.png`, `singing-p1.png`, `singing-p2.png`). "Syllables" (`singing-p0.png`, no R1) is full width with no
panel. On Tips (the first page) Prev is greyed. Ours: the same (`hasNextExercise`: FLASHCARD only).

### 7. Esther in Melody Help (R-MELHELP-SPACE, settled)
The first entry reads "ASHKENAZIC - BINDER: NO DETOURS : Version of…", a visible space before the colon (the name's
trailing space); "ASHKENAZIC - JACOBSON:" has none (`esther-melodyhelp.png`). The Melody field shows the trimmed
name "Ashkenazic - Binder: No detours" (`esther-melody-field.png`). Ours: both, tested.

### 8. Blessing lessons (tt-6jb)
- The first open with no style set for TorahBlessing shows an information box with OK (`blessing-melody-dialog.png`):
  "You have not yet set a melody style for TorahBlessing. The "Ashkenazic - Binder" style has been set for you." /
  (blank line) / "If this is not correct, change the "Melody" setting by moving your mouse cursor over the "What you
  hear" button." Ours: the same box for any lesson TYPE with no style set (UNVERIFIED R-TUTOR-STYLE-DLG for the other
  TYPEs); "Ashkenazic - Binder" is now the observed TorahBlessing default.
- The captions {Congregation chants:}, {Reader repeats:}, {Reader continues:} are shown, braces included, right-aligned
  on lines of their own above their words (`blessing-before.png`), and not spoken.
- A `V:` code ends its word with ׃ on screen (הַמְבֹרָךְ׃, וָעֶד׃, תּוֹרָתוֹ׃), a `Vl` or plain one does not (הָעוֹלָם).
- Play chants every part in order in one string (gate above). FORCEBOOK/FORCECHAPTER/FORCEVERSE and CUSTOM=REFORM are
  still not interpreted (nothing observed depends on them).

### 9. The Melody dropdown while the tutor is open (not copied)
In the original, changing the melody in the What you hear panel did not take while the tutor was open (two tries; the
panel still said Common Melody); it took in a reading, and the tutor then used it. This looks like a bug of the original;
per J3 we do not copy artefacts: ours changes the open lesson's TYPE's melody at once.

### 10. The TGBTfT trope font in 16 lesson pages (R-TUTOR-TGBT, bead tt-9uu)
6B 6C 4D 0a 10a 8A 4A 1A 3A 2A 12A 6F 6E 3D 4B 4a1 set example words in "TGBTfT" (4A/4B also "TGBTrope"), an 8-bit font
stored in visual order. `src/core/tutor/tgbt.ts` maps each byte to Unicode (its table cites the evidence per code:
tropenames3.xml's HEB_CHAR_VALUE/HEB_VALUE pairs, the pages' own words about the glyphs, `shots/tutor/
torah-1-etnachta-lesson.png` for 2A, and readings.jsonl) and reorders a group of adjacent runs to logical order;
sanitize.ts draws it in our Hebrew font, each piece in its run's colour. All 184 runs (77 Hebrew groups, every code on
those pages) decode; 14 page words match readings.jsonl accents and all, 9 more letters and points (tests/unit/tgbt.test.ts).
- **UNVERIFIED (R-TUTOR-TGBT-UNKNOWN):** 0x86 (tropenames3 uses it for both וּ and וֹ) and 0x48 (stray filler in two
  names) stay unknown and are drawn ◌; no page uses either. Codes seen only in tropenames3 (no page uses them; the
  pairs differ elsewhere): 0x41 munach, 0x42 paseq, 0x64 דּ, 0x82 בּ, 0xB8 tevir, 0xB9 zaqef gadol, 0xBB darga.
- **Seen in Chromium** (`docs/evidence/tgbt-2A.png`, `tgbt-side-2A.png` beside torah-1-etnachta-lesson.png,
  `tgbt-2A-zoom0/1.png`, `tgbt-6B.png`, `tgbt-4A.png`): 2A matches the shot: the red etnachta centred under the box, the
  green mercha under the kaf. The first try drew the mercha BLACK (a span round a mark takes its letter's colour in
  Chromium, UNICODE-DISPLAY.md G2), so a word with a mark coloured apart from its letter is now drawn with the reader's
  ink layers (sanitize.ts `inkWord`, class tt-layered). 6B: every red etnachta under the right letter, the syllable
  pieces (לְ-מִי-נָ֑הּ) in order. Differences left: ours are a little larger (our Hebrew font at the page's 16pt, against
  TGBTfT's smaller face); the box is our font's □ (thinner, smaller than the original's); on 4A's boxes the marks
  sit at the box's left edge (pashta, zaqef above, munach below), not centred, because □ and a Hebrew mark are not
  shaped together. No reference shot of 4A or 6B to compare.
- **UNVERIFIED (R-TUTOR-TGBT-LOOK):** the page's large (sounded) sheva F and small sheva À are both U+05B0, so 6B's
  "large ( ְ ) … small ( ְ )" look alike; the large qamats E is U+05C7 (qamats qatan).

The same message re-checked the M7 Sep-2025 oddity (Ki Tavo missing, "Nitzavim+Vayeilech 13-Sep-2025"): it reproduces
at −1 and −2 years (`m591/sep2025-row*.png`, `m7/r8-2024-diaspora/`), and 2024 is right. That is M7's (not copied).

## 2026-12-04, M8 media (bead tt-34f; reference msg 50592, `tt-handoff/data/media/`): the Tutor icons and Intro.mas
- `tutor-icons/Tutorial.bmp` (16x16, a teacher pointing at a board) is the toolbar's Tutor icon, both in the reader
  (`shots/main-window-default-size-breisheet.png`) and with a lesson open (`shots/tutor/torah-1-etnachta-lesson.png`).
  Ours: the same file, verbatim, on our Tutor button (multiply-blended: white drops out, as the original's mask does;
  each `*Mask*.bmp` is byte-identical to its picture).
- The "Select a training option" dialog (`shots/tutor/list-*.png`) shows no icon. Ours shows none either.
- `TutorialNote.bmp` (the teacher pointing at a note) appears in no shot, and the original never opens it (reference msg
  50739, see below). Not shipped.
- `Intro.mas` is a plain RIFF WAV under its own extension (PCM 16-bit mono 11025 Hz, 23.64 s, spoken). No help page,
  lesson or README says where the original plays it. Its folder's `WavReadMe.txt` says "needed for iTunes exports".
  ~~Ours: a "Play spoken introduction" button on the Torah Tutorial's Introduction page~~ REMOVED (reference msg 50739:
  the original never opens Intro.mas; see below). What follows describes the clip player, kept for an export intro.
  Before: It plays on the chant player's AudioContext. The context is primed in the click, as
  Safari/iOS need, the bytes are decoded there, and a buffer source plays through a gain into the voice bus. That gain
  is the Voice row's attenuation, the same `[:volume att NN]` steps as the chant (UNVERIFIED that the original applies
  the Voice row to this file). The toolbar's Stop, a chant's Play and a page change stop it. A stop while the bytes are
  still loading drops them. Gate: `tests/unit/intro-clip.test.ts` (seen red).
- The static build copies exactly `content/media/intro.mas` and `content/media/tutor-icons/*.bmp` (lower-cased). Gate:
  `tests/unit/static-assets.test.ts`, which checks the bytes against the handoff's SHA256SUMS, the WAV header and the
  dev server's types. Each check was seen red once.
- ~~Still not handed over: the lesson and exercise control arrows (ours are CSS shapes).~~ Handed over by reference msg
  50739 (below).

## 2026-12-04, reference msg 50739 (beads tt-gea, tt-drx; `shots/gea/`, `speak/gea/`, `data/media/controls/`)

SHA256SUMS of all three folders verified.

### The tutor (tt-gea)
- **R-TUTOR-ODD, CONFIRMED.** Torah → Segol Phrases → page C (10C) shows one item at a time. The 7-box item (telisha
  ketana, kadma, mercha, zarka, munach, munach, segol) draws 7 boxes (`10C-7box-before-play.png`); Play shows and chants
  only SIX names, no סגול (`10C-7box-after-play.png`): the file's trailing `%HEB_VALUE_SEGOL% P?` line (the names line
  wrapped) is dropped as an odd line. Gate `gea-10C-7box` (1,250 B, marks 0–28) in `tests/corpus/speak-tutor.test.ts`,
  byte for byte. It was red at first on the last note: the names line has no `P?`, so the original does NOT end it as a
  verse (` ]`, no `.`). Ours now: a phrase not closed by `P?` (`Phrase.open`) is not a verse end (no silluq, no `.`).
  UNVERIFIED for the other lines with an unclosed tail (8B/8C line 1, T14A, T18B, the H18* blessings: by the same rule).
- **Next exercise: random.** 15 presses gave repeats and skipped some items. Ours was already random (never the item
  shown; UNVERIFIED whether the original can repeat it at once); the random source is now injected (`TutorView` `rand`).
- **A single-trope item** (10C `%01 P?`) shows the trope's Hebrew name word (סֶגּוֹל) instead of a box (not shot). Ours:
  the same (`panelView`).
- **Test boxes in the group colours.** With "Highlight trope group colors on Trope text", the 2C boxes are filled
  fuchsia, the selected one darker (`2C-highlight-on.png`); 10C's stay unfilled, Segol's default being White
  (`10C-highlight-on.png`). Ours: `boxGroups` + the reader's `wordBackground`. Not asked: the words after Play.
- **R-TUTOR-DLG-KEEP, CONFIRMED.** Reopened in the same session the dialog shows Torah Tutorial + Segol Phrases selected,
  after working on its hidden page C (`dlg-reopen-same-session.png`); on a fresh baseline NOTHING is selected and no
  lessons are listed (`0-tutor-dialog-on-open.png`). Ours was wrong on both (it preselected the first tutorial and
  lesson, and reopened a hidden page on the tutorial's first lesson); fixed and tested (`tests/unit/tutor-view.test.ts`).
- **Re-observed, unchanged:** Tips/6B/6C get Play/Stop and no Next exercise (R-TUTOR-LESSON-R1); after a chant the
  grey box stays on the LAST word (R-TUTOR-CURSOR-END, still with a null audio device); Esther's Melody Help shows
  "NO DETOURS :" (R-MELHELP-SPACE); the trope-name tradition follows the melody style (R-TUTOR-HEBNAME); `]B` and `]S`
  cadences differ (R-TUTOR-CLOSE); 2B line 1 is gated (`m591-torah-2B-example-line1`).
- The Esther Tutorial's "Esther Trope Symbols" page says "…found in Eichah.": the original's own text (kept).
- Seen in the shots, not acted on: the test boxes' outlines alternate two colours (blue and brown on 10C, red and blue
  on 2C); ours are black.

### Media (tt-drx; a Wine file trace of startup and of opening the Torah Introduction lesson)
- `Intro.mas` is never opened; the Introduction lesson is text only (`torah-introduction.png`). Our "Play spoken
  introduction" button is removed. Likeliest use: prepended to iTunes exports (WavReadMe.txt), not confirmable (the
  original's export crashes under the reference). The file and the clip player stay, for that (M10).
- `TutorialNote.bmp` / `TutorialNoteMasky.bmp` are never opened (the trace loads ~19 resource BMPs, Tutorial.bmp among
  them, not these): unused. Not shipped.
- The control bitmaps (`media/controls/`): `U/D/R-Blue-Arrow.bmp` (18x18 flat 132,152,255 on white) with `-Mask` (white
  transparent, black opaque, grey rim partly) and a `Glow` variant; `L-Blue-Arrow-Mask` and `L-Blue-Arrow_Glow` only (no
  plain L); `HebPlay.bmp` (a left-pointing, black-outlined 0,255,0 triangle), `HebStop.bmp`, `HebRec.bmp`. Ours
  (`src/ui/tutor/controls.ts`): Prev, Next, Next exercise and Stop draw them, masked (Stop: its white keyed out), the
  Glow on hover (UNVERIFIED: no hover shot); left would be R mirrored under L's mask. Reconstruction gate
  (`tests/unit/tutor-controls.test.ts`): our right and up arrows and Stop composited on the button grey (208) equal
  `10C.png`'s pixels exactly, rims included. The exercise Play is NOT HebPlay.bmp: `10C.png` draws a right-pointing
  0,180,0 triangle, 8x14, no outline (ours: CSS, now that colour and size). HebPlay/HebRec: not used.

## 2026-12-04, batch m553 (reference msg 50613; `speak/m553/`, `shots/m553/`): ranges, repeat, hotkeys, Play (with options)

Setup: B'reisheet Shabbat, every tab ticked, fresh launch, baseline prefs. Timings from a null audio device. All 14
strings are gated byte for byte in `tests/corpus/speak-range-play.test.ts` (bead tt-1j8; code `src/ui/readerPlay.ts`).

| Gesture | String | Marks |
|---|---|---|
| Menu "Play to end of Aliyah", b'reishit | 71,269 B, ends "la'asot." 2:3 | 0–1830 (not Rishon's closing rest 1831) |
| Menu "Play to end of Verse" | 1,088 B | 0–23 |
| Menu "Play to end of Trope Group"; **F4** (same bytes) | 542 B, b'reishit bara elohim | 0–9 |
| Menu "Play selected Word" | 310 B | 0–3 |
| **F3**, caret on b'reishit | the 542 B group string, repeated (10 calls) | 0–9 |
| Range bara…ha-shamayim: F3 (repeats), F5 / Play / Space (once) | 626 B | 5–16 |
| One word (bara): F5 / Space | 305,657 B | 5–7831 |
| Double-click elohim (Hebrew) / a lyric of bara (score) | 270 B / 232 B | 7–9 / 5–6 |

- A partial call is the header, the whole call's text from the first word's first mark to the last word's LAST NOTE (a
  rest after it is dropped, rests inside kept), then `  [JH]`. Marks keep their absolute numbers.
- F4 is "to end of Trope Group", not "to end of aliyah" as the user's guide says, and ignores the button's item.
  F2 Stop (Stop greys); F5 Play; Space plays then stops. Repeat passes run back to back (we do not copy the 1.67 s).
- The menu (hover over "Play (with options)"): Repeat play selected words, Play to end of Aliyah, Play to end of Verse,
  Play to end of Trope Group, Play selected Word. The chosen item's icon goes onto the button (fresh: verse + aliyah
  icons); the button is greyed while playing.
- Range: click then Shift+click, or Shift+Left (forward in the Hebrew). Each word its own grey box; the score greys the
  span.
- UNVERIFIED: F3 on one word repeating from the word (not the group's start; the capture started at the group's first
  word); "Play selected Word" with a range (we play its first word); the fresh button's own click (we open the menu);
  F5 while playing (ignored, as the greyed Play button); F3/F4/double-click while playing (restart).

## 2026-12-04, fit to the column width (bead tt-bt1)
Evidence: every main-window shot is 1600x1200, so the window width never varies; the column width does (full width,
beside the English pane, the Tikkun's half). Measured with PIL on near-black ink (sum of RGB < 200).
- **The size depends on the column width only, not on the reading.** Line pitch (main-body tops, 6–10 rows):
  full column (ink 48–1565, W = 1517px) 125px in Gen 1 (`m6-gen-0-default-a`), Esther 1 (`m3d-esther-opening`) and
  Deut 33 (`m16-c-simchat-torah-open`); beside the English pane (W = 996px) 84px in Gen 1 (`m6-english-on-a`), Esther 1
  (`m6-esther-0-default-a`) and Psalm 150 (`m6-ps150-0-default-a`); the Tikkun's pointed column (W = 746px) 64px
  (`m6-gen-d1-*`). Torah STaM (`m6-gen-d3-*`) has the full column's 125px.
- **Not "the widest line fits":** Psalm 150's short stichs are not enlarged (the same 84px as Gen), and with the English
  pane Esther 1:2's line is too long and wraps (בשושן alone on the next row), while in the full column the same line
  fills it exactly (its gaps 39–40px = the natural gap at that size, as measured on unjustified paragraph-end lines).
- **Every line is justified** to both edges (the last line of a paragraph excepted): (b) is how a line is drawn, not
  how the size is chosen.
- **The fitted rule:** Gen 1:1's six words ברא … הארץ (ink, word by word) are 745 / 502 / 378px at W = 1517 / 996 /
  746: **0.4967·W** (least squares), residuals +1.1%, −1.5%, −2.0%. An affine fit, 0.476·(W + 48), leaves ±1%: the
  narrower columns are slightly larger, as if the original's column were ~50px wider than the ink; word-edge noise is
  about ±1%, so the two fits are not told apart. Line pitch = 0.0794·W + 5.0px fits all three to 0.1px.
- **"Display Hebrew font size"** (default 30): the panel's note says that under Preserve the size comes from the width
  of the column, not the setting; the guide: with Preserve on the size comes from the window width, and "When the
  English translation is turned off, the Hebrew is displayed with larger letters". No shot with another value.
- Ours (`ui/fitWidth.ts`; `scripts/fit-width-e2e.ts`, `docs/evidence/fit-*.png`): the size = column width / 26.82
  (in Ezra SIL Gen 1:1's six words are 13.32em of ink, canvas, so they take the original's 49.7% of the column), with a
  guard the original does not have: the size shrinks so that the tab's widest line never wraps. At a 1600px window
  57.3px, beside the English pane 35.8px; the guard binds only with the STaM face: Tikkun 26.3px (its STaM column's
  widest line; the column rule would give 28.2px), Torah STaM 56.2px. Not copied: Esther 1:2 does not wrap beside our
  English pane (our smallest word gap, 0.15em, is narrower than the original's natural gap).
- **Our deliberate difference: the user's size scales the fit.** The original ignores "Display Hebrew font size" under
  Preserve; ours multiplies the fitted size by size/30 (30, the default, is the original's fit exactly), so the text can
  be enlarged (WCAG 1.4.4). The no-wrap guard holds for the fit; above 30 lines may wrap.
- Measuring uses hidden copies of the columns (never the live column, so a refit does not clamp the scroll position),
  keeps each line's size model until the lines, fonts or columns change, and on a resize (debounced 60ms since tt-8hr Stage 3; 150ms before) only solves
  from the new width. The reader's place (the sung or selected word in view, else the first word in view) is kept
  across a change of size. The text pane keeps a stable scrollbar gutter, so a tab as tall as the pane cannot loop.

## 2026-12-04, triennial follow-ups (bead tt-clf; reference msgs 50678, 50679; `shots/j9w/`, SHA256SUMS checked)

Gated in `tests/corpus/m7-triennial-joined.test.ts`. Diaspora, "Use annual maftir" unticked.

### Joined Vayakhel+P'kudei, 14-Mar-2026 (also Shabbat HaChodesh): `j9w-1-vp-cyc0..3.png`
- Each cycle has ONE Torah option, then "Shabbat afternoon (Vayikra)" and "Weekday". Annual: "Shabbat HaChodesh";
  year N: "Shabbat Triennial year N: Shabbat HaChodesh". The special Maftir EXO12:1-12:20 wins in all four.
- Annual: EXO35:1-35:29, 35:30-37:16, 37:17-37:29, 38:1-39:1, 39:2-39:21, 39:22-39:43, 40:1-40:38.
- Year 1 (msg 50679): EXO35:1-35:10, 35:11-35:20, 35:21-35:29, 35:30-36:7, 36:8-36:19, 36:20-36:38, 37:1-37:16.
- Year 2 (`cyc2`): EXO37:17-37:24, 37:25-37:29, 38:1-38:8, 38:9-38:20, 38:21-39:1, 39:2-39:7, 39:8-39:21.
- Year 3 (`cyc3`): EXO39:22-39:26, 39:27-39:32, 39:33-39:43, 40:1-40:8, 40:9-40:16, 40:17-40:27, 40:28-40:38.
- The six HaChodesh haftarot are the same in all four cycles.
- These are exactly the joined READING's plain CYCLE="1".."3" options: the joined rows already worked, and no
  variant is involved. Every joined reading in sedrot.xml (all seven pairs) has plain CYCLE="N" options.

### Shabbat Rosh Chodesh Iyyar on Tazria+M'tzora, 18-Apr-2026: `j9w-2-tazria-cyc0..3.png`
- Annual "Shabbat Rosh Chodesh"; year N "Shabbat Triennial year N: Shabbat Rosh Chodesh", that year's aliyot and Maftir
  NUM28:9-28:15 in all four; the one haftarah, "Shabbat Rosh Chodesh", in all four.
- Annual LEV12:1-13:23 … 15:16-15:33; y1 LEV12:1-12:4 … 13:29-13:39; y2 LEV13:40-13:46 … 14:21-14:32;
  y3 LEV14:33-14:38 … 15:29-15:33 (every range is in the test).

### Holiday rows do not change with the cycle: `j9w-2-rciyyar-cyc0..3.png`, `j9w-2-pesach-shabbat-cyc0..3.png`
- "Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026": one option "Rosh Chodesh", NUM28:1-28:3, 3-5, 6-10, 11-15.
- Pesach "Diaspora - Intermed. Day 1 (on Shabbat)" (4-Apr-2026): EXO33:12-33:16 … EXO34:18-34:26, Maftir
  NUM28:19-28:25; the same list in all four cycles. We match both (holiday rows never take triennial options).

### A parasha of a pair read on its own: UNVERIFIED (no capture)
- The separate readings of the sometimes-joined pairs (Vayakhel, P'kudei, Tazria, M'tzora, Acharei, K'doshim, B'har,
  B'chukotai, Chukkat, Balak, Mattot, Masei) have no plain CYCLE="N" options, only variants "<N><X1><X2><X3>"
  (1SST, 2TST, 3TTS …). Nitzavim, Vayeilech and Ha'azinu alone have plain ones.
- **Reading of the letters (from the data):** N is the triennial year and X1..X3 say whether the pair is read
  Separately or Together in years 1, 2, 3 of the cycle; the letter of year N is always S (the row is a separate
  reading). The data bears this out: Acharei/K'doshim, Tazria/M'tzora and B'har/B'chukotai (apart only in leap years,
  of which three consecutive years hold one, or two as in years 6-8 and 17-19 of the 19-year cycle) carry exactly STT,
  TST, TTS and STS (1STT, 1STS, 2TST, 3TTS, 3STS), and the variant's aliyot split the pair's verses so that the three
  years together cover the pair once.
- **Our rule** (`triennialVariant`, `src/core/calendar/parsha.ts`): the original never chooses the triennial year by
  date (the user picks it, tt-j9w), so the cycle is the one the choice implies: if the Shabbat is in Hebrew year Y and
  the user chose year N, years 1..3 are Y-N+1..Y-N+3, each judged S or T by our own calendar for the chosen locale.
  The variant's own options then work like a plain year (attachMaftirs matches the same CYCLE string; STDMAFTIR
  gives the annual Maftir). Example: Vayakhel 6-Mar-2027 (5787, leap, apart; 5786 and 5788 joined), year 2 → 2TST.
- **CONFIRMED** (reference msg 50688, shots/clf/clf-vayakhel-cyc{1,2,3,0}.png): Vayakhel 6-Mar-2027, Diaspora, shows exactly
  1STT, 2TST and 3STS in years 1..3: every aliyah, with Maftir EXO30:11-30:16 (Shekalim) and the label "Shabbat
  Triennial year N: Shabbat Shekalim". A fixed cycle start would pick 3TTS for year 3 (Kohen EXO35:1-35:3), and the
  gate fails with that (tests/corpus/m7-triennial-joined.test.ts). The Israel-only and SSS data gaps below remain
  unobserved.
- **Fallback:** when the data has no variant for the pattern the row keeps the annual lines, as before. Over 5600-6100
  that happens for: Diaspora Vayakhel/P'kudei SSS (rare all-separate windows); Israel B'har/B'chukotai SST, TSS, SSS
  (Israel separates them in common years after an eighth day of Pesach on Shabbat), Israel Mattot/Masei STS, Israel
  Vayakhel/P'kudei SSS. The list is pinned in the test.

### The Jewish Calendar dialog (bead tt-9n3): `j9w-3-calendar.png` (April 2026, Diaspora)
- **Layout:** Location radio (Diaspora / Israel) top left; the header right-aligned in maroon, "Apr. 2026" over
  "Nisan 5786/Iyyar 5786"; ▲Month ▲Year / ▼Month ▼Year buttons; Today; columns Sunday..Shabbat; Open reading, Help,
  Close at the bottom right.
- **A cell:** the Hebrew date in bold ("14 Nisan", "1 Iyyar"), the Gregorian day big and blue at the right; "Eve Omer N"
  from 15 Nisan (= Eve Omer 1); the parasha in magenta (Shabbat: "Sh'mini", "Tazria+M'tzora", "Acharei+K'doshim";
  Monday and Thursday: the first parasha of the next Shabbat, "Tazria", "Acharei", "Emor"; none on Pesach days);
  "Rosh Chodesh" in magenta on its own line (Fri 17, Sat 18 Apr); at the bottom a holiday day in magenta ("Pesach Day 1",
  "Pesach intermed. 1".."4", "Pesach Day 7", "Pesach Day 8") or an observance in black ("Erev Pesach", "Yom HaShoah",
  "Israel Indep. Day"). Yom HaZikaron (21 Apr) is not shown.
- **Opening month (observed once):** the month of the reading selected in Select reading (Pesach 2026), with its first
  day (2 Apr) selected (grey), not today's month.
- **Help page** (`help/HebrewCalendar-TT6.html`, content data): Torah portions are shown in magenta; Open reading opens
  Select reading with the clicked date's portion selected. Our Help button opens that page.
- **UNVERIFIED** at the time (superseded by the 9n3 section below): other months' abbreviations, other holidays' cell
  labels, the observances' moves, the Omer's end, the Monday/Thursday parasha on fasts, which option line a day
  selects, and what the arrows do to the selected day.

### The Jewish Calendar again (bead tt-9dq): `shots/9n3/` (reference msg 50692, Diaspora)
- **CONFIRMED: modal over Select reading** (`9n3-1-from-dialog.png`): Select reading stays visible behind it. Opened
  with Vayeishev 5-Dec-2026 pre-selected there, it shows Dec. 2026 / "Kislev 5787/Tevet 5787" with Sat 5 selected
  ("25 Kislev", "Vayeishev", "Chanukah Day 1"). The whole month is transcribed in tests/unit/calendar-month.test.ts:
  black "Erev Chanukah" (Fri 4), "Chanukah Day 2".."8" in magenta, "Rosh Chodesh" above "Chanukah Day 6"/"7" (Thu 10,
  Fri 11), "Mikeitz" over "Chanukah Day 8" (Sat 12), magenta "Fast of Tevet" (Sun 20), no Monday/Thursday parasha
  during Chanukah.
- **Sept. 2026** (`9n3-2-sep2026.png`, "Sept. 2026" / "Elul 5786/Tishrei 5787"), reached with Month ▼: the new
  month's 1st is selected. Transcribed in full in the same test. New: black notes on the fourth (Rosh Chodesh) line of
  a Shabbat: "Slichot(A)" (Sat 5, under "Nitzavim+Vayeilech") and "Shabbat Shuva" (Sat 19, under "Ha'azinu"); black
  "Erev Rosh Hashanah", "Erev Yom Kippur", "Erev Sukkot" at the bottom; "Rosh Hashanah Day" on both days, no number;
  magenta "Fast of Gedalia", "Yom Kippur", "Sukkot Day 1"/"2", "Sukkot intermed. 1".."3"; Monday/Thursday parasha
  "Ha'azinu" on Mon 7, Thu 10 and Thu 17 (Rosh Hashanah's Shabbat skipped), none on Mon 14 (the fast) or Mon 21 (Yom
  Kippur); "V'zot Hab'rachah" on Thu 24.
- **Open reading** (`9n3-3a/3b`): Mon 6-Apr-2026 (19 Nisan, "Pesach intermed. 3") selected, Open reading closes the
  calendar, sets Select reading's range to 17-Mar.-2025 .. 26-Apr.-2027 (our pickerRange centred on the day, ±385
  days, not on today), selects the "Pesach 2-Apr-2026 > 9-Apr-2026" row with its FIRST option line "Diaspora - Day 1
  (Weekday)" (as a click on the row does, not the day's own "Intermed. Day 3" line), and opens no reading.
- **UNVERIFIED** (src/core/calendar/month.ts, src/ui/Calendar.tsx): other months' abbreviations ("June" …); other
  holidays' cell labels; the black observances not seen (Erev Shavuot, Shabbat HaGadol, the four parshiot …) and the
  Israeli days' moves; Slichot(A) when Rosh Hashanah is on Monday or Tuesday (we go back a week, keeping at least four
  days) and any Sephardi slichot; the Omer's end; what the Year arrows select (we select the 1st, as Month does); the
  option line a Shabbat, weekday or Rosh Chodesh day selects (the row's preselected one, as for Pesach); what Select
  reading's ±year buttons do after a calendar jump (we move from the day); Israel throughout.

## 2026-12-04, the instrument's MIDI (bead tt-9a8, R-INSTR; reference msg 50648; `tt-handoff/midi/`)
ALSA sequencer trace (`s1.log`, wall-clock stamped; actions in `s1.markers`) of B'reisheet F4 (Gen 1:1 marks 0–9),
Common Melody, Pitch 0 (`speak-F4-pitch0.txt`) and "+12 tones" (`speak-F4-pitch12.txt`). Modelled in
`src/ui/midi.ts` (`noteEvents`, `MidiSession`) and gated in `tests/unit/midi.test.ts`.
- **CONFIRMED: notes.** One note per pitched vowel, channel 0, on velocity 72, off velocity 64; rests silent; no
  controllers, pitch-bend or volume. Note = the sung pitch's MIDI note + 12 (207 Hz = G#3 56 → 68): F4 is
  68 68 70 68 68 66 61 61 68; at "+12 tones" 80 80 82 80 80 78 73 73 80.
- **CONFIRMED: message order.** Note after note: off(previous), off(new), on(new) at one instant (a repeated pitch
  gives the "duplicate" off). A rest: the previous note's off where it starts, then a bare on. The end: off(the note
  before the last), off(last). A Play first repeats the previous Play's two final offs, at the CURRENT Pitch.
- **CONFIRMED: timing.** Identical with speech on and off: the instrument runs on its own clock. Onsets are
  proportional to the speak string's ms, rests included: least-squares fit of the 3 complete runs' mean onsets
  (0 .027 .150 .274 .564 .675 .783 .883 .992 s) on the ms offsets gives **0.325 s per s of ms** (the instrument ran
  ~3.1× faster than the nominal durations under Wine at 1 CPU), residuals ≤ 23 ms against a run-to-run jitter of
  ≤ 27 ms. The LAST note is held its full ms unscaled (489 ms → 0.47–0.48 s in every run).
- **CONFIRMED: program.** Program 0 when the port opens; a "MIDI Instrument" choice is sent at the NEXT Play only, as
  one program change just before its notes, not at selection and not again on a later Play.
- **CONFIRMED: default off;** unticked sends nothing.
- **Our deliberate differences:** (1) no GM synth in a browser: Web Audio additive timbres per GM family
  (`src/ui/instrument.ts timbreFor`) at the MIDI note's equal-tempered frequency, one octave above the voice; Web MIDI
  output is not built (the event list is ready for it). (2) The tempo: our instrument is locked to the voice's index
  marks (scale 1/1000, same proportions as the trace), not to the 0.325 the Wine run showed, whose absolute tempo the
  reference says not to trust. (3) The original sometimes dropped a 28 ms first note (3 runs of 6); we always play it.
- **UNVERIFIED:** whether the original's instrument really runs ahead of the voice on real hardware; the order of the
  Play-start offs against the program change; a program chosen while unticked (we send it at the next ticked Play);
  the instrument's loudness relative to the voice; the last-note hold rule beyond F4 (the verse runs held their last
  notes 0.77 s and 0.35–0.41 s, ms unknown).
- **tt-39d (2026-12-04): a General MIDI SoundFont replaces deliberate difference (1).** The Instr. track now plays
  TimGM6mb (GPL-2, 5,969,788 bytes; source, licence and the candidates weighed: docs/THIRD-PARTY.md) on
  spessasynth_lib 4.4.12 (Apache-2.0) in an AudioWorklet, fed by the same note starts and ends as before (locked to the
  index marks). The additive timbres stay as the fallback while the set loads, or if it fails.
  - **What the synth receives** (`src/ui/sfInstrument.ts`): the sung pitch's MIDI note + 12, note-on velocity 72 and
    note-off velocity 64, one note per pitched vowel, and the "MIDI Instrument" program from the next Play. Events are
    handed to the worklet only 0.2 s before they are due, so a note's end can still move when the next mark arrives. At
    one instant the note-off comes before the note-on. Stop sends all-sound-off and volume 0 on the channel in use. The
    next notes go out on the next melodic channel (never 9), set to the program first. **OUR CHOICE:** so the synth
    re-sends the program on its fresh channel at every Play. The single program change at the next Play (as in s1.log)
    is what midi.ts models; the synth's channel set-up is not observable.
  - **Lazy loading** (`src/ui/soundfont.ts`): idle → loading → loaded → starting → ready, or failed (sticky until a
    reload). The set is fetched when "Play instrument accompaniment" is ticked, or at a Play with it ticked, never at
    page load. It is cached through Cache Storage (`tt-soundfont-v1`) and the HTTP cache. While busy, "Loading instrument
    sounds…" shows by the tick box and by Play. On a failure the panel shows "Instrument sounds unavailable: simple
    tones".
  - **The set judged without listening** (`scripts/soundfont-render-check.mjs`, spessasynth_core in Node, 48 kHz,
    velocity 72, held 0.8 s): 128/128 GM programs and 8 drum kits are present. Programs 0, 19, 40, 56 and 73 were
    rendered at MIDI 55, 61, 67, 73, 79 and 85. No sample clipped or was non-finite. Peaks were 0.031–0.064 and held
    RMS 0.008–0.036. Every fundamental (autocorrelation) was within 1.1% of equal temperament; Church Organ's upper
    notes read an octave low because of its sub-octave rank. GeneralUser GS (30.8 MiB) was also clean: peaks
    0.044–0.077. The level is set with SF_GAIN = 8, against the additive peaks of 0.2–0.34. **UNVERIFIED by ear:** the
    balance with the voice, and whether TimGM6mb "sounds decent".
  - **E2E** (`scripts/soundfont-e2e.ts`; headless Chromium, dev server, real emulator engine; 19 checks pass). Unticked,
    a page load plus a Play fetched 0 bytes of the set and of the player, against 11.2 MB for the page and engine
    (positive control). Ticking fetched TimGM6mb.sf2 once (5,970,050 bytes on the wire) plus the player. Over the dev
    server that is 1.95 MB of pre-bundled spessasynth_lib, 7.93 MB in all. The indicator showed, and the synth was ready
    in about 2 s (1.2 s of it building the synth). With Flute picked, a Play of Gen 1:1 gave the synth program 73 first,
    then note-ons 68 68 70 68 68 66 61 61 68 (s1.log). All note-ons had velocity 72 and all note-offs 64, on one channel
    (1, after the previous Stop). Each note-on was at exactly its index mark's audio time (|dt| = 0). The output peak was
    0.43–0.45, audible and unclipped. 2.5 s after Stop it was 0.0002 (the reverb tail had died away; 1.5 s read up to
    0.0019). A second Play fetched nothing. With the set's request aborted, the indicator said so and the additive
    piano played the notes. Red runs: (1) the program change dropped out of the synth's event log (the log was cleared
    after the Stop that sets the program); fixed by clearing it before the Stop. (2) A mutation that fetched the set at
    page load failed the "0 bytes unticked" check. Unit tests: `tests/unit/soundfont.test.ts` (14);
    `scripts/soundfont-mutants.py` turns all 11 of its mutants red.
  - **Memory** (same run): the main thread's JS heap went from 31.4 to 33.6 MB after load (the bytes go to the
    worklet). The browser's whole RSS, all processes, went from 740 to 851 MB (+110 MB). That covers the worklet's
    decoded samples (16-bit → float32, about 12 MB), the worklet's JS engine, the dev server's unminified modules and
    the Play's buffers.
  - **Bundle** (production build): the first-load `main` chunk grew 185.6 → 193.6 kB (gzip 66.7 → 69.8 kB: the loader,
    router and indicator). Lazy only: spessasynth_lib 168.9 kB (gzip 71.5 kB), its AudioWorklet processor 845 kB (gzip
    266 kB), `sfSynth` 0.7 kB, and the set, 5.7 MiB (5.3 MiB gzipped).
  - **Export stays voice-only.** The SoundFont could be mixed into an export later: spessasynth_lib renders offline
    (WorkletSynthesizer.startOfflineRender on an OfflineAudioContext), or spessasynth_core renders directly, driven by the
    same note events.

## 2026-12-04, batch m704 (reference msg 50706; `shots/m704/` 1a–1g): the Recent dialog (beads tt-ymn, tt-h5l)

| Observed (original) | Ours |
|---|---|
| Toolbar "Recent" opens "TropeTrainer(tm) Recently opened readings and tutorials": Open new reading / Open new tutorial / Open calendar; "Open recent reading" and "Open recent tutorial" lists, each with Open and Delete (greyed until an entry is selected); Cancel, Help. | Same (`src/ui/RecentDialog.tsx`), modal as Manage sections. Open new reading opens Select reading, Open new tutorial the Tutor dialog, Open calendar Select reading with its Calendar up (its Open reading comes back to Select reading, as from the Calendar button: UNVERIFIED). |
| Select reading's "Reopen recent" closes it and opens this dialog (1g). | Same. Select reading's Help now opens "Selecting a new reading" (UNVERIFIED page choice); the dialog's Help opens "Open Recent Readings and Tutorials" (UNVERIFIED). |
| Labels "<name>: <option>", no date, no tab: "Vayeitzei: Shabbat", "M'tzora: Haftarah: Shabbat HaGadol", "Tehillim by Chapter: Tehillim Chapter 150", "Esther Tutorial: The melody of Etnachta trope phrases". | Same (`src/ui/recent.ts recentLabel`, `tutorialLabel`): the reader's title, a haftarah option named as Select reading's line ("Haftarah: …"). OUR CHOICE: a date-specific Maftir shows the picker's line name ("Mishpatim: Shabbat Shekalim"); a custom reading its own name. Note: our reader's title shows "M'tzora: Shabbat HaGadol" for that haftarah; whether the original's title says "Haftarah: Shabbat HaGadol" is not observed. |
| Most recent first; the reading list keeps 8, a 9th drops the oldest, no scroll. | Same. Tutorials keep 8 too: UNVERIFIED (R-RECENT-TUT-CAP). Re-opening an entry already listed moves it to the top, no duplicate: UNVERIFIED (R-RECENT-MOVE). |
| Reopening "Vayeitzei: Shabbat" opens Rishon at the first word, not the tab last viewed (1e). | Same: an entry keeps reading, option index, date-specific/annual Maftir, never the tab. |
| Survives a restart (1d, 1f). | localStorage `tt.recent`, written on each open. |
| The dialog appears by itself at startup. | **Deliberate difference:** only when the address names no reading (a shared or bookmarked `#reading/…` link opens straight on it), and not under an automated browser (`navigator.webdriver`: the E2E scripts load `/` and expect the reader) unless `?recent`; `?norecent` turns it off. |
| (not observed) | UNVERIFIED (R-RECENT-KEYS): double-click or Enter opens an entry; Open with nothing selected does nothing (the shots show Open enabled on an empty list). |

## 2026-12-04, Print (bead tt-10f, M10; reference msg 50706 item 4; `shots/m704/m704-4-print-dialog.png`, SHA256SUMS checked)

- **Observed:** the toolbar Print button opens a dialog titled "Print": "Print options" (Print Hebrew (and translation),
  Print Music, Cancel, Help) and "Printer settings", captioned "(Affects Hebrew and translation printing only)":
  left/right and top/bottom margins in inches (0.5), Page alignment Portrait (default) / Landscape, "Trope group
  background color saturation" Pale–Dark (thumb mid-scale), "Print font size (>1x will override Torah text
  formatting)" 0.5x–2.0x (1.0x); below it Copies (1), Print all / Print from–through, a list showing "All selected
  pages", "Emit extra blank page (for multi-copy 2-sided printing of printouts with odd number of pages)" (off).
  The user's guide (Printing-TT6.html): the printout is what the main window shows (See options, English), the
  sections unticked in Manage sections are left out; "settings of font size other than 1.0x will make line breaks be
  different"; copies and page ranges "must be done from this window, not from your printer's settings window".
- **Built (src/ui/print.ts, PrintOptions.tsx, PrintView.tsx):** the dialog; Print Hebrew / Print Music lay out the
  ticked sections off screen at the page's printable width and call window.print(); `@page { size: letter
  portrait|landscape; margin: <tb>in <lr>in }`; saturation tints the trope group backgrounds (mid = as shown); the font
  scale multiplies both text sizes and, above 1x, turns off the Torah line formatting. Settings persist with the prefs
  (Cancel discards the dialog's edits: OUR CHOICE). Print Music uses the default page (the caption).
- **Our deliberate differences:** (1) **Copies and the page range are the browser print dialog's job.** window.print()
  takes no arguments, so these fields are shown, kept, and repeated as a hint in the dialog ("Set these in the
  browser's print dialog …"); the guide's advice is the reverse of ours. (2) The paper is US Letter (the browser's
  dialog can change it; the layout's width assumes Letter). (3) The extra blank page is added when our page count is odd.
  JS cannot read the browser's page count, so we compute it from the laid-out printout. Hebrew: laid-out height ÷
  printable height (an estimate). Music (tt-6cy): the staff systems are kept whole (`break-inside: avoid`), and the
  plain estimate missed the space each one leaves when it moves to the next page. Now `print.ts paginate` measures each
  system's position and moves any that would cross a page end, pushing the rest down.
  Measured (scripts/print-e2e.ts, Chromium page.pdf): Hebrew, Kohen + Chamishi landscape, estimate 6 = PDF 6. Music,
  same sections: measured 12 = PDF 12, so no blank page. The old estimate said 11, added a blank page, and the PDF had
  13. The e2e check fails on the old estimate (11 + blank vs PDF 13) and passes on the measured count.
  Evidence: docs/evidence/m10-print-hebrew-p1.png (Dark saturation, landscape, 1 in / 0.75 in).
- **UNVERIFIED:** the list's other entries besides "All selected pages" (only its default is offered); whether
  sections start on a new page (ours run on); Help's page (we open Printing-TT6.html); what Print Music prints beyond
  "the music score" (ours: each ticked section's staff, headed by its name); the saturation curve's ends.

## 2026-12-04, batch m704 item 3 (reference msg 50706; `shots/m704/` 3a–3g; maintainer msg 50710): Export readings (bead tt-v0n, M10)

| Observed (original) | Ours |
|---|---|
| Toolbar "Export" opens "Export readings": "Prepare tracks" with Add current text, Delete selected reading, Clear track list; a status line ("No tracks added for export", "Exporting 150 tracks"); a tree table "Track name" / "Track #"; Export progress with its bar; Help, Close (3a). | Same (`src/ui/ExportDialog.tsx`), modal as Recent. Help opens "Export readings to iTunes" (the only page about it; UNVERIFIED choice). |
| Add current text on B'reisheet / Shabbat: "B'reisheet: Shabbat" → "Kohen" … → one track per verse, "GEN1:1" = 1, "GEN1:2" = 2 …; 150 tracks (3d). Only the sections ticked in Manage sections (the user's guide). | Same (`src/ui/exportTracks.ts`). Each reading keeps the settings it was added with (style, Speed, Voice, What you hear, ticks). Tracks number on across several readings (UNVERIFIED). Readings start expanded, sections collapsed (UNVERIFIED). A folded megillah repeat is not added as tracks (UNVERIFIED). |
| Tabs "Export to iTunes" (AIFF tracks into an iTunes album) / "Burn CD" (3b, 3g); a "Pro Edition: Unlimited iTunes exports and CD Burns" note; three trial export sessions (the guide). | **Deliberate difference:** both are dead in a browser. One "Download audio" box instead: "One file per track (zip)" (default; one WAV per track, a store-only zip) or "One file for everything" (one WAV, the tracks in order). No Pro-edition note, no export limits. Cancel stops after the track in progress; nothing is downloaded. |
| Track names in iTunes: the tree's verse labels within the reading's album. | Files are named "<nn> <reading> <section> <verse>.wav", made file-safe: `001 B'reisheet - Shabbat Kohen GEN1.1.wav` (": " → " - ", ":" → "."). The table shows the verse labels as the original; a track row's tooltip shows its file name. |
| (audio format: AIFF via iTunes) | WAV, 16-bit PCM mono at the engine's native 11,025 Hz. **Voice only:** the instrument accompaniment is made live by Web Audio oscillators and is not mixed into the export. |
| (not observable) | **The same PCM as playback** (the M10 gate, `tests/unit/export-audio.test.ts`): a track is Play's "to end of Verse" chant for the verse (readerChant, the full call cut at the verse, marks absolute), spoken by the same DECtalk worker; its samples equal those ChantPlayer schedules (voice bus at unity). Found on the way: the emulated engine's output depends on what it spoke before (GEN1:1 spoken twice in one engine differs from sample ~1492), so playback of the same verse is not sample-identical between Plays. Export therefore renders every track on a FRESH engine (reset first; `speak` message `fresh`): a track equals that verse's first Play on a newly loaded page, whatever was exported before it. |

## 2026-12-04, batch gv (reference msg 50724; `shots/gv/` 1a–3c, `speak/gv/`, SHA256SUMS checked): special Maftirs (bead tt-0gv)
Settings: baseline prefs, Common melody, Diaspora, Annual, clock 4-Dec-2026, a fresh launch before each Play, the tab
clicked then toolbar Play. Readings opened from the picker's preselected line.
- **Speak strings, byte gates** (`tests/corpus/speak-special-maftir.test.ts`, copies in tests/fixtures/golden/ with
  sha256 pinned). All four matched as they were; no engine change.
  - `gv1-mishpatim-shekalim-maftir.txt`: Mishpatim 14-Feb-2026 "Shabbat Shekalim", Maftir EXO30:11-16, marks 5688–6073.
  - `gv2-mikeitz-rc-shvii.txt`: Mikeitz 20-Dec-2025 "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6", Play on
    Sh'vi'i NUM28:9-15 through Maftir NUM7:42-47, marks 8327–9051. `gv2-mikeitz-rc-maftir.txt`: Play on Maftir, 8760–9051.
  - `gv3-tazria-shabbatrc-maftir.txt`: Tazria+M'tzora 18-Apr-2026 "Shabbat Rosh Chodesh", Maftir NUM28:9-15, 9304–9736.
- **Tabs** (1b, 2b, 3b): the special Maftir is the last tab, "Maftir / Exo. 30:11-30:16", "Num. 7:42-7:47",
  "Num. 28:9-28:15"; Mikeitz's Sh'vi'i is "Num. 28:9-28:15".
- **Title** (1b, 2b, 3b): "Mishpatim: Shabbat Shekalim", "Tazria+M'tzora: Shabbat Rosh Chodesh", and for Mikeitz the
  picker line alone: "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6" (the line already names the reading, as
  Details' head line). Ours: recentLabel (heading, window title, Recent label). **UNVERIFIED (R-TITLE-NAMED):** the
  same rule on other lines that name their reading (Purim "Purim", "Haftarah: Pesach Day 1", "Rosh Chodesh").
- **Tab headings** (1c, 2c, 2d, 3c). The original's text is one document; a tab heads its section with:
  - another book: the blue "[Book]" heading, no label: Mikeitz Sh'vi'i NUM28:9 after GEN44:17 shows "[Numbers]" (2c);
    Tazria+M'tzora's Maftir NUM28:9 after LEV15:33 shows "[Numbers]" (3c).
  - same book, an earlier verse: "(Reading continues with an earlier verse:)" (2d: Maftir NUM7:42 after NUM28:15), as
    before (B'reisheet's Maftir).
  - same book, a later verse that is not the next one: **"(Reading continues with a later verse:)"** (1c: Shekalim's
    Maftir EXO30:11 after Sh'vi'i EXO24:18). Ours: layout.ts continuesLater ("next" = v+1, or v1 of the next chapter).
    **UNVERIFIED (R-CONTINUES-LATER)** beyond these three. By the rule it would also show on: the "Use annual maftir"
    STDMAFTIR after a triennial Sh'vi'i; Public Fast Day Levi EXO34:1 after EXO32:14; Pesach Intermed. R'vi'i NUM28:19
    after NUM9:14; haftarah sections that skip ahead (Yitro Most Ashkenazim ISA9:5 after ISA6:1-7:6; ISA66:23 after
    ISA66:1 in the "+Rosh Chodesh" haftarot).
  - Every Maftir tab has the boxed vertical מפטיר in the right margin (1c, 2d, 3c), the Sh'vi'i tab its own (2c).
  - Ours shows one tab at a time, so its title and "[Book]" (the TAB's book: "[Numbers]" on Mikeitz's Sh'vi'i) head
    every tab; the original shows them only where its one document has them. The Genesis heading reads "[Genesis ]"
    with a space (2b, as batch 7); ours "[Genesis]" (not changed here).
- **Reopening Readings** (1d): after Open on Mishpatim "Shabbat Shekalim", Readings reopens on the upcoming Shabbat,
  Vayeishev 5-Dec-2026, "Shabbat: Chanukah Day 1" (Details Maftir NUM7:1-7:17), not on a Mishpatim row. Ours
  (picker.ts openingReading): the open reading's row only when it was opened without a date-specific Maftir, which fits
  this and picker-breisheet-shabbat.png. **UNVERIFIED (R-PICKER-REOPEN):** whether a plain option opened from the
  picker (not at launch) reopens on its reading's row or on the upcoming Shabbat. The Calendar's Open reading still
  selects its day.

## 2026-12-04, batch jd2 (reference msg 50725; `speak/jd2/`, `shots/jd2/`, SHA256SUMS checked): partial plays on a Haftarah's sections and Eichah Ch. 5 (bead tt-jd2)

Setup: baseline prefs, every tab ticked. All five strings gated byte for byte in `tests/corpus/speak-jd2.test.ts`
(code `src/ui/readerPlay.ts` readerChant). The Eichah strings match with our marks +2: the known Lam 1–4 prefix
difference (bead tt-pi3, R-PREFIX-LAM); the shift is asserted, so fixing tt-pi3 turns the gate red.

| Gesture | Marks |
|---|---|
| Tazria+M'tzora 18-Apr-2026, Haftarah "Shabbat Rosh Chodesh" (Section 1 ISA 66:1-24, Section 2 ISA 66:23), first word of 66:24: to end of Verse | 1480–1550 |
| same, to end of Aliyah | 1480–1616: on through Section 2 (the repeated 66:23) |
| Eichah Ch. 5, first word of 5:22: to end of Verse | 6367–6392 |
| same, to end of Aliyah | 6367–6426: the folded repeat 5:21 included |
| Double-click on the ketiv label of the 5:21 repeat | 5786–5789: LAM 5:1's first word, the tab's default |

- **HS-ALIYAH: a Haftarah's sections are one aliyah.** "Play to end of Aliyah" on a Haftarah section tab does not stop
  at the tab's end: it runs to the end of the call (every following ticked section), cut at the last word's last note
  as any partial play. This is HS1 (sections close with END_OF_ALIYAH only on the last) seen from the play side. Ours:
  readerChant, option type Haftarah. **CONFIRMED** by a second capture (reference msg 50729, jd2-4-shavuot2-sec1-aliyah,
  gated in tests/corpus/speak-jd2.test.ts): Shavuot "Haftarah Day 2" (Diaspora), Section 1 = HAB 2:20, Section 2 =
  HAB 3:1-19, which is **not a repeat**; from 2:20's first word, to end of Aliyah = marks 0–824 (31,920 B), on through all
  of Section 2 to 3:19's last word. That rules out the other candidate ("only a repeat section counts with the tab
  before it"), which gave the same bytes in the Shabbat Rosh Chodesh case. Still unverified: Section 2 unticked (we stop
  at Section 1's end, the call's end); the Shabbat HaGadol haftarah (MAL 3:23 repeat).
- **Eichah Ch. 5 "to end of Aliyah" includes the folded repeat 5:21** (was UNVERIFIED in batch m553's code notes):
  confirmed.
- **The ketiv label is no click target.** A double-click on it played the tab's default first word (LAM 5:1, status bar
  "(LAM 5:1) Trope: MAPACH"); the selection did not move. Ours: the `.kt` label has no handlers, role or Tab stop, and
  `user-select: none` (no text highlight on a double-click); test `tests/unit/ketiv-inert.test.ts`. We do not copy the
  original's "double-click off a word plays the selected word" (UNVERIFIED as a general rule: one capture).

## 2026-12-04, the phrase box and English span (bead tt-c9c; reference msg 50738; `shots/c9c/`, SHA256SUMS checked)

Per-word steps (Left-arrow from the first word) with English on: `tNNN.png` (text pane crop) and `sNNN.png` (status bar).
Esther 1:1 to 1:8 w3 is steps 0–99. Psalm 150 is steps 0–33, and steps 33–47 stay on the last word (end of the book).
Phrases were read from the crops: runs of steps with the same grey Hebrew box (200/229) and grey English span. The status
bar was checked at every verse change, and these crops by eye: Esther 0, 3, 28, 29, 33, 54, 80, 91 and Psalm 15.
Fixture: `tests/fixtures/c9c-spans.json`, test `tests/unit/c9c-spans.test.ts`.
- **Each phrase greys exactly one translator chunk** (`xlat` split on `^`), in order, in every verse seen. The phrase
  count equals the chunk count everywhere.
- **Esther 1:1–1:8 w3: ours matched every phrase** (the rank-weighted fit of tt-6nr; TIPCHA boundaries in 1:1, 1:4 included).
- **Psalm 150:3 was a miss and is now fixed.** The original groups הללוהו בתקע שופר | הללוהו בנבל וכנור, breaking at the
  ETNACHTA (steps 12–14, 15–17; t015 greys הללוהו בנבל וכנור + "Praise Him with harp and lyre!"). Ours put the REVIA הללוהו
  in the first phrase, because both breaks were equally near the English share. Rule change: in Tehillim a REVIA pays its
  prose rank penalty (0.15). This fits Gen 1:1–4, Esther and Psalm 150. The other emet ranks are UNVERIFIED. The test
  fails without the change.
- **More chunks than closers occurs in 3 verses of the corpus:** isa 66:18 (3 chunks, 1 phrase), neh 8:11 (2, 1) and
  sos 8:13 (2, 1). There the last phrase takes the remaining chunks (UNVERIFIED; ask the reference for one of these).
- Side-by-sides: `docs/evidence/c9c-esther-t054.png`, `c9c-psalm150-t015.png`.

## 2026-12-04, the English pane in the flow layouts (bead tt-5ny; reference msg 50735; `shots/5ny/`, SHA256SUMS checked)

a1/a2 Noach haftarah, b1/b2 Eichah Ch. 1, c1/c2 B'reisheet with Preserve Torah text line formatting unticked.
- **The English is a left column of paragraphs beside the flowing Hebrew.**
- **The pixels show alignment by wrapped line, against the reference's prose note.** The reference wrote "running text, one
  paragraph per verse group, NOT row-aligned with the Hebrew lines". Measured instead: each paragraph's top falls on
  the Hebrew line pitch (62px in a1/b1/c1; paragraphs at y 253, 315, 377, …; Hebrew lines at 248, 310, 372, …). Each
  paragraph holds the phrases whose first word is on that wrapped Hebrew line: the line layout's rule, applied to the
  browser-wrapped lines. c2 (Gen 1:1–8) was checked paragraph by paragraph (`tests/unit/en-flow.test.ts`, with the
  shot's own wraps). A line where no phrase begins has no paragraph, so there is a gap. The c9c Esther crops show the
  same at an 84px pitch.
- **A click greys the phrase in the Hebrew and its span in the left column** (a2 54:2, b2 1:2 "2: She weeps sore in the
  night,", c2 1:2 "was hovering over the surface of the waters.").
- Ours: the flow layouts measure the wrapped lines (`visualLines`, from the word tops) and build the paragraphs with
  `englishRows`. Each paragraph is placed level with its line (`paragraphMargins`). The lines are measured again on a
  re-layout or resize, never on a click, and the paragraphs are placed again when the English column's width changes.
  UNVERIFIED (no shot): a paragraph taller than its line pushes the next one down. The line layout (Preserve on) is unchanged.
- Our Hebrew wraps at other words than v6 (font, width), so the paragraph contents differ line by line; the rule is the same.
- E2E: `scripts/5ny-shots.ts` (ALL PASS). It went red on the old per-verse English (5 FAILED) and with the margins left
  out (4 FAILED, offsets up to 1060px). Side-by-sides: `docs/evidence/5ny-{a1,a2,b1,b2,c1,c2}-*.png`.

## 2026-12-04, the colour table, Shalshelet, End of Book, Psalm 1 (bead tt-en6; reference msg 50735; `shots/en6/`, SHA256SUMS checked, 13 OK)

Gated by `tests/unit/en6-colours.test.ts` and `scripts/en6-shots.ts` (E2E, ALL PASS). Each check went red once under a
mutation of `colors.ts`. Side-by-sides: `docs/evidence/en6-1-color-details.png`, `en6-3-gen39-8-shalshelet.png`,
`en6-4b-gen50-26-end-of-book.png`, `en6-5-psalm1.png`, `en6-5-psalm1-f6.png`.
- **Show details (`1-color-details.png`): ours already matched.** It has 15 slots in this order: Sof Pasuk Aqua,
  Etnachta Fuchsia, Zakef Katon Yellow, Revia, Tevir, Segol, Geresh, Gershayim, Telisha Gedola, Zakef Gadol, Pazer,
  Shalshelet, Karne Fara (all White), End of Aliyah Blue, End of Book Gray. There is no OLEH slot. The three buttons are
  as before. What the five, ten and V5 presets set is unchanged from the m523 addendum (seen there).
- **The colour drop-down (`2-color-dropdown-open.png`): CONFIRMED, these 12 names and Cancel are the full list.** In
  order: White, Aqua, Fuchsia, Purple, Pink, Red, Yellow, Blue, Orange, Salmon, Green, Gray. Ours was wrong: we offered
  both Blues and no Purple. Now `COLOR_MENU` holds these 12 names. The menu's one "Blue" is the Version 6 blue
  127,179,255. The Version 5 Blue (112,112,255, End of Aliyah's default) is not in the menu. A slot set to it keeps it as
  a hidden option, so the closed box still reads "Blue". Purple's colour is the menu item's, 176,74,176; it is
  UNVERIFIED as a painted colour (no shot has a word painted Purple). Some menu swatches differ from the painted colours
  we sampled before: Fuchsia 255,112,255 (painted 255,144,255), Red 255,128,134 (128,128), Salmon 255,176,176 (table
  swatch 255,202,191). We kept the painted values.
- **Shalshelet, Gen 39:8 (shot 3, highlight and pausal on): ours already matched.** וימאן has no box (White). Its mark is
  red, and its paseq is black.
- **End of Book, Gen 50:26 (shots 4/4b): ours already matched, and the reference's note overstates it.** Only the verse's
  last group, ויישם בארון במצרים, is Gray. וימת יוסף stays Yellow, בן־מאה ועשר שנים Fuchsia, ויחנטו אתו Yellow, and 50:25
  is unchanged. Not matched: v6 draws a horizontal rule across the column above the line ועשר שנים … במצרים. That line is
  set off, and the line above it ends at בן־מאה. Recorded only (UNVERIFIED as to its rule).
- **Psalm 1, chapter tab (`5-psalm1-f1..f6`, `5-psalm1-highlight-pausal.png`):**
  - The filled words are: 1:1 לא עמד Fuchsia, ישב Aqua; 1:2 יומם ולילה Aqua; 1:3 ועלהו לא־יבול Fuchsia, יצליח
    Aqua; 1:4 לא־כן הרשעים Fuchsia, אשר־תדפנו רוח Aqua; 1:5 במשפט Fuchsia, בעדת צדיקים Aqua; 1:6 דרך צדיקים
    Fuchsia, תאבד Blue (end of aliyah).
  - **Every Fuchsia group ends at an ETNACHTA.** The reference's note said the OLEH VEYORED groups are Fuchsia, but the crops
    contradict it. The OLEH VEYORED words (1:1 רשעים, 60+71; 1:3 על־פלגי מים) are not filled, and neither is TZINNOR
    (1:1 הלך). Ours already left them White.
  - **Fixed: in Tehillim the sof pasuk group takes only the MERCHAs before the silluq.** 1:1 ישב, 1:3 יצליח and 1:6
    תאבד are filled alone, after a MUNACH. 1:2, 1:4 and 1:5 take their MERCHA. The words before such a group form a
    white group of their own (`SILLUQ_LEAD`). The ETNACHTA group still takes a MUNACH (1:6 דרך).
  - **This also corrects our Psalm 150 fixture,** which had been misread: `m6-ps150-a-highlight-groups-a.png` shows 150:2
    כרב and 150:3 בנבל (MUNACH) unfilled. `tests/fixtures/m6/observed.ts` now has 150:2 FFWWA (was FFWAA) and 150:3
    WFFWWA (was WFFWAA). `scripts/m6-colors-e2e.ts` passes, and goes red with `--break=groups`.
  - UNVERIFIED: since group Play follows these groups, a group play from such a MUNACH now ends at the MUNACH.
- **The 12 colour names are the full list: CONFIRMED.**

## 2026-12-04, more chunks than closers: Isaiah 66:18, Song 8:13 (bead tt-z63; reference msg 50766; `shots/c9c/isaiah66-18/`, `song8-13/`, SHA256SUMS checked, 57 and 44 OK)

These were read the same way as the tt-c9c crops above. Every step was checked in stacked crops: Isaiah 66:18 steps 0–9,
Song 8:13 steps 0–6. They are now in `tests/fixtures/c9c-spans.json` (keys `isa`, `sos`) and
`tests/unit/c9c-spans.test.ts`. The new cases go red with REVIA and ZAKEF_KATON removed from the candidates.
`scripts/en6-shots.ts` checks them in the browser. Side-by-sides: `docs/evidence/z63-isaiah66-18-t004.png`,
`z63-song8-13-t000.png`.
- **Isaiah 66:18 has three phrases, each with its own span. Ours already produced them** (the batch-c9c note "3 chunks,
  1 phrase" was wrong, because the ZAKEF_KATON and ZAKEF_GADOL are candidates too):
  - ואנכי מעשיהם ומחשבתיהם (steps 0–2) = "For I know their works and their thoughts:". The reference's note said "the first
    two words", but t002 still greys this phrase, three words.
  - באה לקבץ את־כל־הגוים והלשנות (3–6) = "the time comes, that I will gather all nations and languages;". The
    ZAKEF_GADOL באה does not split it.
  - ובאו וראו את־כבודי (7–9) = "and they shall come, and shall see My glory.".
- **Song 8:13 has two phrases. Ours already matched:** היושבת בגנים (steps 0–1, at the REVIA) = "You who dwell in the
  gardens,"; חברים מקשיבים לקולך השמיעני (2–5) = "with friends in attendance, let me hear your voice!".
- **Side observation, not matched:** v6's English pane repeats 8:13's English after 8:14 ("14: … 13: You who dwell in the
  gardens, …"). Its Hebrew pane has no repeated 8:13. Ours shows 8:13's English once.
  - The repeat comes from a placeholder row in readings.jsonl (idx 12112: sos 8:13, empty text, the xlat). Such rows
    end most books; some hold 'PPP' or a real verse's English (isa 66:18, neh 8:11).
  - Matching it means an English-only paragraph with no Hebrew line, in both layouts. Which placeholder rows v6 shows is
    UNVERIFIED: we have no shot of Isaiah's end, and the Torah books' 'PPP' rows are not checked. Bead filed.

## 2026-12-04, Torah words with no melody notes (bead tt-1vl; existing captures only, no new reference material)
Sweep: Common Melody / Torah, Gen–Deut chapter by chapter (`tests/corpus/no-notes.test.ts`). At the bead's filing
(2aeb7d5) 31 lettered words had no notes. Today 20 do, all read prefixes (group C); pure ketivs (55) are not read.
| Group | Words | What the original does (capture) | Ours |
|---|---|---|---|
| A: the verse's silluq written 95 (no 75) | gen 41:9 w8 `HA/Y.O95WM00`, exo 7:23 w6, lev 21:18 w13 | Sung as SILLUQ with `.` and the closing rest, **in Psalms only** (m506 Ps 95:9, 148:12, Sephardic - Syrian). No Torah capture covers these words. | S3 (`units.ts wordUnits`, since 5edaf32): sung as SILLUQ. Torah UNVERIFIED: reference request js-verification-batch-2 item 1 (Mikeitz Kohen). |
| B: the Decalogue's `00]L` inside a row | exo 20:13 w1/w4/w7, deu 5:17 w1/w4/w7 | m663-4 marks 4997–5016: `L 'O … T IY R … 'AH CH.` `[JH<978,>-]`, then the same after v'lo tinaf and v'lo tignov. Each short commandment ends its own verse. m553c marks 550/577/657: Ex 20:2, 20:3, 20:4 (no `00`) end with no `.`, so 20:2–6 run as one verse. **The original sings the one text in the data, and that text is the upper accentuation (ta'am elyon): one verse per commandment.** There is no second (lower) text to choose. | S5 (since 9648e6f): byte-gated on m663-4 Deut 5:17 (`speak-m663.test.ts`) and, since reference b88, on Exo 20:13 itself: b88-8 (custom Torah EXO20:12-20:14, Common Melody, marks 0..152) byte for byte, lo tirtzach / lo tinaf / lo tignov / lo ta'aneh each ending its own verse (`speak-b88.test.ts`). **Captured.** |
| C: a read prefix before a maqaf and a ketiv (K1) | 20 words: gen 33:4 w5 `(AL-*CAW.F)RO/W`, gen 34:3 w5, 34:12 w10, 36:5 w2, 36:14 w10, 39:20 w8, exo 21:8 w3, 22:4 w5, 35:11 w5, lev 9:22 w2, 11:21 w8, 21:5 w0, 25:30 w9, deu 2:33 w6, 22:21 w1, 22:24 w9, 22:25 w3, 27:10 w5, 32:13 w1, 33:9 w8 | The prefix is sung, as pre-tonic syllables of the qere: m461 Deut 33:9 marks 414–418, m671-1 Ex 21:8 (`):A$ER-*LO) **L/OW`), m663-2 1Sa 20:38. **The chant does not drop it.** Which pane word is highlighted while it is sung: no capture. | K1/K2: its notes are events of the qere word, so the pane's עַל־ is never highlighted and the staff puts AL under the qere. The highlight and staff are UNVERIFIED: reference request js-verification-batch-2 item 2 (Gen 33:4). |
| D: the inverted nun | num 10:35 w0, 10:36 w7 `N]8` | No letters. No capture of Num 10:35. | Nothing is sung and there is no rest. UNVERIFIED: reference request item 3 (B'ha'alotcha Shishi). |
The sweep gate pins the set (the 20 prefixes, 55 ketivs, 2 nuns; A and B close on SILLUQ). It went red on the 2aeb7d5
engine (9 words unsung, A and B) and is green now.

## 2026-12-04, batch 2: Torah no-notes words in the original (bead tt-1vl; reference msg 50819; `speak/b2/` 5 OK, `shots/b2/` 17 OK against SHA256SUMS)
Common melody, Diaspora, annual cycle, baseline prefs, every tab ticked. Byte gates in `tests/corpus/speak-b2.test.ts`
(copies `tests/fixtures/golden/b2-*.txt`, sha256 pinned), all through the app's Play path (`readerChant`).
| Capture | What the original does | Ours |
|---|---|---|
| b2-1-mikeitz-kohen (20-Dec-2025 Mikeitz+RC line, Kohen, whole-tab Play, marks 0–9051; shot 1-mikeitz-kohen-opened) | Group A in Torah: Gen 41:9 `HA/Y.O95WM00` ends at marks 508–514 with `.` and JH978, as a SILLUQ. | Byte-identical with no change (S3). |
| b2-1b-emor-levi (2-May-2026 Emor Shabbat, Levi, marks 732–6640; shot 1b-emor-levi) | Lev 21:18 ends at marks 853–856, the furtive patach its own mark carrying the `.`. Also: Lev 23:21 `B.:/KFL-MOW$:BO71T"Y/KE73M` (marks 4042–4043) sings the mercha's BO **unstressed** (`V O`, `O`), the tipcha's KE stressed. | Was `'O` on 4042–4043. **S4e** (`stress.ts isSecondary`): a mercha (71) before a tipcha (73) later in the same sub-word is secondary. Four such words in the data (Eze 36:25, Jer 8:18, Song 6:5 UNVERIFIED). Widened to "71 before any later accent", it broke m506 Psalms 92:3, 98:3, 104:3, 106:38, so it stays narrow. Now byte-identical. |
| b2-3-bhaalotcha-shishi (6-Jun-2026 B'ha'alotcha Shabbat, Shishi, marks 4512–7924; shots 3-picker, 3-shishi-opened) | Group D: nothing stands for the inverted nuns. 10:35 ends `.`+JH978 (4574 starts 10:36), 10:36 the same (4604 = 11:1). Also: Num 11:26 `HF/)O92H:EL/FH` (mark 6383): with two post-tonic syllables, the first (chataf HE) sings **122 ms** (t.), where the stressed `'O` has code 6 (e.). | Was 163 (s). **R-PT-SHORT settled** (`allocate.ts` A11): the earlier post-tonic syllable's duration is Round(d × 5/4) × 3 (× 3 on a shewa), not d × 3. For code 6 that is 8 × 3 = 24 → t., where 6 × 3 = 18 → s. The four earlier captures fit both. Now byte-identical. |
| Gen 33:4, Vayishlach 6-Dec-2025 Shabbat, Sh'lishi (shots 2-step-back-1…6, 2-qere-selected, 2-text-33-4, 2-play-burst-f00/16/22) | Group C. Word stepping has a **separate stop for the read prefix עַל־** between וַיִּפֹּל and the qere צַוָּארָיו. The status reads `(GEN 33:4) Trope:` with nothing after it, and no box is drawn in the text or the staff (2-step-back-5). The staff labels the qere's notes `al - tza - va - rav`, and with the qere selected its box starts at `tza` (2-qere-selected). "Play to end of Verse" **from the qere** (b2-2-qere-to-end-of-verse): marks 1948–1962, so AL (1947) is **left out**. **From the prefix's stop** (b2-2-blank-trope-step-to-end-of-verse): marks 1943–1962. Its first bytes are `[:index mark 1943][V <0,138>AH…` = VAYIPOL, so it starts at the **word before the stop**, with AL at 1947 included. The burst (2-play-burst-f00) shows וַיִּפֹּל boxed as it starts. | The prefix was already a stop in `wordOrder` (it has letters and a colour group). Now: its status trope is empty (`StatusBar.statusTrope`: `''`, was `(none)`), and it gets no box (`readerPlay.ts isReadPrefix` in `ReadingView`). The qere's lent syllables carry `lent` (`events.ts` → `staff/model.ts` → `staffGeometry.ts` Hit). `wordBox` leaves them out. `playFrom.ts playCall`: a start on the qere skips its lent notes, and a start on the prefix stop starts at the previous word's first note. Both strings are byte-gated. `no-notes.test.ts` checks all 20 prefixes: each is a stop and only the lent syllables are flagged. UNVERIFIED for the other 19 (same structure); also "Play selected Word" on the prefix stop (ours: VAYIPOL + the qere). |
| Vayishlach's Chamishi tab `GEN33:21-35:11` (2-picker Details; Gen 33 has 20 verses) | The tabs before it play; the marks of b2-2 are counted from Kohen. | Our Play failed outright, because the call is built from every ticked tab and this range cannot be read. `readerChant` then ended the call before an unreadable LATER tab. **Superseded by batch 3 below (tt-0h6)**: the range clamps to 34:1, and the stop-before code is gone. |

## 2026-12-04, batch 3: Vayishlach's Chamishi GEN33:21-35:11 (bead tt-0h6; reference msg 50835; `speak/b3/` 4 OK, `shots/b3/` 4 OK against SHA256SUMS)
Vayishlach 6-Dec-2025 Shabbat, Common melody, Diaspora, annual cycle, baseline prefs, every tab ticked. Byte gates in
`tests/corpus/speak-b3.test.ts` (copies `tests/fixtures/golden/b3-*.txt`, sha256 pinned), through `readerChant`.
- **R-RANGE-CLAMP.** sedrot.xml gives Chamishi as `GEN33:21-35:11`, but Gen 33 has 20 verses. The original keeps the label
  as written: "Chamishi / Gen. 33:21-35:11" in the tab row (2-chamishi-tab) and `Chamishi: GEN33:21-35:11` in the
  picker's Details (0-picker). It **reads the range as 34:1-35:11**: the tab opens on GEN 34:1 (status `(GEN 34:1)
  Trope: MAPACH`), with the 33:20 line above it as context.
- Ours: `clampRange` (`src/core/catalog/range.ts`), applied inside `expandRange`, so the tab's rows, Play, Print and
  Export all read the same rows. **A range start past its chapter's last verse means the next chapter's first verse.**
  Labels use the range as written (`Part.range`). A range the user types into a custom reading is still held to real
  verses (`custom.ts rangeProblem`). A start missing inside its chapter, or with no next chapter, still throws, and so
  does a missing end. None of these occur in the data, and `readerChant` then fails the whole call (the safe fallback).
- **Scan** of every range attribute of every option of all 95 readings (4,503 ranges, haftarot included):
  `GEN33:21-35:11` is the only start past its chapter's end. **No range ends past its chapter's end.**
  `tests/corpus/catalog.test.ts` gates this against `data-rulings/known-data-issues.json#clampedRanges`, and
  `#catalogRanges` (ranges that do not expand) is now empty.
- b3-chamishi-to-end-of-aliyah: "Play to end of Aliyah" from Chamishi's first word gives marks 2811–5187, 34:1-35:11
  (42 verses). b3-rvii-to-end-of-aliyah: the same from R'vi'i's first word (33:6) gives marks 2034–2809. It stops at
  33:20 and does not run into Chamishi. In the whole call, mark 2810 is the pause between the tabs (`[JH<978,>-]`). b3-vayishlach-chamishi and -rvii: toolbar Play
  on the tab runs to the end of the call, 36:43, mark 8084. All four are byte-identical. With the old stop-before code,
  three of them fail (Chamishi errors, and R'vi'i's whole call stops at mark 2809).

## 2026-12-04, batch 4: barlines, Eichah's repeat on the staff, staff pitch, English-only rows (beads tt-c57, tt-p91, tt-ow6, tt-b16; reference msg 50887; `shots/b4/` 10 OK against SHA256SUMS)
Side-by-sides (ours left, chromium; 64 colours): `docs/evidence/b4-*.png`, made by `scripts/b4-shots.ts`.
- **Run-on (tt-c57).** The original's text and staff run on past a tab's end into the rest of the reading. Esther Ch. 1:
  1:22 ends with a dotted quarter rest, then "2:1 A-char" follows on the same system, and the text shows "(2) 1:" inline
  (1a). In B'reisheet, Sheini's 2:19 is followed by a red "Shlishi" and then 2:20, on the same system (1c). **A tab's end
  gets no barline.** Ours: no bar at a tab end (b4-1a). Our staff and text still stop at the tab's end (open, see below).
- **End bar (tt-c57).** Only the end of the WHOLE reading gets a double bar, and the rest of that system stays empty.
  Seen at the Noach haftarah's 55:5 (1b), Eichah's repeated 5:21 (3), Shir 8:14 (4a) and the RC haftarah's Section 2
  66:23 (4b). Ours (`decor.ts staffDecor`, `StaffClose`): a double bar on the reading's last tab, and at a Torah book's
  End of Book (batch 7, Vaychi Sh'vi'i 50:26; superseded by reference b55 R-EOB-NO-BAR: no bar at a book end inside the
  reading). None elsewhere, Psalms included. VERIFIED (reference b57): Simchat Torah's Chatan HaTorah, Deut 34:12, has no
  bar and runs on into Gen 1:1 (8 Torah styles).
- **Eichah's repeat on the staff (tt-p91, 3).** 5:22 ends its system with a quarter rest and no bar. The repeated 5:21
  starts a NEW system labelled "R2" (bold maroon, like "R1"). That system ends with a dotted quarter rest and a double
  bar. Ours (b4-3): the Ch. 5 staff draws the folded repeat on a new system with "R2" over its 5:21 label (`decor.breaks`,
  `layout.ts`), and the end double bar comes after it. The repeat's index marks follow the tab's, so the highlight
  follows it while it is sung (App `againEv`). **SUPERSEDED (reference b58, R-REPEAT-RUN-ON):** the "new system" was the
  b4/3 shot's row ending at the margin. f58-lam5-rosenjts-staff35.png shows 5:22's dotted quarter rest, then "R2" over
  5:21 on the SAME system. Ours now: the repeat is a marker like a tab start, no forced break (`decor.markers`).
- **Staff pitch (tt-ow6, 2 crop).** Isa 54:1–2, read note by note (69 notes): the original writes each note at the
  style's **PITCHBEND** (semitones), **spelled with flats** (C D♭ D E♭ E F G♭ G A♭ A B♭ B). The haftarah Common Melody
  has -7: token `a` gives "Ro" D4 (ours had A4), `F` gives B♭4 at "bim", and `D-` gives G♭4 at "Har-chi". Esther
  (Binder: No detours) has +4 (m3d: Est 1:2 `d` gives G♭4, not F♯4). Torah Common Melody has 0 (unchanged). **Naturals:**
  there is no key signature and there are no measures. Every altered note carries its ♭, even a repeated one: m3d
  draws the ♭ again on both G♭4s of "sei … to". A plain note whose staff position last held an altered one gets a ♮
  ("chi" G4 G♭4 ♮G4; Est 1:3 "nat" ♮G4). A system start does not reset this (m3d: ♮G4 as a system's first note). Ours:
  `model.ts staffPitch(token, bend)` and `markNaturals`, pinned in `tests/corpus/staff-pitch.test.ts`. With no bend the
  token's spelling is kept (no staff with a sharp seen). The naturals apply to every type: UNVERIFIED for Torah.
- **English-only rows (tt-b16).** A readings.jsonl row with empty Hebrew and a real translation shows only in the English
  pane, inline, with no Hebrew and no staff. **Shir 8 (4a):** "14: Flee away … On the mountains of spices! 13: You who
  dwell …" sits in 14's row. The staff ends at "v'-sa-mim" with a double bar. **RC haftarah (4b):** Section 1 stepped to
  its end runs on into Section 2. After 66:24 there is a blank gap (the `PPP` 66:25 row). Then one row beside the
  repeated 66:23 holds "18: For I know … 23: It shall happen …". Rule (ours, `store.ts englishOnly`): such rows right
  after a tab's last row join the English of the next verse shown. That is the next tab's first verse (`before`), or,
  on the reading's last tab, they go after its last verse (`after`). The Torah books' `PPP` translations are not
  English. Neh 8:11 after NEH8:9-8:10 (the last tab) follows the rule: UNVERIFIED. Ours shows "(66)18: … 23: …" on the
  Section 2 tab: the 18 is the view's first verse, because our text does not run on.
- **Not copied:** with the last word selected, v6 highlights 18's third span ("and they shall come, and shall see My
  glory.") for 66:23's word (4b). That is a v6 quirk. Our English-only text has no phrase and is never highlighted.
- **Open (tt-c57): the run-on itself.** Our text pane and staff draw one tab (plus its folded repeat). Running on would
  mean drawing every following tab's rows after the shown tab's. It would touch:
  - the row model (`tabRows`) and the word keys (`verse` indexes a tab's rows);
  - selection and the arrows across tabs, and which tab is current as you scroll or step;
  - Play's start and follow;
  - the staff's index marks (each part's marks counted on), the markers ("Shlishi") at each tab start;
  - the End of Aliyah colouring, and Print.
  It is not cheap, so it was not done.

## 2026-12-04, Tutor test boxes: outline colour (bead tt-qe5; reference msg 50739; `shots/gea/10C-7box-before-play.png`, `10C.png`, `2C-highlight-on.png`)

- **Observed (pixels sampled at 1:1, not the scaled view):** the outlines do not alternate. Every box is the same:
  1px black top and bottom edges (a grey anti-alias row inside them). The left and right edges are a ClearType fringe,
  orange then blue (left edge (206,124,43)+(8,45,125), right edge (173,88,11)+(8,81,166)), the same on all 7 boxes in
  10C and all 4 in 2C. A box is about 20 × 22 px on the 32px exercise line, 37 px apart. The blue/brown and red/blue
  "alternation" in a scaled-down view is those fringes aliased by the downscale.
- **Built:** `.tt-sq` (src/ui/tutor/tutor.css) is a `1px solid #000` outline, 0.56em × 0.62em (was 2px #333,
  0.6em square). Test: tests/unit/tutor-box-outline.test.ts (all boxes share the one black 1px outline; it fails on
  the old rule). We do not copy ClearType fringes.
- **Left different (bead tt-151):** in 2C-highlight-on (trope group colours on), the current box sits on a darker
  magenta (191,108,191) and its outline is drawn LIGHT (about (253,229,224)/(203,184,244)). In 10C (grey selection) it
  stays dark. Ours: black on every box.

## 2026-12-05, Tefillah Trainer 2.1's prayer staff (bead tt-co6; browser E2E pass, `scripts/prayers-e2e.ts`; `shots/tef21/demo-shabbat-avot.png`)

- **Observed:** the staff under the text has NO verse labels ("1:1"); a syllable with a nusach symbol has the symbol
  (teal) just before its transliterated lyric on the lyric line ("◁A-do-nai", "□u-fi", "◀Ba-ruch", "∪e-lo-hei-nu",
  "●vei-lo-hei"); red phrase bars stand on the lyric line after a phrase's last word; the grey selection box covers
  the selected SYLLABLE's note and lyric ("A"), not the whole word.
- **Built:** no verse labels (core/staff/decor.ts `labels: false`, ui/prayers/staff.ts PRAYER_DECOR); the known
  symbols before their syllable's lyric, in the lyric's colour; a tag with no known symbol adds nothing.
- **Left different:** the symbols' teal colour; the red phrase bars on the staff (not drawn); our grey box covers the
  whole word (the reader's staff's rule).

## 2026-12-05, batch 5: Psalm codas re-captured (bead tt-ra6; reference msg 50921; `speak/b5/` 5 OK, `shots/b5/` against SHA256SUMS)

- **Observed:** Psalm 106, "Tehillim Book 4", Psalm 148 and Psalm 41 ("Sephardic - Syrian", the default) each end on
  their own last word with `.` and JH1304; no coda. Psalm 41 ends "amen ve-amen" with no repeat. The four strings are
  byte-identical to batch m506's (`tests/fixtures/golden/m506-*`), so the coda is Psalm 150 only (P8, docs/M5-GATES.md).
- **Built:** nothing new (already gated as m506); the SHA256s pinned in tests/corpus/speak-m5-gates.test.ts.

## 2026-12-05, batch 5: picker reopen, later-verse label, holiday titles, "[Genesis ]" (bead tt-yhk; reference msg 50921; `shots/b5/yhk-*`)

- **Reopening Readings (yhk-1a, 1b):** after opening Vayeitzei 21-Nov-2026 plain "Shabbat" from the picker, Readings
  reopens on the UPCOMING Shabbat, Vayeishev 5-Dec-2026 "Shabbat: Chanukah Day 1", not on Vayeitzei's row. So gv/1d's
  rule was not about the special Maftir. **Built (R-PICKER-REOPEN, re-derived):** the open reading's row is preselected
  only when it was NOT opened from the picker (picker-breisheet-shabbat.png: B'reisheet open at launch → its row);
  opened from the picker → the centre row (picker.ts openingReading, App's pickedReading). **UNVERIFIED:** "opened from
  the picker" vs "the open reading only on the picker's first open in a session" (both fit the three captures).
- **"(Reading continues with a later verse:)" CONFIRMED (yhk-2a..2c):** Tenth of Tevet Public Fast Day's Levi EXO34:1,
  Yitro's haftarah Section 2 ISA9:5, Vayigash triennial year 1 with "Use annual maftir" GEN47:25. Ours already did
  (layout.ts continuesLater); now tested (tests/corpus/text-layout.test.ts).
- **Titles CONFIRMED (yhk-3a..3d):** Purim → "Purim"; Rosh Chodesh (Kislev) → "Rosh Chodesh"; Pesach haftarah Day 1 →
  "Haftarah: Pesach Day 1"; Pesach Torah Day 1 → "Pesach: Diaspora - Day 1 (Weekday)". Ours already did (recentLabel).
- **Book heading:** "[Genesis ]" has a space before the bracket; "[Exodus]", "[Isaiah]", "[Joshua]" do not. A
  Genesis-only quirk, copied (books.ts bookHeading).
- **Not followed up (yhk-3c):** the Pesach Day 1 haftarah (Joshua, 4 sections) is drawn without vowels and with only
  some trope marks. Cause unknown (a What-you-see setting left on, or the data); asked of the reference.

## 2026-12-05, batch 5: tutor leftovers (bead tt-sml; reference msg 50921; `shots/b5/sml-*`)

- **Next exercise** never re-shows the current item (53 transitions, 0 repeats). Ours already never does.
- **Group colours after Play (sml-2):** with "Highlight trope group colors" on, the words revealed after Play keep the
  boxes' fill (fuchsia on 2C), the word sung last darker (191,108,191). **Built:** TutorView wordBg (the revealed word
  `0.i` takes box i's group colour); with the colours off, the grey selection as before.
- **Tutor dialog (sml-4a..4d):** fresh, nothing selected. Open with nothing selected CRASHES the original
  (OutOfBoundsException, sml-4b/4c). **Deliberate difference:** ours does nothing. Picking a tutorial selects its first
  lesson, "Tips" (ours already; now tested).

## 2026-12-05, batch 5: the Haftarah blessings (bead tt-hy8; reference msg 50921; `shots/b5/hy8-*`, `speak/b5/b5-hy8-H18P-exercise-play.txt`)

- H18P = "Blessing after Pesach Haftarah reading" (Haftarah Tutorial).
- **First open (hy8-1, hy8-4):** an info box naming the style it set, the same dialog as TorahBlessing's:
  HaftarahBlessing "Ashkenazic - Schleifer"; TorahBlessing "Ashkenazic - Binder". **Built:** OBSERVED_DEFAULTS
  HaftarahBlessing (was the file's first, the same style, UNVERIFIED); the dialog's text tested.
- **Drawing (hy8-2):** `],` is a comma after the word ("יְהוָה,"); `V:nn` the sof pasuq (`:`), as before; no trope
  marks. **Built:** TUTORIAL_BRACKETS `,` → 'comma' (render.ts). `].` (twice in the data, no shot) stays undrawn.
- **Chant (b5-hy8-H18P-exercise-play.txt, all 10 lines, 470 marks):** `],` adds NO rest. A JH326 rest follows every
  word whose code has `l` (Vl..), with or without `],`. Lines ending `P?` close with `.` and JH978; lines without P end
  with JH978 and no `.`. **Gated** (tests/corpus/speak-tutor.test.ts "H18P"): the rest/line-end sequence HARD and
  equal as built; the notes between them RATCHETED (5 of 49 runs one note off, first differing mark 15; causes not
  analysed).

## 2026-12-05, cheap batch (branch `cheap`): small visible gaps

- **About box (tt-f6r), OURS:** a toolbar "About" button next to "? Help" opens a dialog (AboutBox.tsx) listing the
  three fonts and their licences (links into public/fonts/LICENSES), the Culmus source offer (GPL 2 §3), TimGM6mb and
  spessasynth with their licence files (public/soundfont), and DECtalk as research use only. None of the original's
  About text (vendor branding, registration) is reproduced. Placement UNVERIFIED (the original's is in its Help menu).
  Tested: tests/unit/about-box.test.ts (every shipped licence file linked; no branding).
- **Splash screen: not built.** No shot of the original's launch splash exists in shots/ (searched for splash, launch,
  startup) and data/media has no splash image. Question for the reference.
- **Tutor test box outline on a group colour (tt-151):** with "Highlight trope group colors" on, the selected box's
  outline is light (#fde5e0, the 2C-highlight-on sample (253,229,224)); every other box, and the selected box on the
  grey selection (10C), stays black. **Built:** `.tt-box.sel.grp .tt-sq` (tutor.css), `grp` set when the colours are
  on and the box has a group. UNVERIFIED for group colours other than fuchsia (one shot). Tested:
  tutor-box-outline.test.ts, tutor-view.test.ts.
- **Paragraph layout size (tt-9rc): fixed, not fitted.** Measured at 1:1 (dark-pixel row profiles of the text): Eichah
  5 at full width (b4/3, column ~1560px), the Noach haftarah at full width (b4/1b) and Eichah 1 beside the English pane
  (5ny/b1, column ~1010px) all have the SAME line pitch, 62px, and the same letter body (top to bottom stroke 13.5px).
  The lined layout at those two widths is fitted (Esther 1 125px pitch, 28.5px body at full width; 84px beside the
  English). So the original's paragraph size does not follow the column: it is fixed, 0.48 of Esther's full-width
  fit. In our calibration (COLUMN_EM 26.82: 58.5px at a 1570px column) that is 28px. The bead's "as large as Esther's"
  does not hold in the shots: Eichah is about half Esther's size. **Built:** `.hebrew.para` 28px (was 25), line-height
  2.2 (62/28); see.ts hebrewPx 'para' = size × 28/30. Justified lines as before. Fitting to the column (the brief) was
  NOT done: at full width it would give ~58px, twice the original. m5-panel-e2e check C now also checks Eichah and
  Ruth at 28px (not run: no browser this pass). The haftarot use the same layout (b4/1b agrees). Whether the user's
  "Display Hebrew font size" scales the original's paragraph text: UNVERIFIED (ours scales it).
- **Prayer staff marks (PRAYERS.md §8, demo-shabbat-avot.png at 1:1):** the nusach symbols are (0,127,127); the phrase
  bar after "t'hi-la-te-cha." is (192,49,7), 1px wide, y 545–562 with the lyric baseline at ~568 (17px tall, its foot
  ~6px above the baseline), at the x of the rest that follows the phrase. **Built:** Staff `lyricMarks` (a leading
  nusach glyph in a teal tspan), `phraseEnds` (a red bar per EOP word: at the rest after it, else 4px after its last
  syllable), `currentSyl` (the grey box on the selected syllable's notes only, when nothing is sung). Tested:
  tests/unit/prayer-staff-marks.test.ts. The bar's place where the EOP is on a note (no rest after): UNVERIFIED.
- **2009-only prayers (Tefillah Trainer 2.1's data):** only-in-2009.txt compares names case-sensitively; one of its 47
  (5.1.1.215.3.3a_Chol_Mincha_Cons_Gevurot_melody_Pent.xml) is the 2014 copy's `…_Melody_…` file, which the 2014
  services name, so it is not 2009-only on Windows. **Built (OURS, UNVERIFIED):** the other 46 as the "2009 edition"
  prayer book's one list (PRAYERS.md §8). 29 of them carry 2.1's own display names from its services.json.
- **Intro on exports (tt-4lj), OURS, UNVERIFIED:** Intro.mas is a plain WAV, 16-bit PCM mono at 11,025 Hz (521,302
  data bytes), the export's own format. The Export dialog's "Add intro" (off by default) puts its PCM first: "00
  Intro.wav" ahead of track 01 in the zip, or the start of the single WAV (exportAudio.ts wavPcm, INTRO_TRACK). Tested:
  tests/unit/export-intro.test.ts. Whether the original's iTunes export does this is unknown (it crashes under the reference).
- **tt-eys (WordInfo.tip): skipped.** Nothing sets WordInfo.tip yet, so there is nothing to show.
- **Browser pass (cheap batch, port 5187):** `scripts/cheap-batch-e2e.ts` all PASS: About lists and serves every licence
  link; 2C with colours: the selected box outline (253,229,224), the others black; Eichah 28px with and without the
  English pane; the prayer staff's symbols (0,127,127), 5 red bars, the box 24px wide (one syllable); the 2009 book's
  list opens two 2009-only prayers from /content/tftr2009; no console errors. m5-panel-e2e (check C at 28px) and
  prayers-e2e: all pass.
- **Doubled segol/telisha (tt-woc; owner request "both like the original. we could add a setting?"):** built. By default
  the stress copies 31/24/44 are drawn (U+0592/U+05A9/U+05A0) and the positional copy (01/04/14) grey in every mode, the
  stress copy taking its accent's pausal colour (31 red, as Gen 1:7; 24 green, 44 orange UNVERIFIED). "Show doubled
  accents once" (What you see, off by default, saved) draws each once, as WLC. The WLC check (`npm run check:wlc`)
  renders with doubledOnce and passes; with both copies it fails (6 new sample diffs, 5 categories), shown once.
  NOTATION-RULINGS.md notes the override; the rulings JSON keeps `invisible` (the WLC reading).

## 2026-12-05, staff layout against the original's staffs (bead tt-3k0; existing shots only: `m3a-breisheet-gen1_1-3-staff.png`, `m3c-psalm150-staff.png`, `6nr/8-spaces-0.png`, `8-spaces-5.png`, `b4/1c-breisheet-sheini-end.png`)

Measured in the screenshots (page px at 1600x1200; the staff is drawn at our scale: staff lines 8px apart, systems 96px
apart, staff lines x 15–1577):
- **Systems break inside words.** m3a: system 1 ends "ha - y' - tah to -", system 2 starts "hu"; system 2 ends "1:3 Va -",
  system 3 starts "yo - mer"; system 4 starts with the rest after "ki - tov". b4/1c: a system starts with a melisma's
  "__". The cut syllable keeps its hyphen at the system's end. Nothing hangs a slur in from the left of a system (b4/1c).
- **Each item is a body centred on its head and a trail.** Lyric centre to lyric centre (Arial 14 text widths): inside a
  word the gap between two syllables' ink is 18–19px with the hyphen centred in it ("ha - sha - ma - yim" 37, 39.5,
  38.5); short syllables sit 30–33px apart ("e - lo" 31.5, Ps 150 "ha - l' - lu" ~31), so a note's least body is ~12px;
  between words with no rest the gap is 22–26 ("ra | e", "tah | to", "__ | ha"); a word's last lyric to a rest's centre
  35–38, the rest's centre to the next lyric's left 19–20 (also before "1:2"); a dotted rest takes no more room.
- **A melisma's extenders take their syllable's spacing:** after a hyphenated syllable 33px apart ("V' - ha - a - __ __
  __ __ retz", "ru - __ __ ach"); after a word's last syllable 40px apart ("Va - yar __ __ __ __ __", "him __ __ __",
  "deil __ __", Ps 150 "sho __ __", "yah __ __ __ __"), i.e. a word gap each.
- **Spaces between words (6nr/8):** Gen 1:1 "shit → __" is 31, 47, 111px head to head at 0, 1, 5 spaces and "__ → rest"
  32, 42, 106: ~16px a space; "rest → ba" stays 28; inside-word melismas do not change ("a → __" 30 at 0 and 1).
- **Verse labels:** label left to the first lyric's left is 67–68px whatever the label ("1:1", "1:2", "150:1", "150:2");
  the label is 41px in from the staff's left. Labels are small bold grey (96,96,96), digits 9px tall.
- **Bars (m3c):** a bar is 12–13px before the next label / 21px before the next head; after a rest's centre 17.5 (half
  rest) or 23.5 (quarter rest). A row's bar at a system's start is 44px in (after the clef). The end bar's strokes are 4px
  apart (1315, 1319), the closing half rest's centre 4.5px before the first.
- **Ink:** staff lines black (0,0,0); lyrics Arial 14px (regular and bold); no beams (single flags), no key signature,
  no time signature, a treble clef on every system.

**Built (tt-3k0):** core/staff/layout.ts fills systems item by item (a label and a bar travel with their item; a repeat's
break still forces a new system) with body + trail spacing: NOTE_MIN 12 (w 15, f 13) + dot 5 + accidental 9, rest 21 +
trail 8, HYPHEN_ROOM 18, WORD_GAP 22, SPACE_WIDTH 16, LABEL_SLOT 67, BAR_SPACE 18 (inset 5), end bar 14px back into the
last item's trail. staffGeometry draws the cut syllable's hyphen after it. The staff lyrics are now Arial 14px (Liberation
Sans / Arimo / Helvetica fallbacks) as the original's, so our widths are its widths; staff lines black, verse labels
bold 11px (96,96,96). Gate: tests/corpus/staff.test.ts lays Gen 1:1– out at 1562px with Arial's advance widths
(tests/helpers/arial.ts): systems 1 and 2 break where m3a's do ("to" | "hu", "Va" | "yo") and system 1's 33 lyrics are
within 8px of m3a's (RMS ~4).

**Remaining differences (measured, not fixed):**
- m3a system 3 is ~35px narrower in ours by its end, so ours keeps the rest after "ki - tov" on system 3 where m3a starts
  system 4 with it: the extender spacing under accidentals / dotted 16ths ("yar __" 57px with a ♭ note, ours ~46) and
  each word-final extender ~2px short.
- The original's lyric is not always centred on its head (m3a "a" of ha-a-retz 5px left of its dotted head, "him" 4px
  right); ours centres every lyric.
- Bars after a half rest sit 6px closer than after a quarter rest in m3c; ours treats all rests alike. The closing half
  rest touches the end bar in m3c; ours leaves ~4px.
- 16th/32nd rests: ours stand higher on the staff than the original's (m3c "ha - l' - lu - hu 𝄿"), UNVERIFIED by
  measurement.
- In-browser check after the font change: NOT RUN (the one browser pass, before it, showed our PT Serif lyrics ~10%
  narrower than the original's Arial, so ours fitted "hu" on Gen system 1). The Arial widths are what the corpus gate uses.

## 2026-12-05, batches 6 and 7 (bead tt-6df; reference msgs 50991, 51002; `shots/b6/`, `shots/b7/`)

TT6 6.0.422 on baseline prefs, clock 5-Dec-2026 (Shabbat, Chanukah Day 1); TT2.1 = Tefillah Trainer 2.1.0045 Demo.
- **Readings opens on TODAY's row (tt-yhk, b6 yhk-r1/r2):** B'reisheet opened from Recent at launch; the first Readings
  open and the reopen after Cancel (pixel-identical) both select "Chanukah 5-Dec-2026 > 12-Dec-2026" (range
  15-Nov-2025 .. 25-Dec-2027), not B'reisheet and not Vayeishev 5-Dec-2026 (which sorts first on the same day).
  **Built (R-PICKER-REOPEN, replaced):** picker.ts initialRow: (1) the row whose dates run over the centre (today), the
  last such row on a tie; (2) else, on opening, the open reading's row unless it was opened from the picker; (3) else the
  first row on or after the centre. Consistent with gv/1d and b5 yhk-1a/1b (4-Dec-2026, which no row contains:
  Vayeishev 5-Dec-2026 by step 3) and picker-breisheet-shabbat.png (3-Dec-2026, no row: B'reisheet by step 2).
  **UNVERIFIED:** the tie rule (last), "contains" for a day inside a multi-day row (8-Dec → Chanukah), and step 2 itself
  (one older capture; on a day no row contains, does a reading opened from Recent get its row?).
- **3c (Pesach Day 1 haftarah) is not a bug:** fully pointed, small at 1:1 (b6 yhk-3c-zoom2x-jos3_5.png).
- **`].` in HaftarahBlessing (tt-hy8, b6 hy8-*):** H18Sb line 4 (`...V:61].?`) and H18P line 4 (`...V:61?`) draw the same
  Hebrew text: `].` draws nothing. On the staff the lyric under the last syllable reads "nu." in H18Sb and "nu" in H18P;
  the same shot shows `],` as "a-do-nay," in both. **Built:** translit.ts withPunct puts "," / "." after the word's last
  lyric syllable (tests/corpus/tutor-lyric-punct.test.ts). **Left different:** ours spells the name "a-do-nai", the
  original's tutor lyric "a-do-nay" (not changed: lyric spelling belongs to the staff work). Hebrew-lyrics mode: no
  punctuation added (UNVERIFIED what the original does there).
- **Tefillah Trainer 2.1 (tt-rpr; b6 rpr/, b7 7-*):**
  - *Calendar* (b6 rpr/calendar): "Hebrew Calendar", month grid, Location Diaspora/Israel (neither set), Close. A
    click or double-click on 10-Dec only bevels the cell; the Prayer options are pixel-identical after Close. **Built:**
    ours is view-only in prayers mode (double-click and Enter do nothing); the season/special-day setter stays as a
    port-only button "Use this day (port only)" (dashed outline, a title saying 2.1 does not have it).
  - *Motifs* (b6 rpr/motifs): the mode name is the Description split at "|" ("Weekday Amidah Mode" / "(Pentatonic -
    Amidah L'Chol)", "Weekday Minor Mode" / "(Study Mode Minor)", "Shabbat Amidah Major" / "(HaShem Malach - Shab.
    Amidah)"); Kaddish Yatom and Ein Keiloheinu (no Motif_Name): blank name, empty staves. **Built:** the two-line name,
    blank with no motif file (no message). **Left different:** 2.1's Play/Stop on the tab and one motif per short staff
    in a scrolling column (Weekday Avot: 8, then empty staves).
  - *Printing* (b6 rpr/print): no preview, the standard Print dialog; sizes 18 / 9. Print Hebrew (rendered via Wine's
    PS driver): maroon title English left / Hebrew right over a maroon rule, English left column, Hebrew right with the
    symbols, the conditional "Recite between Rosh Hashanah and Yom Kippur:" and its lines red, footer "<title>: [1] -
    (c) Copyright 2007 Kinnor Software, Inc. All rights reserved." **Built:** sizes 18/9 in pt, the title layout, the
    conditional instruction in its verse's colour (print), the tab's layout (Print options + three buttons, sizes
    right). **Left different:** no per-page footer. Print Prayer Music / Motifs: Wine could not print them (unknown).
  - *Phrase bar* (b7 7-phrasebar-*-2.5x.png): in the lyric row just left of the next phrase's first syllable ("|←Zoch-"
    after a rest and a barline; "ei-nu. |Mi" under a measure barline with no rest); after the last phrase under the
    final double bar. **Built:** Staff phraseBarKeys/phraseBars: left of the next phrase's first note (bx1 - 2), the
    last phrase's at the end of its last item; a next phrase on a new system gets its bar there (UNVERIFIED). Ashrei
    also has purple bars (not built). Tests: tests/unit/prayer-staff-marks.test.ts, tests/unit/prayers-view.test.ts.
- **Start-up About box (b7 1-splash-masked.png):** a window "TropeTrainer(tm) software: About" (the About box) appears
  3.4-4.9 s after the exe starts on 3 cold launches and is gone 6-7 s later, when the main window and then the
  Recently-opened dialog appear; a click, Escape or Return do not dismiss it. **Built (OURS, UNVERIFIED adaptation):**
  ui/Splash.tsx shows our About box's content (AboutCredits: no serial/name lines, no vendor branding) at start and
  closes it at the later of 7 s and the content being loaded; input does not close it, and it does not block the page
  (pointer-events none, no focus). What you see "Show the About box at start (this version)" (on by default) turns it
  off; `?nosplash` skips it, and under automation (navigator.webdriver: the E2E scripts) it shows only with `?splash`.
  Tests: tests/unit/splash.test.ts.
- **tt-151 generalised (b7 2-tt151-sofpasuk-cyan.png, 2-tt151-zakef-yellow.png):** with group colours on, the selected
  (first, right-most) box is the group colour x0.75 ((84,191,191) on cyan (112,255,255), (191,191,84) on yellow) with a
  white outline and its trope mark white. Re-reading gea/2C-highlight-on.png: the same 34 px of (255,255,255); its
  (253,229,224) was a ClearType fringe. **Built:** tutor.css .tt-box.sel.grp: outline #fff (was #fde5e0) and .tt-mk white,
  for every group colour (the background already was wordBackground's darker()). Tests: tests/unit/tutor-box-outline.test.ts.
- **Display Hebrew font size scales the paragraph text (tt-9rc, b7 3-9rc-*):** Eichah Ch. 1 at 20 / 30 / 40 and the
  Shabbat HaGadol haftarah at 30 / 40: line pitch 42 / 62 / 83 px (autocorrelation of the row profile), linear in the
  size; the title does not change (the space above the text grows a little with the size: not followed). This settles
  the earlier UNVERIFIED: ours already scaled it (see.ts hebrewPx 'para' = size x 28/30, the default 30 → 28px); now
  unrounded (40 → 37.33px, pitch 82.1 vs 83). Gated: tests/unit/para-size.test.ts (a fixed 28px fails at 20 and 40).
- **Doubled telisha (tt-woc, b7 4-woc-*):** both are drawn twice like segol: Gen 2:7 WA/Y.I24YCER04 (vayyitzer) black
  telisha qetana over the stressed yod, a GREY copy at the left (word-end) edge; Gen 1:30 14HF/)F44REC (ha'aretz) black
  telisha gedola over the stressed aleph, a GREY copy at the right (word-start) edge. Ours already did (DOUBLED_STRESS,
  markColor grey positional copy); now gated on both words (tests/unit/render.test.ts, shown red with 24 blanked) and
  the UNVERIFIED dropped. Still UNVERIFIED: the stress copies' pausal colours (24 green, 44 orange).
- **Status bar special-melody note (tt-eys, b7 5-eys-click-gen1_5-vayhi-erev.png):** clicking either half of Gen 1:5
  ויהי־ערב (the 8th word, the maqaf group as one) selects the group and reads "(GEN 1:5)   Trope: [On Simchat Torah:
  Chanted with 'Festive' melody.]   MERCHA" (the gap after "]" as wide as after ")"); לילה reads "Trope: ETNACHTA".
  The note is the style's tropedef MELODY TYPE="TIP" entry (LOC="GEN1:5" STARTWORD="8" ENDWORD="11", TIP with its
  final period). **Built:** wordInfo(..., tips) sets WordInfo.tip from melodyTips (the reader's click, the staff's,
  the sung word, a tab jump); StatusBar puts "]" and two spaces (our gap after the ref) before the trope.
  Tests: tests/unit/status-tip.test.ts. UNVERIFIED: the note with "Underline words with special melodies" off (ours
  still shows it).
- **Export: no Intro track (tt-4lj, b7 6-4lj-*):** after Add current text (B'reisheet: Shabbat) the list says "Exporting
  146 tracks"; the tree shows Levi, Shlishi, Revii, Chamishi, Shishi, Shvii, Maftir (no Rishon/Kohen node); Levi GEN2:4
  = 31, Shlishi GEN2:20 = 47, Maftir GEN6:5-6:8 = 143-146. No Intro anywhere; Export to iTunes stops with an
  OLEException (no iTunes). **Built:** our "Add intro" stays, relabelled "Add intro (port only)" with a dashed
  outline and a title saying the original has no Intro track (OURS, was UNVERIFIED). **Not followed:** 146 vs m704's
  150 with a Kohen node first, and GEN2:4 = 31 (Gen 1:1-2:3 is 34 verses): asked of the reference.
- **Side effect of the tt-hy8 lyric punctuation:** the prayer staff's lyrics now carry the texts' `],` / `].` too
  (Avot: "A-do-nai, s'-fa-tai tif-tach, ... t'-hi-la-te-cha."), as 2.1's staff shows them (b6 tef-printing-tab.png,
  b7 7-phrasebar-*: "nai,", "tach,", "ei-nu.", "mim."). The readings' Hebrew has no `],`/`].` (only their
  English, which is not lyric).
- **Browser pass (door67, port 5187):** `scripts/door67-e2e.ts` ALL PASS: Readings on 5-Dec-2026 opens on Chanukah (first
  open and after Cancel); the prayer phrase bar 4px left of "◀Ba"; Motifs "Weekday Amidah Mode" / "(Pentatonic - Amidah
  L'Chol)"; the prayer Calendar's double-click changes no option, "Use this day (port only)" shown; the splash stays
  through Escape and a click and goes at 8.8 s; Eichah 18.67 / 28 / 37.33 px at 20 / 30 / 40; the Gen 1:5 status note;
  Gen 1:30 / 2:7 telisha twice with the grey copy on ה / ר; no console errors.

## 2026-12-05, batch psalms: Tehillim Books 1 and 3, Psalm 119 speak strings (`tt-handoff/speak/psalms/`, owner request)

- Three captures (README.txt; SHA256SUMS all OK): Book 1 PSA1:1-40:18 (18,681 marks), Book 3 PSA73:1-89:53 (10,010),
  Chapter 119 (3,976); each one string with one `[JH]`, ending on the last verse's `.` note and `[JH<1304,>-]` (no
  coda). Gated in speak-m5-gates (docs/M5-GATES.md "Batch psalms"). The tab row: Book 1 shows plain chapter numbers
  1..40 with no tick boxes, Book 3 ticked tabs "Ch. 73".."Ch. 89" (shots/ps-book*-top.png); not acted on here.
- Rules found (docs/M5-GATES.md): R-PESIK-WORD (a paseq word with two accents: 70/71 + 63 + 05 rests s and heads its own
  group; 82 + 71 + 05 has no rest and its MERCHA and the SILLUQ after it sing DEFAULT); R-GALGAL-OLEH (93 + 60 on a
  word: the galgal keeps the stress, the oleh has none; 93 before another later accent is secondary); R-REVIA-KATON
  widened (a REVIA rests s before an oleh word with only MERCHA or ZARKA words between; a galgal word between keeps e.);
  R-SHEWA-PSALM-QAMATS (a qamats stressed by a munach or galgal is gadol: the shewa after it is vocal); R-MUNACH-MUNACH
  and R-TARCHA-SILLUQ (a munach before a later munach or etnachta of its word, and a tarcha before its word's silluq,
  carry no stress); R-PESIK-NEXT (a paseq word's next unit is the paseq: MUNACH + paseq before an ETNACHTA sings
  TROPE_GROUP=ETNACHTA).

## 2026-12-05, batch 8 (bead tt-5d9; `shots/b8/README.txt`, branch `door8`)

- **Picker tie-breaks (b8 1a/1b, clock shifted with a time-offset shim; B'reisheet opened from Recent each time):**
  3-Dec-2026 (a Thursday no row contains) selects "Vayeishev 5-Dec-2026" (middle "Shabbat: Chanukah Day 1"), the next
  Shabbat, NOT B'reisheet; 10-Dec-2026 (inside both "Chanukah 5-Dec-2026 > 12-Dec-2026" and "Rosh Chodesh Tevet
  10-Dec-2026/11-Dec-2026") selects Rosh Chodesh Tevet, the later row, middle "Chanukah Day 6". **Built:** initialRow
  drops the open-reading step door67 kept (and openingReading / fromPicker with it): today's row (the last that
  contains it), else the first row after the day. The older picker-breisheet-shabbat.png (B'reisheet 10-Oct-2026 on
  3-Dec-2026) is superseded. UNVERIFIED: a weekday holiday row before the next Shabbat (we take the first row of either
  kind; the reference's words are "the next Shabbat"). Tests: tests/unit/m7-picker.test.ts, tests/corpus/m7-dialog.test.ts
  (1a shown red: ours selected B'reisheet 10-Oct-2026); scripts/m7-picker-e2e.ts follows.
- **Export starts at the selected word (b8 2a-2e):** fresh launch (the first word selected): "Exporting 150 tracks", Kohen
  GEN1:1 = 1. With a word of Gen 1:5 (laylah) selected, Clear track list asks "Are you sure you want to delete all
  tracks?" (Yes), then Add current text: "Exporting 146 tracks" (150 - Gen 1:1-1:4), no Kohen node in the tree, Levi
  GEN2:4 = 31 (Kohen's Gen 1:5-2:3 counted as 1-30). This was b7's 146. **Built:** exportReading takes the selection's
  tab and verse (App: the earlier end of the selection; nothing selected = the whole reading); sections before it
  dropped; the section begun mid-way is `hidden` (no node, its tracks counted and rendered); Clear asks with
  window.confirm. Tests: tests/unit/export-tracks.test.ts, tests/unit/export-dialog-b8.test.ts (both shown red);
  scripts/export-e2e.ts checks the question. **Not followed:** 2e-after-clear.png still reads "Exporting 150 tracks"
  over the emptied tree (the original's status line is not refreshed by Clear); ours says "No tracks added for export".
  UNVERIFIED: whether the hidden Kohen tracks are exported (the original's export crashes under the reference).
- **`],` / `].` under Hebrew lyrics (b8 4):** with "Use Hebrew under music" the tutor's staff (H18Sb / H18P) is in Hebrew
  too, and `],` puts "," on the word's last syllable (line 1: וָה, לָם, מִים, רוֹת, ...), `].` puts "." (H18Sb line 4
  "נוּ׃." vs H18P "נוּ׃"); the mark is drawn at the syllable's RIGHT (4x zoom). **Built:** hebrewLyrics applies
  translit.ts withPunct (the SVG lyric runs left to right, so a trailing mark lands at the right); the tutor's
  exercise staff now follows the pref (exerciseStaff `hebrew`, extender "-->"), which it ignored before.
  Tests: tests/corpus/tutor-lyric-punct.test.ts (shown red).
- **Doubled telisha under pausal colours (b8 5, 3x zooms):** Gen 2:7 vayyitzer (24/04): the stressed copy GREEN, the
  positional grey; Gen 1:30 ha'aretz (14/44): the stressed copy ORANGE, the positional grey. Ours already did (colors.ts
  PROSE_LEVEL 24 green, 44 orange; markColor greys the positional copy); now gated (tests/unit/m6-paint.test.ts, shown
  red with 24/44 swapped) and the UNVERIFIED dropped.
- **A melisma cut by a system break (b8 8):** no slur on either side; the row ends on the first note and the next row
  starts with the continuation under "__", no slur from the left edge (Gen 1:5 "yom __", Gen 1:6 "y'-hi __"); inside
  a row melismas stay slurred ("e-lo-him __ __", "vi-hi __ __"). **Built:** staffGeometry.ts slurRuns drops a run whose
  first note is a continuation (begun on the previous row) or whose last note still slurs on (goes on to the next).
  Ours already drew no slur for the 2-note cases seen (one note each side); the change is for a longer melisma cut with
  two or more notes on one side (UNVERIFIED: none seen; the reference's words are "no slur on either side"). The prayer
  staff draws its systems the same way (UNVERIFIED for 2.1). Tests: tests/unit/staff-geometry.test.ts (shown red).
- **2.1 phrase bars (b8 6, correcting b7 7):** no purple bars; every phrase bar in Ashrei and Avot has the same pixels, a
  2-px pair #C03005 + #823082 (ClearType of one dark-red line); the purple was a downscale artefact. **Built:** the
  staff's and the text pane's bars both #c03005 (were #c03107 / #be2d05).
- **2.1, a phrase at a line start (b8 7, Ashrei "Gadol"):** the previous line ends on the phrase's last (slurred) note
  ("va-ed. __"), no bar at its end; the new line: clef, the eighth rest, a staff barline, then the red bar in the
  lyric row just left of "Ga" (as mid-line: "va-ed. __ rest | B'-chol"). **Built:** prayerDecor (ui/prayers/staff.ts):
  a single staff barline before each phrase's first note and a final double bar (the prayer staff drew no barlines
  before); layout's restWithBar moves a phrase-end rest to the next system with the barred note when they do not fit
  together. The red bar was already on the new line. UNVERIFIED: whether 2.1's rest would end a line when it fits
  alone; barlines elsewhere (measures); single vs double by EOP kind; the final double bar when the last word has no
  EOP. Tests: tests/unit/prayer-staff-marks.test.ts (shown red: the rest ended the previous system; the case met at
  many widths).
- **Status note with the underline off (b8 3):** with "Underline words with special melodies" unticked (no underlines in
  the text), clicking Gen 1:5 vay'hi-erev still reads "(GEN 1:5)   Trope: [On Simchat Torah: Chanted with 'Festive'
  melody.]   MERCHA". Ours: by construction (App's `tips` come from the style alone); UNVERIFIED dropped in
  wordInfo.ts; checked in the browser pass (scripts/door8-e2e.ts).
- **Ragged staff systems (b8 9):** TT6 does not stretch systems: the staff lines run the full width, the notes stop
  where they end (Rishon's right-most notehead/lyric per system anywhere from x=1529 to 1569 on a staff ending ~1575;
  9-scan/), and the reading's last system (Gen 6:8) is short: a note, a rest and the final double bar at the left.
  Ours already: layoutSystems fills item by item, drawSystem draws the lines to the pane's width. Gated in
  tests/corpus/staff.test.ts (shown red with the lines cut at the items' end).
- **Browser pass (door8, port 5187):** `scripts/door8-e2e.ts` ALL PASS: Readings on 3-Dec-2026 opens on Vayeishev 5-Dec,
  on 10-Dec on Rosh Chodesh Tevet (B'reisheet open); Export fresh 150 / Kohen first, from Gen 1:5 לילה: Clear asks, then
  146 tracks, Levi first, GEN2:4 = 31; the Gen 1:5 note with underlines off; the H18Sb tutor staff in Hebrew with
  וָה, לָם, מִים, רוֹת,; at width 1554 three systems start inside a melisma, none with a slur from the edge; Ashrei (the
  demo service) 19 staff barlines, phrase bars rgb(192,48,5) only, "Ga-dol" starting a line as clef, rest, barline,
  red bar (as 7-tef-line-start-zoom.png); no console errors.

## Reference batch 11 (2026-12-05, shots/b11/, TT6 6.0.422, baseline prefs)

- **b9 correction:** b9's psa22-26 capture did NOT start at the first word: its status bar read OLEH-VEYORED, the second
  word's trope (the click had selected תְּהִלָּתִי). The original does not skip the clicked word: the b11 22:26 capture
  from מֵאִתְּךָ starts at mark 671 and its marks 680–704 equal the b9 file. Gated: tests/corpus/speak-b9.test.ts (22:26
  from word 1) and speak-b11.test.ts.
- **Status bar, Psalms:** 22:26 מֵאִתְּךָ and 31:19 תֵּאָלַמְנָה (71 + 81]3, before an oleh ve-yored) read "Trope: MERCHA
  with REVIA KATAN"; 22:25's last word "SILLUQ". The melody is REVIA BEFORE=OLEH (docs/M5-GATES.md b11,
  R-BRACKET3-REVIA). Ours: not checked for the "MERCHA with REVIA KATAN" name (reference question: is it a tropenames3 name?).
- **Manage sections (Eichah):** clicking a chapter tab's tick box does not toggle it; it opens "Manage sections" (tree
  "Megillot: Eichah (Lamentations)" with Chapter 1..5 boxes, OK / Cancel / Help, "Check all boxes" / "Clear all boxes",
  "Hide sections by unchecking..."). With only Chapter 3 ticked, tabs 1, 2, 4, 5 show greyed with empty boxes, the pane
  shows Ch. 3 alone, 3:1's first word selected; toolbar Play numbers marks from 0 at 3:1 (gated: speak-b11).
- **Special-melody note from ATTRIB:** a word of a Spiro Eichah theme verse reads "(LAM 3:39)  Trope: [Use Theme C melody
  for this word.]  PASHTA" (lam3-39-status.png); the ketiv's read prefix עַל־ (no trope) reads "(LAM 3:39)  Trope: [Use
  Theme C melody for this word.]" with no name. Built: melodyTips makes the note from ATTRIB "Theme X" values;
  statusTrope keeps the note on a word with no trope (gated: speak-b11).
- **Arrow keys in RTL text:** Left arrow moves to the NEXT word, Right arrow to the previous one (ours already:
  readerPlay.ts hotkey, ArrowLeft = next).

## 2026-12-05, tt-tzv: Tehillim by Book tab rows (shots/b9/tabs-book1..5*.png, README.txt; reference msg 51070)

- **Observed:** Books 1 (40 tabs) and 5 (44) draw plain chapter numbers with no tick boxes, the tabs sharing the row's
  width (Book 1's about 40 px each, Book 5's about 36 px, at 1600 px); the current tab grey. Books 3 / 4 (17) draw
  ticked "Ch. N" tabs (about 80 px each), centred. Book 2 draws ticked tabs too, wider than the window, centred and
  clipped on both sides with no scroll arrows: Ch. 47..66 visible.
- **Book 2 has 32 tabs, not 31:** sedrot.xml's Book 2 is `R1="PSA41:1-72:20"`, so its tabs are Ch. 41..72 (the README's
  "42-72, 31" is one short). 32 tabs of 80 px centred in 1600 px hide exactly 6 at each end (41-46 and 67-72), which is
  what the shot shows; with 31 the hidden run would be 5 / 6. The current tab is Ch. 41.
- **Rule (ours, src/ui/AliyahTabs.tsx `plainTabs`):** a row of more than 32 tabs is plain: bare numbers ("Ch. 107" →
  "107"), no tick boxes, the tabs stretching to fill the row. Ticks: a plain row has no tick box, so Manage sections
  is not reachable from it and every chapter stays ticked (Play chains through all of them). UNVERIFIED: the cut-off
  between 33 and 40 (no catalog option has 33-39 tabs: counts above 31 are only 32, 40, 44, Tehillim by Book and
  Hoshana Rabbah's copies of it); whether the original offers Manage sections for a plain-row reading some other way.
- **Deliberate difference:** Book 2's row is not clipped here: ours stays left-aligned and scrolls (`.tabs`
  overflow-x: auto), so Ch. 41 (the current tab) and 67-72 are reachable. The original's ticked rows are centred
  (Book 3/4); ours are left-aligned, unchanged here. Test: tests/unit/tab-row-plain.test.ts (shown red before).

## 2026-12-05, tt-hy8 leftover: H18P byte for byte (b5-hy8-H18P-exercise-play.txt)

The ratcheted H18P gate (5 of 49 runs one note off, 16 more marks' durations) had three causes, all read off the
capture; with them the whole string (470 marks) is byte-identical and gated so (tests/corpus/speak-tutor.test.ts).
- **B-S2 (`core/melody/units.ts`):** a phrase-final melody code `V:nn` sings on the word's stressed syllable (35/95,
  PR1), not on its own letter's (B-S1); the syllables after it are post-tonic, so a falling last note moves there at
  Round(d × 5/4) (A2). WFCE95DEQV:22 (^e8 f8 d3): `V AH<326>` `T S 'EH<326,185>` `D EH<652,155>K` (we had the f and d both
  on DEQ, d at 978); likewise )F95T.FHV:42, B:YFM"95YNW.V:61, B.:BFNE95YHFV:67 (runs 7, 13, 20, 22). Codes without `:`
  keep B-S1 (ME95LEK:V05 sings its b- on LEK in the same capture; T18A's W:NF35TANV21 unchanged).
- **B-S3 (`core/melody/allocate.ts` `tonic`):** under B-S1 the upbeats still go on the syllables before the code's,
  but they are compressed as k = the syllables before the STRESS: ME95LEK:V05 ^b-9 on ME `'EH<489>` (k = 0),
  W:LA(:AL95W.BATV57 ^g10 245 (k = 3, not 4), D.:BFRE95YKFVl29 shewa 122, Y"95$EBV84, $EN.FTA95T.FV117,
  B.:)"LIY.F95HW.V71. T18A's W:NF35TANV21 gives the same tokens either way (its gate stays byte-identical).
- **W9 R-SHEWA-ARTICLE (`core/syllables/syllabify.ts`):** HAM:DAB."RV17 is `H AH | M AX | D AH | B EYR` (run 5): an
  undoubled mem after the article's patach is vocal when the next syllable is closed by a doubled letter with tsere
  (the masculine piel participle). In the whole corpus it applies to 3 words: Psalms 94:10 HA75/M:LAM."73D and 104:10
  HA75/M:$AL."74XA (m506-book4, until now ratcheted under R-SHEWA-ARTICLE: the ratchet loses both) and 144:1 (no
  capture). Silent, as before: Est 1:10 HA/M:$F74R:TI80YM, 103:4 HA75/M:(AT:R/"81KIY, 18:33 HA/M:)AZ.:R/"74NIY (doubled
  Z. with a shewa), Y: (88:12 HA/Y:SUP.A74R, 94:20), and HA/M:YAL.E33DET (Gen 35:17, b3-vayishlach-chamishi mark 5447
  `H AH M`: a first try without the tsere condition broke that gate; also Gen 38:28, Ex 1:19). UNVERIFIED: tsere as
  the discriminator (the YAL.E words could as well be told apart by their Y); other vowels (tutor HAM:$UB.FX).

## 2026-12-05, tt-tzv browser pass (port 5187, 1600×1200)

Books 1 and 5: plain, 40 / 44 tabs, no tick boxes, each tab 33 / 35 px, the row exactly 1600 px (no scroll); the
first tab current. Books 3 and 4: 17 ticked "Ch. N" tabs, 74 px each, left-aligned. Book 2: 32 ticked tabs, Ch. 41
current; they shrank and wrapped "Ch." over "41" until `.tabs:not(.plain) .tab { flex: none }` (styles.css); now the
row is 2458 px and scrolls, each label on one line. No console errors.

## 2026-12-05, reference batch 10 (tt-i8s, shots/b10)

**1. Picker vs a weekday holiday (1a-1e).** Our opening-row rule (b8: the row holding today, the later of two; else the
first row on or after today) already gives every b10 case: Sat 17-Jul-2027 Chukkat+Balak (today's Shabbat); Sun 18,
Mon 19, Wed 21-Jul-2027 the Fast of Tammuz 22-Jul-2027 (option "Public Fast Day"), not Shabbat Pinchas; control Sun
25-Jul-2027 Mattot+Masei 31-Jul-2027. Gated in tests/corpus/m7-dialog.test.ts. The From/To labels were not: the shots
print "1-July-2026" / "5-July-2026" (July whole, no dot) beside "9-Aug.-2028"; ours printed "1-Jul.-2026". rangeLabel
now prints May/June/July whole (June and May UNVERIFIED: guessed as names of four letters or fewer, never cut).

**2. Export from Levi's first word (2a-2e).** Gen 2:4 selected (Sheini tab) → "Exporting 116 tracks", the tree
starts with the Levi node, GEN2:4 = 1; with b8's Gen 1:5 (146, no Kohen node, Levi = 31) one rule fits both, and it is
ours already (exportTracks.ts exportReading): the tracks run from the selected word's verse; a section entered at its
first verse keeps its node, a section entered mid-way is counted and numbered but draws no node. Gated
(tests/unit/export-tracks.test.ts, shown red with the sections before the selected one kept). Whether the hidden
tracks are exported stays UNVERIFIED: the original's Export to iTunes dies with an OLEException under Wine (2d, 2e).

**3. A melisma cut 1 | 2 (3a-3c).** Gen 1:11 "maz-ri-": the row ends on the "ri" note, the next row starts with two
notes under "__ __", no slur anywhere; control Gen 1:8 "e-lo-him" + 5 continuations ending exactly at the row end:
slurred. Ours (staffGeometry.ts slurRuns, b8 8) already does both: a run is dropped only when its first note is a
continuation or its last note still slurs on; a run whose last note is the row's last but ends the melisma is kept.
Gated in tests/unit/staff-geometry.test.ts (the control shown red with "last note of the row = cut").

**4. The 2.1 prayer staff, whole Avot and Ashrei (4a-4d, tef-staff-scroll/).** No line ends on a rest; a phrase-end
rest that does not fit goes to the next line's start (Ashrei "y'-ra-nei-nu." | "𝄾 | Cha-nun", the rest would have
landed past the staff end); lines often end "rest | first note". Ours ended lines on a comma's rest (at 54 of the
Avot and 142 of the Ashrei line breaks over widths 500-1400; b8's restWithBar only held a rest before a barline).
**Built:** decor restWithNext (renamed from restWithBar): a rest goes to the next system unless the item after it,
with its bar, fits too. UNVERIFIED: that 2.1 moves a rest that fits alone when the next note does not (the reference
found no case either way). Already as 2.1, now gated (tests/unit/prayer-staff-marks.test.ts): staff barlines only
right before the red phrase bars (Avot 5: Ba-ruch, ha-Eil, Zoch-rei-nu, Me-lech, *Ba-ruch; none after "tif-tach, 𝄾");
Avot ends continuation note, eighth rest, double bar, no red bar; Ashrei ends "ha-l'-lu-yah. __" with no rest, the
double bar, then the red bar just right of it. No EOP="MAJOR" in TfTr.db (15,904 MINOR, 0 MAJOR), so single vs double
by kind is moot. The no-rest-at-line-end test shown red before the change.

**b10 browser pass (port 5187, 1600x1200; scripts/door10-e2e.ts ALL PASS).** 2: the first word of Sheini's tab (status
"(GEN 2:4)  Trope: MUNACH") -> "Exporting 116 tracks", nodes Levi, Shlishi ..., GEN2:4 = 1, GEN2:5 = 2. 3: at a 1567-px
window, system 11 ends "ei-sev maz-ri" and system 12 starts "__ __ a ze-ra": two continuation heads, no slur on either
side. 4: Avot (6 systems) and Ashrei (17 systems, every system drawn): no system ends on a rest; Avot ends note, rest,
double bar (two strokes 4 px apart), no red bar after; Ashrei ends "__" with no rest, the double bar, then one red bar 13
px right of it. No console errors.

## 2026-12-05, Put vowels under stems of Dalet and Resh (tt-0id)

The row above ("qamats and segol under ר move right") does not hold. The 6nr item 11 crops, off
(`11-text-crop-off-baseline.png`) and on (`11-text-crop-on.png`), are identical except for the selection box. In both,
the vowel under ר is right-aligned to its stem (בָּרָ֣א, הָאָ֖רֶץ), with a munah to its left. The guide's images
(image005 ticked: under the stem; image006 unticked: centred) show the documented behaviour. Ours: unticked (the
default) draws the guide's centred placement with the centred faces; ticked draws Ezra SIL's own anchors, which match
the original's screen in both states. Details are in UNICODE-DISPLAY.md, tt-0id. Reference question: does the option change
anything on the original's screen, after a redraw or in another font?

## 2026-12-05, Put vowels under stems of Dalet and Resh: reference batch 15 (shots/b15)
The option is unticked by default. Its tooltip reads "When checked, vowels under Dalet and Resh are moved to the right,
under the stem. When …". In the default font "Vowels and Tropes" it changes nothing: the screen is pixel-identical, and
the vowel under ר/ד is always under the stem. In the "STaM:Left<|>Tropes:Right" font its pointed column has the vowel
under ר/ד centred unticked, and 3 px right, flush with the stem, ticked. Only that vowel moves; a munach below the same
ר stays put. So the guide's centred picture (image006) holds only for that font. Ours follows this (UNICODE-DISPLAY.md,
"tt-0id reworked"), except that a vowel sharing ר/ד with an accent below stays at the stem in both states (UNVERIFIED as
a match: the original centres it).

## Reference batch 12 (2026-12-05, tt-handoff/shots/b12/README.txt)

- Eichah, Manage sections with Ch. 3 + 4 ticked, Play from 3:66's first word: one call, marks 1433–2573 (3:66 then all of
  Ch. 4); 3:66 sings exactly as at the end of a Ch.-3-only call (TIPCHA and MERCHA on DEFAULT, SILLUQ on Theme C).
- Ch. 2 alone: marks 0–1612, status "(LAM 2:1) Trope: KETANA"; Ch. 4 alone: marks 0–1114, "(LAM 4:1) Trope: PASHTA".
  Lam 4:3 XF74L:CW. `CH 'AH | L AX | T S U`; Lam 4:9 $E74/H"70M `SH EH | EH` unstressed; Lam 2:13 MF75H- `M 'AH`.
- Status "(LAM 3:66) Trope: [Use Theme C melody for this word.] MAPACH".
- No bracketed note and no underline on Est 1:7 w4–6 (TIPCHA, MUNACH, ETNACHTA), Est 2:4 w11–14 (MERCHA, TIPCHA, MERCHA,
  SOF PASUK), Est 8:11 w11–12 (KADMA, AZLA); none on Num 10:15 (KADMA with ZAKEF KATON, TIPCHA, MUNACH, ETNACHTA, TIPCHA,
  SILLUQ) or 10:16 w1 (KADMA with ZAKEF KATON). With underlining on every verse of Eichah Ch. 3 is underlined (4a); off,
  none (4b).
- "X with Y": Num 10:15/10:16 w1 KADMA with ZAKEF KATON; Ps 22:26 w1, 31:19 w1 MERCHA with REVIA KATAN; Ps 40:9 w4, 36:6 w4
  MERCHA with REVIA MUGRASH. Rules and code: docs/M5-GATES.md "b12".

## 2026-12-05, reference batch 13 items 1-3: Tehillim by Book tab rows confirmed (shots/b13/README.txt, 1-*, 2*, 3*)

- **Book 2 opens on "(PSA 41:1) Trope: REVIA"** (1-book2-status): its row is Ch. 41..72, 32 tabs, and the b9 shot hides
  41-46 and 67-72. This confirms ours (the tt-tzv section above); the b9 README's "42-46" / "42-72, 31" was the slip.
- **The plain-number switch is by count, not width:** in a 1000 px window Book 3 (17) still draws ticked "Ch. N" tabs,
  centred and clipped (2d), and Book 1 (40) plain numbers (2e). Known: 17 and 32 ticked; 40 and 44 plain. Ours already
  switches by count (`plainTabs`, > 32). The cut-off between 33 and 39 cannot be seen in the original: a custom reading
  cannot be Tehillim (Custom readings offers Torah, Haftarah, Megillah, High Holidays Torah; the Megillah type's books
  are Esther, Lamentations, Koheles, Ruth, Song of Songs: 2a-2c). So our > 32 stays UNVERIFIED and is unobservable.
- **A plain row:** no other way into Manage sections was found. A left click anywhere on a number tab, its left edge
  included (3b: the edge of "5" → PSA 5:1), and a right click (3a, on "3") both just jump to that chapter; no menu or
  dialog. Play runs through every chapter (ps-book1.txt was one toolbar Play, PSA 1:1-40:18, marks 0..18680; gated in
  speak-m5-gates through the app path with every tab ticked).
- **Fixed:** ours picked only on the number's button: a click on the tab's padding did nothing and a right click opened
  the browser menu. A plain tab now picks on a click anywhere on it and on a right click (menu suppressed); ticked rows
  are unchanged (their right click is not observed). Test: tests/unit/tab-row-plain.test.ts (red before: `[]`).

## 2026-12-05, reference batch 13 item 5: the Esther Tutorial's "Blessing after Megillah reading" (shots/b13/5-*)

- **Capture:** Es18B (WRAPPED), the exercise's Play: one string, 4,226 B, marks 0–102 (tests/fixtures/golden/
  b13-5-Es18B-exercise-play.txt, sha256 4141372d…, pinned in tests/corpus/speak-tutor.test.ts). Both lines of the
  blessing; the first ends MIC.FR"35YNW.V:01, the second HAM.OW$I35Y(A(V:02).
- **Ours vs the capture:** the rests and line ends are the same (326 after each `Vl01` word, 978 at the first line's
  end, `.` + 978 at the second's), and so, now, are the syllables of every word. **The melody is not**: the capture
  sings a composed tune (F#3..E4; durations 61 to 1304 ms, dotted 16ths and 32nds on "v'-ha-m'-sha-leim"; the staff in
  the shot: G♭ D D D D D D(q) 𝄾 | A A A …) that is in none of our tropedef files. Every Esther style's V01 / Vl01 is the
  same C/8 F/8 C/8 placeholder and V:01 / V:02 g/8 f/8 C/2 b-/2, so ours differs from mark 0 (127 marks to 103) in any
  Esther style; no HaftarahBlessing or TorahBlessing V-code fits either. So the gate is HARD on rests, line ends and
  syllables and `it.fails` byte for byte. It cannot confirm B-S2 for the 35-stressed words as a byte match; what it
  shows is consistent with it: HAM.OW$I35Y(A's long note (1304) is on the stressed $I, the furtive patach after it gets
  its own (652); MIC.FR"35YNW.'s stressed R" has its note and the post-tonic NW. another.
- **Fixed, W9 (syllabify.ts):** W:HAM:$AL."M sings `V AX | H AH | M AX | SH AH | L EY M` (marks 44-48): the article's
  mem shewa is vocal before a doubled tsere syllable after the conjunction too. The tutor files write W:HAM: with no
  `/` (the readings write W:/HA/M:, where H already starts a sub-word); the conjunction now counts. Only tutor words
  change: Es18B/E18B's W:HAM:$AL."M and t4e's W:HA35M:$AL."70XA (no capture); shown red first (`H AH M`).
- **Reference question:** where does 2.1/TT6 take the Es18B melody from? Is the installed `tropedef megillot.xml` the same
  file as ours (sha256 a40a0550…)? Is there another melody file (an Esther blessing tropedef, a TYPE such as
  "MegillahBlessing") that the tutor reads for the Esther Tutorial's blessings? A capture of "Blessing before Megillah
  reading" (Es18A) would show whether it has the same source.

## 2026-12-05, reference batch 14 item 1: the picker's range labels (shots/b14/1a, 1b)

- **Observed** (app clock shifted, Readings opened after a fresh launch): clock 10-Jun-2027: From "21-May-2026", To
  "29-June-2028" (1a); clock 10-Oct-2027: From "20-Sept.-2026", To "29-Oct.-2028" (1b). With b10's "1-July-2026",
  "9-Aug.-2028" and the earlier "15-Nov.-2025", "25-Dec.-2027", "27-June-2026", "5-Aug.-2028", the months seen are
  Mar. Apr. May June July Aug. Sept. Oct. Nov. Dec.
- **Fixed:** September read "Sep."; now "Sept." (src/core/calendar/picker.ts `rangeLabel`). May and June were already
  whole. January and February are not seen: "Jan." and "Feb." by the same style (UNVERIFIED). Test:
  tests/unit/m7-picker.test.ts (red before: `20-Sep.-2026`).

## 2026-12-05, reference batch 14 item 2: metred prayer staves (shots/b14/2a, 2b, tef-staff-scroll/)

- **Observed (TT2.1):** no line in the four demo prayers where a phrase-end rest would fit but the next note doesn't.
  Ein Keiloheinu is a 4/4 metred piece: "4/4" after the clef on its first line only, a barline after every measure,
  lines breaking at measure barlines, no line ending or starting with a rest (2a). Its last line ends "...ha-sa-mim. __",
  the double bar, then a red bar in the lyric row (2b), like Ashrei. Kaddish Yatom is text only (no notes).
  **Correction to b10 item 4:** "staff barlines only before red bars" holds for Avot and Ashrei, not for metred music.
- **The data carries the metre:** an Elem's Time_Sig_Num/Den. 2.1's own 2009 Ein Keiloheinu has 4/4 on Elem 0; the
  2014 text we play has an opening unmetred verse (PSA 27:14) and 4/4 from Elem 65. Avot and Ashrei (the gated demo
  files) carry none. Corpus values: 4/4 3/4 6/8 12/8 2/4 2/2, and -1/-1, 0/0, 1/1 (taken as "no metre").
- **Built (src/ui/prayers/staff.ts `prayerDecor`):** from an Elem with a metre, the notes and rests are counted in
  measures and a barline goes after each full one, until an Elem sets "no metre"; the phrase barlines stay (one falls
  mid-measure, as 2b: "ei-nu. | A- | tah hu", the upbeat "A-" between the two barlines). The time signature is drawn
  where the metre starts (layout TIME_SIG_SPACE, staffGeometry `timeSigs`, class `.timesig`). Ours, measure by measure,
  matches 2a's first line ("Ein kei-lo-hei-__ nu," | "ein ka-do-nei-__ nu," | "ein k'-mal-kei-nu," | "ein
  k'-mo-shi-ei-nu." | "Mi chei-lo-hei-nu,") and 2b's last ("A-" | "tah hu she-hik-ti-ru" | "a-vo-__ tei-nu" |
  "l'-fa-__ ne-__ cha et-k'-" | "to-ret ha-sa-mim. __" ‖, red bar). Test: tests/unit/prayer-staff-metre.test.ts (red
  before: no time signature, no measure barlines).
- **UNVERIFIED:** the "4/4" mid-line where the 2014 text's metre starts (2.1's text starts metred); a note across a
  barline (none in Ein Keiloheinu: the remainder is carried, no tie drawn); 1/1 as "no metre"; Shabbat Avot (HShMlch,
  1.2.3.210.1.1b) is 4/4 on Elems 118-158 and now gets measure barlines there (not seen in 2.1).
- **Reference questions:** (1) a shot of 2.1's Shabbat Avot (HShMlch) over Elems 118-158 ("4/4" mid-staff? measure bars?);
  (2) a 3/4 or 6/8 prayer's staff, and one whose metre changes mid-prayer; (3) in TT6's Tefillah mode, Ein Keiloheinu
  (2014 text): where the "4/4" is drawn when the opening verse is unmetred.

## 2026-12-05, Put vowels under stems of Dalet and Resh: reference batch 16 (shots/b16)
- **Tooltip, in full:** "When checked, vowels under Dalet and Resh are moved to the right, under the stem. When
  unchecked, the vowels are centered under the letter. Some find the unchecked option easier to read." Ours now shows
  this whole text (`VOWELS_UNDER_STEMS_TIP`).
- **Only the vowel moves**, 3 px at size 30, in the pointed column of STaM:Left<|>Tropes:Right:
  - Lev 10:6 רָאשֵׁיכֶם: the qamats moves; the meteg, a short stroke below the qamats, does not.
  - Ps 10:2 רָשָׁע: the qamats moves; the dehi does not.
  - Deut 1:19 דֶּרֶךְ: the segol under ר moves. The segol under the ד that carries the yetiv does not move, and neither
    does the yetiv.
  - Ours does the same (UNICODE-DISPLAY.md, tt-kkp), with two differences. A vowel that has a meteg or lower accent
    beside it moves only as far as Ezra SIL's layout leaves room (Lev 10:6 about 1 px). And a vowel on any ר/ד that
    carries a yetiv stays put (UNVERIFIED: the reference has seen only this ד).
- **Fresh launch (deliberate difference).** The original's unticked option draws the vowel at the stem, pixel-identical
  to ticked, until the box has been ticked and unticked in the session. Only after that does unticked centre the vowel
  (Gen 1:1 בָּרָא: A = B at x 1342–1350; E at 1339–1347). Redraw Screen and re-selecting the font change nothing. Ours
  centres whenever the box is unticked, as the tooltip says; we do not copy the session quirk.

## 2026-12-05, tt-6xb reachability re-run: what "Browse all readings…" still covers

Re-run after the cycle dropdown (tt-j9w, f3d5711; tt-clf) and Custom readings landed. Counted without
`browseCatalogue`: every non-Maftir sedrot option with parts (1075) against what the original's own controls list.
Those are the calendar lists at every year offset, both modes, every filter, and every cycle (Annual, Triennial years
1-3). "Use annual maftir" adds no option, and the Calendar picks days inside the same lists. The lists reach 1010. The
set stops growing by offset −30..+60 (checked out to −150..+250). At offset 0 alone, 284 are unreachable. Custom
readings type their own ranges and never open a sedrot option, so they reach none of these.

**65 options are still unreachable, so the PORT-ONLY link stays** (jes: no restrictions).
`tests/corpus/m7-picker.test.ts` pins the list (`UNREACHABLE`), and checks that the link opens every one of them.

- **Demo (8), no other way in:** Demo - Torah, Demo - Haftarah, Demo - Megillat Esther, Eichah, Kohelet, Ruth,
  Shir HaShirim, Demo - Tehillim (each #0, 3 verses).
- **Megillot readings (5), same ranges reachable elsewhere:** Megillat Esther (= Purim #1), Eichah (= Tisha B'Av #6),
  Kohelet (= Sukkot #33), Ruth (= Shavuot #8), Shir HaShirim (= Pesach #40). The Megillot filter lists the "Megillot"
  reading's options, not these five readings.
- **Tehillim (5), same ranges reachable elsewhere:** Hoshana Rabbah #3-#7, "Tehillim Book 1"-"Book 5" (= Tehillim by
  Book's options).
- **Haftarot no date selects (24):**
  - Acharei+K'doshim #12 Shabbat Erev Rosh Chodesh (= B'midbar #12), #13 Shabbat HaGadol (= Tzav #18), #14 Regular -
    Ashkenazim and #15 Regular - Sephardim and Italian (SPECIAL "Shabbat HaGadol"; = Acharei+K'doshim #10/#11).
  - M'tzora #15, Tazria #21 Shabbat Rosh Chodesh, and R'eh #12 Haftarah Shabbat Rosh Chodesh (= Tazria+M'tzora #12).
    **R'eh #16** "Haftarah R'eh with first & last Shabbat Rosh Chodesh verses" has no reachable twin.
  - Mikeitz #21/#22 Shabbat Chanukah and Vayeishev #13 Shabbat Chanukah (= Chanukah #43). Mikeitz #23 Shabbat
    Chanukah+Rosh Chodesh+Erev Rosh Chodesh (= Chanukah #44). Mikeitz #24 Shabbat Chanukah II (= Chanukah #45). These
    are the Shabbat Chanukah haftarot that the observed lists never show (Vayeishev 2026, Mikeitz 2025/2026).
  - P'kudei #30/#31 Shabbat Parah (= Ki Tissa #14/#13).
  - Tazria+M'tzora #14 Shabbat HaGadol (= Tzav #18), and #15 Regular (SPECIAL "Shabbat HaGadol"; = M'tzora #18).
  - Vayakhel #32-#34 Shabbat HaChodesh (= Vayakhel+P'kudei #18/#20/#22).
  - Vayakhel+P'kudei #9 Ashkenazim (= P'kudei #22), #10 Sephardim (= Chanukah #45), and #12/#13 Shabbat Shekalim
    (= Mishpatim #18/#21).
- **Torah (23):**
  - Chanukah's triennial Shabbat options (CYCLE 1-3): #2-#4 Day 1 and #8-#10 Day 2 (Shabbat Vayeishev Triennial year
    N), #14-#16 Day 3 (Shabbat Mikeitz Triennial year N), #20-#22 Day 4, #27-#29 Day 6 (Shabbat Mikeitz+Rosh
    Chodesh-Cycle N), #34-#36 Day 7, and #40-#42 Day 8 (Shabbat Mikeitz Cycle N). The holiday rows leave triennial
    options out (observed: the cycle does not change them). The Shabbat row shows the parasha's year option with the
    Chanukah Maftir. Day 6 #27-#29 have the same ranges as Mikeitz #10-#12. The rest have no reachable twin.
  - Sukkot #3 "Diaspora - Shabbat Day 2" (CYCLE 5, SPECIAL "Shabbat Day 2"; = Sukkot #0). Shabbat cannot fall on
    Sukkot day 2 in the fixed calendar.
  - Vayakhel #22 "Maftir Parashas Shekalim" (a TYPE="Torah" option holding only EXO30:11-30:16).

Reference questions (not asked, listed for the parent): how does the original open the Demo readings, R'eh #16, and the
Chanukah triennial Shabbat options? Does any list ever show the five Megillat readings, or Hoshana Rabbah's Tehillim
books?

## 2026-12-05, reference batch 17 item 1: the picker's ±year rule (tt-1s3, shots/b17/1-range-*.png)
Clock 5-Dec-2026 (25 Kislev 5787, Shabbat; the list opens on Chanukah 5-Dec-2026). From/To by offset: −3 18-Nov.-2022 ..
27-Dec.-2024; −2 7-Dec.-2023 .. 15-Jan.-2026; −1 25-Nov.-2024 .. 4-Jan.-2027; 0 15-Nov.-2025 .. 25-Dec.-2027;
+1 5-Dec.-2026 .. 13-Jan.-2029; +2 24-Nov.-2027 .. 2-Jan.-2030. +3 from −3 gives back offset 0's labels exactly.
- Every range spans 770 days and every centre is 25 Kislev of its year: Chanukah's first day, the selected row.
- **Rule (replaces the fitted day-of-year rule and its KNOWN GAP):** a ±year press moves the centre to the date of the
  SELECTED row's reading one year on or back (the same label, nearest the same Hebrew date); the list then selects its
  opening row (initialRow) around the new centre, and the next press follows that. `picker.ts` `stepCentre`; the dialog
  keeps the centre as state. This also fits all the r8 points (clock 4-Dec-2026, Vayeishev 5-Dec-2026 selected): −1 is
  Vayeishev 13-Dec-2025 (23 Kislev, which no date rule gives: the old gap), and +4 from there passes Vayeishev
  5-Dec-2026, where the list opens on Chanukah (the later row), so +3 and +9 land on Chanukah 5790/5796 (25 Kislev).
- (Superseded for parasha rows by reference batch 22 below.) UNVERIFIED: a row the user clicked before pressing (assumed followed the same way); a reading absent from the other
  year (falls back to the centre's own Hebrew date, Adar following Purim). Gated by `tests/unit/m7-picker.test.ts` and
  `tests/corpus/m7-dialog.test.ts`.

## 2026-12-05, reference batch 17 item 2: Volume (tt-84i, shots/b17/2a..2e, 2-speakhead-*.txt)
- Two rows, "− ▮▮▮▮▮▮ + Voice" over "− ▮▮▮▮▮▮ + Instr.", "Volume" below; both default to 3 bars lit. The Voice row's
  tooltip: "Click to set voice volume" (the Instr. row's is not reported). Ours now lays the rows out so.
- Voice bars lit → the header's `[:volume att NN]`: 0 → 00, 1 → 50, 2 → 60, 3 → 70, 4 → 80, 5 → 90, 6 → 99;
  `[:volume set 99]` never changes; nothing else changes. Instr. at 2 bars: the default string byte for byte. This is
  the M4 table (speed.ts VOICE_ATT, the goldens' default att 70) confirmed by a second capture; the heads are copied to
  tests/fixtures/golden/b17-2-speakhead-*.txt and gated (GATE b17, tests/corpus/speak-speed.test.ts). Still
  UNVERIFIED: the Instr. gain curve (ours (level/6)², volume.ts).

## 2026-12-05, reference batch 17 item 3: first-open style notices (tt-92h, shots/b17/3-notice-*.png, 3-demo-picker.png)
Seen with no prefs file (the original then starts in Demo mode). One information box per style group, with a single OK,
over the picker as the reading opens: `You have not yet set a melody style for X. The "S" style has been set for you.`,
a blank line, `If this is not correct, change the "Melody" setting by moving your mouse cursor over the "What you hear"
button.` X is the raw TYPE:
- Torah, Haftarah: "Ashkenazic - Common Melody"; Esther: "Ashkenazic - Binder: No detours " (the space before the
  closing quote); Eichah: "Ashkenazic - Spiro"; Ruth-Koheles-ShirHashirim: "Ashkenazic - Spiro" (Kohelet and Shir
  HaShirim, the same TYPE, then show none); Tehillim: "Sephardic - Syrian". HaftarahBlessing (b5) is another group.
- High Holiday: not covered (demo mode has no holiday readings); HiHoliday's default stays the TYPE's first style,
  UNVERIFIED.
- Ours now: the reading's notice is that same OK box (it was a status line, with our own wording of X such as
  "Megillat Esther"); X is the raw TYPE; Eichah and Ruth-Koheles-ShirHashirim's defaults are observed. Not in Prayers
  mode. Gated by `tests/unit/styles.test.ts`; `scripts/m8-tutor-e2e.ts` OKs the Torah box on a fresh profile.

## 2026-12-05, reference batch 17 items 4 and 5: Help is non-modal; which page opens (tt-gu6, tt-fqj, shots/b17/4b, 5*)
- The guide is a separate, NON-modal window, "TropeTrainer(tm) software Installation and User's Guide", 908x626 at
  76,58. With it open, word clicks in the main window work, toolbar Play works (the same 305,845 B speak string as
  without Help), and Stop works (4b). It stays open. (Under Wine its page pane is blank: a Wine artefact.)
- Ours now: a floating window over the app, nothing inert, not aria-modal; dragged by its title bar; it opens below our
  toolbar so the transport is never under it. Keys pressed inside it stay with it (Tab cycles in it, Escape closes it,
  also over Manage sections or the Tutor dialog); keys elsewhere go to the app.
- Toolbar "?" opens a menu: "Help for this window", "Activate features", "Deactivate this software", "Check for
  updates", "About TropeTrainer(tm) software". **Deliberate omission:** ours has no activation, deactivation or update
  check (jes: no restrictions), so the menu offers "Help for this window" and "About TropeTrainer(tm) software" (our
  About box, which replaces the separate About button).
- Pages: Help for this window → "TropeTrainer Main Window" (under "Viewing and Hearing readings", 5c); What you see ▸
  Help → "Adjusting Viewing options" (5a; the reference's caveat: possibly a remembered selection); Manage sections ▸ Help →
  "Managing Aliyot and Chapters" (5b; the dialog stays open). Ours already opened those two; now marked observed.
- Index tab: an alphabetical list, one row per entry with duplicates ("Activating" twice): ours now lists the 52 rows
  flat (was 48 grouped). Search tab: a text box and a search button over an empty list: ours now searches on the
  button or Enter, not as you type. Print with no page shown does nothing visible (ours: shown, disabled).
- Gated by `tests/unit/help-viewer.test.ts`, `tests/unit/help.test.ts`, `tests/unit/toolbar-help.test.ts`;
  `scripts/m10-help-e2e.ts` updated.

## 2026-12-05, Es18B / Es18A: the blessings' tune is the data's MELODY-kind passage (b13-5, reference batch 19)

- **Correction to "reference batch 13 item 5":** the tune is in our data, not missing. Every Esther style except the JTS one
  has `MELODY TYPE="MELODY" LOC="EST11:2"` (words 1–33) and `TROPE NAME="EST11:2"`, one CONTEXT per word (`ATTRIB="1"`
  … `"33"`), and the same for EST11:1 (36 words). training.xml sets the lessons' verse (FORCEBOOK EST, FORCECHAPTER 11,
  FORCEVERSE 2 for Es18B, 1 for Es18A). Ours now sings word n with context n (R-MELODY-KIND, docs/M2-RESEARCH.md).
  Nothing was transcribed.
- **b13-5 Es18B:** byte for byte (it was `it.fails`; red before: first differing mark 0, 128 marks to the golden's 103).
  The staff matches the shot: G♭4 D5 D5 D5 D5 D5 D5(q) 𝄾 | A4 s. A4 s. A4, written at PITCHBEND +4 and spelled with
  flats, as the reader's staff. The tutor staff now takes the style's PITCHBEND too; it did not before.
- **b19 1a:** the installed `tropedef megillot.xml` (422) is ours byte for byte (a40a0550…; the 428 build's differs).
- **b19 1b Es18A** (tests/fixtures/golden/b19-1b-…, sha256 6a392512…): 169 of 171 marks are byte for byte. The words
  are numbered 1–36 across the three phrases. RATCHET R-MELODY-KIND-DP: two double-accent words (`33` + postpositive
  `03`) get one more note in the golden, the main note on the stressed syllable.
- **b19 1c Jacobson Est 1:22, Play to end of Verse** (b19-1c-…, sha256 5f5f8691…): the header and all 64 marks' bodies
  are byte for byte. **In a reading the verse's own MELODY-kind entry (EST1:22, w11–17) is not sung.** RATCHET
  R-JACOBSON-EST1-OFFSET: ours numbers the first mark 1401, the golden 1405. The 4 extra marks are in 1:1–1:21 and have
  no capture.
- **Status bar (b19), not modelled:** "(EST 11:1)  Trope: MAPACH" at Jacobson Est 1:22 w1; "[A special melody is used
  for this verse.]" at Binder Est 1:1 w1. The note text is the app's own (in no data file), and in Binder: No detours it
  can only come from the MELODY-kind entries. No rule fits both points (docs/M2-RESEARCH.md R-MELODY-KIND, reference
  questions there).
- Gated by tests/corpus/speak-tutor.test.ts (Es18B, Es18A) and tests/corpus/speak-b19.test.ts.

## 2026-12-05 Reference batches 18, 26, 29 and b19 item 4 (status bar, boxes, Esther notes, tab right-click)

Shots: tt-handoff/shots/b18, b26, b29, b19 (SHA256SUMS verified). TT6 6.0.422.
- **Two-accent names (b18 1, Common Melody):** Gen 1:14 w14 and 2:7 w6 read "MUNACH with ZAKEF KATON". Gen 7:8 w3 and w7
  (with maqaf) and Gen 12:7 w5 (one word) read "KADMA with ZAKEF KATON". Gen 43:23 w5 אֱלֹהֵיכֶם (63 + 61) reads "KADMA
  with AZLA": the 61 is the azla of the kadma on its own word, whatever the previous word carries (ours read "GERESH"
  before; fixed in dispatch.ts wordTrope). Gen 1:2 w3 תֹהוּ, a double pashta, reads "PASHTA". Gated in
  tests/unit/status-b18.test.ts.
- **Psalms (b18 2):** Ps 1:1 w13 לֵצִים reads "REVIA MUGRASH". Ps 18:51 w8 וּלְזַרְעוֹ, a lone revia before the silluq word,
  reads "REVIA".
- **Ps 31:19 (b18 2c):** שִׂפְתֵי שָׁקֶר (60, then 71 on the next word: an oleh ve-yored over two words) is ONE grey box
  with status "OLEH-VEYORED", and שָׁקֶר cannot be selected alone. Modelled (layout.ts boxHead): in Psalms, a word whose
  first accent is a MERCHA right after a word whose last accent is an OLEH is in that word's box. It is no stop for
  the arrows, a click on it selects the box, and the box reports the oleh word. This is the pair the chant already takes
  as one disjunctive (R-OLEH-YORED). There are 33 such pairs in Psalms, all on adjacent words. Only 31:19 is captured.
  UNVERIFIED in a browser: the drawn box is two adjacent selected cells.
- **Esther notes (b18 3, b26):** see docs/M2-RESEARCH.md 2026-12-05 R-MELODY-KIND in readings. Under Jacobson and Spiro,
  Est 1:7 w4 reads "(EST 1:7)  Trope: [Use EICHAH melody for this word.]  TIPCHA" and w4–6 are underlined. Est 2:4 w11
  reads "[A special melody is used for this verse.]" alone, and the whole verse is underlined. Jacobson Est 1:22 w11
  and w15 read the same note alone, with w11 to the verse's end underlined. After a fresh launch, Binder reads 1:1
  TIPCHA, 2:1 PASHTA and 10:2 MAPACH, with no note. The b19 texts ("(EST 11:1)", Binder 1:1's note) came from an earlier
  Es18A tutorial run in the same session (b26 3). We do not copy that state.
- **Weisberg Num 10:15 w1 (b18 4):** reads "(NUM 10:15)  Trope: [Chanted with 'Journeys' melody.]  KADMA with KATON", and
  the verse is underlined. Ours already did this: it is Weisberg's NUM10:15 TIP, a TIP like Gen 1:5's. The Journeys
  ATTRIBs (JOURNEYS1/2, Num 33) are a different entry, and sound is unchanged.
- **Lev 21:5 (b18 5, Emor):** w1 לֹא־, a read prefix whose ketiv is יקרחה, reads "(LEV 21:5)  Trope:" with nothing after
  it (ours already did). Play to end of Verse from it is 2,121 B, marks 159–209, and starts at the prefix's own lent
  syllable LO (mark 159). Ours started at 21:4's last word (mark 152): the K2 rule "from the prefix's stop, start at the
  word before it" (b2-2, Gen 33:4) does not cross into the previous verse. Fixed in playFrom.ts, and now byte for byte
  (tests/corpus/speak-b18.test.ts).
- **Tab right-click (b19 4, Tehillim Book 2, ticked "Ch. N" tabs):** a right click on the label jumps to the chapter (4a).
  On the tick box it opens Manage sections (4b), as a left click does. Ours did nothing there; fixed in AliyahTabs.tsx
  (tests/unit/tab-row-plain.test.ts). UNVERIFIED for the Torah and Haftarah tab rows.

## 2026-12-05, reference batch 19 items 2 and 3: a metre within a prayer, "[Free]", maroon verses, short phrase bars (shots/b19/2-*, 3-*)
- Shabbat Avot (2.1 Demo): the staff starts unmetred; "b'-a-ha-vah. 𝄾", a short barline, a double bar, "4/4" mid-staff,
  then Zochreinu in measures ("Zoch-__ rei-nu | l'-__ cha-__ yim, 𝄾 | me-lech cha-feitz | ba-__ cha-__ yim, 𝄾 v'- |
  chot-vei-nu b'- | sei-__ fer ha-cha-yim, l'- | ma-an-cha e-lo- | him cha-yim. 𝄾"), then the short barline, a double
  bar with "[Free]" (about 9px, its left ~4px before the double bar, just above the top line) and "Me-lech o-zeir" on
  unmetred; the prayer ends with a double bar.
- The data: Elem 118 ("Zoch") carries Time_Sig_Num/Den 4/4, Elem 159 ("Me-") -1/-1; no other Elem of the file has
  Time_Sig. So a metre starts at an Elem with a metre and ends at one with "no metre". Ours: a metre starting after the
  prayer's first item gets a double bar before its time signature; one that ends gets a double bar and "[Free]" over it.
- 2.1's phrase barline is SHORT, its 2nd staff line to its 4th, in free and metred music alike (2-*, 3-wkavot, 3-ashrei,
  3-einkel "ei-nu. | A- | tah": short, then the measure's full bar). Where a phrase starts at a metre boundary, the short
  stroke stands ~10px before the double bar. A measure's barline is full height and replaces the short one where both
  fall ("ei-nu. | Mi"). Ours drew every bar full height; now `phrase` bars are short.
- Zochreinu's lyrics (hyphens and "__" too) are maroon (sampled #a40052 core, ClearType fringes #c71358), in Shabbat
  AND Weekday Avot (3-wkavot, unmetred there). Its verse (Avot V3) is the only verse of the four Demo staves with option
  digits set (O6 digit 15 "Btw Rosh Hashanah and Yom Kippur"; the weekday's O4 also "4000…"). Ours: a verse with any
  O1..O7/NO1..NO7 digit set has maroon lyrics. UNVERIFIED: which digits count; whether it stays maroon on that day.
- Ein Keiloheinu (3-einkel-staff-0): "4/4" right after the first line's clef, metred from the first note. That is 2.1's
  2009 text (data-tftr2009: 6 verses, Elem 0 4/4). The 2014 text we play opens with three unmetred verses (Kavei, Ein
  Kadosh, Ki Mi) and turns 4/4 at Elem 65 "Ein", so ours shows those unmetred, then phrase bar, double bar, "4/4" at
  "Ein": the same rule as Shabbat Avot. Weekday Avot and Ashrei: no time signature anywhere (ours too).
- Gated by `tests/unit/prayer-staff-metre.test.ts` (b19 blocks).

## 2026-12-05, reference batches 25 item 5 and 28 item 3: tutorial `%NOTE_X%` shows nothing (shots/b25/5-*, shots/b28/3-*)
- Torah Tutorial "Sof-Pasuk Phrases", page 3B: where `%NOTE_SOF_PASUK_MELODY%` sits there is only a blank line, in
  Ashkenazic - Common Melody (its data has no such note) AND in Ashkenazic - J.Jacobson (its data has one). The style
  does change the rest of the page: "SOF PASUK" vs "SILLUQ" in the title and text.
- "Basic Zakef-Katon Phrases", page 4B, Common Melody (fresh launch): `%NOTE_BASIC_ZAKEF_KATON_MELODY%` is a blank line
  between "...learn the melody of this phrase." and "Special note about PASHTA". `%NOTE_DOUBLE_PASHTA%` (after the
  הַמָּיִם example) draws nothing. "Note that the ... trope looks just like the ..." is nowhere on the page.
- So the original never shows the tropedef LESSON_NOTES prose. Ours had filled it in since 8ab3a50. Now every
  `%NOTE_X%` becomes nothing in every style (src/core/tutor/page.ts), gated by tests/corpus/lesson-notes.test.ts.


## 2026-12-05 reference b25 1–2: the Song of Moses (Common Melody) and the Journeys (J.Jacobson)

- **The Song's words are the style's TIP entries, counted in lettered words.** The status bar on Exo 15:2 w2 וְזִמְרָת reads
  "(EXO 15:2)  Trope: [Chanted with 'Song of Moses' melody.]  PASHTA". In 15:1 the underline runs אָשִׁירָה … גָּאָה, סוּס,
  וְרֹכְבוֹ רָמָה בַּיָּם: STARTWORD 10 to ENDWORD 17 counts words with letters, and the `S` paragraph markers between them
  are not words. 14:29 w10–11 is underlined as well (1-exo14_30-w1-screen-half.png).
- **Not every underlined word sings differently.** In the capture (golden b25-1, Common Melody), these words are sung with
  these Song contexts. Each word was tried, one at a time, with each value and with none, against the capture's verse:
  - "ChabadSongOfMosesEndOfBook": 14:29 w10–11 and 14:31 w14–15 (וּבְמֹשֶׁה עַבְדּוֹ), the end-of-book TIPCHA and SILLUQ;
  - "ChabadSongOfMosesSofPasuk": the closing phrase of the TIP verses, 15:1 w14–17, 15:2 w9–11, 15:6 w5–8, 15:11 w8–11,
    15:13 w5–8, 15:16 w12–14, 15:17 w10–12, 15:18 w1–4, 15:19 w15–18, 15:21 w8–11;
  - "ChabadSongOfMosesZakefKaton": 15:2 w7–8 (אֵלִי וְאַנְוֵהוּ) and 15:16 w10–11 (עַמְּךָ יְהוָה) only.
  - The pashta, munach and zakef of 14:31 w12–13, 15:1 w10–13, 15:11 w2–3 and 15:21 w4–7 are sung plainly, though they
    are underlined and the style has ZakefKaton contexts for those accents.
  This is evidence, not a source. No data file says which value a word takes: every Song MELODY entry is `TYPE="TIP"
  VALUE="TIP"`, and its range is wider than the words that sing differently. The rule or source is not found, and we do not
  fit one to these observations (R-SONG-VALUES; a reference runtime trace has been asked for).
- **Journeys, J.Jacobson:** Num 33:11–46 sing Jacobson's ATTRIB=JOURNEYS1/2 contexts, alternating by verse as the data's
  ATTRIB entries say. Where a plain context comes first in the TROPE and also matches (MERCHA BEFORE=SILLUQ, MUNACH
  BEFORE=ETNACHTA), the JOURNEYS one is sung (33:15, 16, 17, 19, 20). 33:1–10 and 47–49 are sung plainly, and so is every
  IN_JOURNEY context there. As the reference saw, 33:5 w1 has no note and 33:1–6 have no underline: the style has no TIP in
  Numbers, and an ATTRIB JOURNEYS has no note.

## 2026-12-05, batch 25 item 3 (`shots/b25/3*`, SHA256SUMS checked): the two Eichah-melody haftarot

- **The picker** lists both options of each haftarah. D'varim: "Haftarah - Eichah Melody", then "Haftarah - Standard
  melody". Tisha B'Av: "Haftarah: Haftarat Tisha B'Av-Shacharit-Standard Melody", then "…-Shacharit-Eichah Melody", then
  the two Minchah haftarot. This is sedrot.xml order, with haftarahLabel.
- **What you hear** with an Eichah option: a second row "Eichah / Melody: [Ashkenazic - Spiro]" (two-line label) under
  "Melody: [Ashkenazic - Common Melody]". The Standard options have no such row.
- **Banner** (D'varim Eichah only): "(Sing first & last verses using standard Haftarah melody, rest of verses using
  Eichah melody.)", right-aligned above the text, before "[Isaiah]". This is the R1NOTE. Tisha B'Av has none.
- **Sound** (gated, docs/M5-GATES.md): D'varim sings Isa 1:1 and 1:27 standard and the rest Eichah. Tisha B'Av sings
  Jer 8:13–9:21 Eichah and 9:22–23 standard. That is the original's own H19 tutorial text. From the first Eichah verse
  on, everything is 7 semitones above the standard transposition (T +2 instead of −5).


## 2026-12-05, reference batch 30 item 3: INVITATIONAL and Journeys notes (shots/b30/3a-*, 3b-*)
- Jacobson Est 8:14 w10 וְהַדָּת: "(EST 8:14)  Trope: [Use INVITATIONAL melody for this word.]  MERCHA"; w10–13
  underlined (the style's `ATTRIB VALUE="INVITATIONAL" LOC="EST8:14" STARTWORD="10" ENDWORD="13"`). Ours had no note;
  melodyTips now makes "Use X melody for this word." for INVITATIONAL, as for EICHAH and "Theme X".
- The same screen half underlines all of Est 8:15, w17–18 included (ATTRIB INVITATIONAL w17–18 after the MELODY w1–16),
  and 8:16 w1–6. So for the notes the ATTRIB is kept, though the sound of w17–18 is plain (b30 6b,
  R-MELODY-KIND-DISPLACES in docs/M2-RESEARCH.md). UNVERIFIED: the status text of Est 8:15 w17.
- Weisberg (Mattot+Masei) Num 33:42 w1 "[Chanted with 'Journeys' melody.]  TIPCHA", w2 "… ETNACHTA", the journey verses
  underlined: the style's NUM33:42 TIP. Ours already gave these through wordInfo/statusText, the app's own path (the
  test passed before any change), so the earlier report of no note there is not reproduced.
- Gated by `tests/unit/status-b30.test.ts`.

## 2026-12-05, reference batch 30 item 4: two more one-box oleh ve-yoreds (shots/b30/4a-*, 4b-*)
- Ps 1:3 עַל־פַּלְגֵי מָיִם (w4, a maqaf group, ends with the oleh; w5 the yored) and Ps 30:10 אֵל שָׁחַת are each ONE selection
  box, status "(PSA 1:3)  Trope: OLEH-VEYORED" / "(PSA 30:10)  Trope: OLEH-VEYORED", like Ps 31:19 (b18 2c). Our
  layout.ts boxHead rule already covered both. Gated by `tests/unit/status-b30.test.ts`, seen red with boxHead disabled.

## 2026-12-05, reference batch 30 item 5: Torah tab right-click (shots/b30/5a-*, 5b-*)
- Mattot+Masei (Shabbat), Chamishi tab: a right click on the label acts as a left click and jumps to NUM 33:50 (5a). A
  right click on its tick box opens Manage sections (5b). This is the same as the Tehillim ticked row (b19 4), and
  AliyahTabs.tsx already did it for every ticked row. Gated by `tests/unit/tab-row-plain.test.ts`, seen red with the
  label's handler removed. UNVERIFIED: the Haftarah row.

## 2026-12-05, reference batch 30 item 1: option passages maroon, replaced text teal (shots/b30/1-*, 1a-*, 1b-*, 1c-*)
- Special day "Btw Rosh Hashanah and Yom Kippur", Shabbat Avot: Zochreinu is still maroon. 1a (day "No") and 1b-0 are
  the same file (68,577 B each). The maroon marks the option passage whatever the setting, which corrects the b25 4
  guess. The b6 print of Weekday Avot (day "No") has Zochreinu and its rubric maroon too (sampled #a30052).
- Kaddish Yatom under that day (1c): V10 לְעֵלָּא מִן כָּל־בִּרְכָתָא וְשִׁירָתָא is TEAL (sampled #005b5b). Under it is the small
  maroon heading "Between Rosh Hashanah and Yom Kippur replace with:", then V11 לְעֵלָּא וּלְעֵלָּא מִכָּל־… in MAROON (#a40052).
- The data: V10 has NO6 digit 15 set, and V11 has O6 digit 15. The heading is V11's own `Desc`, which is already our
  rubric; its `Opt` ("Between Rosh Hashanah and Yom Kippur:") is not shown, as with every Opt. No verse in the corpus
  sets both O and NO digits (1,352 O, 176 NO). Rule (core/prayers/parse.ts verseOptionKind): any O1..O7 digit set
  means maroon, any NO1..NO7 digit set means teal, in the text pane, and the verse's rubric takes the same colour.
  The staff's maroon lyrics (altVerses) now count only the O digits. The metre commit (10cef49) counted any O or NO
  digit, which would make Kaddish V10 maroon. The earlier on-screen GUESS (green when said, red when left out, by the
  current options) is gone.
- UNVERIFIED: Kaddish V10 teal with special day "No" (no shot; ours is teal); a replaced verse's lyrics on a staff
  (drawn black); the empty staff with lyrics that Kaddish showed in the music pane under that day (not modelled: ours
  shows no staff for a text-only prayer).
- Gated by `tests/unit/prayers-view.test.ts` (b30 1 block, both days) and `tests/unit/prayer-staff-metre.test.ts`.

## 2026-12-05, reference batch 31 items 1–2: the Song of Moses values per word (shots/b31, runtime probe)

- **There is no data source.** The SONG_OF_MOSES tag names appear only in tropedef.xml (the reference searched all of
  ProgramData/Kinnor Software and the program folder). The verse records have only text, translation and alt fields. The
  original applies a fixed per-verse, per-word assignment, and the accents do not predict it: 15:1's munach–zakef clause
  is 15:2's, but it gets no ZakefKaton.
- **The probe.** In a copy of tropedef.xml every NOTE in a `CONTEXT SONG_OF_MOSES="X"` got one pitch unique to X, with
  durations untouched. Then Play to end of Aliyah, B'shalach R'vi'i (Exo 14:26–15:26). Every changed word carried exactly
  one tag pitch, and no other word changed. Pitch → tag: Common 466 EndOfBook, 415 SofPasuk, 349 ZakefKaton; Binder 466
  EarlyZakefKaton, 415 LateZakefKaton, 370 LateZakefKaton2, 349 Etnachta, 311 SofPasuk, 293 ShortSofPasuk. The words are
  listed in src/data/song-of-moses.json. Common Melody (Chabad tags) has the same words the b25-1 entry above lists.
  Avery/Binder (Binder tags) has 10 verses: 14:29, 14:31, 15:1, 15:2, 15:3, 15:6, 15:11, 15:16, 15:18, 15:21. It has
  none in 15:13, 15:17 or 15:19, where Common Melody has SofPasuk.
- **Captures 2a/2b** (fresh launch, the same play): Common Melody 65,141 B, marks 1966–3625; Avery/Binder 63,350 B,
  marks 1915–3521. Both are byte for byte now (tests/corpus/speak-b31.test.ts), and so is b25-1.

## 2026-12-05, reference batch 31 item 3: the Journeys in Weisberg, and Jacobson's JOURNEYS1 note (shots/b31/3*)

- **3a. Weisberg, B'ha'alotcha Chamishi (Num 10:11–34), fresh launch.** 10:15 w1 וְעַל־צְבָא shows the status
  "(NUM 10:15)  Trope: [Chanted with 'Journeys' melody.]   KADMA with KATON". Play to end of Aliyah from there covers
  10:15–10:34: 32,354 B, marks 3505–4326. What the capture shows, by flips (tests/corpus/speak-b31.test.ts; not
  implemented, R-JOURNEY-VALUES):
  - The Journeys TIP verses (10:15, 16, 19, 20, 23, 24, 26, 27) sing IN_JOURNEY, 1 then 2 in each run of consecutive TIP
    verses (15=1, 16=2, 19=1, 20=2, 23=1 or 2, 24=2, 26=1, 27=2). It is not verse parity: 26 is 1 and 27 is 2.
  - 10:17 w1 וְהוּרַד, a TIPCHA before ETNACHTA in a verse with no TIP, sings IN_JOURNEY 2 (`C C`). Nothing else in 10:17
    does, and nothing in 10:18, 21, 22, 25 or 28–34 does.
  - 10:23 פְּדָהצוּר is read `P AX | D AH H | TS 'U R`: the qamats is gadol, and the H inside the word is spoken.
- **3b. J.Jacobson, Mattot+Masei R'vi'i, 33:15 w1 וַיִּסְעוּ** shows "(NUM 33:15)  Trope: [Use JOURNEYS1 melody for this
  word.]   TIPCHA". So an ATTRIB JOURNEYS1/2 entry gives the same kind of note as EICHAH and INVITATIONAL. The screen half
  shows 33:14–21 underlined.

## 2026-12-05, tt-6ui: Tutor page 4B's הַמָּיִם example is drawn once (shots/b28/3-4B-text-full.png)

- Ours, headless Chromium (Torah Tutorial > Basic Zakef-Katon Phrases > Next, Common Melody): the example is ONE word on
  the page, at the same place as in the shot. The page's text holds it three times because it is a layered word
  (src/ui/tutor/sanitize.ts inkWord): the transparent, selectable `.tt-tx` and two aria-hidden ink layers
  (`.tt-ink-letters`, `.tt-ink-marks`) laid over it (position absolute, inset 0; measured at the same x, y and width).
  A text dump of the page counts all three; the eye and a screen reader see one. Not a bug; tests/corpus/
  lesson-notes.test.ts asserts the visible count (1) and the layers.
- Seen in passing, not fixed here: in the shot the accented (first) PASHTA is orange and the trailing one grey; ours draws
  both black.

## 2026-12-05, reference batch 33 (shots/b33, SHA256SUMS verified)

- **1. Esther first marks, fresh launch, w1, Play to end of Verse.** Jacobson 3:1 = 3121, 4:1 = 4317 (status "[Use
  EICHAH melody for this word.] REVIA"), 5:1 = 5390. Spiro 2:5 = 1805, 6:1 = 6644 ("[A special melody is used for this
  verse.]"), 7:1 = 7690, 8:1 = 8450. All eight full strings, item 2 included, are byte for byte with ours
  (tests/corpus/speak-b33.test.ts). Session state does not shift the marks: Spiro 2:5 played as a session's second Play
  is byte-identical. The bisection gives R-ATTRIB-ONLY (docs/M2-RESEARCH.md). Side note, not modelled: clicking the
  Ch. 2 tab selected the LAST word of 2:1 ("(EST 2:1) SILLUQ"), not 2:2 w1, while tabs 3–10 land on w1 of their chapter.
- **2. Jacobson Est 8:14** from w1 (status "(EST 8:14) Trope: GERSHAYIM"): 2,657 B, marks 9234–9296. Byte for byte.
- **3. Spiro status, 8:15 w17 and 10:2 w15:** "[Use INVITATIONAL melody for this word.] TIPCHA". The ATTRIB's note is
  shown in a verse whose MELODY entry displaces the ATTRIB's sound (tests/unit/status-b33.test.ts). This was already
  ours. The gate went red with INVITATIONAL taken out of melodyTips' note values.
- **4. Tefillah Kaddish Yatom, special day "No":** the text is the same as under "Btw RH and YK" (b30): V10 teal, the
  maroon heading "Between Rosh Hashanah and Yom Kippur replace with:", then V11 maroon. This was already ours and gated
  (prayers-view b30 1, both days). The staff: the file has no music, and 2.1 still draws EMPTY STAVES with the lyrics
  under them, the red phrase bars, and the phrase barlines. The lyrics run straight through V10 (teal) and then V11
  (maroon). The two days' staves are pixel-identical. This corrects our b14 2 reading, "text only (no staff)". **Built:**
  prayerStaff gives a prayer with no music one silent placeholder per syllable (StaffNote.silent: no head, stem,
  ledger or accidental). The staff draws a replaced verse's lyrics teal (replacedVerses, `.lyric.rep` #005b5b), so
  "replaced lyrics drawn black" from b30 is settled. Gated: tests/unit/prayer-staff-b33.test.ts, prayers-view (b33 4,
  both days, equal), prayer-staff-metre. They went red on the old staff ("This prayer has no music in its file.").
  UNVERIFIED: the lyric spacing of a silent staff (ours is the note layout's), and the same treatment for a file that
  has some notes and some unset syllables (unchanged: those syllables are skipped).
- **b33 4, browser eyeball (port 5196, against 4a/4b).** Our Kaddish staff matches 4a: empty staves, the lyrics, the
  short phrase barlines, and the red phrase bars before "A-mein." and "B'-a-l'-ma". It also matches 4a-scrolled: V10
  teal, then V11 maroon. Special day "No" and "Btw RH and YK" give byte-identical screenshots. Two lyric differences,
  both now fixed:
  - The staff syllabified prayer text as reading text, which gave "B'-ol-ma" plus an empty syllable. The fix:
    bookSylCtx('PRAYER') gives the prayer rules, as the engine uses.
  - V12, which has no VerseStarts, was capitalised as "Tush". It now runs on in lower case as "tush-b'-cha-ta". The
    rule: only a VerseStarts verse starts with a capital.
  Yigdal (text-only, Weekday Morning) draws a clean empty staff too. Left as they are:
  - The phrase bars look a little brighter red than 2.1's. This is shared with every prayer staff.
  - The line breaks differ, because the pane widths differ.

## 2026-12-05, tt-1vl re-enumerated on 6ba71fa: every Torah style (no new reference material)
Sweep of Gen–Deut, chapter by chapter, in all 32 TYPE="Torah" styles and all 6 TYPE="HiHoliday" ones (68,585 lettered
words each). Gated in `tests/corpus/no-notes.test.ts` (Common Melody, Binder and Syrian whole; Binder High Holiday
pinned; the TROPE data checked for all 38 styles).
- **Torah styles: nothing is unsung.** In each of the 32, the only lettered words without notes of their own are the 55
  pure ketivs (not read) and the 20 K1 read prefixes (sung as the qere's lent syllables; see the 2026-12-04 sections).
  The bead's 31 words: A (silluq written 95) and B (Decalogue `00]L`) are sung since S3/S5, C is K1, D (inverted nun)
  has no letters. Each Torah style defines every TROPE the Torah uses with notes; only PESIK is note-less (9 styles), and the sweep
  shows no word left unsung by it.
- **HiHoliday styles: 11 words are unsung**, the same in all 6: Gen 19:16 w0, 24:12 w0, 39:8 w0, Lev 8:23 w0
  (SHALSHELET); Gen 27:25 w12, Exo 5:15 w8, Lev 10:1 w18, Num 14:3 w13, 32:42 w6 (MERCHA_CHEFULAH); Num 35:5 w4
  (YERACH_BEN-YOMO), w5 (KARNEI_FARAH). The data gives these four TROPEs one `CONTEXT DEFAULT="TRUE"` with `<NOTES/>`
  (empty) in every HiHoliday style, so ours sings nothing for them (a `no note` diagnostic, no FILL: no neighbour note on
  the word). No HiHoliday reading in sedrot.xml contains one (Gen 1, 21, 22; Lev 16, 18, 19; Num 29; Deu 29–30), so
  only a custom "High Holidays Torah" reading reaches them. The 3 empty TROPEs (SHALSHELET, YERACH, KARNEI) of most
  Haftarah styles are the same pattern; no haftarah verse in the data has one. **UNVERIFIED**: no capture has a word
  whose context is empty. Reference question: a custom High Holidays Torah reading in Binder High Holiday, Gen 39:7–9:
  "Play to end of Verse" from 39:8 w0 וַיְמָאֵן (speak string), and the staff shot. Does the word sing nothing, sing as some
  other trope, or get spoken?
- **Double cantillation.** readings.jsonl has one text per verse. Exo 20 and Deu 5 carry the upper accentuation (ta'am
  elyon): 20:13 and 5:17 hold four commandments as four `00` verses, and 20:2–6 run as one verse with no `00`. Gen 35:22
  carries a single accentuation, one accent per word (`)FBI80Y/W` zakef, `YI&:RF)"92L` etnachta, then `P` and the
  verse's second half to `00`). No data file names elyon or tachton or offers a choice (sedrot.xml, tropedef.xml, help,
  tutorials, custom), and m663-4 / m553c show the original singing that one text. Question for jes: does the original
  have any option for ta'am tachton (e.g. for private study of Yitro / Va'etchanan), or is the data's text the product?

## 2026-12-05, tt-erx: Tutor page 4B's double PASHTA colours (shots/b28/3-4B-text-full.png)

- **The original, sampled (PIL):** the accented PASHTA (over the מּ) has a core of exactly #FF9900 (255,153,0), with
  antialiased edges toward white. The trailing PASHTA, set apart to the left of the word, is exactly #999999. The
  letters are #000000. These are the run colours in 4B.htm (`color:#FF9900`, `color:#999999`, `color:black`).
- **Ours (headless Chromium on 5198, Torah Tutorial > Basic Zakef-Katon Phrases > Next):** the layered word's marks layer
  computes rgb(255,153,0) on the מַּ֨ cluster and rgb(153,153,153) on the ם֙ cluster. The letters layer is black. The
  pixel cores are ff9c08 and 9c9c9c. So the colours already match; the tt-u0s ink layers draw them. The "both black"
  report comes from size: Ezra SIL's pashta is a 1-px hairline about 5 px tall, while TGBTfT's is a thick arc. At 1:1
  the hairline's few coloured pixels read as dark. The tutor shots hold no other page with a coloured prepositive or
  postpositive accent (12A telisha, 8A telisha qetana), so there is nothing more to compare.
- Gated: tests/unit/tgbt.test.ts "4B: double pashta". It went red when the marks layer took the letter's colour.
  UNVERIFIED / not done: a thicker pashta glyph for the tutor (Ezra's own glyph is used throughout the app).

## 2026-12-05, tt-uxo: the prayer-staff phrase-bar red (b10 tef-staff-scroll, b33 4a/4b)

- **The original, sampled (PIL; the same pixels in every bar of b10 ashrei-st01..09, avot-st01..04, b10 4a/4b, and b33
  4a/4b, over 80 bars):** each bar is a 4-px run (255,252,211) (192,48,5) (130,48,130) (233,252,255). That is
  ClearType of ONE line. G = 48 in both middle columns and B = 5 in the left one are fully covered. R = 130 in the right
  column is fully covered. The remaining subpixels give a symmetric coverage profile .18 .5 1 1 | 1 1 .5 .18. So the
  line colour is **#823005 (130,48,5)**. b8 6 took #C03005, the left column alone, which is why ours looked brighter.
  The text pane's bar (b33 4a-kaddish-dayNo-text-leela.png) is (255,251,207) (190,45,5) (136,96,180) (252,255,255): the
  same dark red within a few levels, a slightly narrower glyph.
- **Built:** styles.css `.system .phrase-bar` and prayers.css `.tf-bar` are both #823005 (were #c03005). The
  cheap-batch and door8 e2e checks now expect rgb(130,48,5). In headless Chromium on 5198 (demo Avot) the staff bars
  compute rgb(130,48,5). Side by side with 4a they are now the same dark red. Gated: tests/unit/prayers-view.test.ts
  "the phrase bars" (red on #c03005).
- **Seen, not changed:** the original's coverage sums to about 1.8 px of width; our stroke is 1.5 px. UNVERIFIED whether
  this is worth matching; the ClearType smear makes the original look a little thicker.

## 2026-12-05 reference batch 35: the Journeys values (runtime probe, Weisberg and Binder)

- **b35 (README, SHA256SUMS verified; fixtures tests/fixtures/golden/b35-*).** TT6 6.0.422, fresh launch, Play to end
  of Aliyah from each tab's first word. bha5 is B'ha'alotcha Chamishi (Num 10:11–34), bha6 Shishi (10:35–11:29) and mm4
  Mattot+Masei R'vi'i (32:20–33:49). Styles: "Ashkenazic - Weisberg" and "Ashkenazic - Binder". Base captures: wei
  39,620 / 77,137 / 108,910 B, bin 39,550 / 77,133 / 108,806 B. Each probe is the same size as its base and differs
  only in pitches. bha6 probe = base (no tagged word).
- **Built:** the IN_JOURNEY table (src/data/journeys.json, passages.ts journeysAttribs). All six base captures are
  byte for byte. Our engine on the reference's probe tropedef (IN_JOURNEY="1" notes A, "2" notes E) gives the six probe
  files byte for byte too. b31-3a (Weisberg Num 10:15–34) is now byte for byte. Its ratchet and its value-pattern
  flips are gone.
- Mark numbers count from the reading's start: Shishi sung with the Journeys plain has the same body as the golden
  but other mark numbers, because Chamishi's Journeys notes come before it.

## 2026-12-05 reference b37: Spiro Est 2:6 confirms R-ATTRIB-ONLY; the b33 Ch. 2 tab side note is withdrawn

- b37 1 (`shots/b37/1-spi-est2_6-play-to-end-of-verse.txt`, 2,889 B, marks 1863-1932, SHA256SUMS verified): Spiro Est 2:6
  from w1, fresh launch. Its w8 is the munach before the etnachta inside the EICHAH passage that R-ATTRIB-ONLY (b33) sings
  with the DEFAULT melody, a rule inferred from mark counts alone. Ours is byte for byte, so the DEFAULT pitches are
  confirmed. Gated in `tests/corpus/speak-b33.test.ts`; the red (R-ATTRIB-ONLY off) differs.
- b37 2: the reference withdraws its b33 side note. A Ch. N tab selects N:1 w1 (Ch. 1, 2, 3, 5, 8, first click and repeats, and
  after a Play); the "last word of 2:1" it saw came from its script playing 2:1 before the shot. Nothing to model.

## 2026-12-06 reference batches 39 and 34: the Journeys and the Song in other styles (base + runtime probe)

- **b39 (README, SHA256SUMS verified; fixtures tests/fixtures/golden/b39-*).** TT6 6.0.422, the b35 probe (IN_JOURNEY="1"
  notes A = 466, "2" notes E = 349), fresh launch, Play to end of Aliyah from the tab's first word.
  - N.Schwartz, Mattot+Masei R'vi'i (Num 32:20–33:49): 108,787 B, marks 4669–7427. The probe is byte-identical to base:
    N.Schwartz's IN_JOURNEY contexts are on KADMA and ZAKEF_KATON only, and no word the table tags has either (33:37's
    entry is w1 only, a tipcha; the verse's zakef is untagged). Ours is byte for byte, and ours on the probe tropedef
    equals base too. This neither confirms nor contradicts the table in N.Schwartz.
  - J.Jacobson, B'ha'alotcha Chamishi (Num 10:11–34): 39,100 B, marks 3283–4273. Same verses and values as b35 (1 on
    10:15, 19, 23, 26; 2 on 10:16, 20, 24, 27); only MUNACH/KADMA/ZAKEF_KATON words change, and 10:17 w1 (a tipcha:
    J.Jacobson has no TIPCHA IN_JOURNEY context) does not. Base and probe byte for byte.
  - Avery/Binder, Num 10:11–34: 39,618 B, marks 3341–4348. The probe changes the same syllables, with the same pitches,
    as b35 Weisberg. Base and probe byte for byte.
- **b34 (README, SHA256SUMS verified; fixtures tests/fixtures/golden/b34-*).** B'shalach R'vi'i (Exo 14:26–15:26), the b31
  Song probe, fresh launch, Play to end of Aliyah.
  - Weisberg (Binder tags): 62,813 B, marks 1917–3507. Chabad (Chabad tags): 64,538 B, marks 1937–3578. Base and probe
    byte for byte in both. The table rebuilt from probe-vs-base is word for word the b31 Binder table (Weisberg) and the
    b31 Common Melody table (Chabad).
  - Spiro (SONG_OF_MOSES="TRUE"): 63,596 B, marks 1923–3536. Ours differed from mark 2163 (14:29 w10): the original sings
    the Song melody on 14:29 w10–11, 14:31 w14–15 and 15:21 w8–11, where Spiro has no "Song of Moses" TIP. Fixed at the
    root by R-SONG-TRUE-CLOSING (docs/M2-RESEARCH.md); now byte for byte.
## 2026-12-06 Tikkun first draw of a whole parashah (tt-vvg)

Not a behaviour of the original: our own cost. Opening B'reisheet (Shabbat, every tab: 1,729 words a column, 247 paired
lines with the data's breaks, 340 without) in "STaM:Left<|>Tropes:Right".

- **Hypotheses, written before measuring** (from the code): (H1) the live columns laid out twice, at the 30px fallback
  and again at the fitted size, every line (the Tikkun forced `content-visibility: visible`); (H2) ColumnFit.build lays
  out each whole-column copy twice (as drawn for the width, then `.fit-measure`); (H3) the pairing (`fit()`) clears,
  reads and writes every line's min-height: a forced full layout of both columns a pass, run on mount, at the new size,
  on `fonts.ready` even when loaded, and on each `loadingdone`; (H4) a second refit on `fonts.ready`; (H5) rendering.
- **Measured** (`scripts/tikkun-perf-e2e.ts --profile`: CDP Profiler + ThreadTime + PerformanceObserver longtask, the
  reading opened by a hash change from Psalm 150; Vite dev, headless Chromium, load 3-5, nice 19). The long task was
  render ~550 ms + refit ~850 ms (ColumnFit.build 700: the copies' layouts) + the pairing ~200 ms a pass (6 passes; the
  one at the fitted size 203 ms of forced layout). H1, H2, H3 confirmed; H4 not (fonts were loaded); without the
  breaks, `tikFlowMeasure` (every cell measured, ~210-330 ms) and a second full measure + pairing on `fonts.ready`.
- **Fix**: (1) the pairs are level by construction: each Tikkun column spans one grid row per heading or line and
  shares the Tikkun's rows as a subgrid (`styles.css .tikkun`, `ReadingView tikRows`); no line is measured for it, so
  the lines off screen keep `content-visibility: auto` (laid out 116 of 494 lines after opening, was 494). (2) The fit
  samples a column with one layout of its copy: the width from a copy of the first line, the natural widths from a
  copy that is measuring from birth (`fitWidth.ts sampleCopies`). (3) The paired flow measures with every line laid out
  (`.tik-measure`, only while it reads), and again on `fonts.ready` only if the fonts were not loaded at its last
  measure. (4) A tab jump in the paired flow is made again once on the re-cut lines (and the next frames): SHISHI
  landed at -2,153 px before (the verse rows' place), 0 now; with the breaks -60 before, -4 now.
- **Numbers** (3 runs each, longest task / main-thread CPU): with the breaks 1,737-1,980 / 2,066-2,336 ms before,
  1,003-1,095 / 1,308-1,353 ms after; without 1,149-1,395 / 1,395-1,715 before, 917-1,152 / 1,101-1,441 after. What is
  left: rendering both columns (~500 ms, Preact dev), the copies' layouts (~500 ms: 4 whole columns, as the Tikkun's
  lines are near equal width every line is a candidate for the second trial size), App's staff for the reading (~220).
- **Unchanged output**: the paired lines (every pair's word keys) and the size are identical before/after for
  B'reisheet with and without the breaks and the Noach haftarah (`--compare=before,after`); the first 15 rows' tops,
  heights and widths identical to 1/1000 px; `fit-width-e2e` prints the same 21 sizes before and after; pixels differ
  only in glyph antialiasing (lines with `content-visibility: auto` are paint-contained, as in every other view).
- Gates: `tikkun-perf-e2e` (in the sweep): only the lines near the view laid out (red on the old code: 494 of 494),
  and the longest task under 2,500 ms (red with `--slow=3000`); `tests/unit/tikkun-view.test.ts`: each column spans its
  own children (red with the headings left out of the count). `tikkun-pairs-e2e`, `m6-part2-e2e`, `m6-colors-e2e`,
  `fit-width-e2e`, `continuous-e2e --stage2` green.

## 2026-12-06 reference batch 40: Shir haShirim, Kohelet, Rosowsky/JTS, and the Haftarah/Esther/Tehillim tutorials

- **b40 (README, SHA256SUMS verified, 40 files; fixtures tests/fixtures/golden/b40-*).** TT6 6.0.422, a fresh launch for
  each speech capture. Shir haShirim and Kohelet open with no style notice; the default melody is "Ashkenazic - Spiro";
  the melody list offers Spiro and "Ashkenazic - Rosowsky/JTS" only. The Play menu has no "to end of Chapter" item; a
  Megillah's tabs are its chapters, so Play to end of Aliyah from N:1 w1 plays the chapter. Kohelet has 12 tabs.
  - 1 Shir haShirim ch. 1 (Spiro), 25,310 B, marks 0–675. 2 Kohelet ch. 1 (Spiro), 33,796 B, 0–889. Extra: Kohelet ch. 3
    (Spiro), 42,849 B, 2480–3582. All three byte for byte after the rules below (docs/M5-GATES.md "b40").
  - 3 Rosowsky/JTS 1:1 Play to end of Verse: Shir haShirim 682 B (0–13), Kohelet 1,078 B (0–24): byte for byte as they
    were. Extra Kohelet 3:1 (1,123 B, 2453–2476): byte for byte but the mark numbers; ours starts at 2444 (9 early).
  - 4a Haftarah Tutorial "The melody of Etnachta trope phrases" (Common Melody) and 4b Esther Tutorial (the same lesson,
    "Binder: No detours", the type's first-open style): 674 B each, marks 0–12, different bytes. Both byte for byte as
    they were. 4c Tehillim Tutorial "Melody of Oleh v'Yored" (Sephardic - Syrian, all seven phrases of Th03 in one
    string): 3,609 B, 0–94. Byte for byte but three marks (the H of the OLEH name, below).
  - Side observation: Stop during the Shir ch. 1 play left the selection on 1:17's last word, "(SOS 1:17) Trope: SILLUQ".
    Not modelled here.

## 2026-12-06 reference batch 40 staff: three Torah styles, Shir/Kohelet in Spiro and Rosowsky/JTS, three tutors

Read note by note off `tt-handoff/shots/b40` (crops at 2x, dots and accidentals at 4x) and gated in
`tests/corpus/staff-b40.test.ts`, one expected string per system of the shot. Side by sides: `docs/evidence/b40-*.png`.

- **5 (Gen 1:1–1:6, B'reisheet Rishon: J.Jacobson, Spiro, Avery/Binder; all PITCHBEND 0).** Every note, rest, slur and
  lyric of the full systems (five each, the fifth from `-scrolled.png`) is ours, unchanged. No key signature in any
  of them: Spiro Torah's KEY="F MAJOR" still draws "Va-yar"'s B♭4 with its flat. No barline in a reading.
- **1/2 (Shir 1:1, Kohelet 1:1, "Ashkenazic - Spiro", +4).** Flats on every altered note, as Esther. New: a natural is
  drawn by LETTER, in any octave. After E♭5 ("kei-ni", Kohelet "rei", "ha-va-lim") the next E4 is drawn ♮E4 (Shir 1:2
  "mi-ya-", Kohelet 1:1 "bi-ru-sha-la-", 1:2 "ha-kol ha-"). Ours tracked the octave's step: fixed in
  `markNaturals`. Kohelet 1:3 מַה־ prints "Mah-" (ours "Ma-"). The Tehillim tutor's (OWLEH- prints "o-leh-" too, while Gen
  1:12 (O75&EH- ("o se") and Gen 1:31 HIN."H- ("nei") stay silent (lyric golden). Rule (translit.ts, a guess over
  these four words): a final bare he after patach or segol, ending an accentless maqaf sub-word, is spelled `h`.
  Megillot show the red "R1" over 1:1, as ours.
- **3 (Rosowsky/JTS, PITCHBEND 0, PREFER_FLATS="FALSE").** Sharps on every altered note: the style's `a-` token is drawn
  G♯4 (F♯4 A4 G♯4 A4 on "kot", "he", "mar", "ne", with no natural on the A4 after it). Ours drew A♭4 then ♮A4.
  PREFER_FLATS="FALSE" now spells every altered note as a sharp (`staffSpelling` → `staffPitch`'s preferSharps). The
  tutor's staff now takes the same spelling. UNVERIFIED with a bend: every FALSE style has PITCHBEND 0. The Yerushalmi
  `b-` is now drawn A♯ (no shot). Pinned, not the staff (tt-d7y): Shir 1:2 "n'" is a 32nd and 1:3 "sh'" a dotted 32nd
  in the shot, but eighths in our melody.
- **4 (the tutors' exercise staff).** 4a (Haftarah, Common Melody -7) and 4b (Esther, Binder: No detours +4): every note is
  ours. The original's tutor staff has NO verse labels, a single bar after each phrase's rest (4c), and the double bar
  at the end (4a, 4b). Only the exercise's first syllable is capitalised ("Gal-gal … y'-shu-ot … mei-ri … tzi-nor").
  Ours drew "1:1", "1:2" … labels, no bars, and capitalised each phrase. Fixed: `tutorDecor` (labels off, bars, end double),
  and `exerciseStaff` lowercases each later phrase's first syllable. With these, our 4c systems break where the original's
  do ("mei-ri-" | "__ __ __ vei am"). Pinned (tt-d7y): 4c phrase 2's "y'" is a plain 32nd (82 ms in the reference's speak string,
  mark 12); ours is dotted.
- Not gated: the shot's selection box covers one syllable ("Gal") where ours covers the word. Our Torah system breaks are
  denser than the original's, as before (tt-3k0).

## 2026-12-06 reference batch 44: fill notes in Schubert, Moses Gaster, Rosowsky/JTS and Binder (speech)

Five fresh-launch speak() strings, `tt-handoff/shots/b44`, gated byte for byte in `tests/corpus/speak-b44.test.ts`.
- Mark numbers of a Play started mid-book count every note from the book's first verse in the chosen style: Gen 2:7 is
  mark 2003 in Schubert, Gen 6:5 is 7407 in Moses Gaster. A note-count difference anywhere earlier shows in them.
- A syllable before the stress that the context gives no note sings the stressed syllable's first pitch, timed as an
  upbeat: vocal shevas `AX<82>` / `AX<122>` in Rosowsky/JTS Song 1:2–1:9, `AX<82>` and three `<245>` syllables in Gaster
  Gen 6:5 and 6:7.
- Gen 24:67 HF/)O33H:EL/FH03 in Binder: `H E1<652,277>` (q) between the double pashta's `'O<326>` and the pashta's
  `L AH<489>`. The Common Melody capture (b24-4) sings `E1<489>` there.
- Gaster's pashta after a double pashta on a mileil word sings three notes, not the context's four (D C a, no last g).
- Schubert's kadma before the milra geresh-shaped ):ELOHI61YM (Gen 2:7) is the plain kadma `^g C6`, with upbeats on AL and DO.
- Rosowsky/JTS Song 1:17 (the chapter's last verse) sings the TIPCHA melisma `D D C# b a b C#` + `b` (marks 638–646).

## 2026-12-06 reference batch 41 part A: Rishon in six Torah styles, Gen, Deut and Tisha B'Av (speech)

Eighteen fresh-launch speak() strings, `tt-handoff/shots/b41` (A-*), gated byte for byte in `tests/corpus/speak-b41.test.ts`.
Rishon tab, first word, Play to end of Aliyah, in J.Jacobson, Spiro, Avery/Binder, Weisberg, Syrian Halab and Chabad:
B'reisheet (Gen 1:1–2:3), D'varim (Deut 1:1–11) and Tisha B'Av Shacharit (Deut 4:25–29; the picker row after D'varim).
- Syrian Halab sings the conjunctives of a PAZER, GERESH or TELISHA_GEDOLA clause inside a REVIA clause with the plain
  MUNACH melody (c, 165 Hz in this key): Gen 1:21 W:/)"74T K.FL-NE74PE$ HA95/XAY.F74H05 before HF75/ROME83&ET (marks
  814–821), 1:25 WA/Y.A74(A& (992–994), 1:30 W.95/L:/KFL-XAY.A74T (1345–1348). Not Halab's MUNACH TROPE_GROUP="REVIA" (e/).
- Everything else in the eighteen strings is what the port already sang (all 17 other captures byte for byte on the
  first run).

## 2026-12-06 reference batch 41 part B: the instrument's MIDI beyond Genesis (instrument)

ALSA sequencer logs (aseqdump, wall-clock stamps) with markers on the same clock, `tt-handoff/shots/b41` (B-*), and the
speak string of the same Play; gated in `tests/corpus/instr-b41b.test.ts` (copies in `tests/fixtures/golden/b41B-*` and
`tests/fixtures/midi/b41B-*`). "Play instrument accompaniment" ticked, Play to end of Verse from w1.
- Est 1:1 (Jacobson), Isa 1:1 (Haftarah - Standard melody, Common Melody) and Ps 1:1 (Sephardic - Syrian): every logged
  note is the sung pitch + 12 semitones, as in Genesis (no other transposition, no pitch bend, in any of the three styles);
  channel 0, velocity 72 on / 64 off; one program change (0) when the app opens the port, none at the Play; the TT6 order
  (off previous, off new, on new; a rest offs the note bare; the end offs the last two).
- The three logs lack the first 14, 14 and 15 notes of the Play: the first logged note-on comes 8.24 / 8.29 / 8.32 s
  after the Play marker, and is the transition into that note (its leading offs present). Isa 1:1 also lacks one of
  three repeated 67s (marks 51–53; mark 51 is an 82 ms vowel), as s1.log dropped a 28 ms first note.
- Onsets follow the speak string's ms at ~0.30–0.31 s per s (s1.log: 0.325), but not exactly: a short vowel after a
  consonant runs long (Est 1:1 `V <0,233>AX<82,233>`: 70 ms, where 0.31 × 82 = 25 ms) and a bare melisma vowel short
  (`'O <245,207>-`: 52 ms, not 76), as if the instrument followed the voice's own phoneme timing.
- The last note's off: 0.87 s after its on for a 1304 ms note (Est), 0.72 / 0.76 s for 652 ms (Isa, Ps). s1.log held a
  489 ms last note 0.47–0.48 s.
- Tefillah Trainer 2.1 (Demo), Weekday > Ashrei, w1, toolbar Instr. on, toolbar Play: it plays on through the prayer
  with the highlight following (reference). The speak string in memory is the whole of Ashrei, byte for byte the tef21
  default capture (marks 4096–4629; one of the two copies ran 2 bytes, `\v\n`, past the string's end). Its MIDI: the
  same notes (sung + 12; 116 Hz → 58), channel, velocities and startup program 0, but 2.1's own order: off previous,
  on new (no off of the new note first); a rest offs the note where it starts. All 270 logged notes are Ashrei's first 270.
- 2.1's Play svc from Ashrei: all 486 of Ashrei's notes in that order; the last (58, 833 ms) is never turned off: the
  next prayer's first note-on comes 1.0 s later with no off between. Interval timing ~0.255 s per s of ms in both runs.
- This contradicts the tef21 capture play-selected-word-vhu.txt (full program, V'hu Rachum w1 selected: Play spoke that
  word alone). Ours followed the earlier capture (R-TEF-PLAY-WORD); since b47 (below) ours plays on.

## 2026-12-07: b41 Sh'mot Rishon (Exo 1:1–1:17), four Ashkenazic styles

- Sh'mot / Shabbat, Rishon = Exo 1:1–1:17 (A-exo-tabs.png), as sedrot.xml says. Play to end of Aliyah from w1 in
  J.Jacobson (27330 B, marks 0..705), Spiro (27720 B, 0..718), Avery/Binder (27718 B, 0..718), Weisberg (27720 B, 0..718).
  Our play path speaks all four byte for byte with no change (speak-b41.test.ts). J.Jacobson has 13 fewer marks, as in
  Gen (1761 vs 1793..1809): the same pattern as the earlier b41 captures.

## 2026-12-07 E2E flakes under sweep load (tt-kdb): four races and CPU gates

Not a behaviour of the original: our own gates. Load made with `node -e "for(;;){}"` burners (3 at nice 0, or 4 / 8 at
nice 19 like the sweep's own processes; the box's usual load is ~3), 4 vCPUs, killed by PID.

- **m8-tutor "D test (threw): waitForSelector 15000 ms"**: not load but chance. The throw came at the LAST wait in D
  (54 of 55 checks passed): Next exercise after the chant waited for `.tt-line .tt-box`. Next exercise draws a random
  OTHER line of 2C.TXT; one draw in five is its one-trope test (`%92 P?` alone), which shows its name word and no box
  (panelView, reference msg 50739), so the wait could never end. Shown: Math.random forced to 0.1 gives the sweep's exact
  throw on the old script. Fix: wait for `data-exercise` to change, judge the line (the lone name: one word, no staff;
  else boxes, no names, no staff); on the lone name draw once more (never the same line twice), so the boxes' return is
  always checked. A mutant keeping names revealed on Next exercise turns both checks red.
- **m7-picker "Today at offset 0 re-centres"**: not date-dependent (the page runs at `?today=2026-12-04`): a read before
  the re-centre landed. Today (and a new range, mode or filter) selects the opening row in a `useEffect`, after the next
  paint; Playwright's click resolves first. In the page, right after the click the old row (End's Vayishlach
  18-Dec-2027) is still selected at a microtask and a setTimeout 0; the new one lands 10-38 ms later unloaded. The
  failure's detail showed the right row because it was read after the check. Fix: `listChose` waits (10 s) for the
  expected row selected and in view, then judges; used for every list-chosen row (+year, both Todays, Holidays only,
  Tehillim's opening row). With frames slowed 150 ms by an init script the old script fails this check (and C's Tehillim
  option, the same race); the new passes; a mutant Today without the re-centre fails it.
- **Thread CPU time is not load-independent here**: the kernel lacks CONFIG_PARAVIRT_TIME_ACCOUNTING, so host steal and
  contention are billed to the running thread. The Tikkun's longest task (`breisheet-flow`): wall 1,043 ms idle, 2,285-
  3,526 under 3 nice-0 burners (the old 2,500 ms wall gate red 2 of 3, as the sweep's 2,747), 5,054-7,875 under 8 nice-19
  (load 11); its thread CPU (trace `tdur`) 1,068 -> 1,684 over the same range. Stage 3's resize CPU median 328-411 ms
  (the sweep read 463 against 450).
- **Yardstick** (`scripts/lib/cpu-reference.ts`): fixed text layout at five widths plus an integer loop, run in the same
  page; its CPU time ~130-230 ms. Ratios over it: the Tikkun's longest task 5.9-8.6 from idle to load 11 with no trend;
  Stage 3 resize 1.73-2.48.
- **tikkun-perf** now gates the longest task's CPU / yardstick median < 11 (and that a 'toplevel' trace saw the task:
  its wall equals the longtask observer's), gross bounds 5,000 ms CPU and 20,000 ms wall. Red: the pre-tt-vvg code
  (afd191e^) unloaded 2,014 ms CPU / 148 = 13.6 (its wall 2,110 passed the old 2,500 gate); under 4 nice-19 burners the
  old code's longest task split smaller (1,473 / 147 = 10.0, not caught; its laid-out-lines gate, 494 of 494, is red at
  any load). `--slow=1500`, now a fixed amount of work (calibrated in CPU, `spinFor`; the old wall-clock busy loop did
  less work the busier the box): 13.9-18.9 at every load.
- **continuous --stage3** now gates the resize median CPU / yardstick median < 3, each resize solving the text exactly
  once, gross 1,500 ms CPU and 3 s wall. Red: `--slow-resize=300` (fixed work) 4.14 idle, 3.61-4.14 loaded;
  `--slow-resize=150` 3.54 idle but 2.59 under 4 burners (a 150 ms regression is caught only unloaded).
- Aside: a stray self-link `local/wlc/wlc -> local/wlc` in the main checkout (dated Dec 5) loops any watcher that
  follows it; the dev server ignores `local/`, but a copy outside it crashed a vite.
- Final runs (3 nice-0 burners, load 3-10, then unloaded): m7-picker, m8-tutor (its one-trope draw came up in both),
  tikkun-perf (ratios 6.91 / 7.88 loaded, the flow task 7,157 ms wall; 8.19 / 8.60 unloaded) and continuous --stage2
  (Stage 3 ratio 1.96 loaded, 1.94 unloaded; Play follow green) all green; `--slow=1500` red at 14.17 and
  `--slow-resize=300` red at 4.21 under the same load.

## 2026-12-07, captures on disk that no test read (no new reference work; the reference is paused)
- `tt-handoff/speak/m519-casablanca-rising-{on,off}.txt` (reference msg 50526): B'reisheet, every tab, Play from 1:1,
  Sephardic - Moroccan - Casablanca, the Rising box ticked / unticked: one string (sha fa39f441…), 314,295 B, 8,078 marks.
  Read for tt-cqx only until now. Now the Casablanca style gate (tests/corpus/speak-m519.test.ts; rules in
  docs/M5-GATES.md 2026-12-07).
- `tt-handoff/midi/speak-F4-pitch12.txt`: the MIDI batch's F4 at Pitch "+12 tones" (every Hz of m553-f4-rishon doubled);
  gated in speak-range-play.test.ts.
- The reference's probe summaries (b34/b35/b39 `*-verse-runs*.txt`, `per-verse-syllables.txt`) agree with the gated bytes
  they summarise, line for line.

## 2026-12-07 E2E flakes under sweep load, part 2 (tt-kdb): effects after paint, page loads, a slow emulator, a hook

Not a behaviour of the original: our own gates. Load as in part 1: 3 nice-0 `node -e "for(;;){}"` burners on the 4
vCPUs (load 5-9), killed by PID. 4 nice-0 burners are too many: the nice-19 page then cannot load in 60 s at all. New
race finder: `E2E_SLOW_FRAMES=<ms>` (scripts/lib/e2e-prefs.ts) delays every requestAnimationFrame callback in every page
a script opens, and with it Preact's after-paint work.

- **Preact 11 runs a useEffect's cleanup at unmount after the next paint**, not at the unmount (preact/hooks
  `options.unmount`: "Passive cleanups run after paint", preact#4299). Our dialogs return the focus to their opener in
  such a cleanup, so right after Escape the focus sits on `<body>` for a frame (or Preact's 100 ms fallback timer).
- **m10-help "focus returns to the What you hear toolbar button"** and **calendar "focus back on the Calendar button"**:
  both read `document.activeElement` straight after Escape. Reproduced: the old calendar script with E2E_SLOW_FRAMES=150
  under 3 burners failed this check in 2 of 13 runs (on `<body>`; 500 ms later on the Calendar button). The fix: wait
  (5 s) for the focus, then judge. A mutant that returns the focus 1 s late fails both old scripts with the sweep's symptom
  and passes both new ones. With the focus return removed, both new scripts fail (`"<body>"`). The same wait now guards
  three more checks, none seen failing: m10's "the guide takes focus" and m8's "the dialog takes focus (OK)" (both set
  in a mount effect), and calendar's Open reading row, which waits as m7-picker's listChose does.
- **door67 "splash: gone after ~7 s"** (11.2 s in the sweep): the timing started at `goto`, so the page's own load
  counted (10.4 s from goto under 3 burners). Its "not dismissed by Escape/click" part raced too: the keys came after
  the reading and a screenshot, and under load the box had already gone (at2 = 0). Now it is timed in the page from the
  box's appearance (a MutationObserver). It must be shown >= 7,000 ms, and gone within 1,000 ms of the later of its 7 s
  and the reading being shown, not counting long tasks in between. Escape and the click come at once, before the 7 s are
  up. Results: loaded, shown 7,110 ms and 110 ms late; idle, 7,067 ms and 67 ms late. Red: SPLASH_MIN_MS 5000 gives
  shown 5,081 ms; SPLASH_MIN_MS 9000 gives 2,077 ms late (the old 12 s-from-goto bound passed a 9 s box unloaded).
- **door10 crashed waiting for `.staff-pane svg.system` (30 s)**: the maz-ri search opened a fresh B'reisheet page for
  each width (1600, 1589, 1578, met at 1567), and each page drew all ~196 systems (`__staffAll`). That took 8-12 s per
  page idle, and 16-26 s of the 30 s bound under 3 burners. Now it uses one page, narrowed 11 px at a time, and at each
  width it waits for the staff laid out at that width (the first system's width equals the pane's inner width). The
  result is the same: 1567, same systems, 42 s idle. Red: a Staff that never lays out again on a resize fails it.
- **continuous-stage2 "Play follow: the chant reached Shlishi"** (sung 50.5 at 90 s): the emulator makes the chant's audio
  slower than real time on a loaded box (player.ts, tt-6v1). From 2:19 to 2:20's 7th word took 61.5 s idle and 70.5 s
  under 3 burners (load 7), against the fixed 90 s. Now the check waits while the chant moves (the sung word, or
  `__chant` chunks/samples). It fails once nothing has moved for 30 s; the longest still stretch measured 1.3 s idle and
  7.0 s loaded. Red: audio that stops coming after 20 s fails at 50 s. The sweep's failure itself was not reproduced
  here: the old script is green at 3 burners.
- **cheap-batch**: the sweep's failure is not reproduced, and its log is gone. The old script was green 5 of 5 under 3
  burners with E2E_SLOW_FRAMES=150. Its fixed sleeps (500 ms, 1.5 s, 800 ms) now wait on what they read. Its second
  2009 prayer used to pass on the first prayer's words and fetch; it now needs its own button pressed, its words shown
  and its own file fetched. Red: a click on a second prayer that does nothing passes the old script and fails the new.
- **x86 int-vectors "Hook timed out in 10000ms"** (full suite, with another vitest running): tests/setup.ts yielded
  before every test (tt-kj1), so in a file of 5,868 tests of ~1 ms, most of the wall time was inside that hook (tests
  9.8 s; 2.4 s without it). Any worker stall over 10 s that lands in a hook fails it: hooks keep vitest's 10 s while
  full-suite.sh gives tests 60 s, and a stall inside a sync test passes. Shown by stopping the worker with SIGSTOP for
  12 s mid-file: the old setup failed 2 of 4 runs with that exact error; the new setup failed 0 of 4. Now the hook yields
  only once the loop has been held 250 ms; otherwise it returns at once. speak-range-flags' longest loop block is 0.5 s.
  What stalled the worker in the original run (another vitest, memory) is not known.

## 2026-12-07 reference batch 45: Rosowsky/JTS Kohelet chs. 1–2, Avery/Binder Gen 24:53–67, Moroccan (Idelsohn) Rishon (speech)

Four fresh-launch speak() strings, Play to end of Aliyah from the tab's first word, `tt-handoff/shots/b45` (SHA256SUMS
verified), copied to `tests/fixtures/golden/b45-*` and gated in `tests/corpus/speak-b45.test.ts`.
- Kohelet in Rosowsky/JTS: the Ch. 1 tab sings marks 0–871 and the Ch. 2 tab 873–2451, so one mark number (872) is used
  by neither string. Ours leaves one unused there too (ours 873). Kohelet 3:1 (b40) starts at 2453, again after one unused number.
- Qoh 1:7 $E70/HA/N.:XFLIYM03 (mahpakh and pashta on one word) in Rosowsky/JTS: `SH EH<326,247>` `EH<652,185>` (the
  mahpakh), then `H AH<326,185>` `NN AX<122,185>` `CH AH<326,185>` `L 'IY<326,277>M` and the rest `JH<245>` (marks
  251–257). The pashta sings only its C# (no b q), and its shewa upbeat is `t.` 122 ms. Ours sings `AX<82>` and
  `'IY<326,277>` `'IY<652,247>M`: one note more, which is the whole of the one-mark difference before Kohelet 3:1 (b40,
  R-ROS-MARK-OFFSET). The verse's first K.FL-HA/N.:XFLIYM03 (pashta alone) sings both notes (`'IY<326,277>` `'IYM<652,247>`),
  and so does Song 1:7 $E70/)FH:ABFH03 (mahpakh + pashta, b44-3 marks 289–294). Everything else in chs. 1–2 is ours.
  Pinned (RATCHET, it.fails) as R-ROS-PASHTA-MAHPAKH.
- Avery/Binder Gen 24:53–67 (marks 4040–4761) is ours byte for byte. 24:67 HF/)O33H:EL/FH03 sings `H E1<652,277>` (q)
  on the chataf HE (mark 4707), as Binder did at b44-4.
- Moroccan (Idelsohn) B'reisheet Rishon (marks 0–1598): the aliyah's last word, Gen 2:3 LA75/(:A&O75WT00, sings the
  SILLUQ DEFAULT `^g8 ^C8 a4` (`L AH<326,196>` `AL A1<326,261>` `S 'O<652,220>T`, marks 1596–1598), not the style's
  SILLUQ TROPE_GROUP="END_OF_ALIYAH" `^a8 g2`. The MERCHA and TIPCHA before it sing the notes their END_OF_ALIYAH and
  SOF_PASUK contexts share (f, f g), so the capture cannot say which of the two they took. Ours now matches it (R-GROUP-ALIYAH,
  context.ts: TROPE_GROUP="END_OF_ALIYAH"/"END_OF_BOOK" are compared as head names and never hold).

Reference questions left by this batch:
- R-ROS-PASHTA-MAHPAKH: Rosowsky/JTS, Play to end of Verse at Qoh 7:10 ($E70/HA/Y.FMIYM03: four syllables, no shewa) and
  at Song 3:4 ((AD-$E70/H:AB"Y)TIY/W03: a chataf and three syllables before the pashta). Does the pashta drop its b, and
  how long are the upbeats? A runtime trace of the PASHTA unit on Qoh 1:7 w8 in Rosowsky/JTS would settle it directly:
  the syllable range and stressed syllable it gets, the upbeat count k, and its notes in and out.
- R-GROUP-ALIYAH: a runtime trace of the context index chosen for the Idelsohn TIPCHA at Gen 2:3 ):ELOHI73YM
  (END_OF_ALIYAH or SOF_PASUK). The output cannot tell them apart. Also: whether Rosowsky/JTS's TIPCHA END_OF_CHAPTER context
  holds through its END_OF_CHAPTER="TRUE" alone.

## 2026-12-07 reference batches 27 and 46: FILL in Hungarian and Propis, Moses Gaster Maftir, J.Jacobson Gen 3:21/4:3, Casablanca Rishon (speech)

Six fresh-launch speak() strings, `tt-handoff/shots/b27` and `tt-handoff/shots/b46` (SHA256SUMS verified), copied to
`tests/fixtures/golden/b27-*` and `b46-*` and gated in `tests/corpus/speak-b27.test.ts` and `speak-b46.test.ts`. No rule
was changed: five strings are ours byte for byte on arrival, and the sixth differs only in its mark numbers.

| capture | marks | result |
|---|---|---|
| b27 1a Hungarian, Chayei Sarah Chamishi (Gen 24:53–67), Play to end of Aliyah | 3859–4538 | PINNED: each mark's text is the reference's, but ours is numbered 3 early (3856–4535) |
| b27 1b Propis, the same | 3893–4580 | exact |
| b27 2 Moses Gaster, B'reisheet Maftir (Gen 6:5–8) from 6:5 | 7407–7594 | exact (it contains b44 2a and 2b mark for mark) |
| b46 1a J.Jacobson, Gen 3:21, Play to end of Verse | 4061–4100 | exact |
| b46 1b J.Jacobson, Gen 4:3, Play to end of Verse | 4407–4446 | exact |
| b46 2 Moroccan Casablanca, B'reisheet Rishon (Gen 1:1–2:3), Play to end of Aliyah | 0–1917 | exact (header and marks 0–1917 are m519's) |

- **FILL is settled (tt-9i4).** In Gen 24:67 HF/)O33H:EL/FH03, the chataf HE between the DOUBLE_PASHTA and its PASHTA
  sings the next note's pitch, timed as an upbeat with k = 0. Both styles tell this apart from "the previous note's length":
  - Hungarian (DOUBLE_PASHTA C8 on 'O, PASHTA AFTER=DOUBLE_PASHTA a8): mark 4484 is `H E1<489,233>`. Round(8 × 4/5) = 6
    is a dotted eighth, 489 ms. The previous length would be 326.
  - Propis (C6 on 'O, then C4): mark 4524 is `H E1<978,277>`. Round(4 × 4/5) = 3 is a dotted quarter, 978 ms. The previous
    length would be 489.

  This is R-FILL-PAST-STRESS (allocate.ts, from b44-4), now seen in two more styles. Red: with the rule taken out
  (`kf = kc`), the Propis byte gate, the FILL test and the Hungarian ratchet all fail. Restored, they pass.
- **R-GROUP-RANK4 holds in Casablanca**, a second Sephardic style after Halab (b41). These are conjunctives in a rank-4
  clause inside a REVIA clause:
  - Gen 1:21, before the PAZER (marks 987–994)
  - 1:25, in the GERESH clause (1212–1214)
  - 1:30, before the TELISHA_GEDOLA (1656–1659)

  All three sing MUNACH DEFAULT, every note e- at 196 Hz, and not TROPE_GROUP="REVIA". A munach of the REVIA clause
  itself, 1:30 RO/MEYS (marks 1696–1697), does sing TROPE_GROUP="REVIA", starting at 147 Hz. Red: with the rule taken out
  (`r >= 5` in units.ts), the Casablanca byte gate fails at mark 987 and so does the rule test. Restored, they pass.
- **The J.Jacobson captures cannot test R-GROUP-RANK4.** Its KADMA's TROPE_GROUP="TEVIR" context also needs
  BEFORE="MERCHA". At 3:21 the KADMA (YHWH63) comes before the AZLA ):ELOHI61YM and sings BEFORE="AZLA" `^c8 f4`
  (marks 4067–4069). At 4:3 it comes before a GERESH and sings DEFAULT `^f8 a4` (4417–4419). Both are green with the rule
  taken out. 3:21 closes Shlishi, so this capture also gates the END_OF_ALIYAH contexts (MERCHA, TIPCHA, SILLUQ) under
  Play to end of Verse.
- **The Hungarian mark offset is pinned as R-HUNG-MARK-OFFSET (bead tt-zur6).** Every one of the 680 marks has the reference's text, numbered
  3 lower in ours. So before 24:53, in Gen 23:1–24:52 (Rishon to Revi'i, not captured in Hungarian), ours sings 3 events
  fewer than the reference. Propis, Binder (b44) and Avery/Binder (b45) count those same verses exactly. Hungarian contexts
  that the verses use and Chamishi does not are therefore the suspects:
  - MUNACH DEFAULT at 24:10 w0 (before a TELISHA_GEDOLA)
  - MUNACH BEFORE=ZARKA, MUNACH TROPE_GROUP=SEGOL
  - KADMA BEFORE=DARGA
  - MUNACH_LEGARMEH, GERSHAYIM, PAZER, TELISHA_GEDOLA/KETANA, ZARKA, SEGOL
  - the SHALSHELET of 24:12 (16 main notes)

  None of these is fitted. The pin is a RATCHET (ours renumbered by +3 equals the golden) plus an it.fails byte gate.

Reference questions left by these batches:
- R-HUNG-MARK-OFFSET: "Ashkenazic - Hungarian", Chayei Sarah Shabbat. For each of the Rishon, Sheni, Shlishi and Revi'i
  tabs, Play to end of Aliyah from the tab's first word, fresh launch. Each tab's first mark locates the tab that holds
  the 3 events, and its text locates the word.
- R-GROUP-RANK4 for a TEVIR-group KADMA: a KADMA before a MERCHA, inside a GERESH/AZLA clause that sits inside a TEVIR
  clause, in J.Jacobson. That is the only shape that reaches the context. Not asked yet: such a verse has to be found first.

## 2026-12-07 reference batch 42: the Song of Moses probe in Spiro and Rosowsky (R-SONG-TRUE-CLOSING verified; R-GROUP-REVIA)

Four fresh-launch speak() strings and two reference listings, `tt-handoff/shots/b42` (SHA256SUMS verified), copied to
`tests/fixtures/golden/b42-*` and gated in `tests/corpus/speak-b42.test.ts`. B'shalach (Shabbat) R'vi'i, Exo 14:26–15:26,
Play to end of Aliyah from 14:26 w1, in two SONG_OF_MOSES="TRUE" styles. Each style was run twice:
- base: the original tropedef.xml
- PROBE: the b31 Song probe file, in which every NOTE of a SONG_OF_MOSES="TRUE" CONTEXT is also pitched "A" (466 Hz)

| capture | marks | result |
|---|---|---|
| Spiro base (63,596 B; the same bytes as b34's Spiro capture) | 1923–3536 | exact |
| Spiro PROBE | 1923–3536 | exact (our probe tropedef: TRUE contexts at A) |
| Rosowsky base (63,528 B; first Torah capture of this style) | 1911–3522 | exact after R-GROUP-REVIA (before: red at mark 1911) |
| Rosowsky PROBE | 1911–3522 | exact after R-GROUP-REVIA |
| `*-changed-marks.txt` (both styles) | | rebuilt line for line from the base and probe bytes (tests/helpers/probeListing.ts changedMarks); its verse labels are our rows' |

- **R-SONG-TRUE-CLOSING is VERIFIED in Spiro and Rosowsky.** The rule says a TRUE style's Song words are its "Song of
  Moses" TIPs plus the Common table's closing (SofPasuk/EndOfBook) words. It was inferred from the b34 Spiro base. The
  probe shows which words actually take a TRUE context, and these are exactly the rule's words that the style's TRUE
  contexts can reach. The cross-check maps every changed mark to its word through our marks:
  - In Rosowsky the probe changes **every** word the rule gives the Song in the span: 22 verses, 14:29 w10–11, 14:31
    w14–15, 15:1 w14–17 … 15:21 w8–11.
  - In Spiro it changes a subset of those words. A TIPCHA after a MERCHA keeps its plain melody (15:1 w15 W:/ROK:B/O73W,
    marks 2360–2365) because Spiro lists TIPCHA AFTER="MERCHA" before its SONG_OF_MOSES="TRUE" context, and Rosowsky lists
    it after. So document-order precedence (context.ts) is seen here too.
  - The probe needs both halves of the rule:
    - Without the closing words (14:29, 14:31 and 15:21, which are not TIPs in either style), the probe is red at 14:29,
      the first changed mark of the reference's listing (Spiro 2163, Rosowsky 2151).
    - With the TIPs cut to the verses the Common table lists, it is red at 15:3, also the listing's first changed mark
      there (Spiro 2432, Rosowsky 2420).
  - No word data was added. song-of-moses.json and passages.ts are unchanged; only the comments now say VERIFIED.
- **R-GROUP-REVIA (new, units.ts): a REVIA head has no outer head.** Rosowsky 14:28 w1 WA/Y.F$U74BW. is a MUNACH before
  the REVIA HA/M.A81YIM, and that REVIA clause sits inside a ZAKEF_KATON clause. The original sings it with MUNACH
  BEFORE="REVIA" `^g C10 a6`: `V AH<207> YY AH<207> SH 'U<277> V U<233>`, marks 2044–2047. Before the rule, we sang MUNACH
  TROPE_GROUP="ZAKEF_KATON" `^C C10 a10 C10`, because that context comes first in the style and the REVIA's outer head
  (ZAKEF_KATON) satisfied it. Before the rule Rosowsky was off in two ways:
  - The mark numbers: ours started at 1920 against the reference's 1911, so we sang 9 marks too many in 13:17–14:25.
  - The tab itself: 6 marks too many, the first at 2044.

  With the rule, both strings are byte for byte. It joins R-GROUP-RANK4 (b41: rank-4 heads have no outer head) and
  R-GROUP-PSALM. Of the rank-3 heads, only PASHTA's outer head is evidenced (E1, Esther: a MUNACH in a PASHTA clause
  before ZAKEF_KATON is in ZAKEF_KATON). Red: with the rule out, the Rosowsky byte gate and probe fail at mark 1911
  (the numbers), the 14:28 test and the cross-check fail, and so does the b27 1a Hungarian byte gate. Restored, they
  pass. R-SONG-TRUE-CLOSING red the same way: with the SofPasuk closing words dropped in passages.ts, both byte gates,
  both probe reproductions and both cross-checks fail. Restored, they pass.
- **R-HUNG-MARK-OFFSET (b27 1a, bead tt-zur6) is settled by the same rule.** Hungarian Chayei Sarah Chamishi was each mark
  the reference's, but numbered 3 early. With R-GROUP-REVIA, ours sings the 3 missing marks in Gen 23:1–24:52, and 1a is byte for
  byte. Its RATCHET and it.fails pins became a BYTE GATE (speak-b27). Every other gated speak, m5, rmel and melody test is
  unchanged.
- **The other TRUE styles are still UNVERIFIED** (R-SONG-TRUE-OTHER-STYLES):
  - **Rosowsky (High Silluq)** has Rosowsky's TIPs and TRUE contexts.
  - **Rosenbaum/Lipton, Propis and King** have different TIPs: 14:29 w10–11, 14:31 w12–15, 15:16 w2–14 (this range
    covers the Common table's ZakefKaton words 15:16 w10–11) and 15:21 w8–99. Under the rule, their 14:31 w12–13 and
    15:16 w2–11 are Song words. A probe would test that.
  - **Kreinces** has TRUE contexts but no Song TIP at all. passages.ts then gives no word the Song (the closing words are
    added only to a style that has TIPs), so Kreinces sings the Song plainly. Whether the original sings the closing
    words there is open.

  Reference ask: the same probe in King (or Propis or Rosenbaum/Lipton) and in Kreinces.
## 2026-12-07 reference batch 49: staff barlines and end bars (tt-c57, screenshots)

Twelve PNGs at 1600x1200 from TT6 6.0.422, in `tt-handoff/shots/b49` (SHA256SUMS verified). The staff is the bottom pane.
Each shot was compared by eye with our whole-document staff (ui/docStaff.ts) built from the real default melody. The
cases are gated in `tests/corpus/staff-b49.test.ts`. **No code changed.** The decorations already matched, so this
batch turns R-BAR and the end-bar rule from UNVERIFIED into VERIFIED for Esther and the Haftarah.

| shot | the original | ours |
|---|---|---|
| 1-3a Esther, Ch. 6 tab, one word back (5:14 into 6:1–6:3), Binder: No detours | no barline anywhere: not at the etnachta, a verse end, the chapter boundary, nor at either end of a row (no line before the clef; the staff lines stop at the right edge). 5:14 ends with a dotted quarter rest, then a bare "6:1" (no marker) on the same row | the same: no bars in the whole book's staff except the end; `rq.` before 6:1; no marker, no system break |
| 2 D'varim, "Haftarah - Standard melody" (Isa 1:1–27), 1:13 selected | no barline in or between rows; 1:14 starts mid-row after a rest | no bars; a rest before 1:14 |
| 3b Esther 10:3, the book's end | the last notes, a dotted quarter rest, then at once a thin-thin double bar (no thick stroke); the rest of the row and the rows below are empty staves | `rq.`, then the `double` end bar: two equal strokes (`.bars line`, one stroke width) from the top line to the bottom one, after the last item; the staff lines run to the pane's edge |
| 3c Isa 1:27, the haftarah's end | the same as 3b | the same as 3b |
| 3d B'reisheet, Rishon's end (Gen 2:3) | no bar: a dotted quarter rest, then on the same row a maroon "Sheini" over "2:4" and Sheini's first words | `rq.`; no bar, no new system; the marker "Sheini" on 2:4's label, on the same system |

- **Red.** Four mutants were each run against the new test and then restored. Barring Esther and the Haftarah
  (BARRED_TYPES) fails three of its five tests. A double bar at every tab end fails two. Starting every tab on a new
  system fails two. A double bar only at a book end fails all five.
- **Still UNVERIFIED.** Barlines inside Ruth, Shir, Kohelet and Eichah (assumed none, by analogy with Esther). The end
  bar of Ruth and Kohelet. The end of a Torah book other than Genesis (it follows the End of Book rule). The markers
  R'vi'i to Sh'vi'i (by analogy with Sheini and Shlishi).
- **Not built.** Below the last system the original fills the pane with empty staves that have only a clef. Our staff
  pane stops after the last system. This is pane fill, not a decoration (tt-snen).

## 2026-12-07 reference batch 50: the Qoh 1:7 PASHTA probe in Rosowsky/JTS (R-MAHPAKH-SHEWA-STRESS), Hungarian Chayei Sarah Rishon and Sheini (speech)

Four fresh-launch speak() strings, `tt-handoff/shots/b50` (SHA256SUMS verified), copied to `tests/fixtures/golden/b50-*` and
gated in `tests/corpus/speak-b50.test.ts`. All four are byte for byte.
- Hungarian (b50 item 1, withdrawn by the reference but captured), Chayei Sarah, Play to end of Aliyah from the tab's first word:
  Rishon (Gen 23:1–16) marks 0–780, Sheini (Gen 23:17–24:9) marks 782–1520. Both byte for byte; b42's R-GROUP-REVIA
  already gave the marks before Chamishi (b27 1a).
- Rosowsky/JTS, Kohelet Ch. 1 tab, Play to end of Verse from Qoh 1:7 w1 (marks 210–278), and the reference's runtime PROBE: a
  tropedef in which only this style's PASHTA DEFAULT notes were re-pitched, `^f#8 C#8 b4` to `^c8 e8 g4` (built in the
  test from the real file). The probe sings 210–279. On w8 $E70/HA/N.:XFLIYM03 (mahpakh + pashta) the base sings HA NA
  CHA as upbeats at k = 2 (`NN AX<122>`, though there are 3 pre-tonic syllables), then `L 'IY<326,277>M` with no b. The
  probe sings the same upbeats and then both notes, `'IY<326,165>` `'IY<652,196>M`. So the third note is dropped only when
  it FALLS. That is A2's last note moving to a post-tonic syllable that is not there, as with R-PASHTA-PAST-STRESS (the 03
  after a 33). w1 K.FL-HA/N.:XFLIYM03 (the pashta alone, same letters) sings k = 4 and both notes, in base and probe.
- **R-MAHPAKH-SHEWA-STRESS** (events.ts `mahpakhShewaStress`, tt-zlsq closed): the unit after its word's own mahpakh (70)
  takes as the word's stress the syllable that lies as many syllables before its own as its pre-tonic syllables hold
  vocal shewas. Put another way, the stress is counted as if the shewas were not syllables: on w8 that is XF, not LIYM.
  The upbeats still go on every syllable before the unit's own, compressed as k = the syllables before that stress (B-S3's
  tonic): k = 2. The unit sings past the stress, so a falling last note is not sung. The rule explains:
  - base and probe;
  - Spiro's b40-2 on the same word (`NN AX<82>` = k 2 + A6 1). **R-A6-MAHPAKH is retired**: it read that word as k = 3
    with the mahpakh not assimilating;
  - Song 1:7 $E70/)FH:ABFH03 (b40-1, b44-3): it has no vocal shewa (chataf HA1), so the rule does not apply, and it sings
    both notes.

  Reds on real code:
  - rule off: 11 tests red (b50 base and probe, b45 1a/1b, b40 Spiro ch. 1 and Kohelet 3:1).
  - the tonic without past-stress: the base, b45 and b40 3:1 are red, and the probe stays green.
  - R-A6-MAHPAKH restored: b40-2 Spiro is red at mark 259.
  - The rule widened to every unit that follows another on its word (63, 74, 11 …): 213 gate tests red.

  The rule reaches two words in readings.jsonl: Qoh 1:7 and Ps 65:9 WA/Y.I70YR:)63W.05. No Syrian Tehillim gate changes.
  UNVERIFIED in mechanism: one word decides it.
- Retired: the b45 RATCHETs 1a/1b and their it.fails (R-ROS-PASHTA-MAHPAKH). Kohelet chs. 1 and 2 in Rosowsky/JTS are byte for
  byte. Also the b40 RATCHET Kohelet 3:1 and its it.fails (R-ROS-MARK-OFFSET): 3:1 is byte for byte.

Reference ask (optional, would test the mechanism): Rosowsky/JTS Play to end of Verse at Qoh 7:10 $E70/HA/Y.FMIYM03 (no
shewa: the rule predicts k = 2 upbeats `e` and both notes) and Song 3:4 (AD-$E70/H:AB"Y)TIY/W03.

## 2026-12-07 reference batch 21: how the original reaches the options our lists left out (tt-6xb, shots/b21)
TT6 6.0.422, activated Deluxe+Tehillim. 27 dialog crops, README.txt with every option label and Details range,
SHA256SUMS. Diaspora, "Use annual maftir" unticked. Gated in `tests/corpus/m7-picker.test.ts` "reference batch 21".
- **Hoshana Rabbah** (2-Oct-2026, hoshana-rabbah.png): under "Torah readings (Hoshana Rabbah)" / "Hoshana Rabbah -
  Diaspora" a second section "Tehillim - Psalms (Hoshana Rabbah)": Tehillim Book 1..5. Ours now lists the holiday
  row's TYPE="Tehillim" options so (picker.ts rowOptions). Israel not captured (same rule).
- **Chanukah in a triennial year** (chanukah-cycle0..3.png, chanukah2025-tri1-scrolled.png, chanukah2026-tri1*.png):
  15-Dec-2025 lists "Day 6 (Shabbat Mikeitz+Rosh Chodesh-Cycle N)" in year N in place of the annual line;
  5-Dec-2026 in year 2 lists "Day 1 (Shabbat Vayeishev Triennial year 2)" (preselected; GEN38:1-38:5 … 38:27-38:30,
  Maftir NUM7:1-7:17) and "Day 8 (Shabbat Mikeitz Cycle 2)". Rule (picker.ts withYear): an annual CYCLE="0" line is
  replaced by the CYCLE="N" option that follows it in the file. Only Chanukah has such options among the holidays, so
  "holiday rows never take triennial options" (j9w, Pesach and Rosh Chodesh Iyyar) still holds for every other holiday.
  Shabbat on Day 2, 3, 4 or 7 is not captured (UNVERIFIED, same rule).
- **Chanukah's haftarot** (same shots): 2025 (Shabbat Day 6 on Rosh Chodesh) lists only "Haftarah: Shabbat
  Chanukah+Rosh Chodesh+Erev Rosh Chodesh"; 2026 (Shabbat Day 1 and Day 8) "Haftarah: Shabbat Chanukah" and "Haftarah:
  Shabbat Chanukah II". We listed all three every year; now one per Shabbat (picker.ts chanukahHaftarot). A week with
  one plain Shabbat lists "Shabbat Chanukah" alone (UNVERIFIED).
- **Vayakhel 6-Mar-2027** (read alone, Shabbat Shekalim; vayakhel2027-annual.png): "Shabbat Shekalim" (Maftir
  EXO30:11-30:16), "Shabbat afternoon (P'kudei)", "Weekday"; "Haftarah: Shabbat Shekalim: Ashkenazim", "…: Sephardim
  and Chabad". Ours already matched. Option #22 "Maftir Parashas Shekalim" is not listed: the Shekalim Maftir comes
  through "Shabbat Shekalim".
- **R'eh**: 8-Aug-2026 and 28-Aug-2027 ordinary (Shabbat / Shabbat afternoon (Shoftim) / Weekday / Haftarah; ours
  matched). 11-Aug-2029 (Rosh Chodesh Elul 11/12-Aug, so Shabbat is Rosh Chodesh and Erev Rosh Chodesh): "Shabbat Rosh
  Chodesh" (Maftir NUM28:9-28:15) and four haftarot, file order: "Haftarah Shabbat Rosh Chodesh" (#12), "… and Erev
  Rosh Chodesh" (#13), "Haftarah R'eh with first & last Shabbat Rosh Chodesh verses" (#16: ISA54:11-55:5,
  ISA66:1-66:1, ISA66:23-66:24, ISA66:23-66:23, matched by range), "… & Erev Rosh Chodesh verses" (#17). We listed
  only #13 and #17 (the first tag's). Rule now (picker.ts parshaOptions): a Rosh Chodesh tag takes the haftarot of
  every Rosh Chodesh tag of the date. Shekalim on Rosh Chodesh keeps its own six (Mishpatim 2026, unchanged).
- **Megillot only** (meg-esther.png): the "Megillot" row's five options (Details "Megillot: Megillat Esther …
  EST1:1-10:3"), as ours already did. The five separate READINGs "Megillat Esther" … "Megillat Eichah" have the same
  ranges and are not what the list opens, so they stay unreached (explained, not a gap).
- **Demo readings**: in no list of the activated install (All Readings to its end, Holidays, Megillot, Tehillim, the
  Tutor dialog). "Custom readings" opens the custom-reading editor, not a list. An unactivated install was not tested.
  Our port has no activation or demo mode (every reading is available, as in an activated install), so the Demo
  readings are not offered: the same as the original as captured.
- **Not modelled:** the cycle dropdown's shown year changed with the selected row (year 1 picked on Chanukah 2025, then
  year 2 on Chanukah 2026, year 3 on R'eh 8-Aug-2026). Ours keeps the chosen cycle; tt-v3k1 asks the reference.

**Reachability now (without "Browse all readings…"): 37 unreached, was 65.** Reached now: Chanukah #2-4, #8-10,
#14-16, #20-22, #27-29, #34-36, #40-42 (21), Hoshana Rabbah #3-#7 (5), R'eh #12 and #16 (2). Left: Demo 8 (explained:
activation), the 5 Megillat READINGs (explained: same ranges under "Megillot"), Sukkot #3 "Diaspora - Shabbat Day 2"
(explained: Sukkot day 1 is never a Friday), Vayakhel #22 (explained: not listed on the one date captured), and 22
haftarot. Of those, Mikeitz #21-#24 and Vayeishev #13 (Shabbat Chanukah haftarot on the parasha rows) match the
observed lists, which show only "Haftarah". **Still unexplained (17):** Acharei+K'doshim #12-#15, M'tzora #15,
P'kudei #30/#31, Tazria #21, Tazria+M'tzora #14/#15, Vayakhel #32-#34, Vayakhel+P'kudei #9/#10/#12/#13. Each has a
reachable twin by range (2026-12-05 section above). The PORT-ONLY link stays for them.
Update (reference batch 53 item 3, 2026-12-08 section below): the original offers none of the 17 at their nearest
misses either; verified at near misses, not proven unreachable everywhere.
## 2026-12-07 reference batch 36: Psalms residuals (Ps 49, 63, 68; Lech L'cha haftarah; Ps 35:14 status bar) (speech, text)

Four fresh-launch speak() strings, `tt-handoff/shots/b36` (SHA256SUMS verified), copied to `tests/fixtures/golden/b36-*` and
gated in `tests/corpus/speak-b36.test.ts`; the status-bar crops of item 5 in `tests/unit/status-b36.test.ts`.
- Tehillim by Chapter, default Sephardic - Syrian, toolbar Play from v1 (the whole chapter): Ps 49 marks 0–542, Ps 63
  0–340, Ps 68 0–1186. Lech L'cha "Haftarah" (Isa 40:27–41:16, Common Melody), Play to end of Aliyah from 40:27 w1: 0–917.
- Before this batch: Ps 49 differed in 2 verses (49:12, 49:20), Ps 63 in 1 (63:4), Ps 68 in 4 (68:10, 68:13, 68:21 with two
  causes, 68:36), the haftarah in 1 (Isa 41:10). Now Ps 49, Ps 63 and the haftarah are byte for byte; Ps 68 is byte for byte but
  for 68:21 and 68:36 (pinned: a PINNED verse list and an it.fails byte gate).
- The status bar on Ps 35:14 (stepping with Left): MUNACH DECHI ATNACH MUNACH MERCHA SILLUQ. w4 K.A/):ABEL-11)"81M was
  REVIA MUGRASH here; the app says MUNACH (and sings MUNACH: below).

Rules (each shown red on the real code by switching it off; counts below):
- **R-G2-MAQAF** (generate.ts `intervocalic`, G2m): G2 and G2v run on across a maqaf. Isa 41:10 (IM./:KF-)F80NIY `AL 'AH`
  (mark 593), Ps 49:20 YIR:)W.-)O75WR `AL 'O` (G2v: shureq, holam; mark 517), and the pinned ps-psalm119 119:125
  (AB:D./:KF-)F71NIY. Ratchet: 119:125 retired.
- **R-SHEWA-SUFFIX** (syllabify.ts W6s, Psalms): a shewa whose next letter opens a new `/` morpheme (the data writes a
  suffix's shewa after the slash: W.N/:KF) is vocal after a stressed long vowel. Ps 63:4 Y:$AB.:X75W.N/:KF `CH 'U | N AX<82> |
  CZ AH` (marks 122–124) and the pinned m506-book4 91:12 YI&.F)92W.N/:KF. Ratchet: 91:12 retired.
- **R-QAMATS-BGDKPT** (syllabify.ts Q3b, Psalms): Q3 (an unstressed qamats before a dagesh letter is qatan) not before a
  begadkefat letter. Ps 49:12 B.FT."63Y/MOW05 `B AH` (mark 252; was `B O`). Q3's own cases (N., L.) stay.
- **R-SILLUQ-95** (stress.ts silluqIndex S3b, units.ts wordUnits): a 95 after the verse-final word's last 75 is the
  silluq, the 75 a meteg. Ps 68:10 KO75WNAN:T./F95H.00 `CZ O<326> | N AH<326> N | T 'AH<652> HHHHAL` (marks 348–350). The
  data's only other such word is Exo 4:31 WA/Y.I75$:T.AX:AW95W.00 (not captured).
- **R-PESIK-CONJ** (units.ts pesikConj): a paseq word whose last unit is a MERCHA or MUNACH after another unit on the word
  takes no rest (was: 82 + 71 only, amen v'amen). Ps 68:21 HF70/)"74L05 (70 + 74 + 05, the data's only one): no rest
  after it (marks 675–676).
- **R-MAQAF-SPACE** (units.ts joinMaqafWords): a word written with a maqaf and then a space is sung as the next word's
  first sub-word (its syllables that word's upbeats), stressed as a word of its own on its last syllable. Ps 68:13
  W./N:WAT- 11=B.A81YIT `U<326,174> N | V 'AH<326,174> T | B 'AH<652,165>` (marks 414–416; we sang nothing for it). One
  case in Psalms (the readings' other is 2Ki 5:18 YIS:LAX-, before a ketiv: not joined).
- **R-MUGRASH-LETTER** (tokenize.ts mugrashLetter; units.ts wordUnits; layout.ts verseTropes): a mugrash (11) and a
  revia (81) on one letter with no `=` before it is a MUNACH. The data writes that pair `11=` (120 words); without the
  `=` only Ps 35:14 K.A/):ABEL-11)"81M and Ps 58:9 11)"81$ET. The app names 35:14 w4 MUNACH (b36 5) and sings it so: the
  pinned ps-book1 35:14 (R-MUGRASH-MAQAF) is MUNACH DEFAULT `^d8 e4`, `K AH | AL A1 | V EH L` at 147 Hz, `JH 'EY<652,165>
  M`, no rest. As R-KADMA-PESIK-LETTER (`6305` on one letter, a MUNACH). Ratchet: 35:14 retired. 58:9 UNVERIFIED (asked).

Pinned (reference asks: tt-handoff/requests/js-verification-batch-6.md "Batch 51"):
- 68:21 W:/L"/YHWI71H (R-DIVINE-PREFIX-DOUBLE, with the pinned 26:1 W./BA/YHWF71H, the corpus's only two double
  prefixes on the divine name): golden `V AX | L EY<245> | E1<245> | L O | H 'IY M`: the prefix keeps its tsere and the
  name's E1 is a syllable of its own; we read the prefix vowel as the name's E1 (N1), one mark short from golden 689.
  26:1 goes the other way (`U B A1<0>` in one mark): no one rule found for both. **Fixed 2026-12-09 by two rules, one
  each** (R-NAME-ELOHIM-PREFIX, R-NAME-SHUREQ-PREFIX: "Divine name double prefixes" below); the two do not conflict, as
  one is the Elohim reading and the other the Adonai reading.
- 68:36 =B.FR71W.K: (R-PSALM-EMPTY-SYL, now three cases with 146:1 and 72:1): an unstressed note with no phonemes
  `[<0,147><326,147><0,147> ]` before it (golden 1180). Not the glued `=` (78:31 `? =W./` sings none); not the call's
  first verse (the old hypothesis). Unexplained.
- 49:15 (the batch's tzinnorit item) is byte for byte already; it has no mercha before its tzinnorit, so it does not
  decide R-GROUP-PSALM (31:22 stays pinned). 26:1, 31:22 stay pinned.
Ratchet (m5-gates-known-diffs.json): 15 verse entries before, 12 after (35:14, 91:12, 119:125 retired).

Reds on real code (each rule switched off; speak-b36, status-b36, speak-m5-gates):
- R-G2-MAQAF off: 4 red (b36 Ps 49 and haftarah byte gates, its rule test, the ps119 ratchet). Widened to a vav mater
  ending the sub-word: the book1 ratchet red (11:2 B.:MOW-11=)O81PEL, golden `JH 'O`), so the rule needs the vowel letter
  itself before the maqaf.
- R-SHEWA-SUFFIX off: 4 red (b36 Ps 63, its rule test, the book4 ratchet, m5 red (p)). Widened to any stressed long
  vowel: book4 103:3, 103:5, 105:19 and ps119 119:50 red (a stressed qamats keeps the suffix's shewa silent).
- R-QAMATS-BGDKPT off: 2 red (b36 Ps 49, its rule test).
- R-SILLUQ-95 off: 2 red (b36 Ps 68 pinned list, its rule test).
- R-PESIK-CONJ narrowed back to 82 + 71: 2 red (the Ps 68 pinned list, its rule test).
- R-MAQAF-SPACE off: 4 red (Ps 68 pinned list, its rule test and the reach test; the marks after 68:13 shift); its stress
  part alone off: 2 red.
- R-MUGRASH-LETTER off: 3 red (status-b36 w4, the book1 ratchet 35:14, the reach test).

## 2026-12-07 reference batch 23: regional accents (bead tt-eyk) (speech)

Six fresh-launch speak() strings, `tt-handoff/shots/b23` (SHA256SUMS verified), each with a `.times` file (one speak call,
`1 0.000 <bytes>`) and a panel shot of the accent; copied to `tests/fixtures/golden/b23-*` and gated in
`tests/corpus/speak-b23.test.ts` through the app's play path (Play to end of Aliyah from section 1 / Rishon w1, the
reading's default melody, What you hear > Accent):
- 1 M'tzora "Shabbat HaGadol" haftarah (Mal 3:4–24, then Section 2 = 3:23 again), Galician: 50,120 B, marks 0–1286.
- 2a/2b Shavuot "Day 2 (Shabbat)" Rishon (Deu 14:22–29), Ashkenazi Modern 24,604 B / U.S. Sephardi 24,924 B, marks 0–651.
- 3 Noach "Haftarah - Most Ashkenazim" (Isa 54:1–55:5), Ashkenazi Traditional: 43,540 B, marks 0–1112.
- 4a/4b B'reisheet Rishon (Gen 1:1–2:3), Sephardi 71,250 B / Sephardi Traditional 71,797 B, marks 0–1830.

**All six are byte for byte with no code change** (the tables of docs/M5-ACCENTS.md hold on three readings outside the
earlier captures: Malachi, Deuteronomy, Isaiah). What they settle:
- **Jerusalem's carried hiriq under Galician** (was UNVERIFIED, R-ACCENT-UNSEEN): Mal 3:4 WI/YR75W.$FLF92_IM marks 20–22
  `sh u | l 'u | iy m`. The carried vowel is a hiriq (`iy`) and the qamats on its letter is open (`u`), as predicted.
- **Chataf qamats under Ashkenazi Traditional**: Isa 54:2 )FH:FL"81K: marks 69–70 `JH O2 | H O1`: the chataf qamats keeps
  `O1`; the qamats before it is `O2` (that accent has no open/closed split).
- **R-GAL-QAMATS on a third reading**: every qamats gadol note of the HaGadol call (154 open `u`, 51 closed `O`) is the
  capture's. Still a fitted rule (Gen 1–6, Hab 3, Mal 3).
- The HaGadol call sings Section 2's 3:23 in the closing melody: HA/G.FDO71WL `d 'O | 'O | 'oy l` (Galician holam `O` on a
  melisma's earlier notes, `oy` on its last, as in m428).
- 4a/4b: marks 0–1830 have exactly the phonemes of m428-accent-3 / -4 (whole B'reisheet, 207 config), so they repeat
  that evidence at the fresh-launch pitches.

**Not settled**: none of the six holds the divine name read as Elohim (Y:HWIH / Y:EHWIH). Gen 1 has only the word
)ELOHIYM (already in m428); Deu 14:22–29 has only Y:HWFH (Adonai). So Elohim under Ashkenazi Modern, Sephardi, Sephardi
Traditional and U.S. Sephardi stays the rule's prediction (tests/unit/accents.test.ts). Nor did any hold a chataf qamats
under Ashkenazi Modern, Sephardi, Sephardi Traditional or U.S. Sephardi. Reference ask: the Shavuot Day 2 haftarah (Hab 2:20 +
3:1–19, the m524d call; Hab 3:19 Y:HWIH and Hab 3:7 )FH:FL"Y) under each of those four accents
(tt-handoff/requests/js-verification-batch-6.md "Batch 23b").

Reds (speak-b23.test.ts, standing; plus each rule switched off once on the real code):
- Accent blank against each capture: first diff at marks 0, 4, 1, 4, 112, 48. Another accent: Ashkenazi Modern capture vs
  Traditional at 21, Sephardi Traditional vs Sephardi at 48, U.S. Sephardi vs Sephardi at 1.
- Galician qamats always `u`: red at mark 1. Ashkenazi Traditional with chataf qamats `O2`: red at mark 70.
- The carry line of qamatsClosed off: 3 red (b23-1 byte gate at mark 21 `l 'O`, the Mal 3:4 test, the R-GAL-QAMATS test).
- The carried vowel not taken as a hiriq (accentVowel `carry ? null`): 2 red (b23-1 byte gate at mark 22, the Mal 3:4 test).

## 2026-12-07 reference batch 23b: the Shavuot Day 2 haftarah under four accents (bead tt-eyk) (speech)

Four fresh-launch speak() strings, `tt-handoff/shots/b23b` (SHA256SUMS verified), each with a `.times` file (one speak
call) and panel/status shots; copied to `tests/fixtures/golden/b23b-*` and gated in `tests/corpus/speak-b23b.test.ts`
through the app's play path. "Shavuot: Haftarah Day 2" (Hab 2:20 + 3:1–19, both sections, the default "Ashkenazic -
Common Melody"), opened from the Recent list, w1 = "(HAB 2:20) Trope: TIPCHA", the accent set in What you hear, toolbar
Play: the m524d call, marks 0–825, 20 verse ends, one string for both sections.
- Ashkenazi Modern 31,937 B; Sephardi 31,939 B; Sephardi Traditional 32,260 B; U.S. Sephardi 32,286 B. All four differ
  from each other and from m524d (default 31,948 B, Galician).

**All four are byte for byte with no code change.** With the accent blank the same call is m524d-default byte for byte.
What they settle (R-ACCENT-UNSEEN, the predictions pinned UNVERIFIED in tests/unit/accents.test.ts since b23, now captured):
- **The divine name read as Elohim takes the accent like any word, under all six accents.** Hab 3:19 Y:HWIH marks 774–777:
  Ashkenazi Modern, Sephardi and Sephardi Traditional `E1 | L O | H 'IY | 'IY M` (= the default: their tables change
  nothing there; Modern has no holam `O2`); U.S. Sephardi `E1 | US_LL O | H 'IY | 'IY M` (its lamed). With Galician
  (m524d) and Ashkenazi Traditional (m524c Gen 15:2) captured before, no accent is left on prediction.
- **Chataf qamats is `O1` under Ashkenazi Modern, Sephardi, Sephardi Traditional and U.S. Sephardi** (Hab 3:7 )FH:FL"Y
  marks 282–283): Modern `JH O2 | H O1`, the Sephardi three `JH AH | H O1` (the qamats before it is each accent's own
  qamats token). Only Galician changes it (`u`, m524d); Ashkenazi Traditional `O1` (b23-3).
- No rule needed changing: every accent table, the glottal modes, the ayin `NG` and `US_LL`/`US_EH` hold on Habakkuk.

Reds (speak-b23b.test.ts, standing; plus the Elohim rule switched off once on the real code):
- Accent blank against each capture: first diff at marks 2 (Ashkenazi Modern, Hab 2:20 Adonai's qamats `N 'O2 Y`), 78
  (Sephardi, the `sound` glottal mode, Hab 3:2), 35 (Sephardi Traditional, ayin `NG`), 6 (U.S. Sephardi, H"YKA74L `CH`,
  `US_LL`). Another accent: Sephardi Traditional vs Sephardi at 35, U.S. Sephardi vs Sephardi at 6, Ashkenazi Modern vs
  Traditional at 1 (the holam: Traditional `O2 Y`).
- Ashkenazi Modern with chataf qamats `O2`: red at mark 283. A forged U.S. Sephardi golden with the default `L ` at mark
  775 (89d81da's reverted rule): red at 775.
- The Elohim reading on the default consonant table (generate.ts divineName, `elohim ? CONSONANT : table`): 3 red in
  speak-b23b (the U.S. Sephardi byte gate, the Elohim test, the forged-golden test) and 2 in accents.test.ts (Galician,
  U.S. Sephardi). Restored.

Still open (tt-eyk): Jerusalem's carried hiriq under the non-Galician accents (no capture: Hab holds none); R-GAL-QAMATS
beyond Gen 1–6, Hab 3, Mal 3; accents with the megillot and Tehillim styles.
## 2026-12-07 reference batch 20: which vowels under Dalet and Resh move (shots/b20)
STaM:Left<|>Tropes:Right, the pointed column, size 30, TT6 6.0.422. The reference took three shots of each word: ticked (B),
unticked after a toggle (E) and re-ticked (B2). B2 was pixel-identical to B every time. It measured every dark blob
(`measurements-dark-blobs.txt`). Each move is exactly 3 px left. Nothing moves vertically, only vowels move, and accents
never do.
- **Dagesh.** Deut 1:2 w5 דֶּ֖רֶךְ (tipcha) and 2:1 w4 דֶּ֣רֶךְ (munach), neither with a yetiv: the ד segol stays and the ר
  segol moves. Deut 1:36 w9 דָּֽרַךְ־בָּ֖הּ: the ד qamats and its meteg stay, and the ר patah moves. Deut 1:1 w17 וְדִ֥י, a ד
  with no dagesh: the hiriq moves, while the mercha and the vav's sheva stay. The three ד's that stay all have a dagesh,
  and so does b16's Deut 1:19 ד. Ours now keys on the dagesh and has dropped the yetiv rule (UNICODE-DISPLAY.md,
  "reference batch 20").
- **Other marks.** Deut 3:19 w1 רַ֠ק: the telisha gedola before the ר does not stop the patah moving. Deut 2:10 w7 וְרַ֛ב
  (tevir) and 2:24 w14 רָ֑שׁ (etnachta): the vowel moves and the accent stays. Gen 12:3 w1: only the ר's vowel moves.
- **Hataf.** Gen 16:13 w7 רֳאִ֑י: the hataf qamats moves as one unit, 3 px. No ר/ד anywhere has a hataf with a meteg.
- **Gen 1:1 בָּרָ֣א:** the full 3 px.
- **Where the marks below sit.** The meteg is directly under the left end of its vowel (Deut 1:36: qamats rows 356–361,
  meteg 362–368). Tipcha is under the ד, overlapping the segol's left dot, and lower. Mercha, munach, tevir and
  etnachta are left of the vowel and lower.
- **Ours.** Every word above moves exactly the vowels the original moves. The distance differs. A lone vowel moves the
  full centring shift, about 4.5 px at 30 px. A vowel beside a mark below moves 0.2–1.3 px, because Ezra SIL sets those
  marks beside the vowel at the same depth (the gap clamp, an accepted difference). UNVERIFIED: a yetiv on a ר with no
  dagesh (Exod 9:26 w1 רַ֚ק). Ours now moves that vowel.
## 2026-12-07 reference batch 22: picker ±year from a clicked row, HiHoliday melody, toolbar tooltips, the ? menu, Help Home (UI)

Shots: tt-handoff/shots/b22 (README, SHA256SUMS verified). TT6 6.0.422 under Wine, activated, baseline (not fresh)
profile, clock 7-Dec-2026, Diaspora. From the batch 17 fold-in (beads tt-1s3, tt-84i, tt-92h, tt-gu6, tt-fqj).
1. **Picker ±year with a clicked row (1a..1j). Changed.** Default range 17-Nov.-2025 .. 27-Dec.-2027. From/To and
   selection after each press:
   - a) Vayakhel 6-Mar-2027 (read alone that year) +year → 6-Mar.-2027 .. 14-Apr.-2029, Vayakhel+P'kudei 25-Mar-2028;
     −year → 14-Feb.-2026 .. 25-Mar.-2028, **P'kudei 13-Mar-2027** (not Vayakhel).
   - b) M'tzora 17-Apr-2027 +year → 10-Apr.-2027 .. 19-May-2029, Tazria+M'tzora 29-Apr-2028; −year → 21-Mar.-2026 ..
     29-Apr.-2028, M'tzora 17-Apr-2027.
   - c) Tazria+M'tzora 18-Apr-2026 +year → range UNCHANGED (21-Mar.-2026 .. 29-Apr.-2028), M'tzora 17-Apr-2027; +year →
     10-Apr.-2027 .. 19-May-2029, Tazria+M'tzora 29-Apr-2028.
   - The dialog keeps its last range across Cancel and reopen in a session.
   - **Rule (picker.ts stepYear):** a parasha row goes to the same parasha a year on or back, split or combined as read
     that year. The range is centred on the row that holds the row's FIRST parasha (each range is that row ± 385 days),
     and the list selects the row that holds its LAST (initialRow around that day). So a combined row stepping into a
     split year centres on the first part and selects the second (Vayakhel 6-Mar / P'kudei 13-Mar; Tazria 10-Apr /
     M'tzora 17-Apr). c's "unchanged" range is not a special case: the new centre, Tazria 10-Apr-2027, was the old one.
     Other dated rows keep the b17 rule (same label, nearest the same Hebrew date), and the list's choice still follows
     initialRow, so r8's Vayeishev 5-Dec-2026 → Chanukah path is unchanged. All ten points reproduce exactly.
   - Ours before: a combined or split form never matched the label, so the centre fell back to the date a year on
     (a +year gave 7-Dec.-2026 .. 15-Jan.-2029 and Chanukah); a press that kept the centre did not move the selection;
     every reopen started from today. Now the dialog keeps the centre for the session (App's `PickerSession`).
   - UNVERIFIED: which row a reopen selects in a moved range (ours: initialRow around the kept centre, as on first
     opening); whether Open (not only Cancel) keeps the range (ours: kept); Israel (not captured).
   - Gated by `tests/unit/m7-picker.test.ts` ("±year from a clicked parasha row") and `tests/corpus/m7-dialog.test.ts`
     ("b22: ±year moves a clicked row …", with Cancel and reopen); `scripts/m7-picker-e2e.ts` section B2 added (not run
     here: no browser).
2. **High Holiday melody. Matched already.** Shabbat Rosh Hashanah Day 1-Holiday Melody (12/13-Sep-2026) opens with no
   notice (2b at 4 s, 2c at 16 s) and its melody is "Ashkenazic - Binder Hi Holiday (Mod)" (2d), the first HiHoliday style,
   our default (styles.ts defaultStyle). Not a fresh profile, so the first-open notice wording for HiHoliday is still
   not seen.
3. **Tooltips. Instr. matched already; the rest a recorded difference.** No tooltip after 5-8 s on the Instr. row's −,
   bars, + or label (ours has none), nor on Voice, Speed, Play or Readings, while the What you see panel's tooltips do
   show. Batch 17 reported the Voice row's "Click to set voice volume", so Wine may be hiding toolbar tooltips. Ours
   keeps its Voice tooltip and its own on Speed, Play, Stop, Print, Export and ? (no prior decision says otherwise).
   Reference question (tt-647g): on a non-Wine Windows box, does the toolbar show any tooltip?
4. **Toolbar "?". Matched already.** The pointer over it opens nothing (4-help-hover); a click opens "Help for this
   window" / "Activate features", "Deactivate this software" / "Check for updates" / "About TropeTrainer(tm) software",
   with rules between the groups (4-help-click). Ours opens on a click only (now gated: `tests/unit/toolbar-help.test.ts`,
   red with hover on). **Deliberate difference, as decided in batch 17:** no activation, deactivation or update check,
   so ours offers Help for this window and About, with a rule above About.
5. **A fresh Help window from What you see ▸ Help. Matched already.** "Viewing and Hearing readings" expanded (only),
   "Adjusting Viewing options" selected (5b, 5c): batch 17's caveat (a remembered selection) is ruled out. The page pane
   is blank under Wine for every topic, so only the tree can be compared. Gated in `tests/unit/help-viewer.test.ts`.
6. **Help's Home. Changed.** Home collapses every book and leaves nothing selected (6a); a topic clicked afterwards is
   selected (6b). Ours went to the first topic, opening its book and selecting it; now Home closes every book and
   selects nothing. The page it shows is UNVERIFIED (blank under Wine): ours shows the first page, "Installing
   TropeTrainer software". Gated in `tests/unit/help-viewer.test.ts` (red before). No e2e checks Home.
## 2026-12-07 reference batch 28 items 1–2: the Haftarah segol note slot, and staff sharps drawn as flats (shots/b28/1-*, 2-*)

- **1 (text, matched, no change).** Haftarah Tutorial > "Segol Phrases", page 2 (10B), Haftarah Common Melody
  (1-segol-p2-text.png): "... you will learn the melody of this phrase." then an empty line, then "Press the "Play"
  button ...". The page's `%NOTE_SEGOL_PHRASES%` draws nothing. The style has a SEGOL_MELODY note and no SEGOL_PHRASES.
  Ours already blanks every `%NOTE_X%` (src/core/tutor/page.ts, b25 5 / b28 3). Evidence test: `lesson-notes.test.ts`
  "b28 1" (it goes red if page.ts stops blanking).
- **2a (staff, matched, no change).** "Ashkenazic - N.Schwartz High Holy Days high key" (PREFER_FLATS="TRUE", PITCHBEND 0),
  RH Day 1, Gen 21:3 Avraham, "ham" and its melisma: F5 E♭5 D5 C5 F5 C5. The `D#` token is drawn as E♭5, which ours
  already did (staffSpelling TRUE).
- **2b (staff, changed).** Torah Common Melody (no PREFER_FLATS, PITCHBEND 0), Gen 12:7 w5 l'zar'acha: F4 A♭4 A♭4 A♭4 F4
  A♭4 C5 A♭4, then on the next row B♭4 A♭4 G4, a rest, "e-" G4, "tein" ♮A4. The reference's list gives the next row's first
  note as A♭; the shot at 4x has it on the middle line with a flat, which is B♭4 (token `b-`, the same as ours). Ours drew
  the `g#` tokens as G♯4, with ♮G4 after them. Now a style with **no** PREFER_FLATS spells as TRUE does: a sharp token is
  drawn as the flat of its pitch (`staffSpelling`: preferFlats unless FALSE). This fits all the staff shots. FALSE draws
  sharps (b40 3, Rosowsky/JTS). The flagless shots in b40 5, b4 and m3d have no sharp token. The pitches of both words are
  ours, note for note. Gate: `tests/corpus/staff-b28.test.ts` (2b red on the old code; 2a green on it, kept as evidence)
  and `staff-model.test.ts` staffSpelling.
- Who this reaches (styles with sharp tokens at PITCHBEND 0 and no flag): Torah Common Melody (6), Chabad (6), Moroccan
  (Idelsohn) (5), Haftarah Propis (3) and Schubert (1), Eichah Rosen/JTS (53), Tehillim Syrian (1). These are UNVERIFIED
  except Common Melody. Rosen/JTS is the largest: if a shot of it shows sharps, the rule is per style, not "absent =
  flats". The prayer staff (src/ui/prayers/staff.ts) has no style and keeps each token's spelling. That is unchanged.
  **Reference b32 4 (2026-12-07): Rosen/JTS draws its `d#` as E♭4: the rule holds for it (see the b32 section).**

## 2026-12-07 reference batch 32: the D'varim Eichah-melody haftarah in Rosen/JTS (speech, settings, staff; shots/b32, SHA256SUMS checked)
TT6 6.0.422, baseline profile. D'varim "Haftarah - Eichah Melody" (ISA1:1-1:27), Melody = "Ashkenazic - Common Melody",
Eichah Melody = "Ashkenazic - Rosen/JTS" (hearpanel-rosen.png; the row's choices are Spiro / Spiro:No detours / Rosen/JTS,
eichah-dropdown.png). Banner: "(Sing first & last verses using standard Haftarah melody, rest of verses using Eichah melody.)"
- **1. Speech, byte for byte with no code change** (`tests/corpus/speak-b32.test.ts`, copies `b32-1-*`): from 1:1 w1, Play to
  end of Aliyah, one call (.times), 52,353 B, marks 0–1369, 27 verse ends. Ours through playSpan → readerChant with Rosen/JTS
  as the second melody (H19 split: Isa 1:1 and 1:27 standard). Red: Spiro or no second melody fails at mark 64 (Isa 1:2 w1).
  **R-EICHAH-T settled:** Rosen/JTS has PITCHBEND 0 (Spiro +4) and its verses sing at the same T +2, the haftarah style's
  AUDIOPITCHBEND. "The aux style's PITCHBEND − 2" would give −2 here: out.
- **2. No first-open notice** on the baseline profile (opened-half.png): ours shows none (the notice is keyed on the
  reading's own TYPE, Haftarah, set already). UNVERIFIED: a fresh profile (the reference answered on the baseline profile only;
  reference ask Batch 32b 2).
- **3. One setting, both directions** (3-eichah-melody.png, 3-eichah-set-nodetours.png, 3-haftarah-after-eichah-change.png):
  Rosen/JTS set in the haftarah's "Eichah Melody" showed in Megillat Eichah's Melody; Spiro:No detours set in Megillat
  Eichah showed in the haftarah's row. Ours already did this (both rows key prefs.styles by the TYPE "Eichah"); now one
  helper names the keys (`melodyRowTypes`, core/melody/auxMelody.ts; App.tsx uses it for both rows and for Play). Gate:
  `tests/unit/aux-melody-setting-b32.test.ts` (red with a separate key for the second row).
- **4. Staff (isa1_2w1-staff.png, isa1_21w1-staff.png): STAFF-AUX-BEND.** The Eichah verses are drawn as they are sung, at
  PITCHBEND 0: Isa 1:2 Shim-u sha-ma-yim B♭3 E♭4 G4 C5 B♭4, v'-ha-a-zi-ni E♭4 ×5; Isa 1:21 Ei-chah G4 C5 B♭4, kir-yah
  A♭4 A♭4 G4 F4. Ours drew them at the haftarah's −7 (a fifth low: E♭3 A♭3 …). The b25 shot of the same passage in Spiro
  (3a-open-half.png: Shim-u B♭4 B♭4 G4 E♭4) is at 0 too, not at Spiro's own +4 (D5). Isa 1:1 stays at −7 (D4 A4 G4 …).
  Built: auxRuns tags each note sung at a PITCHBEND other than the reading style's with `bend` (events.ts), and staffItems
  draws it there (model.ts). Isa 1:27 (standard melody, sung at PITCHBEND 0 after the Eichah verses) is drawn at 0 as it is
  sung: confirmed by reference batch 32b 1 (below). Gate: `tests/corpus/staff-b32.test.ts` (3 shot gates red on the old model.ts).
- **Flats verdict (b28's rule): confirmed for Rosen/JTS.** It has no PREFER_FLATS and 53 sharp tokens; its `d#` on Isa 1:2
  v'-ha-a-zi-ni is drawn E♭4, not D♯4. Every accidental in both shots is a flat. "Absent = flats" stands.
- **The maroon "R1"** over 1:1's first note is the R section's key (decor.ts R-MARK `partMarker`, as on Isa 54:1, Ps 150,
  Est 1:1): ours already drew it. R1 = the option's Reading section 1 (sedrot `R1="ISA1:1-1:27"`).
- **Status bar:** "(ISA 1:2)  Trope: MAPACH" and "(ISA 1:21)  Trope: TIPCHA"; ours the same (gated in staff-b32.test.ts; all
  three styles' trope names agree on these words).

## 2026-12-07 reference batch 43: Spiro mahpakh + pashta, chapter starts from a fresh launch, Esther "mah-", the Torah tutor's End of Book staff, Wolff/Portnoy sharps (speech, staff)
TT6 6.0.422, baseline profile, a fresh launch for each capture. `tt-handoff/shots/b43` (README, SHA256SUMS verified). The five
speak() strings are copied to `tests/fixtures/golden/b43-*` and gated in `tests/corpus/speak-b43.test.ts`. The staff items
are in `tests/corpus/staff-b43.test.ts`.
- **1 (Kohelet ch. 2, Rosowsky/JTS):** b45 already delivered it and gates it; mark 872 is in neither capture. Nothing more.
- **2 (Spiro, Play to end of Verse): both byte for byte, no code change.** Qoh 7:10 2,453 B (marks 6609–6668) and Song 3:4
  3,160 B (1625–1701). The mark numbers count from the book's start, so 7:10's 6609 also checks R-EOC-CARRY's added
  marks at the starts of chs. 2–7 (with the carry off, ours starts at 6604).
  - S4n confirmed on two more words: $E70/HA/Y.FMIYM03 (7:10 w4) and (AD-$E70/H:AB"Y)TIY/W03 (3:4 w12) sing `SH EH` with no `'`,
    the mahpakh's three notes, then the pashta.
  - **R-MAHPAKH-SHEWA-STRESS: neither confirmed nor broken.** It does not fire on either word: 7:10's pre-tonic syllables
    HA YA are full vowels, and 3:4's are a chataf HA1 and a full VEY. The strings agree with "not fired".
  - 3:4 does not decide whether a chataf counts. Counting it would move the stress TI → VEY there, yet the string stays
    byte-identical (tried by hand). Song 1:7 (b40-1, b44-3) remains what settles that.
  - The rule still rests on one word, Qoh 1:7 w8, and the b50 probe of it. The other word in its reach, Ps 65:9, is unchanged
    by it. The b50 ask (the same two verses in Rosowsky/JTS) was answered in Spiro, so it stays open.
- **3 (Spiro, the chapter tab clicked, from its first word): both byte for byte.** Qoh 2:1 1,997 B (891–939); Ruth 3:1 2,137
  B (3048–3098).
  - These two do not decide R-EOC-CARRY. With the carry off, both strings stay the same: the first units are a MAPACH and a
    MERCHA, whose END_OF_CHAPTER contexts sing the DEFAULT's notes.
  - They do answer the fresh-start question. Ruth 3:1 from a fresh Ch. 3 tab is mark for mark what the whole-book Play sang
    there (golden m5-6-ruth-default, marks 3048–3097; 3098 differs only in what follows it). A fresh start changes nothing.
  - The fresh-start carry itself stays shown by b40's Kohelet 3:1 extra (TIPCHA END_OF_CHAPTER on 3:1 w1).
- **4 (H before a maqaf): no such reading word.** Ours agrees: 0 words in readings.jsonl have an H, then a maqaf, then a W
  sub-word. Positive controls: 21 maqaf + W and 283 H + maqaf. The reference's substitute, Est 4:5 from w12 MAH-Z.E73H (492 B,
  4867–4875), is byte for byte. Both "mah-" are `[M AH]` with no H, as ours. R-NAME-MAQAF-H (the Tehillim tutor's OLEH
  name, b40 4c) stays pinned. It is a trope name, not a reading word.
- **5 (staff lyrics, Est 4:5): "mah- ze" and "v'- al- mah- ze" confirm the final-he "h"** (translit.ts, b40). Ours matches
  the shot note for note from "la- da- at" to the 𝄽. at the end of the verse: `B B B B B( E 𝄾 C C C B( A`.
- **6 (Torah Tutorial, End of Book, 16B): CHANGED.** The three phrases (MERCHA TIPCHA SOF PASUK / TIPCHA SOF PASUK / TIPCHA
  MERCHA SOF PASUK) match note for note. Each phrase ends "suk" + a dotted quarter rest and the next one goes on with NO
  bar. Only the end has one, a thin-thin double bar right after the last dotted quarter rest. Page 3 (16D, one phrase)
  ends the same way.
  - Ours drew a single bar between phrases in every tutor. **R-TUTOR-BARS** (`tutorDecor(items, type)`,
    ui/tutor/exerciseChant.ts): the tutor's staff is barred like its TYPE's reader staff, so phrase bars appear only in a
    BARRED_TYPES lesson (Tehillim).
  - Kept as evidenced: the Tehillim tutor's bars (b40 4c), and Haftarah/Esther one-phrase staffs with no inner bar and the
    double bar at the end (b40 4a/4b).
  - Red on the old rule: 16B drew 2 single bars.
  - ~~UNVERIFIED: a Haftarah or Esther lesson with two phrases or more.~~ Verified by reference batch 43b (below; tt-3xmi).
  - Extra: Next from "High Holiday Melodies" into "Blessing before Torah reading" pops "You have not yet set a melody style
    for TorahBlessing. The "Ashkenazic - Binder" style has been set for you." with the hint. Ours pops the same box on any
    first open of a TorahBlessing lesson, Next included (App.tsx, keyed on the lesson's TYPE). The HiHoliday lesson pops
    none, as in the original.
  - Not gated: in the shot the old (High Holiday) page is still behind the box.
- **7 (PREFER_FLATS="FALSE" with an AUDIOPITCHBEND): exact, no change.** "Ashkenazic - Wolff/Portnoy" (Torah, PITCHBEND 0,
  AUDIOPITCHBEND 1) and "Ashkenazic - Jacobson High Holiday" (HiHoliday, AUDIOPITCHBEND 5).
  - The Wolff staff of Gen 1:1–1:5 (four systems) is the b40 Avery/Binder shot's notes, spelled with sharps.
  - At 1:4 "Va-yar" the shot draws C5 ♯A4 ♮A4 G4. The README says G♯ then G♮, but the heads are in the A space: staff lines
    at y 227/235/243/251/259, the heads at 246.
  - Ours draws `C5 A#4 An4 G4`, at PITCHBEND 0 and not at AUDIOPITCHBEND. Red: spelled with flats it is B♭4.
  - b40's "UNVERIFIED with a bend" stays open for a PITCHBEND bend. No FALSE style has a nonzero PITCHBEND; Wolff's
    xPITCHBEND="-3" is not read.
## 2026-12-08 reference batch 43b: Haftarah and Esther tutor staffs with three phrases (R-TUTOR-BARS verified; R-TUTOR-EOB-EOC) (staff)
TT6 6.0.422, baseline profile. `tt-handoff/shots/b43b` (README, SHA256SUMS verified). Gated in `tests/corpus/staff-b43b.test.ts`,
each page note for note and rest for rest (read off the shots at 3x).
- **R-TUTOR-BARS verified for Haftarah and Esther.** In all three staffs there is no bar between phrases: each phrase ends on its
  rest and the next goes straight on. There is one thin-thin double bar at the very end, after the last rest, as in Torah 16B.
  Ours already drew this (b43). Red: the old rule (a bar between phrases in every tutor) draws two single bars on each page.
  The b43 ask (tt-3xmi) is answered.
  - 1, Haftarah Tutorial > Segol Phrases, page 2 (10B line 1, Common Melody): exact. Phrase 1 ends "se-gol" + 𝄽, phrase 2
    "zar-ka" + 𝄿., phrase 3 ends `G4 𝄽 ‖`.
  - 2a, Esther Tutorial "The melody of Segol trope phrases" (10B line 1, Binder: No detours): exact. The last rest is 𝄽,
    after the dotted quarter A4.
- **2b, Esther Tutorial "The melody of End of Chapter phrases" (M13B line 1, three `]B` phrases): CHANGED.** The bars and rests
  already matched: each "suk" (B4 A4, quarters) is followed by 𝄽. (the last one too), then the double bar.
  - The notes did not match. In the shot each TIPCHA is `tip- cha` E5 E5, then the melisma D5. C5. B4. A4 ♭A4 ♮A4 B4 A4 and
    a quarter E4, then 𝄾. That is the style's TIPCHA END_OF_CHAPTER="TRUE" context (`C C b- a- g f e f g f c`, at +4). Ours
    sang the TIPCHA TROPE_GROUP="SOF_PASUK" context `B4 B4 E4`.
  - **R-TUTOR-EOB-EOC** (`closing`, ui/tutor/exerciseChant.ts): a `]B` phrase ends its chapter as well as its book, since a
    book's last verse is also its chapter's last. So it also sings the style's END_OF_CHAPTER contexts, in the staff and in
    Play. Only the megillot styles have such contexts (25, tropedef megillot.xml; 0 in tropedef.xml and tropedef
    Tehillim.xml), so Torah, Haftarah and Tehillim `]B` phrases are unchanged.
  - The MERCHAs are unchanged and match: the first is DEFAULT `B4 B4`, the one before SOF PASUK is `E4 C5`.
  - Red: without the rule, TIPCHA sings `B4 B4( E4`.
  - UNVERIFIED: the Play speech of these `]B` megillot lessons (no capture; it follows the same events as the staff), and the
    Eichah and Ruth/Koheles/Shir Hashirim tutors' End of Chapter lessons (M13B in their own styles; not shot).
- The README's phrase wording ("phrase 2 ends …nah") reads the lines loosely. The phrases are 10B's `P?` splits: MUNACH ZARKA
  MUNACH SEGOL / TELISHA_KETANA KADMA MERCHA ZARKA / MUNACH MUNACH SEGOL. The notes on the shot agree with that split.
- Not gated: system breaks. Where a slur crosses a system break the shot draws none, as staffGeometry already does (b8 8):
  Haftarah "nah" D4 E4 F4 | E4 F4, Esther 2a "ka" … ♭A4 | ♮A4 B4 A4 E4.

## 2026-12-07 reference batch 47: the instrument under Wine, and 2.1's toolbar Play (instrument, prayers; shots/b47, SHA256SUMS checked)

TT6 6.0.422 under Wine (Xvfb, no sound card), b41B's method: one aseqdump logger started before the app, markers on the
same clock, Instr. ticked, both Plays in ONE session per log, Play to end of Verse. Gated in
`tests/corpus/instr-b47.test.ts` (logs and markers copied to `tests/fixtures/midi/b47-*`).
- **Interpretation (adopted): under Wine with no audio device TT6's instrument MIDI is degraded.** Note-ons come squeezed
  (0.23–0.41 of the chant's ms; b41B's k 0.29–0.33 is the same thing) into a burst, the head of every Play is lost, and
  single note-ons or lone offs mid-stream drop. The logs evidence the note SEQUENCE where present, not timing or
  completeness. Ours stays mark-locked and plays every note from the first: the missing head and the burst are Wine
  artifacts and are not copied (as the dalet/resh session-quirk ruling). R-INSTR-HEAD and R-INSTR-END are this artifact
  (the b41B gate's tests are no longer ratchets; the matrix cell is EX on the sequence).
- **Est 1:1 (Jacobson) twice:** both speak strings 2,115 B = b41B's, byte for byte ours. 30 note-ons each, within 3.56 /
  3.54 s. Every logged event of both Plays is in our TT6 stream in order and ends on our last note and its two offs. Play 1
  lacks our note-ons 0–13 and 15–16 (68 67), play 2 0–13 and 16–17 (67 65); from b41's 4th logged note on, all three logs
  are the same note-ons. The second Play does NOT get the head back. Play 1 still sends `off 67` before 65 although 67's on
  was never logged: whole events drop, not whole notes.
- **Gen 1:1 then Gen 1:2 (Common Melody):** Gen 1:1 is m553-menu-verse byte for byte (1,088 B, marks 0–23). The second
  Play was from **t'hom** (Gen 1:2 w7, the ETNACHTA word: status shot "(GEN 1:2) Trope: ETNACHTA", gen1_2w1-full.png
  shows it boxed, first mark 51), not w1: 1,099 B, marks 51–75, ours byte for byte (golden
  `b47-gen1_2-thom-play-to-end-of-verse.txt`). Logs: 7 note-ons (68 61 68 65 68 70 66) = our last 7; 6 (61 68 65 68 70 66)
  = our last 6, each in order with our offs. Gen 1:1's first logged event pair lacks our bare rest-off of 68 before 61.
- **Control without the gdb speak capture (Gen 1:1 twice):** 5 note-ons per Play (68 61 65 68 66 / 68 68 68 70 66), each an
  in-order subsequence of ours ending on our last note (missing our note-ons 0–13 and 16, 19 / 15, 17). The capture is not
  what drops notes.
- **Last note's hold:** Gen 1:1's last note (66) held 0.78, 0.80 and 0.64 s in three Plays (Gen 1:2's same 66: 0.72; Est
  0.88 / 0.87): no rule of the note's length; the voice's end is not observable without an audio device. Ours holds it its
  ms (unchanged).
- **Tefillah Trainer 2.1 Demo, toolbar Play from Ashrei w1, Instr. off and on:** plays on through the prayer both times
  (at 25 s at Ps 145:12 / 145:11). Both speak strings are byte-identical, 21,553 B, marks 4096–4629: b41B's copy0, the whole
  of Ashrei plus the 2 stray bytes `\v\n` read past its end. V'hu Rachum is not in the Demo list (Weekday Avot, Ashrei;
  Shabbat Avot, Ein Keiloheinu; General Kaddish Yatom), so the tef21 V'hu capture (full program: Play spoke the word
  alone) could not be repeated. **Changed:** our toolbar Play now plays the prayer from the selected word to its end (one
  string, not on to the next prayer: that is Play svc), as the three Demo observations; a double-click keeps the word
  alone (the V'hu string's rule, still gated). What decides between the two 2.1 behaviours (full vs Demo, or the prayer)
  is unknown (R-TEF-PLAY-WORD).

## 2026-12-08 reference batch 32b item 1: Isa 1:27 on the Eichah-melody haftarah's staff (shots/b32b, SHA256SUMS checked)
TT6 6.0.422, baseline profile. D'varim "Haftarah - Eichah Melody", Melody = Common, Eichah Melody = Rosen/JTS (picker.png,
panel-rosen.png). Shots: isa1_1-staff.png (1:1, "R1"), isa1_27w1-staff.png (1:27 w1 Tzi-yon selected; status
"(ISA 1:27)  Trope: TIPCHA", isa1_27w1-status.png), isa1_27-notes-crop2x.png.
- **Transcription.** Note heads located by pixel against the staff lines (lines every 8 px; row 1 F5..E4 at y 35..67), not
  by eye. 1:1: Cha-zon D4 A4 G4 | y'-sha-ya-hu D4 D4 B♭4 A4 | G4 G4 A4 F4 (at the haftarah's −7, as b32 gated). End of 1:26
  (Rosen/JTS, at 0), same row as 1:27: kir-yah A♭4 A♭4 G4 F4, ne-e-ma-nah F4 F4 F4 E♭4 D4 C4, rest. **1:27:** Tzi-yon C5 D5,
  rest, b'-mish-pat ♮A4 A4 A4, ti-pa-de C5 C5 ♮E5 D5, rest | v'-sha-ve-ha D5 D5 D5 G5 D5, rest, bitz-da-kah E5 E5 E5 D5 E5
  D5, rest, thin-thin double bar. The reference's eye reading was close but not exact: "yon" sits ON the D5 line (not C5), and
  the first natural is on A4 (the space below the middle line), not B.
- **Rule (STAFF-AUX-BEND, unchanged): every note is drawn at the PITCHBEND it is sung at.** The standard verses before the
  first Eichah verse (1:1) are at the haftarah style's −7; from the first Eichah verse to the end of the call, the Eichah
  verses (1:2–26) AND the closing standard verse (1:27) are at 0. So 1:27 is a fifth (7 semitones) above where 1:1's register
  would put it. This is consistent with b25 3a (Spiro: 1:2 at 0, 1:1 at −7). Ours draws the same 1:27 with Spiro (the
  closing verse is the haftarah's own melody either way); no shot shows Spiro's 1:27.
- **Spelling:** the naturals are the existing letter rule (markNaturals, b40): ♮A4 after 1:26's A♭4, ♮E5 after 1:26's E♭4
  (any octave). No ♯ anywhere; flats context per b28 ("absent = flats"). The later E5s carry no sign (the last E was plain).
- **Ours already matched with no code change** (b32 built STAFF-AUX-BEND with `after` = PITCHBEND 0). Gates in
  `tests/corpus/staff-b32.test.ts` ("b32b: …"): the end of 1:26 + all of 1:27 token for token, and Spiro's 1:27. Red shown
  once: with the post-aux standard verses kept at the haftarah's −7 (`after` = the reading style) both b32b gates fail;
  a standing red gate shows 1:27 at −7 would start F4 G4.
- Item 2 (fresh profile): not possible on the reference (the profile holds the activation); on the needs-activation list.

## 2026-12-08 reference batch 48: Tehillim Books 2 and 5 whole (speech); batch 51 items 1 and 3 (Ps 58:9 status, Ps 68:36 from w1)

`tt-handoff/speak/psalms/ps-book2.txt` and `ps-book5.txt` (README appended 2026-12-07, SHA256SUMS verified), copied to
`tests/fixtures/golden/` as Books 1/3 are, gated verse by verse in `tests/corpus/speak-m5-gates.test.ts` (ratchet
`m5-gates-known-diffs.json`). Tehillim by Book, Sephardic - Syrian, fresh launch, toolbar Play, one string each.
- **Book 2 is PSA41:1-72:20, not 42:1.** The README says 509 verse ends for a book of 495 verses: sedrot.xml's
  `Tehillim Book 2` is `R1="PSA41:1-72:20"`, and the picker's Details (shots/ps-book2-picker.png) say the same. Psalm 41
  (14 verses, the end of Book 1) is read again: 495 + 14 = 509. Our tabs already started at Ch. 41 (32 tabs). Golden mark 9
  `M IY ZZ` is 41:1's mizmor. The README's "PSA42:1" is a slip. No coda after 72:20.
- **Book 5** (PSA107:1-150:6, Psalm 119 inside, 44 tabs): 704 verses and 705 verse segments. The last is Psalm 150's coda
  (P8), as in Psalm 150 alone; ours has it too (5 coda events). The README's "ends at 150:6" means the last verse read.
- Exact verses (mark bodies equal, numbers taken out), before → after this batch's rules: **Book 2 489/509 → 500/509;
  Book 5 691/705 → 695/705.** Book 1 gains 31:22 (R-TZINNORIT-HEAD). Every verse of Psalms is now in a capture.
- Test file speak-m5-gates: 8.3 s → 8.9 s, peak RSS 373 → 406 MB (one build per book, cached).

b36's rules over Books 2 and 5 (each switched off on the real code, all five books + Ps 119 compared):
- R-QAMATS-BGDKPT (Q3b): decides 49:12 only (the b36 word), nothing in Book 5. R-SHEWA-SUFFIX (W6s): 63:4 (b36) and 91:12
  only. R-SILLUQ-95: 68:10 only. R-MAQAF-SPACE: 68:13 only. All exact; no second word in Books 2/5, none contradicts.
- **R-MUGRASH-LETTER: verified.** Off, 35:14 and **58:9** go red; on, 58:9 11)"81$ET is exact in Book 2 (MUNACH), and the
  b51 1 shot names it MUNACH (status-b51; it is w6 as the reference counts, our ask said w5).
- R-MAHPAKH-SHEWA-STRESS (b50): it fires at 65:9 WA/Y.I70YR:)63W.05 (the KADMA's tonic moves 3 → 2), and 65:9 is exact with
  or without it: the Syrian KADMA `^d8 d8` sings the same either way. 65:9 does not decide it; Qoh 1:7 stays its only word.

New rules (each red once on the real code, speak-m5-gates: the ratchet and the rule's own test, 2–4 tests each):
- **R-ILLUY-SECONDARY** (stress.ts S4o): an illuy (64) before a later accent of its word is secondary, like the 63/11 before
  it. 42:6, 42:12, 43:5 MAH-T.I$:T.O64WX:AXI63Y05 `T O` unstressed; 45:5 WA/H:ADF64R/:KF63=05 `D AH | R AX<122>` (the
  qamats long, the shewa vocal). 4 verses, 2 words. No other Psalms verse changed.
- **R-AZLA-LEGARMEH** (units.ts; R-PESIK-WORD widened): an azla legarmeh heads its group alone on its word too; the MERCHA
  before it sings DEFAULT. 117:2, 143:3 (K.I71Y, tzinnorit-mahpakh word, 63 … 05), 137:1 (A71L NAH:ARO63WT05. Every
  legarmeh widened is red in 7 verses (5:2, 20:7, 35:21, 74:18, 86:8, 119:52, 143:9).
- **R-TZINNORIT-HEAD** (units.ts): a tzinnorit (82) alone on its word heads a group: the MERCHA before it sings DEFAULT,
  not TROPE_GROUP=REVIA. Book 1's pinned 31:22 (R-GROUP-PSALM, retired) and 66:20 ):A$E71R LO75)-H"SI82YR.
- **R-PESIK-AFTER** (units.ts `pesikAfter`, context.ts unitView): in Tehillim the unit after a legarmeh sees PESIK, not the
  legarmeh's name nor AFTER=DISJUNCTIVE. The SILLUQ after a MUNACH … 05 sings DEFAULT `^e8 ^f8 d4`: 58:7 N:TO74C05
  Y:HWF75H00, 61:9 YO74WM05 YO75WM00, 66:18 LO73) YI$:MA74(05 ):ADONF75Y00 (also not AFTER=MUNACH AFTER_AFTER=TIPCHA; and
  the paseq's e rest wins over R-TARCHA's s). Scoped to every legarmeh: only MUNACH ones decide it.
- **R-OLEH-AFTER** (stress.ts S4p): R-GALGAL-OLEH's general form. An oleh after a mehuppakh (70) on its sub-word is
  secondary too, and the 70 keeps the stress: 53:5 P.O70(:AL"60Y `P 'O`, the word of 14:4 K.FL-P.O93(:AL"60Y with 70 for 93.
  One word (70/93 are the only accents before a 60 on its sub-word; 11 words with 93).
- **R-DECHI-75-OWN** (stress.ts S2d): S2c's general form. A dechi with no companion and no earlier 75 takes its stress at the
  75 of its own sub-word: 44:27 13QW.MF75H]3 `K U | M 'AH`. The data's only such word.
- **R-REVIA-KATON-GALGAL** (events.ts oleHNext): R-REVIA-KATON's galgal clause on the oleh's own word. A revia before an
  oleh whose word has a stressed galgal before it (no yored on the word) rests e. (489), not s: 44:4 )F81REC? …
  LO)-HOW$I93Y(F60H. 5:11 (galgal + oleh + yored on one word) keeps s. One case.
- **R-CHATEF-SEGOL** (syllabify.ts V3c): V3b's general form. A chatef segol under a non-guttural reads E1, as the chatef
  qamats reads O1: 144:15 $:E/Y:HWF71H `SH E1<326>`. The only one in Psalms (2Sa 6:5 C:E is not captured).

Pinned (ratchet 12 → 30 verse entries: 31:22 retired, 19 new for the new files only; each with a reason):
- R-QAMATS-MAQAF: 51:12 B.:RF)- (golden qatan), 55:19 and 55:22 Q:ARFB- (golden gadol), with Book 1's 16:5 M:NFT-. 33:16
  B.:/RFB- and 44:22 YAX:AQFR- are qatan in the same shape. The grammar tells them apart; the text does not.
- R-QAMATS-ANA: 116:4, 116:16, 118:25 (both): )FN.F / )FN./F (ana) is the only Q3 word the app reads gadol (26 others qatan).
  The alef and the qamats under the doubled letter both single it out: not decidable from one word.
- R-QAMATS-GUTTURAL 141:6 W:/$FM:(71W. (gadol and vocal; every other qamats + shewa + guttural writes `]-`), R-SHEWA-HINT
  59:1 LA/M:NAC."74XA (the only one of 55 without `]-`; read vocal), R-DIVINE-DECHI 118:16 13Y:HWFH, R-GROUP-YORED 42:5,
  R-A6-YORED-WORD 50:23, R-TARCHA-COMPRESS 69:15, R-TARCHA-GROUP 125:3, R-DATA-EQUALS-WORD 137:7 (a word that is only `=`),
  R-A6-SHALSHELET 137:9: one case each.
- R-PSALM-EMPTY-SYL: 68:36 (as b36) and **127:1** =)IM-Y:HWF70H05 (a fourth case, with 146:1, 72:1). R-DIVINE-PREFIX-DOUBLE
  68:21 (as b36; fixed since, R-NAME-ELOHIM-PREFIX). R-MERCHA-MUGRASH-11 119:61 (as ps-psalm119).

Reference batch 51 (shots/b51, SHA256SUMS verified; items 2 and the trace in 3 not done):
- 1: Ps 58:9 11)"81$ET selected: "(PSA 58:9) Trope: MUNACH" (w6). Gated in `tests/unit/status-b51.test.ts` with 58:1 w1 MERCHA
  and 68:36 w1 "M'HUPACH with MERCHA", w2 "REVIA KATAN" (all already ours).
- 3: Play to end of Verse from 68:36 w1 (2,119 B, marks 1137–1185, `b51-3-ps68_36-verse-from-w1.txt`) sings the empty note at
  1180 too, with the chapter's mark numbers; from w2 (2,029 B, 1139–1185) it is the w1 string from 1139 on. So the note is
  no artefact of a whole-chapter call (b36's question answered: it is sung from w1). Gated in speak-b36.test.ts: ours is the
  golden from 1137 but for that note, pinned with the 68:36 pin; ours numbers from 1136 (the pinned 68:21 is one mark short).
  The staff draws the note with a bare "-" lyric before "ba-ruch" (ps68_36w1-staff.png): ours has no note there and so no
  lyric. It follows R-PSALM-EMPTY-SYL (unexplained); no rule to add.

## 2026-12-08 reference batch 52: a yetiv on ר, and ר with a dagesh, under "Put vowels under stems" (shots/b52)
STaM:Left<|>Tropes:Right, the pointed column, b20's method: ticked (B), unticked (E), re-ticked (B2), with dark-blob
measurements (`measurements-dark-blobs.txt`; SHA256SUMS verified). B2 matched B for every measured word.
- **Yetiv on a ר without a dagesh: the vowel moves.** Deut 15:5 w1 רַ֚ק ("(DEU 15:5) Trope: YETIV"): patach x 920–928 →
  917–925, 3 px left; the yetiv (934–941) stays. Deut 4:6 w15 רַ֚ק ("(DEU 4:6) Trope: YETIV"): patach 1079–1087 →
  1076–1084; the yetiv stays. (Exod 9:26 was not used: Va'eira was not in the open picker view. It is the same word.)
- **ר with a dagesh: the vowel stays.** Ps 52:5 w2 רָּ֣ע ("(PSA 52:5) Trope: MUNACH"): the qamats (x 1349–1357, y 171–176)
  and the munach do not move. Positive control: 15 other vowel blobs in the pointed column move exactly 3 px left in the
  same pair.
- Hab 3:13 w7 רֹּ֨אשׁ ("(HAB 3:13) Trope: PASHTA"): nothing moves, but its only vowel is the holam above (no test).
Both b20 inferences hold, and ours already did this (UNICODE-DISPLAY.md, "reference batch 52"; gated in dalet-resh.test.ts).
## 2026-12-08 reference batch 53 item 4: the Ps 65 KADMA BEFORE=PESIK probe in Syrian (R-MAHPAKH-SHEWA-STRESS scoped to PASHTA)

`tt-handoff/shots/b53` (SHA256SUMS verified), copied to `tests/fixtures/golden/b53-4-*`, gated in
`tests/corpus/speak-b53.test.ts`. TT6 6.0.422, "Sephardic - Syrian", Tehillim by Chapter > Chapter 65, a fresh launch each.
The reference's probe tropedef is the real `tropedef Tehillim.xml` with ONE change: KADMA CONTEXT BEFORE="PESIK" `^d8 d3 e4`
→ `^d8 d3 c4` (the melody now ends FALLING). The test builds it from the real file, and its sha256 is the reference's file's.
- Toolbar Play from 65:1 w1, base and probe: 16,111 B each, marks 0–410 (411 marks). Play to end of Verse from 65:9 w1
  WA/Y.I70YR:)63W.05 (status "M'HUPACH with AZLA LEGARMEH"), base and probe: 1,431 B each, marks 214–246. **All four are
  byte for byte.**
- Base → probe changes only marks 137 (65:6), 218 (65:9) and 380 (65:14), each 165 → 131. At 65:9 the KADMA after its
  word's mahpakh sings `R AX<122>` (216), `JH<10,>'U <978,147>-` (217, unchanged) and then the c on the stress as a
  mark of its own, `'U <652,131>` (218): it is NOT dropped. The controls with no mahpakh (65:6, 65:14) do the same.
- Mark numbering: the b53 prediction said "409 marks" and put the 65:14 control at 378–379. Those numbers were in the
  rule-ON numbering, which loses mark 218 at 65:9; the reference's 379–380 is the same pair (`'IY<978,147>-` then
  `'IY<652,165>M`). There is no other offset: 65:6's mark 137 comes before 65:9 and matches.

**R-MAHPAKH-SHEWA-STRESS, verdict: contradicted for a KADMA, so it is scoped to PASHTA** (events.ts `mahpakhShewaStress`).
The rule as written (any unit after its word's mahpakh) drops the falling c and is red on the probe: whole chapter (first
diff mark 217, ours 410 marks, golden 411) and the verse run (2 reds; the base pair stays green). Of its two parts:
- the drop (pastStress, a falling last note with no post-tonic syllable is not sung): seen only on a PASHTA
  (R-PASHTA-PAST-STRESS Gen 6:5, 6:7; Qoh 1:7) and contradicted on this KADMA;
- the stress recount (k counted as if the pre-tonic vocal shewas were not syllables): seen only on Qoh 1:7's PASHTA. Ps
  65:9 does not test it. The recount lands on R:, the shewa that is the KADMA's only pre-tonic syllable, and both counts
  sing `R AX<122>`.
So both parts now apply to a PASHTA only. Three readings fit every gate equally, and they give the same output on every
word of readings.jsonl, because the rule reaches only Qoh 1:7 and Ps 65:9:
(a) both parts PASHTA-only, the one chosen as the narrowest;
(b) the recount for any unit after the mahpakh, with only the drop PASHTA's;
(c) no recount when it would land on a vocal shewa.
All three were measured green on b40, b45, b50 and b53. What tells Qoh 1:7 from Ps 65:9 is not settled: the accent is
postpositive PASHTA vs KADMA on the stress, and the recounted stress falls on a full vowel (XF) vs a shewa (R:).
Speak, m5, rmel and melody unit tests: before the change, 1760 passed and 2 failed (the b53 probes); after, all green.
UNVERIFIED in mechanism: one word (Qoh 1:7) still decides it.

Reference ask (optional, would split (a) from (b)): in Syrian, re-time the upbeat of KADMA BEFORE=PESIK so that k = 0 and
k = 1 give different durations on a shewa, then Play to end of Verse from Ps 65:9 w1. Under (b), R: sings the recount's k
(one less), and under (a) the plain k.
## 2026-12-08 reference batch 53 items 1 and 2: toolbar tooltips (tt-647g) and the cycle dropdown's year (tt-v3k1) (UI; shots/b53, SHA256SUMS checked)

TT6 6.0.422 under Wine. Shots `tt-handoff/shots/b53/1-tooltips/*.png` (top 220 px of the screen) and `2-cycle/*.png` (the
whole Select reading dialog after each step); README.txt; all 114 SHA256SUMS lines OK.

**Item 2, the cycle dropdown (tt-v3k1). Changed: R-CYCLE-FOLLOWS-ROW.** Fresh launch, All Readings, In Diaspora, "Use
annual maftir" unticked, range 18-Nov.-2025 .. 28-Dec.-2027 (clock 8-Dec-2026), row clicks only. Year 1 chosen on
Chanukah 15-Dec-2025 (s0c). Shown after each click: Sh'mot 10-Jan-2026 1, R'eh 8-Aug-2026 1, Ha'azinu 19-Sep-2026 (8
Tishrei 5787) 1, B'reisheet 10-Oct-2026 2, Chanukah 5-Dec-2026 2, Sh'mot 2-Jan-2027 2, Chanukah 15-Dec-2025 1, R'eh
8-Aug-2026 1, R'eh 28-Aug-2027 2. The middle list agrees ("Shabbat Triennial year N"; Chanukah 2026 preselects "Day 1
(Shabbat Vayeishev Triennial year 2)"). This is column H of the request at every step: the year counts Torah cycles,
which begin on Simchat Torah. Step 1 rules out the Gregorian year, step 3 the Hebrew year from Rosh Hashanah, step 7 a
running count, steps 4-6 "no change" (ours before).
- **Rule (picker.ts torahCycleOf, shownCycle):** the year chosen on a row belongs to that row's Torah cycle (the Hebrew
  year whose Simchat Torah opened it: 23 Tishrei Diaspora, 22 Israel). Any other row shows that year moved by the
  number of cycles between them, modulo 3. The dialog keeps the chosen year and its cycle (`cycleFrom` in the picker
  prefs) and derives each row's year, so the dropdown, the option list, the preselected option and Open all follow it.
- UNVERIFIED: the wrap 3 -> 1 (the captures only go 1 -> 2 and back); Israel (22 Tishrei by rule, not captured); the
  Simchat Torah and Sh'mini Atzeret rows themselves (ours: Simchat Torah opens the new cycle); rows with no date (V'zot
  Hab'rachah, Tehillim, Megillot: ours show the chosen year); whether the choice survives a relaunch (ours keeps it).
- b21's "year 2 on Chanukah 2026, year 3 on R'eh 2026" is not reproduced in this controlled run: R'eh 2026 shows year
  1. The b21 shots came after cycling the dropdown 0..3 on Chanukah 2025, so the year last chosen there was 3; not
  re-examined.
- Gated: `tests/unit/m7-picker.test.ts` "R-CYCLE-FOLLOWS-ROW" (each step by shot name) and `tests/corpus/m7-dialog.test.ts`
  "the cycle dropdown follows the row" (the whole click sequence: dropdown, middle-list line, saved prefs). Red on the old
  "keeps the chosen year" behaviour (steps 4, 5, 6 and 8b).

**Item 1, toolbar tooltips (tt-647g). Changed: R-TOOLBAR-TIPS.** One session, 8 s dwell, pointer still.
- Hover without a click shows nothing on any toolbar control: Voice "−" (a-hover-voice-minus.png), Instr. "−", the Speed
  bars, Play, Readings, Stop, Print, Export, "?" (c-*.png). Positive control: hovering What you see opens its panel
  (c-whatyousee-control.png).
- Right after a click, at 1 s (gone at 8 s): Voice "−" and Voice "+" show "Click to set voice volume"
  (b-voice-minus-clicked-1s.png, b-voice-plus-restored.png); Speed "+" and a Speed bar show "Click to set chanting
  speed" (e-speed-plus-clicked-1s.png, e-speed-bar-clicked-1s.png). Instr. "−", Instr. "+" and Speed "−" show none even
  after a click (e-instr-*.png, e-speed-minus-clicked-1s.png).
- So under Wine a toolbar tooltip shows only after a click. Play, Readings, Stop, Print, Export, "?" and the Voice and
  Instr. bars were never clicked: whether the original has a tooltip on them is **UNKNOWN** (Wine may hide it), not "no
  tooltip". Real Windows was not available.
- **Ours now:** `title` "Click to set voice volume" on the Voice "−" and "+", "Click to set chanting speed" on the Speed
  "+" and bars; nothing on Speed "−", the Instr. row, or the Voice and Instr. bars. Before, the Voice tooltip was on the
  whole row (so on its bars and label too) and these were our own inventions, now removed (no invented texts where the
  original was not seen to show one): Speed row "Speed: applies from the next Play"; Play "Chant this part (<style>,
  original DECtalk engine)[. UNVERIFIED: no capture …] (F5)"; Stop "Stop chanting (F2)"; Print "Print the Hebrew text or
  the music"; Export "Export readings: download the chant as audio"; "?" "Help: this window's page of the Installation
  and User's Guide, or About". Kept, as ours-only controls with no original counterpart or not observed: Prayers,
  DECtalk lab, Tap to continue, Buffering, the instrument-sounds indicator, Play (with options) (shows the item it
  holds; not tested in b53), and the About item in the ? menu.
- Not modelled: in the original a click on a Speed bar sets the speed (e-speed-bar-clicked); ours' bars are a display.
- Gated: `tests/unit/toolbar-tooltips.test.ts` (every control above; red 4 of 5 on the old toolbar, the Instr. test
  already green) and `tests/unit/toolbar-volume.test.ts`.

## 2026-12-08 reference batch 53 item 3: the 17 unreached haftarot at their nearest misses (tt-6xb; shots/b53/3-haftarot)

32 whole-dialog shots (middle list scrolled to the Haftarah section, taken 5-8 s after the click), SHA256SUMS checked
(32/32 OK), README.txt "Item 3". All Readings, Annual, "Use annual maftir" unticked. Gated row by row in
`tests/corpus/m7-b53-haftarot.test.ts`: the row's label and date, its Torah lines, its Haftarah lines in order (a line cut
off by the list's edge compared on its visible text), and that none of the 17 is offered. **Ours matched every shot; no
code change.** Red check: listing every haftarah on a plain Shabbat (the no-SPECIAL fallback in picker.ts parshaOptions)
turns 22 of the 49 tests red.
- a. Vayakhel+P'kudei 14-Mar-2026 and 25-Mar-2028 (Shabbat HaChodesh): the six HaChodesh lines only (Most Ashkenazim /
  +Erev Rosh Chodesh, Most Sephardim / +Erev RC, Some Sephardim and Chabad / +Erev RC). 10-Mar-2029 (Shabbat Parah):
  "Shabbat Parah: Sephardim and Chabad", "Shabbat Parah: Ashkenazim". No 1KI7 (#9/#10), no Shekalim (#12/#13). P'kudei
  alone 13-Mar-2027: "Ashkenazim", "Sephardim".
- b. Vayakhel 22-Mar-2025 (Parah): "Shabbat Parah:Sephardim and Chabad", "Shabbat Parah:Ashkenazim" (no space, as in
  the data). No HaChodesh #32-#34.
- c. P'kudei 29-Mar-2025 (HaChodesh, Erev Rosh Chodesh): its six HaChodesh lines ("…: Ashkenazim" first, "Some Sephardim
  and Chabad(Ezekial" with no space). No Parah #30/#31.
- d. Tazria 7-Apr-2035 (HaChodesh, 27 Adar II): nine HaChodesh lines, plain / +Erev Rosh Chodesh / +Rosh Chodesh
  combinations in file order, no plain "Shabbat Rosh Chodesh" (#21). M'tzora 14-Apr-2035 (5 Nisan): "Haftarah" only (no #15).
- e. M'tzora 17-Apr-2027 (HaGadol; also 13-Apr-2030, 9-Apr-2033, and In Israel 17-Apr-2027): "Shabbat HaGadol",
  "Regular" (#16/#18).
- f. Tazria+M'tzora 18-Apr-2026 (Rosh Chodesh Iyyar), Diaspora and In Israel: "Shabbat Rosh Chodesh" only. In Israel
  14-Apr-2029 (Erev Rosh Chodesh): "Shabbat Erev Rosh Chodesh" only. In Israel 29-Apr-2028 and the plain Diaspora years
  (3-May-2025, 29-Apr-2028, 21-Apr-2029, 26-Apr-2031, 17-Apr-2032, 22-Apr-2034): "Haftarah". No #14/#15.
- g. Acharei+K'doshim 25-Apr-2026 (Diaspora) and 21-Apr-2029 (In Israel): "Ashkenazim", "Sephardim and Italian". No #12-#15.
- Not evidence: g-ak-2026-israel (In Israel switched after the pick resets the selection, here to Rosh Chodesh Tevet:
  the reference's gotcha) and g-ak-israel-plus1..3 (the ±year steps from there land on Rosh Hashanah and Ha'azinu rows).

**Conclusion.** The 17 (Acharei+K'doshim #12-#15, M'tzora #15, P'kudei #30/#31, Tazria #21, Tazria+M'tzora #14/#15,
Vayakhel #32-#34, Vayakhel+P'kudei #9/#10/#12/#13) are options sedrot.xml defines and the original does not offer at the
coincidences nearest to the ones they would need, which the Hebrew calendar does not produce (a combined Vayakhel+P'kudei
is always Parah or HaChodesh; Vayakhel alone never HaChodesh; P'kudei alone never Parah; Tazria or M'tzora alone never Rosh
Chodesh; Tazria+M'tzora and Acharei+K'doshim always after Pesach). Our lists agree. The `UNREACHABLE` list in
`tests/corpus/m7-picker.test.ts` keeps them, marked verified at near misses: this is not a proof that no date
reaches them. Each has a reachable twin by range, and "Browse all readings…" still opens them.

## 2026-12-08 reference batch 53 item 5: the Psalm pins' comparison words (R-Q3-ALL-BOOKS, R-GAP-SYLLABLE, R-MUGRASH-LETTER 11+71)

Source: `tt-handoff/shots/b53` (README item 5; SHA256SUMS verified, every item-5 file listed and OK). Speech strings copied to
`tests/fixtures/golden/b53-5*`, gated in `tests/corpus/speak-b53-5.test.ts`; the status bars in `tests/unit/status-b53.test.ts`.
TT6 6.0.422, Play (with options) > Play to end of Verse from the selected word, defaults (Common Melody; Tehillim Syrian).
Not done by the reference: the optional custom readings (a Isa 29:18, f 1Sa 20:8, g Eze 36:4), so g (R-DIVINE-DECHI) is untouched.

- **a (R-QAMATS-GUTTURAL, pin 141:6)**: Deu 1:12 w4 +FR:X/:AKE71M sings `T O R | CH A1` (marks 719-720), qatan + silent,
  as ours; byte gate (marks 708-734). A rule for every book ("unhinted qamats + shewa + guttural is gadol + vocal") is
  ruled out; one for Psalms alone reaches only 141:6. Pin stays, note updated.
- **b (R-QAMATS-MAQAF, pins 16:5, 51:12, 55:19, 55:22)**: Exo 34:27 w4 K.:TFB- is qatan, `K AX<82> | T O V` (7571-7572),
  though its closing letter is begadkefat. 2Ki 4:15 w2 Q:RF)- is gadol, `K AX<122> | R AH` (855-856), as Q2 says. Both are
  ours already. Outside Psalms neither candidate holds: not "gadol before a begadkefat", not 51:12's "qatan before the alef".
  The pins stay, notes updated. 2Ki 4:15 is a byte gate (855-874). Exo 34:27 is ours byte for byte but numbered one lower:
  ours 7555, golden 7556. One mark of Exo 30:11-34:26 (Kohen to Shishi, never captured) is not ours. Pinned (it.fails), bead
  tt-2vf2.
- **c (R-PSALM-EMPTY-SYL, pins 146:1, 72:1, 68:36, 127:1)**: two different things.
  - **R-GAP-SYLLABLE (new, `syllabify.ts` gapSyllable, `tokenize.ts` delim `lead`, `generate.ts`)**: the glued `=`. 127:1
    w4 =)IM-Y:HWF70H05 and 68:36 w11 =B.FR71W.K: start WITH the note (marks 14 and 1180), and the staff box holds the "-".
    The note is the word's own syllable. Rule: a `=` written as a word's first character is a letter with no sound and no
    vowel. As a word-initial shewa it is a syllable of its own, unstressed, with no phonemes: `[<0,hz><ms,hz><0,hz> ]`. Before
    a shureq vav it is that vowel's onset instead, like any vowelless letter. That case is the data's one negative, 78:31
    =W./BAXW.R"73Y (ps-book3: no note). A `=` after an accent run (`11=`, the mugrash's) does not start a word. The data has 3
    positive words: 68:36, and 127:1 twice (=)IM- and =$F70W:]-)05). All three now sing as golden. 127:1 from w4 is a byte
    gate (14-60). 68:36 from w11 is byte for byte but numbered one lower, from the pinned 68:21 (R-DIVINE-PREFIX-DOUBLE;
    exact with the golden's numbers since R-NAME-ELOHIM-PREFIX).
    Ratchet: ps-book2 68:36 and ps-book5 127:1 retired; b36-3 / b51-3 68:36 now exact but for that numbering.
  - **The bare `=` (146:1, 72:1), still pinned.** One Left from w1 selects a unit of its own, with no trope in the status
    bar: "(PSA 146:1) Trope:". Playing from it starts with the note (marks 6 and 5, stressed `[<0,hz>'<326,hz><0,hz> ]`).
    From w2 the note is not sung. Ours renumbered +1 equals golden for 72:1. For 146:1 it differs only in w2's
    `L AX<82>`, ours 122: the note still counts as a pre-tonic upbeat of HAL:LIY. The book calls show no note: ps-book5 at
    146:1, ps-book2 at 72:1, and m506-book4 at 98:1 and 103:1, which have the same `W? =` shape. So the note comes only in
    the call's first verse, after a one-word first stich. That is a position, not a general rule: pins kept, notes updated.
- **d (R-MERCHA-MUGRASH-11, pin 119:61)**: 119:61 w4 11T.O71WRF]-T/:KF81 reads "MUNACH with REVIA GADOL"; 119:109 w4
  11W:/TO71WRF]-T/:KF81 reads "MERCHA with REVIA MUGRASH". **R-MUGRASH-LETTER widened** (`tokenize.ts` mugrashLetter /
  mugrashPaired, `units.ts`, `layout.ts`): an 11 sharing its letter with a 71, with no `=`, reads that letter as a MUNACH,
  as 11 with an 81 already does. The revia is then plain. 119:61's T is the data's only such letter. With it, 119:61
  sings as golden in ps-psalm119 and ps-book5: both pins retired, and the ps-psalm119 ratchet is now empty.
  **R-NAME-BEFORE-BEFORE** (`names.ts`): the status-bar variants BEFORE_BEFORE_X never hold. 119:61's revia has a MUNACH
  and then the SILLUQ after it. tropenames3's REVIA BEFORE_BEFORE_SILLUQ_VALUE would name it "REVIA", but the app says
  "REVIA GADOL". The data's only BEFORE_BEFORE variants are this REVIA's two (SILLUQ, OLEH). Switching them off turned no
  status gate red. UNVERIFIED for BEFORE_BEFORE_OLEH.
- **e (R-SHEWA-HINT, pin 39:5)**: Deu 32:46 w5 L:/K]+F63L- sings `L AX<122> | CZ O L` (1876-1877), as ours; byte gate
  (1857-1952). The hint does not silence the shewa before it. That shewa is word-initial (W1), though, so the candidate
  for a medial shewa (39:5's) is untested. Pin stays, note updated.
- **f (R-QAMATS-ANA, pins 116:4, 116:16, 118:25)**: Isa 12:2 w7 K.I75Y-(FZ./I70Y reads `O` (mark 1000). **R-Q3-ALL-BOOKS**
  (`syllabify.ts` qamats): Q3, the unstressed qamats before a doubled non-begadkefat letter being qatan, now holds in every
  book, not only Psalms. Byte gate (999-1022; red before: `AH`). Outside Psalms Q3 reaches 6 words: Isa 12:2, Isa 49:13
  RFN.70W., Hab 2:8 Y:$FL.73W./KF, 1Sa 20:8 LF/M.FH-, and Jon 1:14 and 4:2 )FN.F70H. All are uncaptured except Isa 12:2, and
  none moved a gate. So ana is the exception, and its pins stay. Q3 now reads Jonah's two )FN.F qatan, UNVERIFIED: if the
  app reads ana gadol there as in Psalms, those two are wrong. A Jonah capture (Yom Kippur Minchah, 1:14 and 4:2) would
  decide whether ana is gadol in every book.

Ratchet (`m5-gates-known-diffs.json`): 30 verse entries before, 26 after. Retired: ps-psalm119 119:61, ps-book5 119:61,
ps-book5 127:1, ps-book2 68:36.
Reds against origin/main (f0f0631), with the new tests copied in: BYTE GATE 5f (Isa 12:2, `AH` vs `O` at mark 1000), BYTE
GATE 5c-ps127_1w4 (two marks short), 68:36 from w11 (no empty note), and status 119:61 ("MERCHA with REVIA MUGRASH").
With only R-NAME-BEFORE-BEFORE off, 119:61 reads "MUNACH with REVIA". After the changes the speak, m5, rmel, melody,
staff and status tests are green. The b36 and b12 tests were updated: the b36 68:36 pins now read exact, R-MUGRASH-LETTER
now reaches three words, and 119:61 is "MUNACH with REVIA GADOL".
## 2026-12-08 reference batch 54: the Noach haftarah (Isa 54:1–10) in six Haftarah melodies (speech, staff, status, melody list, pausal colours; shots/b54, SHA256SUMS checked)

TT6 6.0.422, baseline profile, a fresh launch per capture, default accent. Noach (17-Oct-2026) > "Haftarah: Sephardim and
Chabad" (sedrot.xml R1="ISA54:1-54:10"); 54:1 w1 clicked; Play (with options) > Play to end of Aliyah = the whole haftarah.
Goldens copied to `tests/fixtures/golden/b54-noach-<style>-play-to-end-of-aliyah.txt` (sha-checked in the test).

**Speech: all six byte for byte at the first run, no engine change** (`tests/corpus/speak-b54.test.ts`).

| melody | bytes | marks | ours |
|---|---|---|---|
| Ashkenazic - Binder | 21,718 | 0–570 | exact |
| Ashkenazic - Weisberg | 21,524 | 0–564 | exact |
| Ashkenazic - Spiro | 20,996 | 0–548 | exact |
| Ashkenazic - Chabad | 19,907 | 0–515 | exact |
| Ashkenazic - Eliot Vogel | 20,530 | 0–534 | exact |
| Sephardic - Syrian - Halab (Aleppo) | 19,783 | 0–511 | exact |

- Positive controls: the six goldens differ from each other; each is the reference's file (sha, size, first and last mark). Red:
  each golden against a neighbour style (Binder/Avery, Eliot Vogel for Weisberg, Spiro/Weber, Moroccan, Common Melody) is
  not byte-identical.
- **Eliot Vogel's MONOSYLLABIC and BEFORE_BEFORE contexts are NOT exercised by this haftarah.** A trace of Isa 54:1–10 has
  126 units, 20 BEFORE contexts selected (the probe sees them), and none with BEFORE_BEFORE or MONOSYLLABIC. They stay
  UNVERIFIED. Over all 411 Haftarah parts in sedrot.xml the style reaches five of them: ETNACHTA MONOSYLLABIC (347 units),
  SEGOL MONOSYLLABIC (12), MERCHA BEFORE=MUNACH BEFORE_BEFORE=MUNACH TROPE_GROUP=REVIA (17), MUNACH BEFORE_BEFORE=TELISHA_KETANA
  (70), MUNACH TROPE_GROUP=ZAKEF_KATON BEFORE=MUNACH BEFORE_BEFORE=ZAKEF_KATON (81). **Reference ask:** Eliot Vogel, Machar Chodesh
  (B'reisheet "Shabbat Erev Rosh Chodesh", 1 Sam 20:18–42), Play to end of Aliyah: it has 20:18 w4 (ETNACHTA
  MONOSYLLABIC), 20:21 w10 (the MERCHA BEFORE_BEFORE) and 20:41 w2 (SEGOL MONOSYLLABIC).

**Melody list** (haft-melody-list.png, 25 entries): names and order are the TYPE="Haftarah" styles of tropedef.xml in file
order, as our dropdown lists them (gated in speak-b54, "the Haftarah melody list is the 25").

**Status bar** (b54-noach-<style>-status.png), 54:1 w1: "(ISA 54:1)  Trope: MERCHA" in the five Ashkenazic styles, "(ISA
54:1)  Trope: MA'ARIKH" in Halab (the SEPHARDIC encoding's name). Ours the same (`tests/unit/status-b54.test.ts`).

**Staff** (b54-noach-<style>-staff.png, 54:1–54:3 visible). Read by eye at 2x, note for note: system 1 (Isa 54:1) in all six
styles, system 2 (to 54:2 "vi-ri-") in Chabad and Halab, and system 3's first half in Halab; all equal to ours
(`tests/corpus/staff-b54.test.ts`) except one glyph.
- Chabad (PITCHBEND -7) is drawn at the bent pitch with flats (R-STAFF-BEND): G♭4 on "ni", ♮ on the next G ("rah"), ♭
  redrawn on every later G♭ and B♭. Spiro (+2) and the others as written; no key signature, no barline.
- Eliot Vogel 54:1 "ya- __ LA-" (the melisma on ya, one note on la) differs from the others, as its speech does.
- **R-QUARTER-ACC (new; was a red).** Halab's two `fx` notes in view (54:1 "sh'mei-mah __", 54:2 "mish-k'-no-ta- __";
  the speak string's mark 37 sings 179 Hz, between F 174.6 and F♯ 185) are drawn as an F4 head with a **half sharp** (one
  upright, two rising strokes) in the accidental's slot, and no arrow. Ours drew a plain F4 with a "↑" above it (our own
  invention, never seen). Now `staffGeometry.ts accidentalText`: a quarter tone on an unaltered letter is its accidental,
  U+1D132 (Noto Music has it), redrawn on each such note, like ♭; layout gives it the accidental's room. The half flat
  (U+1D133, for `e/` `b/`) is by analogy: UNVERIFIED. Only the Torah Halab style (PITCHBEND 4) has those, and bent they fall
  on altered notes (A♭ + a quarter down): those keep the arrow, UNVERIFIED (reference b55 item 9 has a Torah Halab staff of Gen
  1:1–5). Whether a later plain F after a half sharp gets a ♮: not in view, UNVERIFIED (ours: no ♮). **Settled by reference b55** (R-QUARTER-SPELL: A♭ + a quarter
  down is drawn G + the half sharp, no arrow; R-QUARTER-NAT: the plain letter after a half sharp gets the ♮).
- Red: a mutant without the quarter-tone accidental (the arrow back) fails 2 tests; restored.

**Pausal power** (7-noach-sephchabad-trope-colours-full.png, Common Melody, "Color tropes to show pausal power"). The mark
colours were sampled off the shot, not read by eye: each blob of pixels within 45 of a MARK_RGB colour, in the seven full
text lines, read right to left. ClearType fringes on the black letters are orange and blue too, but each fringe pixel
touches dark ink and no mark pixel does (fringe blobs score 1.0, marks 0.0). 121 marks (R/O/G). Ours, paint.ts markColors
per cluster in reading order (sof pasuq red, the legarmeh's paseq at 54:2 "הרחיבי ׀" orange), is the same sequence, mark
for mark (`tests/unit/pausal-b54.test.ts`). Grey is left out on both sides. A haftarah adds no new mark colour: what is new is
that Common Melody's Haftarah text is coloured as Torah prose is.

Matrix: speech Haftarot × {Binder, Weisberg, Spiro, Chabad, Other (Eliot Vogel), Sephardic} and staff Haftarot × the same six
→ EX; text Haftarot × Trope colours → EX (status was already EX). Hebrew rendering was not compared. Counts: EX 114 → 127 of
400 (speech 46 → 52, staff 21 → 27, text 31 → 32).

## 2026-12-08 reference batch 55: the end of Leviticus in seven Torah melodies, the staff ends, Gen 1:1–5 staves (shots/b55, SHA256SUMS checked)

TT6 6.0.422, baseline profile, a fresh launch per capture, default accent. B'har+B'chukotai (9-May-2026) > "Shabbat"
(annual), the Maftir tab (Standard, LEV27:32-27:34); 27:32 w1 clicked (status "(LEV 27:32) Trope: MAPACH", Halab "SHOFAR
M'HUPAKH"); Play (with options) > Play to end of Aliyah. Goldens copied to `tests/fixtures/golden/b55-lev27-<style>.txt`.

**Speech** (`tests/corpus/speak-b55.test.ts`). The mark numbers continue from the reading's start (the Maftir follows
Sh'vi'i 27:16–34 in the same call numbering); ours numbers a Maftir play the same way already.

| melody | bytes | marks | ours |
|---|---|---|---|
| Ashkenazic - Binder Mod 2 (never captured) | 6,277 | 6875–7029 | exact at the first run |
| Ashkenazic - Weisberg | 6,347 | 7113–7269 | exact at the first run |
| Ashkenazic - Spiro | 6,449 | 7115–7274 | exact at the first run |
| Ashkenazic - J.Jacobson | 6,218 | 6974–7126 | exact at the first run |
| Ashkenazic - Chabad | 7,089 | 7214–7392 | exact at the first run |
| Ashkenazic - Landau (never captured) | 6,651 | 7169–7334 | exact at the first run |
| Sephardic - Syrian - Halab (Aleppo) | 5,874 | 6082–6224 | was red; exact with R-GROUP-BOOK |

- END_OF_BOOK contexts the gate verifies (27:34's closing extent, b'har sinai): Binder Mod 2 and Landau TIPCHA
  END_OF_BOOK + SILLUQ AFTER=TIPCHA END_OF_BOOK; Weisberg, Spiro, J.Jacobson, Chabad TIPCHA END_OF_BOOK + SILLUQ
  END_OF_BOOK; Halab SILLUQ END_OF_BOOK (its only one; the notes of its END_OF_ALIYAH) and TIPCHA DEFAULT.
- **Halab red, and R-GROUP-BOOK (new, `melody/context.ts`).** Ours numbered every mark one early (6081–6222) and,
  renumbered, differed only at 27:34 B.:/HA73R: ours sang TIPCHA TROPE_GROUP="SOF_PASUK" `^c d4` (`B <0,165> | H 'AH<652,185>R`),
  the reference sings DEFAULT `^e/ c8 d4` (`B <0,201> | H 'AH<326,165>- | 'AH<652,185>R`, marks 6209–6211), one mark more. The
  same tipcha ends Sh'vi'i's 27:34 earlier in the call: that is the missing number. Rule: the closing extent of the verse
  that ends its book (the END_OF_BOOK units) is not in the SOF_PASUK group. Not END_OF_ALIYAH: b41's Halab Rishon (exact)
  ends Gen 2:3 ):ELOHI73YM with TROPE_GROUP="SOF_PASUK", and a tipcha right after the etnachta keeps it (b41, Gen 1). With
  the rule all seven are byte for byte; without it the Halab gate, its pinned marks and its context list go red (3 tests,
  seen). The speak-*/m5-*/rmel-*/melody suites stay green (58 files, 1,811 tests). UNVERIFIED: where END_OF_BOOK is only
  carried (B2). staff-b43b's "2b red" (the Esther tutor's `]B` phrases WITHOUT END_OF_CHAPTER, a counterfactual) now sings
  the TIPCHA's DEFAULT `B4 E5 B4`, no longer its SOF_PASUK context; still not the shot's melisma (updated).
- Red: each golden against a neighbour style (Avery/Binder - Mod 2, Schubert, Spiro, Casablanca, Common Melody) is not it.

**Status bar** (b55-lev27-<style>-status.png): "(LEV 27:32)  Trope: MAPACH" in the six Ashkenazic styles, "SHOFAR
M'HUPAKH" in Halab. Ours the same (`tests/unit/status-b55.test.ts`).

**Staff ends** (staff-end/e55-<style>-staff{0,3,5,7,9}.png, 8 styles incl. Common Melody; `tests/corpus/staff-b55.test.ts`).
- Every style ends the Maftir's 27:34 with a dotted quarter rest and a thin-thin double bar, the staves below it empty.
  Ours the same (the reading's last tab). Weisberg's last row (staff5 row 3, "a-sher tzi-vah … b'-har si-nay") note for note.
- **R-EOB-NO-BAR (new; was a red).** staff0 shows Sh'vi'i's own 27:34, the end of Leviticus INSIDE the reading: its dotted
  quarter rest, then the red "Maftir" over 27:32 on the same row, NO bar (Common, J.Jacobson, Chabad, Landau, Halab show it;
  en6/4b shows the same at Vaychi's 50:26 → 50:23). Ours drew a double bar there (decor.ts / docStaff.ts, read off batch 7's
  "the staff ends with a final double barline", which is the end of that whole reading). Now only the reading's end has it.
  Matches the decor.ts UNVERIFIED "other Torah books' ends than Genesis": settled for Leviticus.
- **R-LYR-AY (new; was a red, and a b54 transcription error).** The lyric spells the closing yod after patach/qamats "y":
  "a-do-nay" (the divine name) and "si-nay" (סִינָי) in every style here; Isa 54:1 "a-do-nay" in the b54 shots too, where
  staff-b54 had copied ours ("NAI"); the blessing tutor's "a-do-nay," (b6 hy8, pinned there as a known difference). Ours
  spelled "nai" (R-LYR M4 guess); now `translit.ts` writes "y". staff-b32's Isa 1:2 "ki a-do-nai" was ours copied too
  (b32 isa1_2w1-staff.png reads "a-do-nay"); staff-b32, staff-b54, tutor-lyric-punct and staff-translit corrected.

**Gen 1:1–1:5 staves** (gen1/g55-gen1-<style>-staff0.png, -staff2.png; Weisberg, Chabad, Halab, Torah). Read by eye at 2x
(Halab's accidentals at 4–6x), every note, rest, slur and lyric to 1:5's closing rest: Weisberg and Chabad (PITCHBEND 0)
equal ours at once. Halab (PITCHBEND 4) settles b54's UNVERIFIED half of R-QUARTER-ACC:
- **R-QUARTER-SPELL (new; was a red, `staff/model.ts staffPitch`).** The bent `e/` (A♭4 a quarter down = G4 + a quarter) is
  drawn as a **G4 head with the half sharp** U+1D132, not A♭ with an arrow (ours: 88 such notes in 1:1–5). Rule: a quarter
  down that the bend puts on an altered note is the natural a quarter tone below, with the half sharp. `d` is G♭4, `fx`
  A4 + half sharp (1:2 "a-"), `b-` D♭5, as written. UNVERIFIED: a quarter down on a natural, a quarter up on an altered note
  (neither occurs in a bent style's data).
- **R-QUARTER-NAT (new; was a red, `markNaturals`).** A half sharp is an alteration: 1:2 "v'- ru-" A4 after "a-" A4 + half
  sharp is drawn ♮A4; ours drew the ♮ on the A's after the old A♭'s instead. Three ♮A in 1:1–5, ours the same.

**Text pane** (item 8, Common Melody, pausal colours on, highlight off; 8-lev27-maftir-trope-colours-full.png, -scrolled.png).
- "(Reading continues with an earlier verse:)" above 27:32; the vertical boxed מפטיר right of 27:32's first word; 27:34 to
  סִינָי׃ and nothing after. Ours the same (`tests/unit/text-b55.test.ts`, Sh'vi'i + Maftir drawn).
- **R-EOB-RULE-HIGHLIGHT (new; was a red).** No horizontal rule above 27:34's last line. Ours drew the End of Book rule
  (tt-2ct, from en6/4b) on every book-ending tab. en6/4b had "Highlight trope groups colors" on (the gray End of Book group
  under the rule), b55 has it off; both are the Maftir's end of the book. Now ReadingView draws the rule only with that
  highlight on (`display-sweep` gates both). UNVERIFIED: the STaM highlight's tick.
- Pausal mark colours, sampled off the two shots as b54 (blobs within 45 of a MARK_RGB colour; a blob under 20 px is the
  antialiased rim of a red mark; same colour < 12 px apart is one mark): 38 marks, R/O/G, Lev 27:32 to the book's last sof
  pasuq. Ours mark for mark (`tests/unit/pausal-b55.test.ts`).

Matrix: speech Leviticus × {Binder, Weisberg, Spiro, Jacobson, Chabad, Other (Landau), Sephardic} → EX; staff Leviticus ×
the same + Common Melody → EX; staff Genesis × {Weisberg, Chabad, Sephardic} → EX; text Leviticus × {Hebrew rendering,
Trope and mark colours, Status bar, Layout} → EX. Counts: EX 128 → 149 of 400 (speech 51 → 58, staff 27 → 38, text 33 → 36).

## 2026-12-08 reference batch 56: the ends of Numbers and Exodus (speech, staff ends, status, text pane; shots/b56, SHA256SUMS checked)

TT6 6.0.422, baseline profile, a fresh launch per speech capture, default accent. The melody was set on the launch reading
(B'reisheet) first, then the reading opened from the picker (setting it after opening Mattot+Masei lost the keys).
No standalone Masei row exists in 2026 or 2027: Mattot+Masei (11-Jul-2026) > "Shabbat", Maftir tab Num 36:11–13.
P'kudei (13-Mar-2027) > "Shabbat", Maftir tab Exo 40:34–38. Goldens copied to `tests/fixtures/golden/b56-*.txt`.

**Speech** (`tests/corpus/speak-b56.test.ts`). The mark numbers continue from the reading's start, as ours numbers a
Maftir (or any tab's) play already.

| capture | melody | bytes | marks | ours |
|---|---|---|---|---|
| Num 36:11 w1, Play to end of Aliyah | Ashkenazic - Spiro | 7,193 | 11939–12113 | exact at the first run |
| Num 36:11 w1, Play to end of Aliyah | Ashkenazic - Chabad | 7,818 | 12172–12364 | exact at the first run |
| Num 36:11 w1, Play to end of Aliyah | Sephardic - Moses Gaster(Spanish-Portuguese) | 7,159 | 11803–11976 | exact at the first run |
| Num 35:5 w1 (Shishi), Play to end of Verse | Ashkenazic - Common Melody | 5,361 | 9553–9686 | exact at the first run |
| Exo 40:34 w1, Play to end of Aliyah | Sephardic - Yerushalmi | 10,057 | 5755–6012 | exact at the first run |

- No engine change. Num 35:5 is the Torah's only YERACH BEN YOMO + KARNEI PARAH pair (w4–w5); Common Melody sings it as
  ours did. Verse ends 3/3/3/1/5 as the README. Red: each golden against a neighbour style (Weisberg, Spiro, Yerushalmi,
  Gaster, J.Jacobson) is not it.

**Status bar** (21 shots: b56-*-status, staff-end/e56-*-status, 4-num35_5-status; `tests/unit/status-b56.test.ts`):
Num 36:11 w1 "GERESH" in 7 Ashkenazic styles, "GEREISH" in Gaster; Exo 40:34 w1 "MERCHA" in 7, "MA'ARICH" in Yerushalmi;
Num 35:5 w1 "GERSHAYIM". Ours the same.

**Staff ends** (staff-end/e56-{num36,exo40}-<style>-staff{,3,5,7,9}.png, 8 styles each; `tests/corpus/staff-b56.test.ts`).
The double bar located by its two 28–45 px strokes 4 px apart, the end cropped at 3x.
- All 16 end the Maftir's last verse (36:13 "yar-dein y'-rei-cho", 40:38 "b'-chol mas-ei-hem") with a dotted quarter rest
  and the thin-thin double bar, the staves below empty. Ours the same.
- R-EOB-NO-BAR (b55) holds for Numbers and Exodus: Sh'vi'i's own 36:13 / 40:38 (the book's end inside the reading) ends with
  its rest, then the boxed "Maftir 36:11" / "Maftir 40:34" on the same row, no bar (staff0 of every style, item 7).
- **Item 7's "staff starts before 40:34"** is that: the staff is the whole reading's, and the row holding 40:34 begins
  with Sh'vi'i's 40:38 ("bo l'-ei-nei chol-beit yis-ra-eil … b'-chol mas-ei-hem", rest, Maftir 40:34 "Vay-chas he-a-nan").
  Ours lays out the same (no break asked at the Maftir; staff-b56 checks it at a 1,500 px staff). Where a row breaks is
  the layout's: Num 36:11 happens to start a row in the Common Melody shot, not in Spiro, Chabad, Gaster …
- **R-STAFF-TAB-TOP (new; was a red, UI).** In every tab-click shot (b55 e55-*-staff0, b56 e56-*-staff, 3-num36 and
  7-exo40 full) the system holding the tab's first word is the pane's TOP row, only the lyric bottoms of the row above
  showing. Ours scrolled the least that shows it, which leaves a system below the view at the pane's BOTTOM (three rows of
  earlier music above it). Now a tab click (App's jump counter → Staff `jumpN`) brings that system to the top
  (`Staff.tsx staffScroll`, `tests/unit/staff-scroll-b56.test.ts`, red shown on the old rule). b55's item 8 shot is
  "staff scrolled to the end" by the reference (its README), not the app. Playback and clicks keep the least scroll
  (UNVERIFIED in the original). The DOM path needs a browser: not run here (the merge's e2e sweep).

**Text pane** (items 3 and 7, Common Melody, pausal colours on, the group highlight off; `tests/unit/text-b56.test.ts`).
- As b55: "(Reading continues with an earlier verse:)" above the Maftir; the vertical boxed מפטיר right of its first word;
  the book's last verse to its last word (יְרֵחוֹ׃, מַסְעֵיהֶם׃) and nothing after it (no End of Book rule: R-EOB-RULE-HIGHLIGHT).
- **R-RUN-TAIL (new; was a red).** Num 36:11's first word וַתִּהְיֶינָה ends a scroll line begun in 36:10 (36:10 ends with no
  `?`, 36:11 w1 carries one). The shot draws it ALONE at the line's END (the left, x 15–250, the box at 295–350, the right
  1,200 px empty): the rest of the scroll line, where it stands in the scroll. Ours broke the line after it as well but
  drew it from the right (flex start). Exo 40:34 (40:33 ends `P?`) starts its scroll line: a full line from the right in
  both. Rule: a heading's run whose first word does not start a scroll line (the verse before it in the book does not end
  with the data's break) draws that first line end-aligned, unjustified (`layout.ts startsMidLine`, ReadingView `.line.tail`).
  UNVERIFIED: a tail of several words (ours packs them at the end); a reading's own first line (no heading) mid-line.
- Pausal mark colours, sampled as b55 (`tests/unit/pausal-b56.test.ts`): Num 36:11–13 six lines, 38 marks, ours mark for
  mark; Exo 40:34–38 six full lines (47 marks) mark for mark, and its last line's sof pasuq (the marks below that line's
  letters are under the pane's bottom edge in the scrolled shot).

Matrix: speech Numbers × {Spiro, Chabad, Sephardic} and Exodus × Sephardic → EX (4; item 4, Numbers × Common, flips none);
staff Numbers × 8 and Exodus × 8 → EX (16); text Numbers × Trope colours, Exodus × {Hebrew rendering, Trope colours,
Layout} → EX (4). Counts: EX 149 → 173 of 400 (speech 58 → 62, staff 38 → 54, text 36 → 40).

## 2026-12-08 reference batch 57: Deuteronomy's end on Simchat Torah, the High Holiday styles, the T19 tutor (speech, staff, status, text pane, pausal colours; shots/b57, SHA256SUMS checked)

TT6 6.0.422, baseline profile, a fresh launch per capture, default accent; a style shot per capture. Simchat Torah
4-Oct-2026 > "Ashkenazim and some Sephardim", tab Chatan HaTorah (Deu 33:27–34:12); the melody set on the launch reading
first (as b56). High Holiday readings: the style set after opening. Item 9 (a custom "High Holidays Torah" reading) was
skipped by the reference (the custom-reading dialog stays out of hand-offs). Goldens copied to `tests/fixtures/golden/b57-*.txt`.

**Speech** (`tests/corpus/speak-b57.test.ts`).

| capture | melody | bytes | marks | ours |
|---|---|---|---|---|
| Deu 33:27 w1, Play to end of Aliyah (Chatan HaTorah) | Ashkenazic - Kreinces | 31,290 | 1089–1872 | exact at the first run |
| Num 29:7 w1 (YK Shacharit-Holiday Melody, Maftir) | Ashkenazic - Jacobson High Holiday | 11,327 | 2392–2680 | exact with R-UPBEAT-COUNT (was red at mark 2425) |
| Deu 29:9 w1 (YK Shacharit Reform Alt.-Holiday Melody, Kohen) | Ashkenazic - Chabad High Holiday | 15,597 | 0–415 | exact at the first run |
| Lev 16:1 w1 (YK Shacharit-Holiday Melody, Kohen) | Ashkenazic - Spiro High Holiday | 16,811 | 0–446 | exact at the first run |
| Gen 21:1 w1 (Shabbat RH Day 1-Holiday Melody, Kohen) | Ashkenazic - Binder High Holiday | 7,969 | 0–209 | exact at the first run |
| Torah Tutorial "High Holiday Melodies" (T19), the exercise's Play | Ashkenazic - Binder Hi Holiday (Mod) (as it comes) | 36,315 | 0–946 | exact with S2e + R-SILLUQ-35-ALONE (was red at mark 806) |

- The Chatan HaTorah speech stops at 34:12 (15 verse ends), as ours (R-EOB-CARRY).
- **R-UPBEAT-COUNT (new; `core/melody/allocate.ts`).** The UPBEAT flags COUNT the upbeats; the upbeats are the context's
  first that many notes. The corpus's one context with a flag after a main note, Jacobson HH ZAKEF_KATON DEFAULT
  `^g8 g4 ^g8 f#8 g8 d3`, sings Num 29:7 לָכֶם (k = 1, TRUNCATE_EXTRA_UPBEATS) `L AH<652>` (g4; the first g8 dropped), then
  `CZ 'EH<326>` g8, f#8, g8, d3. Ours took the flagged g8, g8 as the upbeats: `L AH<326>`, `CZ 'EH<652>`. The staff shot
  shows it too (hh/b57-yk-maftir-jacobsonhh-staff.png: "la-" a quarter, "chem" an eighth). Every other context's flags
  lead, where the two readings agree. UNVERIFIED: "all notes before the last flag" fits the one case as well.
- **S2e R-PREPOS-MAQAF-COMPANION (new; `core/syllables/stress.ts`).** A prepositive accent with no companion in its own
  sub-word takes the companion of a later sub-word of its maqaf compound. The data's only case is the tutor's
  TELISHA_GEDOLA name `14T.:LIY$F35)-G:DOWLF44H` (tropenames3.xml), sung on its 44: golden marks 806–817 `T AX<61> |
  L IY<163> | SH AH<163> | G AX<61> | D O<163> | L 'AH<326>` and the melisma. Ours stressed LIY.
- **R-SILLUQ-35-ALONE (new; `stress.ts silluqByMeteg`, `units.ts`).** The S3 fallback (a verse-final word with no 75
  takes its last 95/35 as the silluq) is only for a word with no accent of its own. The name is alone in its tutor phrase
  (so its "verse"'s last word) and sings no silluq on its 35. readings.jsonl has no verse-final word without a 75 that has a
  35/95 and another accent, so no reader capture moves. Both rules are needed: without either, red at mark 806.
- Regression: every speak-* corpus gate, the tutor gates, syllables-golden and the allocate/stress/syllabify/units unit
  tests (59 files, 1,953 tests) pass with the three rules.

**Staff** (`tests/corpus/staff-b57.test.ts`).
- **Deuteronomy's end runs on** (README answer; b57-deu33-kreinces-staff*.png and staff-end/g57-deu34-<style>-staff{,35,40}
  in Kreinces, Common, Avery/Binder, Weisberg, Spiro, J.Jacobson, Chabad, Halab; f57-deu34-common-staff*): 34:12's last
  word ends with a dotted quarter rest (3x crop), NO bar, then the purple "ChatanBereisheetBara" over 1:1 and Gen 1:1–1:3
  (Halab to 1:5) on the staff. R-EOB-NO-BAR (b55) now seen for Deuteronomy; ours the same at the first run, the only bar
  the reading's end (the Maftir's Num 30:1). Where rows break is the layout's.
- High Holiday staffs (hh/*-staff.png), the first row of each read note for note at 2x: Jacobson HH (no accidentals but
  F♯), Chabad HH, Spiro HH, Binder HH (the flats of PITCHBEND 6/8/8, every one drawn): ours the same.
- T19 (tutor/8-t19-staff.png): the last phrase ("{ End of aliya:}" MERCHA TIPCHA MERCHA SOF_PASUK `]S`) note for note,
  its dotted quarter rest and the double bar. Ours the same.

**Status bar** (22 shots; `tests/unit/status-b57.test.ts`): Deu 33:27 w1 "PASHTA" in the 7 Ashkenazic styles, "KADMA" in
Halab; 34:12's last word (clicked on its last staff note) "SILLUQ"; the HH tabs' first words "TELISHA KETANA" (Num 29:7,
Jacobson HH), "KADMA" (Deu 29:9, Chabad HH), "MAPACH" (Lev 16:1, Spiro HH), "TEVIR" (Gen 21:1, Binder HH). Ours the same.
(tutor/8-t19-status.png is the tutor's Lesson Controls row.)

**Text pane** (item 3, Common Melody, all tabs ticked, pausal colours on; `tests/unit/text-b57.test.ts`, `pausal-b57`).
- After 34:12 "לְעֵינֵי כׇּל־יִשְׂרָאֵל׃": the blue "[Genesis ]" book heading (ours already), then **R-SECTION-LABEL-INLINE
  (new; `ui/doc.ts SECTION_LABEL`, ReadingView `.section-label`)**: "חתן בראשית ברא" dark red, inline, unboxed, before Gen
  1:1's verse label. Ours drew nothing there (ALIYAH_BOX has no Chatan keys); the aliyahs keep the vertical box. חתן התורה
  for 33:27 is by analogy (bead tt-y4kx).
- Known difference (bead tt-8vek): the original writes a chapter's first verse "(1) 1:" (the chapter blue) and other
  verses ":5" (number then colon); ours "1:1" and "5".
- Pausal mark colours, sampled as b56 with the text lines found by their ink bands (the seven shots overlap; each line
  whole once): 15 lines, 108 marks, from 34:4's אתננה to 34:12's sof pasuq, ours mark for mark.

Matrix: speech Deuteronomy × {Other, High Holiday}, Numbers × High Holiday, Tutor Torah × High Holiday → EX (4); staff
Deuteronomy × 8 + High Holiday, Numbers/Leviticus × High Holiday, Tutor Torah × High Holiday → EX (12); text Deuteronomy ×
{Trope colours, Status bar, Layout} → EX (3). Counts: EX 173 → 192 of 400 (speech 62 → 66, staff 54 → 66, text 40 → 43),
TD 134 → 119.

## 2026-12-08 reference batch 58: the megillot in their other styles, the blessings' pages (speech, staff, status, text pane, pausal colours; shots/b58, SHA256SUMS checked)

TT6 6.0.422, baseline profile, a fresh launch per capture, default accent. Readings > "Megillot only" (the "Megillot"
reading), each megillah opened, the melody set after opening (a style shot per capture), the chapter tab clicked (its
first word selected), Play to end of Aliyah. The blessings from the tutor: Esther Tutorial > "Blessing after Megillah
reading" (Es18B), the style set on the lesson page; Torah Tutorial T18A as it comes (the first-open notice sets Binder).
Goldens copied to `tests/fixtures/golden/b58-*.txt`.

**Speech** (`tests/corpus/speak-b58.test.ts`).

| capture | melody | bytes | marks | ours |
|---|---|---|---|---|
| Esther Ch. 4 (4:1–4:17) | Ashkenazic - Chabad | 42,824 | 4307–5373 | exact with R-TROPEGROUP-NONE + R-THEME-EOC-STYLE (was red at 4:1 "sak", the marks 4 early) |
| Ruth Ch. 1 (1:1–1:22) | Ashkenazic - Rosowsky/JTS | 52,298 | 0–1370 | exact at the first run |
| Eichah Ch. 5 (5:1–5:22, then 5:21 again) | Ashkenazic - Rosen/JTS | 23,371 | 5493–6082 | exact at the first run |
| Es18B, the exercise's Play | Ashkenazic - Spiro / Jacobson / Chabad | 4,226 each | 0–102 | exact at the first run (Spiro's = b13's) |

- **R-TROPEGROUP-NONE (new; `core/melody/context.ts attrHolds`).** The attribute spelled TROPEGROUP (no underscore; 16
  contexts in the data) is no condition: the context matches as if it were absent. Est 4:1 &A73Q "sak" (TIPCHA before the
  ETNACHTA, in Chabad's EICHAH passage) sings TIPCHA ATTRIB="EICHAH" TROPEGROUP="SILLUQ" `^a- a- g f`, golden marks
  4347–4349 `S 'AH<326,293>- | 'AH<326,277>- | 'AH<326,247>K` (D, D♭, B at +6). b58-est4-chabad-staff.png draws the same.
  Ours had read it as TROPE_GROUP (TIPCHA before ETNACHTA is not in the SILLUQ group) and sang the bare EICHAH context,
  one note. The other uses (Jacobson Esther MUNACH TROPEGROUP="TEVIR", the Binder family's SONG_OF_MOSES contexts) gate
  unchanged.
- **R-THEME-EOC-STYLE (new; `context.ts selectIn`/`hasEocContexts`).** R-THEME-EOC (b11/b12, Lam 3:66: a themed unit in
  its chapter's closing phrase takes only the bare ATTRIB context, else DEFAULT) holds only in a style that has
  END_OF_CHAPTER contexts. Chabad's EICHAH passage Est 3:15 w10–16 ends Ch. 3. Two shots read independently show the
  theme kept at the chapter end: b58-est4-chabad-staff.png (v'-ha-IR A4 A4 D♮5, shu-SHAN D5 D5–D♭5–B4) and
  staff/e58-est4-spiro-staff.png (Spiro's IR C5, R-THEME-EOC would give B4). SHAN's melisma is 2 of the 4 marks by which
  ours started early; R-TROPEGROUP-NONE gives the other 2 (2:6). The earlier note "Esther's EICHAH/INVITATIONAL passages
  end mid-chapter" was wrong for Chabad, Spiro and Jacobson. With the gate forced open, the rule moves nothing else in the
  megillot (every chapter of every style without such a context); the styles that have them (Spiro and Spiro: No detours
  Eichah, Rosen/JTS, Spiro and Rosowsky/JTS RKS, Esther Binder: No detours, Esther Binder - JTS) keep R-THEME-EOC.
  UNVERIFIED as the split (bead tt-tul9).
- Regression: every speak-* corpus gate, the tutor gates, repeat, rsyl-verified and syllables-golden pass with both rules.

**Staff** (`tests/corpus/staff-b58.test.ts`, read note for note at 2–3x).
- Esther 3:15's end run on into 4:1, two rows each: Chabad, Spiro, Jacobson (Jacobson's shot starts at 3:15 "na-"). No
  marker and no bar at the chapter start.
- Ruth 1:1's first row in Rosowsky/JTS and Spiro, "R1" over 1:1.
- **R-REPEAT-RUN-ON (new; `ui/docStaff.ts`, `core/staff/decor.ts`).** Eichah Ch. 5 in Rosen/JTS (staff/f58-lam5-rosenjts-
  staff30/35.png): 5:22 "ad m'-od" ends with a dotted quarter rest and no bar. On the SAME system follows the purple "R2"
  over 5:21, the repeat sung with its closing cadence (DEISH F4; the first 5:21 has A♭4), then a dotted quarter rest and
  the double bar. A repeat (shownAs or isRepeatAt) is now a marker like a tab start, with no forced system break; it
  supersedes the b4/3 "new system" note (that shot's row ended at the margin). UNVERIFIED for a tab repeat, the RC
  haftarah's Section 2 (bead tt-6h46). `scripts/continuous-e2e.ts`'s Eichah check now expects R2 after 5:22's label.
- Es18B's first row in Spiro, Jacobson, Chabad (tutor/b58-es18b-*-staff.png; PITCHBEND +4/+6), the double bar at the end;
  T18A's first row in Binder (tutor/b58-t18a-staff.png). The T18A notice (tutor/b58-t18a-notice.png) is `firstOpenDialog`
  word for word. Ours the same at the first run.

**Status bar** (13 shots; `tests/unit/status-b58.test.ts`). Est 4:1 w1 "(EST 4:1)  Trope: [Use EICHAH melody for this
word.]  REVIA" (Chabad, Jacobson), "… REVII" (Spiro); Ruth 1:1 w1 "REVIA" (Rosowsky/JTS), "REVII" (Spiro); Lam 5:1 w1
"MAPACH" (Rosen/JTS, 3 shots). The 1:1 w1 of each megillah in its default style (text/6-*-status.png): Esther TIPCHA, Ruth
REVII, Shir MERCHA, Kohelet PASHTA, Eichah "MUNACH LEGARMEH". Ours the same.

**Text pane** (item 6: the Ch. 1 tab of each megillah, default style, pausal colours on; `tests/unit/text-b58.test.ts`,
`pausal-b58`).
- Titles "Megillot: <option>", ours already.
- **R-BOOK-HEAD-MEGILLOT (new; `ui/books.ts bookHeading`).** The blue book heading names three books by their Hebrew
  names: "[Shir HaShirim]", "[Koheles/Ecclesiastes]", "[Eichah/Lamentations]"; "[Esther]" and "[Ruth]" as before. Ours
  drew "[Song of Songs]", "[Ecclesiastes]", "[Lamentations]".
- Layout: Esther and Kohelet (sedrot WRAPPED="TRUE") in the data's lines, fitted to the column (a large font); Ruth, Shir
  haShirim, Eichah (WRAPPED="FALSE") as running paragraphs in the small font, Shir haShirim running on into Ch. 2. Ours
  the same (`paragraphLayout`, `fit`).
- Pausal colours, sampled as b57 (the small red qere beside a ketiv masked by its x-span): 617 marks over 38 lines, ours
  mark for mark after **R-LEGARMEH-REVIA (new; `ui/layout.ts verseTropes`, `core/tropes/colors.ts`; pausal colours
  only).** In prose a munach with a paseq is a legarmeh (both orange) only when the next disjunctive is REVIA. Ruth 1:2
  שְׁנֵֽי־בָנָ֣יו ׀ (next PASHTA) draws its munach green and its paseq black; Lam 1:1 אֵיכָ֣ה ׀ (next REVIA) keeps both orange.
  Ours had drawn both orange. The status bar name is unchanged (bead tt-5y9h asks the reference).
- Known difference (bead tt-8vek): 1:1's label "(1) 1:" in the original, ours "1:1".

Matrix: speech Esther × Chabad, Ruth × Other, Eichah × Other, Blessings (Megillah) × {Spiro, Jacobson, Chabad} → EX;
staff Esther × {Chabad, Spiro, Jacobson}, Ruth × {Other, Spiro}, Eichah × Other, Blessings (Megillah) × 3, Blessings
(Torah) × Binder → EX; text Esther/Ruth/Shir/Kohelet/Eichah × {Render, Trope colours, Status bar, Layout} → EX. Counts:
EX 192 → 222 of 400 (speech 66 → 72, staff 66 → 76, text 43 → 57), IN 29 → 19, TD 119 → 99.

## 2026-12-08 reference batch 59: the Eichah, RKS and Esther tutors' End of Chapter phrases (M13B), and four tutor pages (speech, staff, text, pausal colours; shots/b59, SHA256SUMS checked)

TT6 6.0.422, baseline profile, a fresh launch per capture: Tutor > the tutorial > "The melody of End of Chapter phrases"
> Open, the melody set on the lesson page (What you hear), the page's Exercise Controls Play (all three phrases in one
string). Goldens copied to `tests/fixtures/golden/b59-*.txt` (checksums as SHA256SUMS). Each lesson is the M13B exercise
file (three `]B` phrases: MERCHA TIPCHA MERCHA X / MERCHA TIPCHA X / TIPCHA MERCHA X, X the silluq) with the page E13B.

**Speech** (`tests/corpus/speak-b59.test.ts`).

| capture | melody | bytes | marks | ours |
|---|---|---|---|---|
| Eichah Tutorial M13B | Ashkenazic - Spiro | 1,904 | 0–46 | exact at the first run |
| Eichah Tutorial M13B | Ashkenazic - Rosen/JTS | 1,898 | 0–46 | exact at the first run |
| RKS Tutorial M13B | Ashkenazic - Spiro | 2,285 | 0–58 | exact at the first run |
| RKS Tutorial M13B | Ashkenazic - Rosowsky/JTS | 1,805 | 0–43 | exact with R-GROUP-BOOK-EOC (was red at mark 2, ours 59 marks) |
| Esther Tutorial M13B | Ashkenazic - Spiro | 1,421 | 0–31 | exact at the first run |
| Esther Tutorial M13B | Ashkenazic - Jacobson | 1,517 | 0–34 | exact at the first run |
| Esther Tutorial M13B | Ashkenazic - Chabad | 1,565 | 0–34 | exact at the first run |

- **R-GROUP-BOOK-EOC (new; `core/melody/context.ts`, beside R-GROUP-BOOK).** An extent that ends its BOOK is not in the
  TROPE_GROUP="END_OF_CHAPTER" group, though END_OF_CHAPTER="TRUE" holds there (R-TUTOR-EOB-EOC: a `]B` phrase ends its
  chapter too). Rosowsky/JTS (the data's only TROPE_GROUP="END_OF_CHAPTER" context, its TIPCHA `^D D C#12 b12 a12 b12 C#8
  b4`): the golden sings MERCHA BEFORE="TIPCHA" END_OF_CHAPTER="TRUE" `^d f#8` (`CZ 'AH<326,185>`, mark 1: the eighth, not the
  DEFAULT's quarter) and then the TIPCHA's DEFAULT `^f# a f#` (`T IY<326,185> | CH 'AH<326,220> | 'AH<326,185>`, marks
  2–4). The staff shot shows it (b59-rks-m13b-rosowskyjts-staff.png: "tip- cha" F♯4 A4( F♯4). Reader evidence unchanged:
  b44-3 Song 1:17 (a chapter end, not a book end) keeps the melisma. UNVERIFIED at a reader's book end (Ruth 4:22, Song
  8:14, Qoh 12:14 in Rosowsky/JTS: never captured). Regression: every tests/corpus gate (2,505 tests) passes.

**Staff** (`tests/corpus/staff-b59.test.ts`; b59-*-staff.png read note for note, RKS Spiro zoomed 2x). All seven as ours
at the first run (Rosowsky/JTS with R-GROUP-BOOK-EOC): no bar between the phrases, the double bar after the last rest; the
lyrics the names in the style's ENCODING ("si- luk" in the Spiro, Rosen/JTS, Rosowsky/JTS and Jacobson styles; "sof- pa-
suk" in Chabad).

**Text** (item 4, `tests/unit/text-b59.test.ts`; text/4-{est,lam,rks}-m13b-*, 4-teh-atnach-*).
- As opened: the right pane's heading "<Tutorial>: <lesson>", the exercise lines right-aligned, the FIRST word boxed grey
  (every page; ours the same). The left pane fills E13B's %SOF_PASUK% in the melody's tradition: "SOF PASUK" (Esther as
  opened in item 4, Binder: No detours), "SILLUQ" (Eichah, RKS: Spiro); the exercise's silluq name the same (סוֹף־פָּסוּק /
  סִלּוּק). Ours the same.
- **R-TUTOR-NO-STATUS (new; `ui/StatusBar.tsx statusBarShown`, App).** Tutorial mode has no status bar: the bottom row is
  "Lesson Controls: Prev Next" / "Exercise Controls: Play Stop Next exercise", the window blank below. Ours drew the
  reader's status bar under the tutor; now none.
- **R-TUTOR-PAUSAL (new; `ui/tutor/marks.ts`, TutorView).** "Color tropes to show pausal power" colours the exercise
  lines' marks as the reader's (paint.ts markColors, ink layers): plain shots have no coloured mark, the colour shots do;
  the left pane and the staff are the same in both. Ours had never coloured the tutor's lines. Sampled as pausal-b57 (blobs
  >= 3 px at the panel's 30 px font, by line band, right to left): M13B in all three tutors GOGRR / GORR / OGRR (MERCHA
  green, TIPCHA orange, silluq and sof pasuq red); Tehillim Atnach, eleven lines GR GR GGR GGR GOR GOR GOGR GOR GGOGR GGOGR GR.
- **R-TEH-TZINNORIT-PLAIN (new; `core/tropes/colors.ts` PSALM_LEVEL).** The Tehillim tzinnorit (82) has no pausal colour:
  black in 4-teh-atnach-page-colours.png on צִנֹּרִית־מְהֻפָּךְ and on וַיָּשִׂימוּ (lines 9, 10), every other mark coloured.
  Ours had it green (unseen until now). The reader's Psalms use the same table (b60 will show Psalms text).
- Unmatched (bead tt-b8yz, reference ask): item 3's Esther pages opened in Spiro (b59-est-m13b-spiro-style.png, -page.png:
  סִלּוּק, "SILLUQ phrase"), item 4's and b43b's in Binder: No detours, all "baseline profile". Ours opens the type's chosen
  style or its first (Binder: No detours). The speech and staff gates set the style, so none depends on it.

Matrix: speech Tutor Eichah × {Spiro, Other}, RKS × {Spiro, Other}, Esther × {Spiro, Jacobson, Chabad} → EX (7); staff the
same 7 → EX; text Tutor Esther / Eichah / RKS / Tehillim × {render, colours, status, layout} → EX (16). Counts (on b58): EX 222 →
252 of 400 (speech 72 → 79, staff 76 → 83, text 57 → 73), TD 99 → 73; KD 1 unchanged.

## 2026-12-08 reference batch 60: Psalms staff and text; the picker in Israel (staff, text pane, status, pausal colours, picker; shots/b60, SHA256SUMS checked, 273 files)

A. Tehillim by Chapter 3, 44, 79, 90 and 131 (one per Book), Sephardic - Syrian, fresh launch per chapter, no speech.
- Staff (tests/corpus/staff-b60.test.ts): the first two systems of each chapter note for note, bars at the row ends, matched
  at the first run; the targets' grey boxes (3:3, 44:3, 44:4, 79:1, 79:2, 90:4, 131:1) cover the selected words' notes.
- Text (tests/unit/text-b60.test.ts): "Tehillim by Chapter: Tehillim Chapter N", "[Psalms]", every stichographic row with its
  indent and wide gaps. The verse label format stays the known difference tt-8vek.
- Status (tests/unit/status-b60.test.ts): 160 steps Left from w1 plus the 7 targets. Three differences became general rules:
  R-LEGARMEH-NAMED-ONLY (an accent with no legarmeh variant in its tradition keeps its plain name before a paseq: 44:1 w1
  "ILLUY", steps/ps44-step0; until b60 the generic "<X> LEGARMEH" was shown, UNVERIFIED; its prose effect, e.g. Gen 1:5 w2,
  is reference ask tt-kv7c); R-BOX-OLEH-ALONE with R-OLEH-YORED-NAME (an oleh and its yored make one box only when the oleh is
  alone on its word; 44:4 "GALGAL" then "OLEH-VEYORED" as two stops, steps 27-28; 21 boxes in Psalms, not 33);
  R-NAME-BEFORE-BEFORE-ALONE (a revia alone on its word, then a munach, then the silluq, is "REVIA": 44:4 w12, 90:1 w8;
  119:61's revia shares its word, so b53's "REVIA GADOL" stands).
- Pausal colours (tests/unit/pausal-b60.test.ts; sampled by pixel, 55 rows, 260 marks, plus the 5 plain shots):
  R-TEH-POSITIONAL-GREY (oleh 60 and tzinnorit 82 grey 133,133,133 in every mode, as the mugrash; this supersedes b59's
  R-TEH-TZINNORIT-PLAIN: the tutor shot's tzinnorit is the same grey, and b59's gate counts only red/orange/green);
  R-TEH-YORED-RED (the mercha after an oleh red); R-TEH-REVIA-RANK (revia gadol and the plain revia red, revia mugrash and
  katan orange); R-TEH-MAHPACH-LEGARMEH (70 + paseq orange, the paseq black). Tarcha and shalshelet ketanah green,
  shalshelet gedolah red; PAZER orange (44:3, 44:4, 79:1, 79:2, 90:4) as prose; galgal, tzinnor, illuy unchanged.

B. The picker In Israel (tests/corpus/picker-b60.test.ts).
- Item 4: Israel's one-day Shavuot lists only "Day 1" and "Haftarah Day 1" (R-DAY-N-SPAN: a "Day N" afternoon line or
  haftarah needs a row of N days; the Diaspora keeps Day 2, m7 pg04-r04). No holiday row lists Ruth/Kohelet/Shir HaShirim in
  either locale (R-RKS-NOT-LISTED; Purim keeps Esther, Tisha B'Av Eichah). Nasso 23-May-2026 matches with Details. Sh'mini
  Atzeret lists "Israel (Simchat Torah)" (DEU33:1-34:12 + GEN1:1-2:3), its B'reisheet afternoon and the two Joshua haftarot,
  but its Details carry no Maftir line where ours add NUM29:35-30:1 (tt-hq3y, it.fails). A Rosh Chodesh row lists only its
  first day's option: Tevet 2026 "Chanukah Day 6" alone, Adar II "Rosh Chodesh" (R-RC-FIRST-DAY-OPTION, both locales).
  tests/corpus/m7-picker.test.ts's UNREACHABLE list gains the options these rules now hide (Pesach #40, Rosh Chodesh #2,
  Shavuot #8, Sukkot #33), each with its shots.
- Item 5: Nasso triennial years 1-3 with "Use annual maftir" off/on match (years 1-2 Maftir NUM5:8-5:10 / NUM6:22-6:27 become
  NUM7:87-7:89; year 3 NUM7:87-7:89 both ways).
- Items 6-7: seven Israel months, every cell: "Shavuot Day 1" (R-CAL-ONE-DAY-NUMBER), black "Isru chag" on 22 Nisan, 7 Sivan,
  23 Tishrei in Israel only (R-CAL-ISRU-CHAG-ISRAEL), black Pesach Sheni / Lag B"Omer / Tu B'Av, Shabbat Chazon and Nachamu
  (R-CAL-CHAZON-NACHAMU), "Eve Omer 50" on 5 Sivan (R-CAL-OMER-50). B'har and B'chukotai 2029, Mattot and Masei 2022 apart.
- Item 8: Holidays only matches row for row and ends with Chanukah 25-Dec-2027 > 1-Jan-2028, past the 28-Dec-2027 range end
  (R-HOLIDAYS-ONLY-FIRST-DAY; reference ask tt-9ar1; replaced by R-RANGE-END-OVERHANG, reference QA16 2026-12-11).
- Item 9: the opening rows (3-Dec Vayeishev; 10-Dec Rosh Chodesh Tevet; 17-Jul-2027 Balak alone in Israel, Chukkat+Balak in
  the Diaspora; 18/19/21-Jul Fast of Tammuz; 25-Jul Mattot+Masei) and their ranges match; "In Israel" is kept on reopen (b and
  c differ only by the focus rectangle). The b22 ±year sequences in Israel match Diaspora's. Rosh Chodesh Adar II +year (no
  same-label row) goes to 1 Tishrei of the next year, Rosh Hashanah 2-Oct-2027 (R-YEAR-NO-MATCH-TISHREI). israel-opened.png
  (clock 8-Dec-2026) shows Rosh Chodesh Tevet selected where we open on Chanukah: reference ask tt-j1d0, no change.

Matrix (on main with b59): staff Psalms Books 1-4 IN → EX (4); text Psalms Books 1-5 render/layout/colours/status → EX where
not already (13); picker Israel triennial, annual maftir, calendar, schedule, holidays, reopen, range → EX (6 cells), Israel
options EX → PA (tt-hq3y). EX 252 → 275 of 400 (staff 83 → 87, text 73 → 86, picker 11 → 17), TD 73 → 62, IN 15 → 2.

## 2026-12-08 reference batch 54b: Machar Chodesh in Eliot Vogel, the style's MONOSYLLABIC and BEFORE_BEFORE contexts (speech, status; shots/b54b, SHA256SUMS checked)

TT6 6.0.422, baseline profile, Diaspora, fresh launch. B'reisheet 10-Oct-2026 (Rosh Chodesh Heshvan Sun-Mon 11/12-Oct) >
"Haftarah: Shabbat Erev Rosh Chodesh" (sedrot.xml R1="1SA20:18-20:42"), style "Ashkenazic - Eliot Vogel", 20:18 w1, Play to
end of Aliyah. SHA256SUMS: 30 entries, all OK (the request said 29; README.txt is the 30th). Golden copied to
`tests/fixtures/golden/b54b-machar-vogel.txt` (+ `.times`, one speak() call), sha-checked in the test.

**Speech: byte for byte at the first run, no engine change** (`tests/corpus/speak-b54b.test.ts`): 61,407 B, marks 0–1594,
25 verse ends. Positive controls: the option is one tab of 25 verses; the golden is the reference's file (sha, size, first and
last mark, `.times` = `1 0.000 61407`). Red: Weisberg and Common Melody on the same span are not byte-identical.

**Eliot Vogel's contexts, now verified by the byte gate** (the b54 reference ask; the trace's selections in "b54b 2"):

| word | selection | marks |
|---|---|---|
| 20:18 w4 חֹדֶשׁ | ETNACHTA MONOSYLLABIC=TRUE (stress on the first syllable: a two-syllable mileil word) | 12–16 |
| 20:21 w10 הִנֵּה | MERCHA BEFORE=MUNACH BEFORE_BEFORE=MUNACH TROPE_GROUP=REVIA | 170–171 |
| 20:41 w2 בָּא | SEGOL MONOSYLLABIC=TRUE (a true monosyllable) | 1389–1393 |

Still unexercised for this style: MUNACH BEFORE_BEFORE=TELISHA_KETANA and MUNACH TROPE_GROUP=ZAKEF_KATON BEFORE=MUNACH
BEFORE_BEFORE=ZAKEF_KATON (b54's survey).

**Status bar** (word selected): 20:18 w4 "(1SA 20:18)  Trope: ETNACHTA", 20:21 w9 "GERESH" (steps/s36), w10 "MERCHA", w11
"MUNACH LEGARMEH" (steps/s38), 20:41 w2 "SEGOL"; positive control steps/w1 "(1SA 20:18)  Trope: MERCHA". **One fix:**
20:21 w9 לַנַּ֜עַר (`LA/N.A61(AR`, the 61 on the second of three syllables) after the KADMA of אֹמַ֨ר was ours "AZLA" (the
old UNVERIFIED "AZLA after KADMA" guess). **R-STATUS-AZLA-MILRA** (core/tropes/dispatch.ts tropeFor, ui/layout.ts
verseTropes): a 61 after KADMA is AZLA only on its word's last syllable (by the engine's syllables); mileil it is GERESH,
as the melody names it (core/melody/tropeNames.ts, the style's AZLA_AND_GERESH note). Milra after KADMA stays AZLA (Est
8:11 w12, b12; Gen 43:23 "KADMA with AZLA", b18). UNVERIFIED: a milra 61 with no KADMA before it (kept GERESH; bead tt-g24p). Colours
are unaffected (AZLA and GERESH are one colour group).

Side observation (reference, not investigated): stepping with Left from w1 was exact to 250 presses, but after 300 the
selection was back at 20:19's last word; may be keys lost under Wine. Not a port behaviour.

Matrix (on main with b60): haftarot × Eliot Vogel was already EX (b54) in speech and status, so the counts are unchanged:
EX 275 of 400 (speech 79, staff 87, text 86, picker 17), TD 62, KD 1 before and after; entries 415 → 417.

## 2026-12-08 reference batch 61: the Hanukkah 5787 readings in Common Melody (speech, staff, status, text pane, tab rows, picker; shots/b61, SHA256SUMS checked, 35 files)
TT6 6.0.422, baseline profile, Diaspora, a fresh launch per capture, "Ashkenazic - Common Melody" in every capture, every tab
ticked. Each reading opened from the picker line the reference chose; ours finds the option the same way (row, then line).
- Speech (tests/corpus/speak-b61.test.ts, copies in tests/fixtures/golden/b61-*.txt). All five byte-identical at the first
  run, no engine change:
  1 Chanukah 5-Dec-2026 > 12-Dec-2026, "Haftarah: Shabbat Chanukah II" 1Ki 7:40-50, toolbar Play: 27,039 B, marks 0-697.
  2 "Day 2 Weekday - Ashkenazim" Num 7:18-29 (three tabs), toolbar Play: 22,090 B, marks 0-582.
  3 "Day 4 Weekday - Ashkenazim" Num 7:30-41: 22,342 B, marks 0-590.
  4 Mikeitz 12-Dec-2026 "Shabbat: Chanukah Day 8", the Maftir tab Num 7:54-8:4, Play to end of Aliyah: 85,771 B, marks
    8326-10520 (absolute from Rishon).
  5 "Day 7 Weekday - Rosh Chodesh" Num 28:1-15 + R'vi'i Num 7:48-53, toolbar Play: 42,211 B, marks 0-1115.
- Picker (tests/corpus/picker-b61.test.ts): the range 18-Nov.-2025 .. 28-Dec.-2027, the left column Tol'dot .. Bo (Chanukah,
  Rosh Chodesh Tevet 10/11-Dec, Fast of Tevet red); Chanukah's twelve Torah lines (Day 1 is Shabbat Vayeishev, no Day 1
  Weekday; Days 6-7 only "Weekday - Rosh Chodesh") and two haftarot; Details of the four lines opened; Mikeitz's
  "Shabbat: Chanukah Day 8" (Maftir NUM7:54-8:4), afternoon, Weekday, and only the plain "Haftarah". All as ours.
- Status (tests/unit/status-b61.test.ts): "(1KI 7:40)  Trope: MUNACH", "(NUM 7:18|7:30|7:54)  Trope: PASHTA",
  "(NUM 28:1)  Trope: MERCHA". As ours.
- Staff (tests/corpus/staff-b61.test.ts): the first two systems of each full shot (Mikeitz from 7:54) note for note at the
  first run. The Mikeitz shot's first system holds Gen 44:17's tail "el-a-vi-CHEM" then 7:54 under "Maftir", no bar.
- Text and tabs (tests/unit/text-b61.test.ts): titles "Haftarah: Shabbat Chanukah II" (the line names the reading) and
  "Chanukah: Day N Weekday - …"; "[Numbers]"; the Mikeitz Maftir under "[Numbers]" (another book: no "(Reading continues
  …)"), the boxed מפטיר before 7:54's בַּיּוֹם; the 7:45 ketiv האהל beside the qere הָאֵלֶּה. Two differences, two rules
  (src/ui/books.ts):
  - R-TAB-ABBREV-CODE: a tab's range names its book by the sedrot code, the first letter capital, the rest small, and a dot:
    "1Ki. 7:40-7:50", "Num. 7:54-8:4", "Gen. 41:1-41:14" (b61 *-tabs.png), and from older shots "Exo." (gv/1b-opened.png),
    "Deu." (b53 5a-deu1_12-top.png), "2Ki." (b53 5b-2ki4_15w2-top.png), "1Sa." (b54b 20_18w4-full.png), "Isa." (b5 yhk-2b).
    Ours wrote "I Kings", "I Sam.", "Ex.", "Deut." (guesses; the m11-custom test's "Ex."/"Deut." were never on c20, whose
    middle tabs OBSERVED elides; maftir-media-e2e's "MaftirEx." contradicted gv/1b). Jos./Jud./Jer./Eze. … UNVERIFIED, same rule.
  - R-BOOK-HEAD-NUMERAL: the heading of a numbered book is written with a digit, "[1 Kings]" (b61-1kgs7-chanukah2-full.png),
    "[1 Samuel]" (b54b 20_18w4-full.png); ours "[I Kings]". "[2 Samuel]", "[2 Kings]" UNVERIFIED, same rule.
  The verse label "(7) :40" stays the known difference tt-8vek.
- Matrix (on main 1bd0943): text Haftarot x render IN -> EX (b61 1's full shot); the speech/staff/status cells of Numbers
  and Haftarot in Common Melody were already EX. EX 275 -> 276, IN 2 -> 1.
- Validation badges (Common Melody): Verified now: Chanukah Day 2 / Day 4 Weekday - Ashkenazim (12/12, were none), Day 4
  Sephardim (6/6), Day 7 Weekday - Rosh Chodesh (21/21, was 15/21), "Haftarah: Shabbat Chanukah II" 1Ki 7:40-50 (11/11 on
  the Chanukah and Mikeitz rows, was none). Partly: Day 8 (Shabbat Mikeitz) 184/186 (was 145), "Shabbat: Chanukah Day 8"
  184/186; Days 3/5/7 Weekday lines gained the Num 7 verses the captures share. Readings verified in some melody 165 -> 175.

## 2026-12-08 reference batch 62: the Torah and Haftarah tutors' End of Aliyah / End of Reading phrases (13B, H13B) in fourteen melodies, and five tutor/blessing pages (speech, staff, text, pausal colours; shots/b62, SHA256SUMS checked, 187 files)

TT6 6.0.422, Diaspora, baseline prefs, a fresh launch per run: Tutor > Torah "End of Aliyah Phrases" / Haftarah "End of
Reading Phrases" > Open. The listed lesson is a prose intro page (TUTORIAL="LESSON", no exercise); Lesson Next shows the
hidden page after it ("The melody of End of Aliyah phrases" 13B / "The melody of End of Reading phrases" H13B, DISPLAY=
"FALSE"), whose right-pane heading stays the listed lesson's ("Torah Tutorial: End of Aliyah Phrases"). Ours the same
(training.ts: Next walks every OPTION; parentLesson). The exercise: four `]S` phrases, MERCHA TIPCHA MERCHA SOF PASUK /
MERCHA TIPCHA SOF PASUK / TIPCHA MERCHA SOF PASUK / SOF PASUK, the same lines in 13B.TXT and H13B.TXT. Goldens copied to
`tests/fixtures/golden/b62-*.txt` (checksums as SHA256SUMS).

**Speech** (`tests/corpus/speak-b62.test.ts`). Exercise Controls Play, all four phrases in one string, 4 phrase ends each.
All fourteen exact at the first run; no rule added.

| lesson | melody | bytes | marks | ours |
|---|---|---|---|---|
| Torah 13B | Ashkenazic - Avery/Binder | 1,760 | 0–39 | exact at the first run |
| Torah 13B | Ashkenazic - Chabad | 1,760 | 0–39 | exact at the first run (the very file of m591-torah-endofaliyah, Common Melody) |
| Torah 13B | Ashkenazic - Spiro | 1,952 | 0–47 | exact at the first run |
| Torah 13B | Ashkenazic - Weisberg | 2,084 | 0–49 | exact at the first run |
| Torah 13B | Ashkenazic - J.Jacobson | 1,700 | 0–39 | exact at the first run |
| Torah 13B | Ashkenazic - Rosowsky | 1,632 | 0–37 | exact at the first run |
| Torah 13B | Sephardic - Syrian - Halab (Aleppo) | 2,948 | 0–76 | exact at the first run |
| Haftarah H13B | Ashkenazic - Common Melody | 2,112 | 0–50 | exact at the first run |
| Haftarah H13B | Ashkenazic - Binder | 1,856 | 0–42 | exact at the first run |
| Haftarah H13B | Ashkenazic - Chabad | 1,824 | 0–41 | exact at the first run |
| Haftarah H13B | Ashkenazic - Spiro | 2,272 | 0–55 | exact at the first run |
| Haftarah H13B | Ashkenazic - Weisberg | 2,396 | 0–59 | exact at the first run |
| Haftarah H13B | Ashkenazic - Eliot Vogel | 2,272 | 0–55 | exact at the first run |
| Haftarah H13B | Sephardic - Syrian - Halab (Aleppo) | 1,924 | 0–44 | exact at the first run |

- The melody as opened (bead tt-b8yz): every run's -style-asopened.png, after Next and before any change, reads
  "Ashkenazic - Common Melody", for Torah and Haftarah alike: the TYPE's observed default (OBSERVED_DEFAULTS, also its first
  style in tropedef.xml), as ours with prefs.styles unset at a fresh launch. Esther's own case (b59 item 3 in Spiro) is not
  separated by b62: Es18B's staff opens alike in Binder: No detours and Spiro.

**Staff** (`tests/corpus/staff-b62.test.ts`; b62-*-staff.png, the rest of the exercise from -staff3.png / -staff6.png
where the pane cuts it). All fourteen as ours, the WHOLE exercise note for note, rest for rest and lyric for lyric: no bar
between the phrases, the double bar after the last rest; Halab's half sharps (‡G4) and the ♮D5 after a ♭D5 as drawn; the
lyrics the names in each style's ENCODING ("sof- pa- suk", "si- luk", Halab's "ma- a- rich tar- cha"). Method: our staff
printed as tokens, each token read against the shots (not transcribed blind).

**Text** (C, items 15–16, `tests/unit/text-b62.test.ts`; b62-c-{t13b,h13b,t18a,h18a,es18b}-*).
- Headings: "Torah Tutorial: End of Aliyah Phrases", "Haftarah Tutorial: End of Reading Phrases" (the listed lesson's,
  over the hidden pages), "Torah Tutorial: Blessing before Torah reading", "Haftarah Tutorial: Blessing before Haftarah
  reading", "Esther Tutorial: Blessing after Megillah reading". The first word boxed as opened; T18A's {captions} as their
  own right-aligned lines. Ours the same.
- R-TUTOR-NO-STATUS reconfirmed on all five pages (-bottom.png: Lesson Controls / Exercise Controls, no status bar).
- R-TUTOR-PAUSAL reconfirmed. Sampled (blobs within 45 of MARK_RGB, by line band, right to left): 13B and H13B GOGRR /
  GORR / OGRR / RR; T18A (TorahBlessing: no accents, only the sof pasuq) R / R / R / – / – / – / R over its seven visible
  lines (the eighth, ברוך … נותן התורה׃, is below the pane); H18A (TYPE="Haftarah", real accents) GGO / OGR / GOGR / GOGR /
  GOR / GOGR / GR / GORR; Es18B nine lines, red only on lines 6 and 9 (the sof pasuq). Plain shots: no coloured mark.
  Sampling note: H18A's mahpakh (a thin `<`) breaks into 1-px blobs, so its lines are sampled from 1 px; the orange-ish
  pixels hugging a red stroke (253,153,81 left of 238,11,22, pink 238,81,166 right) are the stroke's ClearType fringe, not
  a mark (pixel dump of lines 4, 5, 8). A first pass at >= 3 px without the red-fringe rule read GO / OGR / OGR / GOGR /
  OR / OGR / GR / GOROR; both corrections were checked by eye on a 3x zoom before they were adopted.
- The T18A first-open notice (b62-c-t18a-notice.png): "You have not yet set a melody style for TorahBlessing. The
  "Ashkenazic - Binder" style has been set for you. If this is not correct, change the "Melody" setting by moving your
  mouse cursor over the "What you hear" button." with OK. Ours word for word (styles.ts firstOpenDialog).
  H18A (TYPE Haftarah) and Es18B (TYPE Esther) opened with no notice on a fresh launch, as the tutor 13B/H13B pages
  (Torah, Haftarah): the box is the blessing TYPEs' only (FIRST_OPEN_DIALOG_TYPES), now seen for Torah, Haftarah and Esther.

Matrix: speech Tutor Torah × {Binder, Weisberg, Spiro, Jacobson, Chabad, Other}, Tutor Haftarah × {Binder, Weisberg,
Spiro, Chabad, Other, Sephardic} → EX (12); staff the same 12 + Tutor Torah × Sephardic → EX (13); text Tutor Torah ×
{status, layout}, Tutor Haftarah × {colours, status, layout}, Blessings Torah / Haftarah × {colours, status, layout},
Blessings Megillah × {render, colours, status, layout} → EX (15). Counts (on b61): EX 276 → 316 of 400 (speech 79 → 91,
staff 87 → 100, text 87 → 102), TD 62 → 22.

## 2026-12-08 reference batch 64: custom verse ranges (speech, status, text pane, the Custom readings form; shots/b64, SHA256SUMS checked, 53 files)
TT6 6.0.422, Diaspora, baseline prefs, a fresh launch per range, "Ashkenazic - Common Melody" (default, *-style.png).
Readings > Custom readings > type Torah > Rishon Edit > book, Starting chapter : verse, To chapter : verse > Set > Open,
only the Rishon slot set, the name left at its placeholder, nothing saved (Open works on an unsaved entry); toolbar Play.
- Speech (tests/corpus/speak-b64.test.ts, copies in tests/fixtures/golden/b64-*.txt). All five byte-identical at the first
  run, no engine change, through the classic form's path (core/custom openedName → customCatalog → readerChant) AND the
  mobile range address (/read/genesis/1:1 …: mobile/reading.ts openRef, the same customCatalog and readerChant):
  1 GEN1:1-1:1 1,051 B, marks 0-22; 2 GEN1:5-1:5 1,699 B, 0-39; 3 GEN1:1-1:5 7,106 B, 0-180; 4 GEN1:29-2:3 (across the
  chapter end) 13,528 B, 0-351; 5 DEU34:10-34:12 (to the end of the Torah) 6,234 B, 0-162. Marks from 0 at the range's
  first word.
- **How a one-verse range closes (row 1), settled**: the range's last verse closes with END_OF_ALIYAH even when it is its
  first and only verse. Gen 1:1 alone agrees with Gen 1:1 opening a range (row 3, = B'reisheet's 207 capture marks 0-23)
  on marks 0-10 and parts at mark 11 (אֵת הַשָּׁמַיִם, the closing phrase after the etnachta): 23 marks, not 24, its sof
  pasuq on 155 Hz (185 Hz inside a range). Rows 2-4 close their last verse the same way (155 Hz); row 5, the end of
  Deuteronomy, closes at 207 Hz (END_OF_BOOK as well). This is what our engine already did (core/speak/sections.ts
  readingFlags: END_OF_ALIYAH on every Torah part, END_OF_BOOK at a book's end; units.ts endOfAliyahVerse: the part's last
  verse, here its only one), and what the verse-credit study assumed (position 'o', scripts/validation-index.ts step 5).
- Status (tests/unit/text-b64.test.ts): first and last word of each range: "(GEN 1:1)  Trope: TIPCHA" … "(GEN 1:1)  Trope:
  SILLUQ"; "(GEN 1:5)  Trope: KADMA" … "(GEN 1:5)  Trope: [On Simchat Torah: Chanted with 'Festive' melody.]  SILLUQ" (also
  row 3's last word); "(GEN 1:29)  Trope: MUNACH" … "(GEN 2:3)  Trope: SILLUQ"; "(DEU 34:10)  Trope: KADMA" … "(DEU 34:12)
  Trope: SILLUQ". As ours. The Simchat Torah note's words in 1:5 are underlined from וַיְהִי־עֶרֶב (b64-2-gen1_5-opened.png),
  as ours (words 8-11).
- Text pane (text-b64): one tab "Rishon" over the range "Gen. 1:1-1:1", "Gen. 1:5-1:5" (a one-verse range is written out,
  not shortened), "Gen. 1:1-1:5", "Gen. 1:29-2:3", "Deu. 34:10-34:12", ticked; the heading "[Genesis ]" / "[Deuteronomy]".
  As ours. One difference, one rule:
  - R-CUSTOM-UNSAVED-TITLE: a custom reading opened with no name typed is titled "Customized reading" (all five
    *-opened.png). Ours said "Custom reading" (core/custom/custom.ts openedName, UNSAVED_TITLE; useCustom uses it).
  The range-start verse labels "(1) 1:", "(1) 5:", "(1) 29:", "(34) 10:" (the chapter blue) stay the known difference
  tt-8vek (now with the range-start form observed; ours "1:1", "1:5" …).
- The Haftarah type (item 6, b64-6-haftarah-booklist*.png; the reference ran no capture, reference #51971): its book list is the 19
  prophets 1 Kings, 1 Samuel, 2 Kings, 2 Samuel, Amos, Ezekiel, Habakkuk, Hosea, Isaiah, Jeremiah, Joel, Jonah, Joshua,
  Judges, Malachi, Micah, Nechemiah, Obadiah, Zechariah: the same list and order as ours (CUSTOM_TYPES haftarah, from c22).
  The reference read the edit panel as "Starting chapter / To chapter only"; in the shot the open book list covers where the
  chapter and ":verse" boxes stand, so it does not show their absence, and m553c c26-isa1-verses.png shows a Haftarah
  panel (Isaiah) with ":verse" boxes on both rows. Ours keeps the verse boxes.
- Validation index (scripts/validation-index.ts step 3b, manifest `range`): a capture of a custom range is laid over that
  range itself, from mark 0 with the same header (MIN_RUN does not apply: the position is declared); its verses feed the
  per-verse records, and a range matched mark for mark whole is listed in `ranges` and badged Verified BY CAPTURE
  (mobile/validation.ts rangeBadge). The five ranges: GEN.1.1-1.1 Not verified (0/1) -> Verified by capture (1/1);
  GEN.1.5-1.5, GEN.1.1-1.5, GEN.1.29-2.3, DEU.34.10-34.12 Verified verse by verse -> Verified by capture. Gen 1:1 gains the
  position 'o' (alone). The catalogue badges are unchanged: 175 of 1,075 readings verified in some melody, 69 by capture.
- Matrix: no cell moves (Genesis and Deuteronomy speech, status and render in Common Melody were already EX): EX 316 of 400.

## 2026-12-09 reference batch 63: the instrument note stream on the remaining rows, and the Tefillah 2.1 Demo text (instrument, speech, text; shots/b63, SHA256SUMS checked, 216 files)
TT6 6.0.422 under Wine, Diaspora, baseline prefs; the b41B/b47 method (one aseqdump logger started before each launch,
markers on its clock, "Play instrument accompaniment" ticked once per session, a speak string per Play). Gate
`tests/corpus/instr-b63.test.ts` (logs, markers and the reference's summaries copied to `tests/fixtures/midi/b63-*`; the 12 new
speak strings to `tests/fixtures/golden/b63-*`; the 9 others are byte for byte earlier goldens, by SHA-256).
- Speech: all 21 strings byte for byte ours. 12 new: Exo 14:31, Num 28:11 (Rosh Chodesh, R'vi'i), Deu 5:1 (Common
  Melody); Ruth 1:1, Song 1:4, Qoh 1:7, Lam 1:2 (Spiro); Ps 42:3, 73:28, 90:2, 148:14 (Syrian); the Tehillim tutor's Th04
  "Melody of Atnach" (8,318 B, marks 0-207, never captured before). Th04 needed one rule:
  - **R-DECHI-METEG-OWN** (core/syllables/stress.ts metegOwn): a dechi (13) with no companion and no 75 takes its own
    sub-word's last meteg (35/95) as the stress. The tutor's name of DECHI, `13D.EXI35Y` (tropenames3.xml), sings
    `DD EH<326> | CH 'IY<652>` (golden marks 39-40, 62-63, 91-92, 178-179); ours stressed DE. In readings.jsonl, the
    prayers and the tutorials, the name is the only 13 + 35/95 sub-word without a companion: nothing else moves.
- Readers (12 Plays): as b41B/b47, the head of each Play is lost (our first 12-18 note-ons) and a few single events
  mid-stream; every logged event is in our stream, in order, ending on our last note. Not copied (b47 ruling).
- Tutor pages (9 Plays, Exercise Controls Play; the session's Play 8, H18P, missed the button and was redone alone):
  the logs are COMPLETE, no head lost: from each Play's first note-on the log is our stream event for event (H18P: all
  426 note-ons), after one rule:
  - **R-INSTR-END-REST** (ui/midi.ts noteEvents): TT6's closing offs are those of the last two ITEMS played, a rest an
    item with no note. A Play ending on a rest (every tutor exercise closes with one) sends the last note's off at the
    rest, then that one off again: `on 63, off 63, off 63`; ours sent off(the note before), off(last). Reader Plays end
    on a note and are unchanged (s1.log, b41B, b47 gates green).
- Before a tutor Play's first note-on the log has 0-2 offs (silent). Plays 2 and 7 begin with the previous Play's closing
  off, as MidiSession repeats it; Plays 3, 4, 5, 6, 9 do not (Es2B none, Eichah `off 64 off 69`, RKS `off 73 off 75`,
  Th04 none, Es18B `off 71`). Pinned (LEAD), bead tt-muha. Our app sends no MIDI (the model is test-only).
- Tefillah Trainer 2.1 Demo (item 19, no activation; `tests/unit/text-b63.test.ts`): 2.1 has no status bar; the Source box
  shows the selected word's verse: PSA84:5 as opened, PSA145:1 for Ps 145:1 w1 and the mid-line אֱלוֹהַי, PSA115:18 for
  the last word הַלְלוּיָהּ. A click selects the clicked syllable's note (staff "lah", "hai", "lu"), and lights its
  English line. The first five lines as opened (letters, punctuation, English lines, the motif symbols ◀ ● ← || ∪ ■) are
  ours. Not gated: the extent of 2.1's grey text box (as opened it covers the aleph of אַשְׁרֵי; our syllable is אַשְׁ).
- Matrix: instrument Note stream x 21 rows TD -> EX, text Prayers render IN -> EX and status TD -> EX, speech Tutor
  Tehillim x Psalms KD -> PA (Th04 exact beside Th03's pin). EX 316 -> 339, PA 9 -> 10, IN 1 -> 0, KD 1 -> 0, TD 22 -> 0
  of 400. Validation index: inputs hash only (175 of 1,075 verified, 69 by capture).

## 2026-12-09 reference batch 65: the matrix's partial speech cells, and the holiday Maftir (speech, picker; shots/b65, SHA256SUMS checked, 120 files)
TT6 6.0.422 under Wine, Diaspora (6a Israel), a fresh launch per capture, the reading's default style unless named.
Gate: tests/corpus/speak-b65.test.ts (copies in tests/fixtures/golden/b65-*.txt) and tests/corpus/picker-b65.test.ts.
Every rule below went red with its code switched off (the gate's byte gates at the named rows) and green with it on, and
was run against the speak gates its code reaches (speak-* corpus, at most two at once).
- **1 Ki Tissa, the whole "Shabbat Parah" call** (372,583 B, marks 0-9565): byte for byte after two rules. tt-2vf2 (one
  mark short before b53 5b's Exo 34:27) was Exo 32:17.
  - R-SILLUQ-METEG-AFTER (stress.ts silluqIndex, units.ts silluqAt): a 35 after the last 75 is the silluq, as a 95 is.
    Exo 32:17 B.A75/M.AX:ANE35H00 `B AH | MM AH | CH A1 | N 'EH<489>- 'EH<652>.]` (marks 3471-3475). The data's only other
    such word: Deu 23:12 HA75/M.A35X:ANE35H00.
  - R-MUNACH-SECONDARY (stress.ts S4q): a munach before any later stress-bearing accent of its word is secondary; S4's
    80/74/92/70/25 generalised. Exo 32:31 )F74N.F81) (marks 4303-4306: the munach's notes carry no `'`). Also reaches Gen
    45:5, Qoh 4:10 (81), Gen 50:17 (83), cls (85), uncaptured.
  b53 5b's Exo 34:27 is now a byte gate.
- **2 TELISHA_KETANA before a paseq, R-PASEQ-TK** (allocate.ts paseqTk): the upbeats are compressed as k - 1, and a
  falling last note with no post-tonic syllable is not sung. Eze 39:11 L:/GOWG04=05 (marks 580-688), 1Sa 12:3
  )ET-$OWR04=05 (`EH<489>`: k 0; marks 267-374), Est 9:27 Chabad HA/Y.:HW.DIYM04=05 (11239-11323) all byte for byte. The
  data has these three words only. Eze 39:11 sings the same with or without the rule (a rising last note; kc 1 or 2 both
  give t.), so 1Sa 12:3 and Est 9:27 carry it. Item 4 (below) and m5-2 Binder's Est 9:27 agree: the Esther ratchet
  (m5-2-esther-known-diffs.json) is empty, the Binder whole book and m524 Bass/Child byte for byte.
- **3 Est ch. 10 in Spiro and Jacobson** (7,323 / 7,359 B, from 12249 / 11714): byte for byte after R-MELODY-KIND-DP
  (allocate.ts dpMain): a 33 + 03 word of a special-melody passage whose upbeats reach the 33's syllable (u = k) sings the
  main note there too, compressed, after its upbeat: Est 10:2 (AL-S"33PER03 `S 'EY<326>- | 'EY<652> | F EH R`. Es18A
  (b19-1b, the two words QID.:$F33NW.03, $EHEX:EYF33NW.03) is now a byte gate (speak-tutor); ):ELOH"YNW. (u < k) has none.
- **4 Esther whole in "Ashkenazic - Esther Binder - JTS with Jacobson extras"** (486,573 B, marks 0-12258, every tab):
  byte for byte (R-PASEQ-TK at 9:27). 4b Es18A in that melody (6,525 B, 0-170): byte for byte.
- **5 Oleh v'Yored and two data probes, R-NAME-MAQAF-H** (generate.ts): the base equals b40-4c; PROBE A (the OLEH name's
  W: → Y:) and PROBE B (its EH → AH), tropenames3.xml edited in the reference's data and restored (TN3-ORIG-OK), both lose the
  H at marks 7, 45, 80 (A also sings `Y` for `V` at 8, 46, 81). Rule: a he after a segol closing a sub-word whose maqaf
  joins a W: is spoken. Ours runs the same edits (speak-b65 BYTE GATEs on all three). b40-4c is a byte gate.
- **6 Which holiday options take the CYCLE 0 Maftir, R-MAFTIR-CYCLE4** (sedrot.ts attachMaftirs; tt-hq3y): a CYCLE 5
  option takes the last CYCLE 0 Maftir before it; with none before, the first after it, unless the option right after it
  is CYCLE 4 (its own Shabbat-afternoon reading): then none. Shots: Sh'mini Atzeret "Israel (Simchat Torah)" (6a) and
  "Shabbat - Diaspora" (6b): no Maftir line, no Maftir tab; "Weekday … (RA opt 2)" / "(RA opt 1)" 12-Oct-2028 (6c):
  Maftir NUM29:35-30:1; Shavuot "Day 2 (Shabbat)" (6d, followed by CYCLE 4 but after "Both Days"): Maftir
  NUM28:26-28:31; Rosh Hashanah Day 2 Holiday / Standard / Sephardim (6e): NUM29:1-29:6. Each half seen red alone (without
  "before", 6d loses its Maftir; without the CYCLE 4 clause, 6a/6b gain one). Over the data it changes three options:
  6a, 6b and Rosh Hashanah "Standard Melody (Reform Svc 2-B'reisheet)" (UNVERIFIED; reference b152 1 showed it wrong there:
  that line has its Maftir, R-MAFTIR-SPECIAL-DAY). Torah options with a Maftir tab 311 -> 308 (309 after b152). The reference's
  note: after +year, -year gave 3-Oct-2026..11-Nov-2028, not the original range (b65-6-after-minusyear.png).
- **7 Psalm openings, R-PSALM-EMPTY-SYL** (units.ts joinEmptyStich, events.ts leadEmpty, playFrom.ts): 98:1, 103:1, 144:1,
  28:1, 34:1 as their call's first verse each sing the empty stressed note after the first stich's rest. Ours: in the
  call's first verse, a bare `=` after a one-word first stich becomes the next word's stressed empty first syllable (a
  lent note, so Play from the next word does not sing it but it is numbered; Play from the `=` unit sings it). 98, 103, 34
  byte for byte; b53 5c 146:1 and 72:1 (both from the `=` unit and from w2) byte gates; m506-ps72, m461-psalm146 and the
  Psalm 119/146 entries leave the ratchet. Pinned tt-wseg: 144:1 and 28:1, the note before a TZINNORIT is e. 489 in the
  golden, ours e 326 (98:1 before a MAPACH 326, ours). Exact since reference b65b (R-LENT-UNIT, below).
- **8 Eze 36:4 (custom chapter)**: pinned tt-58ly (fixed: R-NAME-PREPOS-FIRST, "Divine name with a telisha gedola" below). w9 14Y:HWIH (telisha gedola, read Elohim): the golden sings the whole
  TELISHA_GEDOLA on `E1` (six notes) and nothing of LO-HIM; ours sings E1, the melisma on `L 'O`, then `H IY M`. Ours
  starts 36:4 at 211, the original at 212 (one mark of 36:1-3, uncaptured). Reference ask: Eze 36:1-3. (b65b: the mark was
  36:2's HF71Y:TFH, R-QAMATS-SHEWA-CONJ; 36:4 now numbers from 212; w9 stays pinned.)
- **9 Jon 1:14, R-QAMATS-ANA every book** (syllabify.ts Q3a): the word ana ()FN.F / )FN./F + a final ) or H) is gadol:
  `JH<10,>AH<326,220>` (mark 858). Byte for byte; ps-book5 116:4, 116:16, 118:25 leave the ratchet.
- Reference note: the Custom readings Haftarah panel HAS ":verse" boxes on both rows (a correction to b64's reading of its
  shot; ours keeps them), its chapter list holds only chapters with haftarah text, and its verse lists run over the whole
  chapter. scripts/verify-plan.ts still plans Haftarah custom ranges as whole chapters: tt-8xo3.
- Matrix: EX 339 -> 343, PA 10 -> 6 of 400 (speech EX 91 -> 94, PA 9 -> 6; picker EX 17 -> 18, PA 1 -> 0).

## 2026-12-09 reference batch 65b: b65's two known diffs, Eze 36:1-3 and Syrian Psalm openings (speech; shots/b65b, SHA256SUMS checked, 45 files)

Source: `tt-handoff/shots/b65b` (README; reference msg 52041). Speech strings copied to `tests/fixtures/golden/b65b-*`, gated in
`tests/corpus/speak-b65b.test.ts`. TT6 6.0.422, Diaspora, a fresh launch per capture, Play to end of Verse from w1.

- **1 Eze 36:1-3 (custom chapter, Common Melody), R-QAMATS-SHEWA-CONJ** (syllabify.ts W6q, qamatsShewaNext): 36:1 marks
  0-45, 36:2 47-104, 36:3 106-210 (and b65's 36:4 from 212). The one mark was 36:2 w13 HF71Y:TFH (before L./F75NW.00):
  golden `H 'AH<326> | Y AX<61> | T AH | L 'AH` (marks 100-103), ours `H 'AH Y | T AH` (W6: silent after the stressed
  vowel). Rule: outside Psalms, a qamats stressed by a conjunctive (munach 74, mercha 71, galgal 93: Psalms' W6d set) is
  gadol and the bare shewa after it is vocal before a plain letter with a full vowel (R-QAMATS-SHEWA's next-letter
  conditions: no dagesh, not the same letter, the shewa not under a guttural). Reaches 11 words of the data, none other
  captured: 1Ki 2:15, Isa 29:2, Jer 33:9 HF7xY:TFH, Isa 41:20, Jer 31:23/25/28, 33:8, Eze 22:29, and Lam 4:3 (vocal
  already by W6f). UNVERIFIED there. A disjunctive's stressed qamats stays W6 (silent): 45 atnach and 17 silluq words of
  the shape (LF92Y:LFH, )F75R:C/FH, pausal); the mehuppakh (Jer 32:31 HF70Y:TFH) is left out as in W6d. Red: the shewa
  hinted silent (`HF71Y:]-TFH`) is one mark short from 100. All three verses byte for byte; b65 8's 36:4 now numbers from
  212 as the original. The divine name there (w9 14Y:HWIH, telisha gedola, R-DIVINE-DECHI) stays pinned (tt-58ly; since
  fixed, R-NAME-PREPOS-FIRST): 36:1-3 have no prepositive on the name, so these strings do not inform it.
- **2 Syrian Psalm openings, R-LENT-UNIT** (allocate.ts K2, events.ts): Ps 26 (w2 M'HUPACH, 0-38) and Ps 35 (w2 MUNACH,
  0-26) hold the empty note `'<326>` at mark 5, as ours (their next unit has syllables of its own: k = 2). Ps 14:1
  (a two-word first stich, then `=` and TZINNORIT with M'HUPACH) has no empty note (mark 12 is amar's `JH<10,>AH`),
  as ours. Ps 35 and 14 byte for byte; Ps 26 is ours but for W./BA/YHWF71H (`U B A1<0>` in one mark), the pinned
  R-DIVINE-PREFIX-DOUBLE of ps-book1 26:1 (byte for byte since R-NAME-SHUREQ-PREFIX). The rule for b65's 144:1 and 28:1 (`'<489>`, tt-wseg): the empty syllable is a
  one-syllable lent prefix (K2), and K2's k = 0 holds only on a unit that is NOT its word's last. 144:1 B.F82R70W.K: and
  28:1 )"82LE70Y/KF: the TZINNORIT unit, before its word's M'HUPACH, owns only the empty syllable before its own: k = 0,
  e. 489. 98:1 $I70YRW. (one unit, the word's last): k = 1, e 326. K2's own k = 0 case, 1Sa 20:38 HA74/XIC.I80YM (m663-2),
  is a MUNACH before its word's 80, so it holds; and the narrowing fixes K2's one counter-case, ps-book1 21:2 MAH-
  **Y.F71GEL (one unit: golden `M AH<326>`, ours was 489; R-KETIV-UPBEAT leaves the m5 ratchet). The data's other K2 words
  that change (Deu 32:13 and Isa 58:14 (AL-*B.FMOWT"Y **B.F74M:FT"Y) are not captured. Red/green: 98:1 edited to
  $I82YR70W. sings 489; allocate's unit test gives d8 -> 6 (k 0) on a non-last unit and 8 (k 1) on a last one.
- Matrix: EX 343, PA 6 of 400 (unchanged: Ps 144 and 28 move from known-diff to exact items in cells already exact).

## 2026-12-09 reference batch 66: the first verify-plan batch, six whole readings in one melody each (speech; shots/b66, SHA256SUMS checked, 54 files)
TT6 6.0.422 under Wine, a fresh launch per capture, defaults, every tab ticked, toolbar Play from the first tab's w1, the
melody set in What you hear. Gate: tests/corpus/speak-b66.test.ts (copies in tests/fixtures/golden/b66-*.txt). Each
reading is opened in the gate from the picker line the reference's picker shot shows (highlighted line and Details pane).
- **1 Vayakhel+P'kudei "Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim"** (Moses Gaster, 79,871 B, 0-2082),
  **2 Mishpatim "Shabbat Shekalim+Rosh Chodesh: Sephardim and Chabad"** (Gaster, 64,749 B, 0-1675), **3 Va'eira
  9-Jan-2027 "Haftarah: Shabbat Rosh Chodesh"** (Common Melody, 62,670 B, 0-1617), **5 Sukkot Israel "Intermed. Day 1 -
  weekday - (Chabad)"** (Moroccan (Idelsohn), 20,073 B, 0-518): byte for byte at the first run, no engine change.
- **3, the row**: the request's "Noach 21-Oct-2028" (range +1 year) was not in the reference's list: after +year the range was
  12-Sept-2026..21-Oct-2028 and All Readings ended B'reisheet 14-Oct-2028, Rosh Chodesh Heshvan 20/21-Oct-2028 (Torah
  "Rosh Chodesh" only). Ours listed Noach 21-Oct-2028 for that range (a Shabbat on the range's last day): **fixed**,
  R-RANGE-END-FIRST-DAY (tt-well, 2026-12-11, below). Our Noach option's call is the same string as Va'eira's (gated).
- **4 Sukkot Israel "Intermed. Day 4"** (Moroccan (Idelsohn) 19,158 B, 0-495; 4x the same in Gaster 21,782 B, 0-575):
  NOT a finding. The README names "(some Chabad)", but both picker shots (4 and x-4gaster) highlight "Israel - Intermed.
  Day 4 - weekday - (standard)" and the Details pane names it, Kohen..Revii NUM29:26-29:28, as the four tabs show: the
  sedrot data's (standard) option. Both captures are our "(standard)" call byte for byte. Laid over "(some Chabad)" (26-28 /
  29-31 / 32-34 / 26-28) they part at mark 129 (29:29 HA/$.I$.IY for the golden's 29:26 HA/X:AMIY$IY) with the same mark
  count; the +13 characters are "chamishi" against "shishi" and the like. "(some Chabad)" itself stays uncaptured.
- **6 T'tzaveh "Shabbat Zachor: Sephardim"** (Common Melody, 1Sa 15:1-34, 76,132 B, 0-1942): one mark more than ours,
  from 811: 1Sa 15:14 w6 B.:/)FZ:NF92Y, golden `B AX<82> | JH O | ZZ AX<82> | N 'AH Y` (b'-o-z'-nai), ours `B AX<122> |
  JH O ZZ | N 'AH Y`. Byte for byte after **R-QAMATS-SHEWA** (syllabify.ts qamatsShewa, shewa W7q, qamats Q1q): a bare
  shewa right after an unhinted, unstressed qamats with no meteg is vocal when the next letter has no dagesh and a full
  vowel (or is a shureq's onset), the shewa letter is no guttural and not doubled (W8's); the qamats still reads qatan `O`.
  Evidence for the limits, each a capture we match: Exo 30:18 L:/RFX:CF92H (b65-1, a guttural shewa) `R O CH`; Deu 1:12
  +FR:X/:AKE71M (b53-5a, a chatef next) `T O R | CH A1` (the first version of the rule, without this limit, went red
  there); Gen 13:17 L:/)FR:K./F73H. (m524c) and MFR:D.:FKAY (m5-2, a dagesh next); )FZ:N/:KF (W4). The data's hints point
  the same way: 593 words write a silent hint `]-` on the shewa after a qamats (XFK:]-MFH), which the app needs only if
  it reads that shewa vocal unhinted. Also reaches Ps 141:6 W:/$FM:(71W. (ps-book5, the m5-gates ratchet): its shewa is
  vocal in the golden too, so 14 differing marks -> 1; the one left is the qamats, `AH` in the golden (tt-wj2j: `O` in
  1Sa 15:14, `AH` here; one case each). Over the readings the rule changes 182 words (Eze 51, Jer 30, Isa 29, Amos 12,
  1Sa 12, ...), none else captured. Red with the rule off (6 one mark short from 810/811, 141:6 back to 14), green on;
  the gate's red test hints the 1Sa shewa silent in the text (B.:/)FZ:]-NF92Y) and gets the old call. Run against every
  speak gate (speak-*, prayers-speak, rsyl-verified, instr-b63, syllabify, translit).

## 2026-12-09 reference batch 67: this week's reading, Shabbat Mikeitz / Chanukah Day 8, 12-Dec-2026 (speech, picker; shots/b67, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults, every tab ticked, "Ashkenazic - Common Melody" set
in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Gate: tests/corpus/speak-b67.test.ts
(copies in tests/fixtures/golden/b67-*.txt). All six byte for byte at the first run, no engine change:
- **1 Custom Torah GEN43:29-43:29** (Reading 1 / Rishon, 3,505 B, 0-91), **2 Custom Torah NUM8:4-8:4** (2,834 B, 0-71),
  **3 Custom Haftarah ZEC4:7-4:7** (book Zechariah, chapter 4 verse 7 to chapter 4 verse 7: b65's verse fields; 2,363 B,
  0-59). One-verse ranges close with END_OF_ALIYAH as b64 row 1. The mobile range address (openRef) gives the same calls.
- **4 Mikeitz 12-Dec-2026 "Haftarah"** (one tab Section 1, 1Ki 3:15-4:1; 34,062 B, 0-879, 15 verse ends).
- **5 Mikeitz "Shabbat afternoon (Vayigash)"** (Rishon 44:18-20, Sheini 44:21-24, Shlishi 44:25-30; 24,189 B, 0-635, 13).
- **7 Mikeitz "Weekday"** (optional; Rishon 41:1-4, Sheini 41:5-7, Shlishi 41:8-14; 29,805 B, 0-780, 14).
- **6 (picker, no speech)**: with the clock at 9-Dec-2026, the original's Select reading preselects the row "Rosh Chodesh
  Tevet 10-Dec-2026/11-Dec-2026" on its only option "Chanukah Day 6" (Torah readings (Rosh Chodesh); Details "Rosh
  Chodesh: Chanukah Day 6 ... Kohen NUM28:1-28:5 ... Revii NUM7:42-7:47"), NOT the Chanukah row (5-Dec..12-Dec) on Day 1
  as our classic picker does (b67-6-picker-as-opened.png). Open: tt-vvwf. The mobile "this week's reading" button is
  separate (R-WEEK-COMING-SHABBAT).
- Item 8 (the triennial cycles' twelve one-verse aliyah ends) was not run.
- Validation index regenerated: 272 -> 287 of 1075 verified (by capture 121 -> 126). Common Melody, this Shabbat: Mikeitz
  "Shabbat: Chanukah Day 8" and Chanukah "Day 8 (Shabbat Mikeitz)" 184/186 -> Verified 186/186 (verse by verse);
  "Haftarah: Shabbat Chanukah" 20/21 -> Verified 21/21 (verse by verse: 4:7 from the range capture); "Shabbat Chanukah
  II" Verified 11/11 (unchanged); Mikeitz "Haftarah", "Shabbat afternoon (Vayigash)" Not verified -> Verified 15/15,
  13/13, "Weekday" 12/14 -> Verified 14/14 (by capture). Still Partly verified: the triennial years 1/2/3 (Mikeitz row)
  and Cycles 1/2/3 (Chanukah row), 90/92, 93/98, 71/76: the missing verses are exactly the aliyah ends never captured
  alone, item 8's list (41:24, 41:43 | 41:57, 42:5, 42:28, 42:38, 43:7 | 43:18, 43:25, 43:34, 44:6, 44:10).

## 2026-12-09 reference batch 68: the Chanukah row, Common Melody (speech, picker; shots/b68, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults, every tab ticked, "Ashkenazic - Common Melody" set
in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Gate: tests/corpus/speak-b68.test.ts
(copies in tests/fixtures/golden/b68-*.txt; the reference's x- extras as b68-x-*). The row opened is the one each
*-picker.png shows (row, cycle dropdown, line, Details). 21 of 23 byte for byte at the first run; the other two after
R-Q3-MAQAF (below):
- **Part 1, the Mikeitz / Chanukah triennial aliyah ends alone** (b67's item 8; Custom Torah, Reading 1 / Rishon, one
  verse each, closing with END_OF_ALIYAH as b64 row 1): GEN41:24 (2,234 B, 0-55), 41:43 (2,441, 0-60), 41:57 (1,559,
  0-35), 42:5 (1,630, 0-38), 42:28 (3,127, 0-80), 42:38 (3,697, 0-96), 43:7 (4,168, 0-109), 43:18 (4,840, 0-127), 43:25
  (1,711, 0-41), 43:34 (2,816, 0-71), 44:6 (1,128, 0-25), 44:10 (2,064, 0-50). All twelve exact at the first run; the
  mobile range address (openRef) gives the same calls.
- **1 Vayeishev 9-Dec-2023 "Shabbat: Chanukah Day 2"** (annual; Kohen 37:1-11 .. Shvii 40:1-23, Maftir Num 7:18-23;
  259,869 B, 0-6685, 118 verse ends): exact after R-Q3-MAQAF (first run: one mark, 5869).
- **2 "Shabbat Triennial year 1: Chanukah Day 2"** (2023, cycle year 1; Gen 37:1-36 in seven, Maftir Num 7:18-23;
  91,614 B, 0-2371, 42): exact at the first run.
- **3 Vayeishev 5-Dec-2026 "Shabbat Triennial year 2: Chanukah Day 1"** (Gen 38:1-30, Maftir Num 7:1-17; 99,435 B,
  0-2571, 47): exact at the first run.
- **4 "Shabbat Triennial year 3: Chanukah Day 2"** (2023; Gen 39:1-40:23, Maftir Num 7:18-23; 114,772 B, 0-2964, 52):
  exact after R-Q3-MAQAF (first run: one mark, 2149).
- **5 Chanukah 8-Dec-2023 "Day 1 Weekday"** (Num 7:1-11, 12-14, 15-17; 35,884 B, 0-938, 17) and **6 "Day 7 Weekday -
  Ashkenazim"** (7:48-50, 51-53, 54-59; 22,303 B, 0-589, 12): exact at the first run.
- **7, 8 Custom Torah NUM7:26-7:26 and NUM7:38-7:38**: byte-identical to each other (1,017 B, 0-23; the princes' verses
  share their words), both exact at the first run.
- **9 Custom Haftarah ZEC4:7-4:8** (2,963 B, 0-74, 2 verse ends): exact at the first run.
- **Extras** (x-, opened by mistake, clean data): Vayeishev 9-Dec-2023 "Shabbat Triennial year 2: Chanukah Day 2"
  (Gen 38 + Num 7:18-23; 73,945 B, 0-1922, 36) and Chanukah 2023 "Day 7 Weekday - Sephardim" (7:48-50, 51-53, 48-53;
  22,316 B, 0-591, 12): both exact at the first run.
- Picker observation (no gate): the cycle dropdown names a year for the current range; after "- year" twice the 2023
  Vayeishev row showed the dropdown's "year 1" as year 3 on one launch and year 1 on another (README). The gate trusts
  the line label in each picker shot and opens that line with that cycle year.
- **R-Q3-MAQAF (new, syllabify.ts Q3m)**: Q3 across a maqaf. An unstressed qamats (no meteg) closing a sub-word before a
  maqaf is qatan when the next sub-word opens with a doubled letter (dagesh, not begadkefat, as Q3b) and a vowel. Golden
  b68-vay-tri3-d2 Gen 40:14 W:/(F&I75YTF-N.F71) `S IY | T O | NN 'AH` (mark 2149; b68-vay-0-d2 mark 5869); ours read
  `T AH` (no letter after the qamats in its own sub-word: gadol). The doubling is the condition, not the open final
  qamats before a maqaf: golden b36-4 Isa 41:10 (IM./:KF-)F80NIY reads `CZ AH` (mark 592, gadol; no dagesh after the
  maqaf), unchanged. The data's only other words of the shape, Gen 24:42 YE$/:KF-N.F)03 and Num 23:13 L/:KF-N.F63) (and
  their tutorial copies), now read qatan: UNVERIFIED, never captured. Deu 5:14 KF75- is stressed: not touched. Red with
  the rule off (the two byte gates and the rule test, 3 red), green on (73/73); speak-b36, syllables-golden and
  syllabify unit tests green.
- Screenshots: b67's pattern has no status, staff or text check, so none here (the shots are kept in shots/b68).
- Validation index regenerated: 289 -> 336 of 1075 verified (by capture 126 -> 141; verses 2167 -> 2281). Common
  Melody: every Chanukah row option (46 index entries: the days, cycles 1/2/3, Shabbat lines, haftarot), every Mikeitz
  entry (the triennial years 1/2/3 with each date's Maftir, were 90/92, 93/98, 71/76) and every Vayeishev entry (annual
  and triennial with the Chanukah Day 1 / Day 2 Maftirs) Verified. Num 7:1-17 (Chanukah Day 1 weekday) Not verified ->
  Verified 17/17 by capture; Nasso 65 -> 82 of 176 verses. The fifteen b68 ranges are Verified by capture.

## 2026-12-09 reference batch 69: the second verify-plan batch, eight whole readings in one melody each (speech; shots/b69, SHA256SUMS checked)
TT6 6.0.422 under Wine, a fresh launch per capture, defaults, every tab ticked (*-top.png), the melody set in What you
hear (*-style.png), toolbar Play from the first tab's w1 to the end. Gate: tests/corpus/speak-b69.test.ts (copies in
tests/fixtures/golden/b69-*.txt). Each line is opened from the row and line its *-picker.png shows (rowOptions), the
custom range through the classic form's Open and, the same call, the mobile range address (openRef).
- **1 Sukkot 26-Sep-2026 (In Israel) "Israel - Intermed. Day 4 - weekday - (some Chabad)"**, Moroccan (Idelsohn)
  (Num 29:26-28, 29-31, 32-34, 26-28; 19,145 B, 0-495, 12 verse ends): exact at the first run. The README corrects b66
  item 4: that capture was the "(standard)" line, as b66's gate already says; the reference's extra x-b69-1-d4std
  ("(standard)", 19,158 B) is byte-identical to b66-4 (sha f1b1b7c4…), pinned as a positive control, not copied again.
- **2 Nitzavim+Vayeilech 5-Sep-2026 "Shabbat afternoon - Sephardim (Ha'azinu)"**, Moroccan (Idelsohn) (Deu 32:1-6,
  7-12, 13-18; 26,348 B, 0-674, 18): marks as expected but 9 bytes fewer than our call. One mark differed, 160: Deu 32:6
  H]5A=L:]-Y:HWFH (the large he, then l' and the name) golden `H AH L | A1 | D O | N 'AH`, ours `H AH L | AL A1 | …`.
  Exact after R-NAME-AL-CLOSED (below). Nothing Moroccan about it: the word is the reading's, the rule is the speech's.
- **3 Ki Tissa 7-Mar-2026 "Haftarah: Shabbat Parah: Most Ashkenazim"**, Moses Gaster (Eze 36:16-38; 56,253 B, 0-1470,
  23): exact at the first run.
- **4 Pesach 11-Apr-2028 (the range +1 year) "Diaspora - Intermed. Day 1 (except Shabbat)"**, Common Melody (Exo
  13:1-4, 5-10, 11-16, Num 28:19-25; 50,630 B, 0-1326, 23): exact at the first run.
- **5 Acharei 1-May-2027 "Haftarah: Ashkenazim"**, Common Melody (Amo 9:7-15; 23,007 B, 0-598, 9): exact at the first run.
- **6 Tehillim by Chapter "Tehillim Chapter 77"**, Sephardic - Syrian (Ps 77:1-21; 21,991 B, 0-562, 21): KNOWN DIFF
  (tt-wm2x). The length is ours, so the reference's count called it exact, but marks 4 and 6 differ in duration only: Ps 77:1
  (A75L-*Y:DIYTW.N **Y:DW.T81W.N golden `'AH<326> L` and `D U<326>`, ours 245 for both. It is the same verse and the
  same two marks as the m5 gate's ratcheted ps-book3 entry (m5-gates-known-diffs.json, its unadopted hypothesis:
  the lent prefix's stressed syllable is not an upbeat to compress). Still one word, so no rule: it.fails, with the two
  marks pinned; every other verse of the chapter is exact.
  (Fixed 2026-12-10: R-KETIV-GAP-A6, "Ketiv gap and A6" below; a byte gate now.)
- **7 Mattot+Masei 11-Jul-2026 "Haftarah: Sephardim"**, Moses Gaster (Jer 2:4-28, 3:4, 4:1-2; 63,527 B, 0-1665, 28):
  exact at the first run.
- **8 Custom HAFTARAH, Isaiah, chapter 55 to chapter 55** (the slot shows ISA55:1-55:13), Common Melody (26,835 B,
  0-687, 13): exact at the first run.
- **R-NAME-AL-CLOSED (new, generate.ts divineName N4)**: the divine name read as Adonai has no `AL` onset when the letter
  right before its yod, in the same sub-word, is a silent consonant closing the syllable before (the name's first vowel
  then stands alone: `A1`). Golden b69-2 Deu 32:6 H]5A=L:]-Y:HWFH (the data's `]-` makes the l' shewa silent, so it closes
  `H AH L`), mark 160 `[A1<326,233> ]`. After a vowel the AL stays: golden b11 Lam 3:18 M"/Y:HWF75H `M EY | AL A1`
  (speak-b11 green). A scan of every word of readings.jsonl (3,808 names) finds Deu 32:6 the only word the rule reaches,
  so no earlier capture (Moroccan, Deuteronomy or any other) moves. Red with the rule off (the byte gate and the rule
  test, 2 red), green on (31/31).
- Validation index regenerated: 336 -> 393 of 1075 verified (by capture 141 -> 180; verses 2281 -> 2395). The request
  expected 398 if every capture were exact; the five short are item 6's: Tehillim Chapter 77 and the readings holding
  Ps 77:1 (Tehillim Book 3, the weekly and monthly days with it) stay Partly verified, one verse short, in Syrian (tt-wm2x).
  Ha'azinu's Shabbat afternoon reading (Deu 32:1-18) Verified 18/18 by capture in Moroccan (Idelsohn): the matrix's first
  deu x Moroccan (Idelsohn) speech cell. ISA55:1-55:13 is listed among the captured ranges (Verified by capture, 13/13).

## 2026-12-09 reference batch 70: batch 2 of the verify plan, six whole readings in one melody each (speech; shots/b70, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults, every tab ticked (*-top.png), the melody set in
What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Gate: tests/corpus/speak-b70.test.ts
(copies in tests/fixtures/golden/b70-*.txt). Each line is opened from the row, cycle and line its *-picker.png shows
(rowOptions). The reference compared mark counts and lengths only ("size-match" for all six); the gate compares bytes.
- **1 Pesach 2-Apr-2026 "Diaspora - Intermed. Day 1 (on Shabbat)"**, Moroccan (Idelsohn) (Exo 33:12-16, 17-19, 20-23,
  34:1-3, 4-10, 11-17, 18-26, Num 28:19-25; 86,222 B, 0-2190, 45 verse ends): exact at the first run.
- **2 B'midbar 16-May-2026 "Shabbat afternoon (Nasso: Num 4:21-4:37)"**, Moroccan (Idelsohn) (Num 4:21-24, 25-28,
  29-37; 32,845 B, 0-841, 17): exact at the first run.
- **3 Vayeilech 27-Sep-2025 (the range -1 year) "Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hashanah
  and Yom Kippur"**, Common Melody (Hos 14:2-10, Mic 7:18-20; 21,144 B, 0-551, 12): exact at the first run.
- **4 K'doshim 11-May-2024 (the range -2 years), cycle "Triennial reading - year 2", "Shabbat Triennial year 2"**,
  Moroccan (Idelsohn) (Lev 19:1-4, 5-10, 11-14, 15-18, 19-22, 23-32, 33-37, Maftir 35-37; 64,369 B, 0-1623, 40): exact
  at the first run.
  OBSERVATION (b70-4-cycle-year1-same-tabs.png): with the dropdown on "Triennial reading - year 1" the same row lists
  "Shabbat Triennial year 1" with the identical eight tabs (Details Kohen LEV19:1-19:4 .. Maftir LEV19:35-19:37), and the
  other lines unchanged ("Shabbat afternoon (Emor)", "Weekday", the four haftarot). Ours agrees (the gate pins both
  years' Torah lines and the year-1 tabs). The shots also show the fourth haftarah line as "Ashkenazim (when Special
  Haftarah read for Acharei: AMO9:7-15)", with NO "Haftarah: " prefix, where ours (picker.ts haftarahLabel: the prefix
  unless the name starts with "Haftarah") prints "Haftarah: Ashkenazim (when …)". KNOWN DIFF (tt-zybq, it.fails): the
  hypothesis "no prefix when the name contains Haftarah anywhere" is not adopted on one name; it would also reach the
  six Mattot/Masei "… Haftarah with first + last Rosh Chodesh verses - …" lines and "Demo - B'reisheet Haftarah", which
  no shot shows yet.
- **5 Yom Kippur 21-Sep-2026 "Shacharit-Standard Melody"**, Moroccan (Idelsohn) (Lev 16:1-6, 7-11, 12-17, 18-24, 25-30,
  31-34, Num 29:7-11; 85,361 B, 0-2152, 39): exact at the first run.
- **6 Fast of Gedalia 14-Sep-2026 "Haftarah for Public Fast Day - Minchah"**, Common Melody (Isa 55:6-56:8; 35,921 B,
  0-927, 16): exact at the first run.
- No engine change: all six byte for byte at the first run.
- Validation index regenerated: 393 -> 441 of 1075 verified (by capture 180 -> 218; verses 2395 -> 2506), the +48 the
  request expected. The matrix gains lev x Moroccan (Idelsohn) and exo x Moroccan (Idelsohn) speech cells. Yom Kippur
  "Shacharit-Standard Melody" Verified 39/39 by capture in Moroccan (Idelsohn); K'doshim "Shabbat Triennial year 2"
  37/37 and Acharei's "Shabbat afternoon (K'doshim)" (Lev 19:1-14) 14/14 likewise; the Public Fast Day Minchah haftarah
  (Isa 55:6-56:8) 16/16 in Common Melody.

## 2026-12-09 reference batch 71: batch 3 of the verify plan, three whole readings in one melody each (speech; shots/b71, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults, every tab ticked (*-top.png), the melody set in
What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Gate: tests/corpus/speak-b71.test.ts
(copies in tests/fixtures/golden/b71-*.txt). Item 1 is opened from the Tehillim list, 2 and 3 from the row and line
their *-picker.png shows (rowOptions). The reference compared mark counts and lengths only (1 and 2 "size-match"; 3 one
character short with the marks equal); the gate compares bytes.
- **1 Tehillim by Chapter "Tehillim Chapter 141"**, Sephardic - Syrian (Ps 141:1-10; 12,828 B, 0-330, 10 verse ends):
  the same length, one mark differs: 206, Ps 141:6 W:/$FM:(71W., golden `SH<0,147>AH<326,147>`, ours `SH O`. KNOWN DIFF
  (tt-wj2j, it.fails + a pin of ours): the very word and qamats the m5-gates ratchet already holds for ps-book5 (the
  Tehillim default style); the Syrian capture confirms it is melody-independent. The bead's candidates (Psalms book rule;
  alef vs shin; the next letter) still have one case on each side; no rule adopted.
- **2 Fast of Gedalia 14-Sep-2026 "Public Fast Day"**, Common Melody (Exo 32:11-14, 34:1-3, 34:4-10; 40,138 B, 0-1050,
  14): exact at the first run.
- **3 Nitzavim+Vayeilech 5-Sep-2026 "Shabbat"**, Moroccan (Idelsohn) (Deu 29:9-28, 30:1-6, 7-14, 30:15-31:6, 7-13,
  14-19, 20-30, Maftir 31:28-30; 184,487 B, 0-4653, 73): first differing mark 3341, Deu 31:14 w4 QF35R:B74W. (the
  MUNACH before YFME82Y/KF02, a zarqa written twice, then LF/MW.T01 SEGOL): golden `K <0,174>AH<326,174> | R <0,174>
  AX<82,174> | V <0,174>'U <326,174>` (marks 3341-3343, MUNACH DEFAULT `^f8 f8`), ours `K AH<489,261> | R AX<163,261> |
  V 'U<652,261>` (MUNACH BEFORE_BEFORE="SEGOL" `^C4 C4`); `163` for `82` is the one character. The same context
  HOLDS, mark for mark, on the four MUNACH ZARKA SEGOL runs already captured in this style (Gen 1:7 w0, 1:28 w0 in b45;
  Exo 34:18 w0, Lev 16:21 w6 in b70) and on Deu 30:16 w1 in this very capture: in each the zarqa is written once (02
  only). **R-BB-ZARKA-TWICE** (units.ts `twice`, context.ts unitView): a zarqa written twice on its word (82 … 02) is
  one unit but two positions for BEFORE_BEFORE and AFTER_AFTER, so the unit before it sees the zarqa again two positions
  on. After it, exact. Red before the rule: the BYTE GATE failed at mark 3341 (3341-3343 differ), green after.
  Survey (every Torah and Haftarah chapter, every style, BEFORE_BEFORE and AFTER_AFTER selections, old vs new code):
  3,306 selections before, 3,296 after: the rule changes exactly 10, all this MUNACH BEFORE_BEFORE="SEGOL" in Moroccan
  (Idelsohn) going DEFAULT (Gen 42:21, 47:4, Exo 9:23, 12:48, 30:36, Num 26:35, 33:55, Deu 4:10, 12:18, 31:14); none
  other in any style, and no captured verse but 31:14.
  UNVERIFIED: whether the other companions (31 of segolta, 24/44 of the telishas) count likewise.
- Validation index regenerated: 441 -> 465 of 1075 verified (by capture 218 -> 232; verses 2506 -> 2576); the request
  expected about 468, the rest is Ps 141 (and the Daily Tehillim days that read it), Partly verified 9/10 in Syrian by the
  known diff. Fast of Gedalia "Public Fast Day" Verified 14/14 by capture in Common Melody; Nitzavim+Vayeilech "Shabbat"
  70/70 in Moroccan (Idelsohn). Last fix: R-BB-ZARKA-TWICE.

## 2026-12-09 reference batch dn1: Divine names Layer 1, the name in the six non-default Accents (speech; shots/dn1, SHA256SUMS checked)
Request: tt-handoff/requests/js-divine-names-L1.md (reference #52201). TT6 6.0.422 under Wine, Diaspora, a fresh launch per
capture (the reference restores a blank prefs baseline before each launch), the Accent set in What you hear > Accent after the
reading was opened, before Play (dn1-N-style.png). Torah: Custom readings, type Torah, Rishon = the one verse only,
"Ashkenazic - Common Melody", toolbar Play (as b64). Psalms: Tehillim Chapter 68, "Sephardic - Syrian", 68:21 w1, Play to
end of Verse (status bar PSA 68:21 M'HUPACH with MUNACH). Gate: tests/corpus/speak-dn1.test.ts (copies in
tests/fixtures/golden/dn1-*.txt). Our Accent: prefs.accent (the accent's name, '' = blank) on the play path, which
readerChant hands to the speak generator as accentByName (src/core/speak/accents.ts).
- **18 Torah items** (Gen 18:14 Adonai AL after a vowel; Deu 32:6 Adonai no AL, closed syllable, R-NAME-AL-CLOSED; Num
  21:7 Adonai no AL, prefix bet plosive, R-DIVINE-PREFIX-BET; each in Ashkenazi Traditional, Ashkenazi Modern, Sephardi,
  Sephardi Traditional, U.S. Sephardi, Galician): byte for byte at the first run, no engine change. All 24 goldens are
  distinct strings; each Torah golden differs from our call in every other accent and in Moses Gaster, but for one
  coincidence: our blank-accent Gen 18:14 is the Sephardi golden (blank is near Sephardi: docs/M5-ACCENTS.md).
- **6 Ps 68:21 items**: one known diff, the same in every accent (tt-6rq1, R-DIVINE-PREFIX-DOUBLE, as the default
  accent's pinned b36-3): W:/L"/YHWI71H, golden 689 `L EY<245>` (U.S. Sephardi `US_LL EY`, Galician `l ah y`) then 690
  `E1<245>` alone, 32 marks 674..705; ours reads the prefix tsere as the name's E1 (689 `L E1`), 31 marks 674..704. The
  header and every other mark identical (renumbered +1 after 690). Not fixed at first: Ps 68:21 is the only occurrence
  of the class Elohim|prefix in the whole readings data. Fixed the same day under the high bar (R-NAME-ELOHIM-PREFIX,
  below): all six byte for byte, the grid EX 49 of 49.
- Divine names Layer 1 grid (scripts/lib/divine-names.ts GOLDEN_ACCENT + the dn1 goldens): EX 24, KD 1, NC 24 ->
  EX 42, KD 7, NC 0 of 49.

## 2026-12-09 reference batch 72: the first batch of the verify plan, two whole readings in Moroccan (Idelsohn) (speech; shots/b72, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, Annual, the default range 19-Nov-2025..29-Dec-2027, All Readings, a fresh launch per
capture, defaults, every tab ticked (*-top.png), Sephardic - Moroccan - (Idelsohn) set in What you hear (*-style.png),
toolbar Play from the first tab's w1 to the end. Gate: tests/corpus/speak-b72.test.ts (copies in
tests/fixtures/golden/b72-*.txt). Both are opened from the row and line their *-picker.png shows (rowOptions; the row's
lines Shabbat, Shabbat afternoon, Weekday, Haftarah are asserted as the shots list them).
- **1 Tazria 10-Apr-2027 "Shabbat"** (Lev 12:1-13:5, 13:6-17, 18-23, 24-28, 29-39, 40-54, 55-59, Maftir 13:57-59;
  143,541 B, 0-3642, 70 verse ends): exact at the first run. The request had asked an 8-tab form with a NUM28 tab (a
  planner error: the app's row for 10-Apr-2027 offers only the plain annual line; 5787 is a leap year, so Tazria has its
  own row); the reference captured the plain line and the gate holds that. Shots: heading "Tazria: Shabbat", [Leviticus],
  status bar "(LEV 12:1) Trope: MA'ARIKH", the 8 tab labels as ours.
- **2 Chukkat+Balak 27-Jun-2026 "Shabbat"** (Num 19:1-20:6, 20:7-21, 20:22-21:20, 21:21-22:12, 22:13-38, 22:39-23:26,
  23:27-25:9, Maftir 25:7-9; 373,814 B, 0-9346, 194 verse ends): exact at the first run. Shots: heading
  "Chukkat+Balak: Shabbat", [Numbers], status bar "(NUM 19:1) Trope: SHOFAR HOLEICH", the 8 tab labels as ours.
- No engine change. Reds: each golden against Moses Gaster, and Tazria's golden against its Weekday line.
- Validation index regenerated: 465 -> 510 of 1075 verified (by capture 232 -> 252; verses 2576 -> 2813); the request
  expected about 516. Tazria "Shabbat" Verified 67/67 by capture in Moroccan (Idelsohn); Chukkat+Balak "Shabbat"
  191/191 likewise.

## 2026-12-09 Divine name double prefixes: R-NAME-ELOHIM-PREFIX and R-NAME-SHUREQ-PREFIX (no reference batch; tt-6rq1)
The two sung known diffs pinned as R-DIVINE-PREFIX-DOUBLE (above, "Pinned" under reference batch 36, and b65b), fixed under
CLAUDE.md's high bar with one general rule each. The readings data's only two words with two prefixes before the name
(scripts/lib/divine-names.ts yhwhAt over every occurrence: two or more morphemes before the yod): Ps 26:1 W./BA/YHWF71H
and Ps 68:21 W:/L"/YHWI71H. They do not conflict: one is read Elohim, the other Adonai, and neither rule depends on a
double prefix.
- **R-NAME-ELOHIM-PREFIX** (`syllabify.ts` nameOfHashem): before a name read Elohim (YHWH with hiriq), a vowelled prefix
  keeps its own vowel, and the silent yod carries the name's E1 as a syllable of its own (no onset: N2). Before Adonai the
  prefix vowel is still the name's A1 (N1, LA/YHWFH `L A1`, 485 occurrences, unchanged). Golden b36-3 Ps 68:21
  `V AX | L EY<245> | E1<245> | L O<245> | H 'IY<326> M` (marks 688-692) and dn1 items 4, 8, 12, 16, 20, 24 in the six
  other accents (U.S. Sephardi `US_LL EY | E1`, Galician `l ah y | eh`): all byte for byte. The class Elohim|prefix (one
  occurrence, this one) keeps its name in the Layer 1 grid (yhwhAt: a vowelled prefix before an unpointed yod).
  Red: ours before was `L E1` (689), one mark short, and every later mark of Ps 68 numbered one lower (68:36 from w1, w2,
  w11: b51-3, b53-5c now byte gates).
- **R-NAME-SHUREQ-PREFIX** (`syllabify.ts` nameOfHashem, HebChar.fold; `syllabify.ts` lettered; `generate.ts`
  syllablePhonemes): when the prefix whose vowel is the name's A1 comes right after a shureq conjunction opening the same
  word (W./ + prefix + YHWH), the prefix opens no syllable: it and its A1 are sung in the coda of the U, one mark, one
  `<0,hz>` after both. Golden b65b-2 and ps-book1 Ps 26:1 `[U <326,147>B A1<0,147> ]`, then `[D <0,147>O <326,147> ]`:
  the goldens' only mark with two vowels (all 521 golden files searched). The prefix bet is still plosive
  (R-DIVINE-PREFIX-BET, now in the coda). Counter-case: a shureq that ends the word before is another word and keeps its
  own mark (m506-book4 Ps 98:4 HFRI79Y(W. LA/YHWFH `U | L A1`, marks 3209-3210 and 3696-3697: still exact). A vav with
  a patach (WA/YHWFH, 45) or a shewa (W:/L"/) is no shureq. The folded vowel takes the accent's vowel rules
  (UNVERIFIED outside Syrian/default: the one case is captured there only). Reach: 1 word in the readings data.
- Gates: speak-b36 (Ps 68 byte gate; 68:36 from w1/w2 byte gate), speak-dn1 (the six Ps 68:21 byte gates), speak-b53-5
  (68:36 from w11), speak-b65b (Ps 26 byte gate), speak-m5-gates (ratchet: ps-book1 26:1 and ps-book2 68:21 retired),
  syllabify.test.ts (both rules, with the WA/ and W:/ reds), divine-names.test.ts (Elohim|prefix EX in b36-3 and in all six
  dn1 accents). Divine names Layer 1 grid: EX 42, KD 7, NC 0 -> EX 49, KD 0, NC 0 of 49.
- Validation index regenerated: 510 -> 519 of 1075 verified (by capture 252 -> 253; output e0f34c3c). Tehillim Chapter 68
  Verified 36/36 by capture in Syrian (was 20: 68:21, and every later verse numbered one low); ps-book1's marks after
  26:1 now carry the golden's numbers, so Tehillim Chapters 25-38 are credited (Ps 30 13/13, Ps 26 11/12), and Book 1,
  Daily Tehillim and Hoshana Rabbah gain verses. Pins in tests/unit/mobile-validation.test.ts (red on the old index).

## 2026-12-10 Divine name with a telisha gedola: R-NAME-PREPOS-FIRST (no reference batch; tt-58ly)
The sung known diff of reference b65 8 (Eze 36:4, custom chapter EZE36:1-36:38, Common Melody, Play to end of Verse from
36:4 w1, marks 212-330), fixed under CLAUDE.md's high bar with one general rule.
- **R-NAME-PREPOS-FIRST** (`syllabify.ts` nameOfHashem N5, HebChar.mute; `generate.ts` and `staff/translit.ts`
  divineName through `syllabify.ts` nameReadingAt): a prepositive accent that stresses its own letter (telisha gedola 14,
  yetiv 10: S2 "no companion -> its own (first) letter"), written on the divine name's yod with no companion in its
  sub-word, puts the name on the yod's syllable alone: the syllable where the accent is written (A1/E1) carries the whole
  melody, and the name's later letters (H W H) are muted, no sound and no phoneme. That syllable is a chatef, so it takes
  no `'` (no golden marks a stressed A1/E1/O1: all golden files searched); S2's stress finds no full vowel there and
  sets none. Golden b65-8 w9 14Y:HWIH (read Elohim) `E1<326,165>-`, `E1<326,185>-`, `E1<326,196>-`, `E1<326,185>-`,
  `E1<326,196>-`, `E1<652,165> ]` (marks 243-248, TELISHA_GEDOLA's six notes) and no LO-HIM. Ours before: `E1` as an
  upbeat, the melisma on `L 'O`, then `H IY M` (seven marks; the verse ended at 331, the golden's at 330).
- Why not every prepositive: the dechi (13) does not stress its own letter when its word offers another place (S2c,
  S2d, R-DECHI-METEG-OWN), and golden ps-book5 Ps 118:16 13Y:HWFH (the data's only other name with a prepositive and no
  companion) sings the whole name `AL A1 | D O | N 'AH Y`, stressed on its own last syllable. That verse stays in the m5
  ratchet unchanged (its stress is a separate diff, R-DIVINE-DECHI's own hypothesis). With a companion (14Y:HWF44H, Deu
  1:8 and 5 more; the prayers' 13Y:HWF25H) or on a later letter (a postpositive on the last he: pashta, zarka, segol) the
  name is sung whole as before. Normal words with a telisha gedola and no companion still sing every syllable (verified
  verses: Gen 1:12 14D.E$E), Exo 30:31 14$EMEN, Eze 37:25 14H"M.FH).
- Reach: 1 word of 132026 in the readings data (Eze 36:4 w9), none in the prayers (their names with a prepositive and no
  companion are all dechi, 13Y:HWFH). Red: the rule off, b65 8's byte gate, its marks test and the word test go red
  (3 of 54); an edited text with the companion written in (14Y:HWI44H) sings the whole name and is not the golden.
- Gates: speak-b65 (8-eze36_4 a byte gate; the pin and its it.fails removed), speak-b65b, speak-b69, speak-dn1,
  divine-names, syllabify, speak-generate, staff-translit. Matrix: the b65 8 entry known-diff -> exact.
- Validation index regenerated: output unchanged (e0f34c3c; 519 of 1075 verified, 253 by capture, 2813 verses): the custom
  chapter is no catalogue reading and no catalogue reading holds Eze 36:4; input hash only. Divine names Layer 2 EX 311 of
  1389 (unchanged), Layer 1 EX 49 of 49. Matrix: EX 344, PA 5, KD 0 of 400 (speech EX 95, PA 5, KD 0).

## 2026-12-09 qamats in the Syrian Psalms: four known diffs fixed, one pinned (no new capture; the goldens already in hand)
Every verse of Psalms is captured (ps-book1, ps-book2, ps-book3, m506-book4, ps-book5; all Sephardic - Syrian, the one
Tehillim melody), so the evidence for a Psalms qamats rule is the whole book. scripts/qamats-study.ts lists every qamats
of every verse the validation index credits (27,254 qamats in 24 books) with the rule that reads it; ours equals the
original there, so it is the original's reading. Gate: tests/corpus/syllables-qamats-psalms.test.ts (positive controls
on the golden marks; red before, green after; the reach of each rule over the whole data, every book, pinned).
- **R-QAMATS-SHEWA-PSALM** (syllabify.ts Q1p): in Psalms the qamats before R-QAMATS-SHEWA's vocal shewa is gadol. Ps
  141:6 W:/$FM:(71W. golden `V AX<82> | SH AH | M AX<82> | 'U` (ps-book5 mark 14984; b71-1 Tehillim 141 mark 206, the
  same), ours was `SH O`. The only two captured words of this shape: 141:6 (AH) and 1Sa 15:14 B.:/)FZ:NF92Y (`JH O`,
  b66-6 811, Haftarah, Common Melody). Psalms has no other (Q1q read 141:6 alone there), so the book rule changes nothing
  else; W6d already reads a qamats before a vocal shewa long in Psalms. Closes tt-wj2j; the b71 gate is now byte for byte.
  UNVERIFIED, and the capture that would decide it: the grammar's own reading (a verb's -u ending, CFC:CW., is gadol: 37
  uncaptured words outside Psalms, Q1q `O` now) against the book rule. Isa 29:18 W:/$FM:(94W., the same word as 141:6,
  in Common Melody (a custom range ISA.29.18): `SH AH` says the -u rule (all books), `SH O` the book rule (ours).
  **SETTLED by reference qa1 item 1 (2026-12-10): `SH AH`, the -u rule. Now R-QAMATS-SHEWA-U (see "reference batch qa1" below).**
- **R-QAMATS-ALEF-MAQAF** (Q2m): in Psalms a quiescent alef closing a sub-word before a maqaf, after a VOCAL shewa,
  closes the syllable (qatan, Q1) instead of Q2's gadol. Ps 51:12 B.:RF)-L/I74Y golden `R O<326,174>` (ps-book2 4878),
  ours was `R AH`. Gadol stays: after a silent shewa (Ps 50:1 WA/Y.IQ:RF)-)F92REC, and every MIQ:RF)- / WAY.IQ:RF)- of
  the Torah captures: 23 captured alef-closed maqaf qamats, 22 of them outside Psalms, all `AH`; Ruth 4:11 W.Q:RF)-),
  and outside Psalms 2Ki 4:15 Q:RF)-L/F92H. `R AH`
  (b53-5b 856, Haftarah). Reach over the data: 51:12 alone.
- **R-QAMATS-CHATEF-MAQAF** (Q1c): a qamats right after a chatef patach under a non-guttural (V3: read AX), closed by a
  bare letter that ends the sub-word before a maqaf, is gadol. Ps 55:19 MI/Q.:ARFB-L/I92Y and 55:22
  W.95/Q:ARFB-LI60B./O71W golden `R AH V` (ps-book2 6468, 6571), ours was `R O V`. After a plain shewa the shape reads
  qatan (25:7, 74:18, 89:48 Z:KFR-; 145:8 W./G:DFL-; 37:37 $:MFR-), and so does Ps 74:5 B.I75/S:ABFK:-("1181C, the
  data's only other non-guttural chatef + closed qamats + maqaf, whose closing final kaf carries its shewa sign. Reach:
  55:19 and 55:22 alone.
- **Pinned, a contradiction (tt-6xne): Ps 16:5 M:NFT-XEL:Q/I71Y**, golden `N AH T` (ps-book1 5095), ours `N O T` (Q1).
  Over all of Psalms the non-kol Q1 maqaf words read 27 qatan and 3 gadol (16:5 and the two Q1c words). The same shape
  as 16:5 (a word-initial vocal shewa, the qamats closed by a plain letter, a maqaf; the same melody) reads qatan in
  89:48 Z:KFR-):ANI71Y (a mercha on the next sub-word's last syllable, as 16:5), 145:8 W./G:DFL-XF75SED (an X next, as
  16:5), 25:7, 74:18, 37:37 and 37:3 $:KFN-)E1181REC: only the letters differ (m'nat a construct noun, z'chor an
  imperative: a word list, not a rule). The capture that would settle it: 1Sa 11:1 K.:RFT-LF71/NW. (the uncaptured
  tav-closed twin) in Common Melody.
  **SETTLED by reference qa1 item 2 (2026-12-10): `R O`, as ours; the tav is not the feature, 16:5 stays per-word.**
- Every other gate byte for byte: speak-m5-gates (the ratchet lost 51:12, 55:19, 55:22 and 141:6; red on the old
  engine), speak-b71, b66, b36, b65, b35, b40, b25, b53-5, m663, syllables-golden.
- Validation index regenerated: 519 -> 524 of 1075 verified (by capture 253 -> 254; verses 2813). Tehillim Chapter 141
  Verified 10/10 by capture in Syrian (was 9/10); Chapters 51 (21/21) and 55 (24/24) now count every verse; the Daily
  Tehillim and Tehillim by Book readings that hold them gain the verses. Last fix: R-QAMATS-SHEWA-PSALM.

## 2026-12-10 Ketiv gap and A6: R-KETIV-GAP-A6 (no reference batch; tt-wm2x)
The sung known diff of reference b69 6 (Tehillim Chapter 77, Sephardic - Syrian) and the m5 gate's ratcheted ps-book3 entry, the
same verse and marks: Ps 77:1 LA/M:]-NAC."71XA (A75L-*Y:DIYTW.N **Y:DW.T81W.N, golden `'AH<326,174>L`, `Y AX<82,174>`,
`D U<326,174>` (b69-6 marks 4-6; ps-book3 1975-1977), ours `'AH<245>` and `D U<245>`. Fixed under CLAUDE.md's high bar.
- **R-KETIV-GAP-A6** (`events.ts`, Tehillim): the unread ketiv that R-KETIV-GAP already puts between a qere and the unit
  before it (only when the qere took the ketiv's read prefix, K1) also hides that unit from A6 (ASSIMILATE_RHYTHM): the
  MERCHA before the ketiv does not run on into the qere. Its REVIA's `^f8` upbeat is compressed for the qere's own
  pre-tonic syllables, the lent prefix's included ((AL, Y:, DU: k = 3), not k + 1.
- Why k = 3 exactly: f8 sings e (326) only up to k = 3 (8 x 1.4 = 11.2 -> 11), and the upbeat shewa sings t (82) only from
  k = 3 on (24 x 1.4 = 33.6 -> 34; at k = 2 it is 29, t. 122). The golden has both, so k = 3; with A6 (k = 4) the full
  syllables were 13 (s., 245).
- Rejected: R-KETIV-STRESS-LENGTH (the stressed lent prefix is no upbeat, not counted in k). It also gives 3 here (k 2 + A6),
  but the golden refutes it: m506-book4 Ps 92:16 W:75/LO)-*(OLFTFH **(AW:LF71TFH, a stressed lent shewa after a REVIA,
  sings `V 'AX<82>` (k 3, prefix counted); not counting it sang 122 (red in the m5 gate).
- Evidence: the data has 60 verses with a K1 qere. The captured ones were found by laying the declared captures over the
  readings (the validation index's step 3) and by the m5, b11 and b12 gates. The captured Psalm ones, 21:2, 66:7,
  92:16, 105:28, 126:4 and 148:2, all follow a disjunctive, so A6 is off for them with or without the rule. They stay exact.
  Ps 77:1 is the data's only Psalm qere with a lent prefix after a conjunctive. The captured Torah, Haftarah and Eichah K1
  verses (Gen 34:3, 34:12, 36:14, 39:20, Exo 21:8, 22:4, Deu 32:13, 33:9, 1Sa 20:38, 2Ki 11:18, 12:12, Lam 1:18, 2:13,
  3:39, 4:3) are in no A6 style after a conjunctive, so no capture tells whether the rule reaches beyond Tehillim. Its scope
  is R-KETIV-GAP's, Tehillim.
- Red: with the rule off, the b69-6 byte gate, the rule test and the m5 book3 ratchet fail. In-test red: the same words
  with no ketiv between (one maqaf word (A75L-Y:DW.T81W.N) are assimilated and sing 245.
- Gates: speak-b69 (6-ps77 a byte gate, the it.fails and the pin removed), speak-m5-gates (ps-book3 emptied, byte for byte),
  speak-b12, speak-b11. Matrix: b69 6 known-diff -> exact; ps-book3 known-diff -> exact.
- Validation index regenerated: 524 -> 529 of 1075 verified (by capture 254 -> 258; verses 2813). Tehillim Chapter 77,
  Tehillim Book 3, the weekly day and the monthly day that hold Ps 77, and Hoshana Rabbah's Psalms are now Verified in
  Syrian.

## 2026-12-10 reference batch 73: the second batch of the verify plan, four whole readings, each in its melody (speech; shots/b73, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, All Readings, a fresh launch per capture, defaults (Accent blank), every tab ticked
(*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Gate:
tests/corpus/speak-b73.test.ts (copies in tests/fixtures/golden/b73-*.txt). Each is opened from the row, cycle and line
its *-picker.png shows (rowOptions; the row's lines are asserted as the shots list them). The request's Psalm items were
dropped (captured already).
- **1 Rosh Chodesh Kislev 21-Nov-2025 "Rosh Chodesh"**, Moroccan (Idelsohn) (Num 28:1-3, 3-5, 6-10, 11-15; 28,473 B,
  0-734, 16 verse ends): exact at the first run. The row's only line is "Rosh Chodesh". Shots: the 4 tab labels as ours,
  status bar "(NUM 28:1) Trope: MA'ARIKH". The default range on the capture day (clock 10-Dec-2026) is 20-Nov.-2025 ..
  30-Dec.-2027 with Rosh Chodesh Kislev its first row, as our pickerRange(10-Dec-2026, 0); it leaves the default range
  in a day or two, so the gate pins the capture day, not the clock.
- **2 P'kudei 16-Mar-2024, cycle "Triennial reading - year 1", "Shabbat Triennial year 1"**, Common Melody (Exo
  38:21-23, 24-27, 38:28-39:1, 39:2-7, 8-14, 15-18, 19-21, Maftir 39:19-21; 86,299 B, 0-2238, 35 verse ends): exact at
  the first run. Lines: Shabbat Triennial year 1, Shabbat afternoon (Vayikra), Weekday, Haftarah: Ashkenazim, Haftarah:
  Sephardim. Status bar "(EXO 38:21) Trope: MUNACH". Open (tt-6rrw): the shot's range is 2-Nov.-2023 .. 11-Dec.-2025
  ("-2 years"); our pickerRange(10-Dec-2026, -2) gives 14-Sept.-2023 .. 23-Oct.-2025 (the opening row Rosh Chodesh Tevet
  has no 5786 row, Chanukah absorbs it, so R-YEAR-NO-MATCH-TISHREI). The presses and the row selected before each are
  not recorded; the gate takes the shot's range as dates.
  **SETTLED by reference qa3 item 2 (2026-12-10): two "− year" presses from the opening row, R-YEAR-RC (see "reference batch qa3").**
- **3 Mattot+Masei 11-Jul-2026 "Shabbat afternoon (D'varim)"**, Binder Mod 2 (Deu 1:1-3, 4-7, 8-11; 25,752 B, 0-669, 11
  verse ends): exact at the first run. Lines: Shabbat, Shabbat afternoon (D'varim), Weekday, Haftarah: Most Ashkenazim,
  Haftarah: Sephardim. Status bar "(DEU 1:1) Trope: MUNACH". The first deu x Binder Mod 2 speech capture.
- **4 Chukkat+Balak 27-Jun-2026 "Shabbat afternoon (Pinchas)"**, Common Melody (Num 25:10-12, 13-15, 25:16-26:4; 24,857
  B, 0-644, 13 verse ends): exact at the first run. Status bar "(NUM 25:10) Trope: MERCHA".
- No engine change. Reds: each golden against Moses Gaster, P'kudei's golden against its Annual "Shabbat" line, the two
  afternoons against each other's melody (Binder Mod 2 <-> Common Melody).
- Validation index regenerated on main after the qamats-psalms and R-KETIV-GAP-A6 fixes: 529 -> 548 of 1075 verified
  (by capture 258 -> 271; verses 2813 -> 2857), output c6070b01 (+19, as the request expected: 519 -> 538 on the index
  before those fixes). Rosh Chodesh Verified 15/15 by capture in Moroccan (Idelsohn); P'kudei "Shabbat
  Triennial year 1" 32/32 in Common Melody; Mattot+Masei "Shabbat afternoon (D'varim)" 11/11 in Binder Mod 2 (deu x
  Binder Mod 2 newly checked); Chukkat+Balak "Shabbat afternoon (Pinchas)" 13/13 in Common Melody.

## 2026-12-10 reference batch qa1: the two qamats settling captures (speech; shots/qa1, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank). Each is a custom reading, type
Haftarah, Reading 1 = the one verse (the only field set), Open, "Ashkenazic - Common Melody", toolbar Play from w1.
Goldens tests/fixtures/golden/qa1-1-isa29_18.txt and qa1-2-1sa11_1.txt; gate tests/corpus/speak-qa1.test.ts.
| # | range | marks | the word asked about | original | ours before | now |
|---|---|---|---|---|---|---|
| 1 | ISA29:18-29:18 | 0..48 (1937 B) | W:/$FM:(94W., mark 1 | `[SH<0,220>AH<326,220> ]` | `SH O` (Q1q) | byte for byte |
| 2 | 1SA11:1-11:1 | 0..67 (2667 B) | K.:RFT-L/F71NW., marks 51-52 | `[K AX<122>][R O<326>T]` | the same | byte for byte, no change |
- **Item 1 settles docs/EXCEPTIONS.md E2 for hypothesis (b).** The qamats before R-QAMATS-SHEWA's vocal shewa is gadol
  when the word ends in -u, in every book, not only in Psalms. **R-QAMATS-SHEWA-U** (syllabify.ts Q1u) replaces
  R-QAMATS-SHEWA-PSALM (Q1p): that qamats is gadol when the letter after the shewa'd letter is bare and the next is a
  shureq W. that is the word's last letter; else qatan (Q1q). Stated on the written text: 141:6 and Isa 29:18
  W:/$FM:(W. end `M: ( W.`; 1Sa 15:14 B.:/)FZ:NF92Y (golden b66-6 811 `JH O`) has N with its own qamats after the
  shewa'd Z, so it stays `O`. A -u ending before a maqaf (1Ki 8:50 P.F$:(W.-, 2Sa 7:23 HFL:K75W.-, Eze 36:5 NFT:N75W.-)
  is not the word's end and stays `O` (uncaptured; the open boundary). **SETTLED by reference qa2 (2026-12-10): 1Ki 8:50
  P.F$:(W.- sings `P O`, the whole word is the unit (see "reference batch qa2" below).**
  - Red/green: the qa1-1 byte gate is red on the old engine (first difference at mark 1, `SH O`), green with the rule.
  - Reach over the data: 64 words, 63 outside Psalms (58 written forms; 1Sa, 2Ki, Amo, Eze, Hos, Isa, Jer, Jos, Mic, Neh,
    Zec), each `O` before and `AH` now. Captured: Ps 141:6 and Isa 29:18 only; the other 62 are UNVERIFIED (no capture
    holds them: every gate stays byte for byte). The previous section's estimate of 37 is not reproduced; the list is
    pinned in tests/corpus/syllables-qamats-psalms.test.ts.
- **Item 2 settles E1: the tav closure is not the feature.** 1Sa 11:1 K.:RFT- reads `R O`, as our Q1 does, so Ps 16:5
  M:NFT- (`N AH T`) stays a per-word known diff (tt-6xne; m5-gates-known-diffs.json, its hypothesis updated).
- **R-QAMATS-ALEF-MAQAF (E3) keeps its Psalms scope.** Unscoped, it would read 2Ki 4:15 Q:RF)-L/F92H. `R O`, against
  golden b53-5b mark 856 `R AH` (the same written shape as Ps 51:12 B.:RF)-).
- Gates: speak-qa1 (new), syllables-qamats-psalms (Q1u's reach), speak-b71, speak-b66, syllables-golden, and the full
  suite.
- Validation index regenerated after the rebase onto b73: 548 of 1075 verified (unchanged; by capture 271), verses
  2857 -> 2859 (Isa 29:18 and 1Sa 11:1, each a range captured whole: Haftarah ranges ISA29:18-29:18 and 1SA11:1-11:1
  `all` in Common Melody). Every capture gate stays byte for byte (the full suite), so no other Q1u word is in a capture.

## 2026-12-10 Shewa and the syllable boundary in the Syrian Psalms: three known diffs fixed (no reference batch; tt-ymiu)
These are three sung known diffs from the m5 ratchet (ps-book1, ps-book2; Sephardic - Syrian). Each is fixed by a general
rule under CLAUDE.md's high bar. The evidence is every bare shewa of every captured verse: scripts/shewa-study.ts lists
66,621 shewas across all readings, 5,151 of whose verses are captured, each with the rule that reads it and its written
context. Gate: tests/corpus/syllables-shewa-psalms.test.ts. It has positive controls on the golden marks, was red before
and is green after, and pins each rule's reach over the whole data. Each rule reaches fewer than five words, so each has
an entry in docs/EXCEPTIONS.md (E11-E13).
- **R-SHEWA-OPEN** (syllabify.ts lettered): a vocal shewa's syllable is open. The vowelless letters between it and the
  next nucleus go to that nucleus's onset.
  - Ps 34:10 Y:R74)W.: golden `Y AX<122,147> | R JH 'U` (ps-book1 14300-14301). Ours was `Y AX R | JH 'U`: the resh closed
    the upbeat, which then took the munach's 174 Hz.
  - Evidence: no `AX` mark in any of the 521 goldens has a coda (45,882 + 179 marks).
  - Reach: four words. 34:10 and 1Sa 12:24 (the same word, the resh moves); Gen 45:14 and Jud 5:30 CAW.:)R"71Y (the
    quiescent alef's `JH` moves to the `R EY` mark). The alef case is UNVERIFIED: no golden has a mark that opens with `JH`
    and a consonant. Settling capture: Gen 45:14 in any Torah style.
    **SETTLED by reference qa3 item 1 (2026-12-10): `V AX JH | R EY`, the alef stays with the shewa; R-SHEWA-OPEN restated
    (see "reference batch qa3" below).**
- **R-SHEWA-MUGRASH** (W6m): in Psalms, a shewa on the letter right after the letter whose vowel carries the mugrash (11)
  is silent.
  - Ps 39:5 )"11D:(]+F81H: golden `JH EY D | 'O` (ps-book1 17662-17663). Ours was `JH EY | D AX` (W7: vocal after a
    tsere).
  - Evidence: the data writes `]+` on every other such shewa that is vocal: 5 after a tsere, 7 after a holam haser, 17
    after a qamats. 78:19 11$UL:XF81N `SH U L` is silent; this rule now decides that word (rsyl-verified updated).
  - Controls, all captured and vocal:
    - a holam male between (8:2 and 45:4 HO11WD:/KF81, 31:16, 35:25, 78:53);
    - the mugrash on another letter (119:125 W:11/)"D:(F81H, the same word);
    - a meteg (Gen 42:34 W:/)"75D:(F81H).
  - Rejected: "a shewa before a qamats qatan is silent". It reaches the same one word but explains none of the hints.
  - Reach: it changes 39:5 alone.
- **R-SHEWA-ARTICLE** widened (W9p): W9's article also covers the prepositions that hold it (LA/ BA/ KA/ with patach).
  - Ps 59:1 LA/M:NAC."74XA: golden `L AH | M AX<82> | N AH` (ps-book2 7839-7841). Ours was `L AH M | N AH`, one mark short,
    so every later mark of ps-book2 was numbered off.
  - Evidence: the other 54 LA/M:NAC."XA (and Hab 3:19) write `M:]-`, a hint the data needs only if the unhinted word reads
    vocal.
  - Silent where nothing is doubled: Jer 9:16 LA/M:QOWN:NO73WT (b25-3c/3d) and Mal 3:5 W./BA/M:NF74):API80YM (m408), both
    captured, and Ps 69:21.
  - Reach: 59:1 alone.
- Gates: speak-m5-gates loses all three entries (the ratchet shrank by deletions only; ps-book1 keeps 16:5, ps-book2
  keeps 42:5, 50:23, 69:15). Byte for byte: syllables-golden, syllables-qamats-psalms, rsyl-verified, speak-tutor (W9),
  speak-b36, b65, b65b, b25, b69, b71, haftarah, golden.
- Validation index regenerated: 548 -> 563 of 1075 verified (by capture 271; verses 2859). Psalm chapters newly
  verified in Syrian include 39, 58-61, 63, 65, 66, 69 and 70; Psalm 38 goes from 4 of 14 to 14 of 14. Gains also come
  to Tehillim Book 2 (346 -> 506 verses), the Daily (weekly and monthly) Tehillim days and Hoshana Rabbah's Psalms. Last
  fix: R-SHEWA-ARTICLE.

## 2026-12-10 reference batch 74: the first batch of the verify plan, five whole readings, each in its melody (speech; shots/b74, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, All Readings, the default range 20-Nov.-2025 .. 30-Dec.-2027 (capture day 10-Dec-2026),
a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), the melody set in What you hear
(*-style.png), toolbar Play from the first tab's w1 to the end. Gate: tests/corpus/speak-b74.test.ts (copies in
tests/fixtures/golden/b74-*.txt). Each is opened from the row and line its *-picker.png shows (rowOptions; the row's lines
and its neighbours in the default range are asserted as the shots list them).
- **1 Sukkot 26-Sep-2026 > 1-Oct-2026 "Diaspora - Shabbat Day 1"**, Moroccan (Idelsohn) (Lev 22:26-33, 23:1-3, 4-8,
  9-14, 15-22, 23-32, 33-44, Maftir Num 29:12-16; 106,633 B, 0-2679, 57 verse ends): exact at the first run. Status bar
  "(LEV 22:26) Trope: MA'ARIKH".
- **2 Acharei+K'doshim 25-Apr-2026 "Shabbat afternoon (Emor)"**, Schubert (Lev 21:1-6, 7-12, 13-15; 28,011 B, 0-733, 15
  verse ends). Status bar "(LEV 21:1) Trope: MAPACH". The README's +3 marks (our call 0..730): the extent is the shots'
  (picker Details and tabs Lev 21:1-6, 7-12, 13-15, as ours), so not a picker issue; two sung differences, each fixed by a
  general rule (red first, both seen red in speak-b74):
  - Lev 21:4 L:/H"73XAL./O75W00 (marks 158-160): the tipcha's three notes on `H EY` carry no `'` (the silluq's `L 'O`
    does); ours stressed both. **R-TIPCHA-SILLUQ** (stress.ts S4k): a tipcha before its word's silluq is secondary in every
    book (it was Psalms only, the tarcha). The data's other two such words, Num 15:21 and Hos 11:6, are not captured.
    docs/EXCEPTIONS.md E14.
  - Lev 21:10 (AL-RO)$/O74W05]+ (marks 459-465, the +3): the original sings Schubert's MUNACH_LEGARMEH DEFAULT
    (`^g8 f12 g12 a12 f12 g8`: `AH L | R O | SH 'O`, five notes on the stressed syllable) though the word is in the
    PASHTA's group; ours sang MUNACH (one note a syllable). **R-LEGARMEH-HINT** (tropeNames.ts legarmehName): a paseq the
    data writes `05]+` makes its munach a legarmeh in any group. Survey (validation index, every captured style): every
    captured UNHINTED munach + paseq outside a revia group sings MUNACH (Gen 1:21 PAZER in 10 styles, Num 11:26, 32:29,
    32:33, Deu 5:8, 7:1, Lev 23:20, Gen 37:22, 42:21, 43:11, Exo 34:6, Est 9:9, Gen 39:10, Isa 66:19-20, Zec 4:2), so the
    REVIA rule stays; Ruth 1:2 (the same shape, no hint) is captured only in the Ruth styles, whose legarmeh and munach
    defaults are the same notes. `05]+` is on three words (Lev 21:10, Lev 10:6, Gen 28:9); the one `05]-` (Isa 42:5, a
    revia group) is not applied. A "before a mahpach" rule fits Lev 21:10 too; Gen 28:9 separates them (tt-fbws).
    docs/EXCEPTIONS.md E15.
  Byte for byte after both. The full suite stays green (no other capture changes).
- **3 B'har 22-May-2027 "Shabbat"**, Moroccan (Idelsohn) (Lev 25:1-13, 14-18, 19-24, 25-28, 29-38, 39-46, 25:47-26:2,
  Maftir 25:55-26:2; 108,034 B, 0-2730, 60 verse ends): exact at the first run. Status bar "(LEV 25:1) Trope: SHOFAR
  M'HUPAKH".
- **4 Acharei 1-May-2027 "Haftarah: Sephardim"**, Kreinces (Haftarah) (Eze 22:1-16, one tab "Section 1"; 26,170 B, 0-675,
  16 verse ends): exact at the first run. Status bar "(EZE 22:1) Trope: MERCHA". The first haftarot x Kreinces speech
  capture.
- **5 B'har+B'chukotai 9-May-2026 "Shabbat afternoon (B'midbar)"**, Common Melody (Num 1:1-4, 5-16, 17-19; 26,831 B,
  0-702, 19 verse ends): exact at the first run. Status bar "(NUM 1:1) Trope: KADMA".
- Reds: each golden against Moses Gaster, Acharei's haftarah against its "Haftarah: Ashkenazim" line, the two afternoons
  in each other's melody (Schubert <-> Common Melody). The first lev x Schubert speech capture.
- Validation index regenerated: 563 -> 592 of 1075 verified (by capture 271 -> 297; verses 2859 -> 2971), +29 as the
  request expected; pins red on main's index, green on the new one. The shewa batch's equality pin (563) made a floor.

## 2026-12-10 reference batch qa2: a -u ending before a maqaf (speech; shots/qa2, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch, defaults (Accent blank). A custom reading, type Haftarah, Reading 1 =
1KI8:50-8:50 (the only field set), Open, "Ashkenazic - Common Melody", toolbar Play from w1.
Golden tests/fixtures/golden/qa2-1-1ki8_50.txt; gate tests/corpus/speak-qa2.test.ts.
| # | range | marks | the word asked about | original | ours before | now |
|---|---|---|---|---|---|---|
| 1 | 1KI8:50-8:50 | 0..65 (2589 B) | P.F$:(W.-B/F92K:, marks 28-30 | `[P O<245>][SH AX<82>][U<245>]` | the same | byte for byte, no change |
- **Settles the open boundary of docs/EXCEPTIONS.md E2.** R-QAMATS-SHEWA-U tests the whole word: a -u ending before a
  maqaf is not the word's end, so the qamats stays qatan (`P O`). Our Q1u already read it so; no engine change.
  - Red control: the same letters without the maqaf (P.F$:(W.) read `AH`, so the maqaf is the boundary (speak-qa2).
  - The other two words of that shape, 2Sa 7:23 HFL:K75W.- and Eze 36:5 NFT:N75W.-, read `O` by the same rule
    (uncaptured).
- Gates: speak-qa2 (new), speak-qa1, syllables-qamats-psalms.
- Validation index regenerated after the rebase onto b74: 592 of 1075 verified (unchanged; by capture 297), verses
  2971 -> 2972 (1Ki 8:50, the Haftarah range 1KI8:50-8:50 captured whole, `all` in Common Melody). The only difference
  from main's index is that verse and that range.

## 2026-12-10 The last sung known diffs of the Syrian Psalms: eight verses fixed (no reference batch; tt-ev7j)
The m5 ratchet's sung diffs in ps-book2, m506-book4 / m506-ps106 and ps-book5 (Sephardic - Syrian), each fixed by a
named rule under CLAUDE.md's high bar. The evidence is every unit of the five whole-book goldens (all 150 Psalms): for
each, the context we pick, whether its marks match, and for every A6-assimilated unit whether the golden wants A6 (the
unit built with A6 and without; 2,005 units where the two differ). Each rule changes exactly its verses in the whole of
Psalms (rule off against all on), so each has a docs/EXCEPTIONS.md entry. Over every manifest golden the captured
(golden, verse) set gains these 9 and loses none. Gate: tests/corpus/melody-psalms-groups.test.ts (positive controls on
the golden marks; the 8 verses red on main and green here; 6 captured controls of the same shapes green on both).
- **R-A6-OLEH-SHALSHELET** (events.ts, E16): in Tehillim an OLEH and a SHALSHELET without paseq (sung as conjunctives) do
  not assimilate the next unit. 50:23 Y:75KA60B.:DF71N/:NIY the yored's upbeat `B AX<122,174>` (ps-book2 4567; ours
  `<82>`), 137:9 W:/NIP."64C after the shalshelet `V AX<122,147>` (ps-book5 13445). No captured unit after either
  sings A6; the tarcha (220 units) and the illuy (23) do assimilate. An empty yored (68:20 60YO71WM) is no longer looked
  past: it assimilates the REVIA after it (R-A6-YORED).
- **R-A6-SILLUQ-WORD** (events.ts, E17): a conjunctive on the silluq's own word does not assimilate it. 106:39
  B.:/MA71(AL:L"Y/HE75M `AL AH<326> | L AX<82> | L EY<326>` (m506-book4 8451-8453, m506-ps106 the same), where the
  same word's ETNACHTA in 106:29 sings A6, as do 224 captured silluqs after a conjunctive on the word before.
- **R-A6-POSTCHATEF** (A11b widened, E21): a post-tonic hataf counts as a post-tonic vocal shewa does. 69:15
  W./MI/M.A73(:AMAQ."Y the tarcha's upbeats `U<489> | M IY<489>` (ps-book2 12910-12911; ours 652).
- **R-GROUP-PAST-YORED** (units.ts, E19): the units before an oleh take their TROPE_GROUP from the head after the yored.
  42:5 (AD-B."71YT MERCHA TROPE_GROUP=REVIA `B 'EY<326,147>` (ps-book2 602; DEFAULT sang 165). The other three merchas
  before an oleh (15:5, 35:10, 74:9) stay DEFAULT: MERCHA has no TROPE_GROUP context for the head after their yored.
- **R-TARCHA-NEAR** (units.ts, E20): a tarcha is in the silluq's SOF_PASUK group only with the silluq next or one
  conjunctive on. 125:3 LO)-YI$:L:X73W. DEFAULT `L O<326> | Y IY<326> | L AX<82> | CH 'U<326>` (ps-book5 10123-10126).
- **R-MUNACH-DECHI-LEGARMEH** (units.ts, E18): R-MUNACH-DECHI-WORD does not take its group from a legarmeh after the
  dechi. 137:7 13HF/)O74M:RI25YM before (F70RW.05 sings MUNACH BEFORE=DECHI, its d8 truncated: `H AH<326,165> | AL
  O<326,174>` (ps-book5 13384-13385). The six before a MUNACH (94:7, 98:6, 106:28 …) are unchanged.
- **R-DECHI-SHEWA-OWN** (stress.ts, E8): a dechi with no companion on a letter with a shewa leaves the word its last-vowel
  stress. 118:16 13Y:HWFH `AL A1 | D O<326> | N 'AH<652>Y` (ps-book5 4729-4731). E7's telisha gedola (Eze 36:4) keeps
  R-NAME-PREPOS-FIRST; the accent is the written feature that tells the two names apart.
- Gates: the m5 ratchet keeps only Ps 16:5 (E1, kept per-word); the test matrix calls Books 2, 4 and 5 and Psalm 106
  byte for byte.
- Validation index regenerated: 592 -> 617 of 1075 verified (by capture 297 -> 306; verses 2972); every Syrian Tehillim
  reading holding one of the eight verses gains it (Books 2, 4 and 5, the Daily Tehillim days, Hoshana Rabbah); Psalms
  42, 50, 69, 106, 118, 125 and 137 Verified in Syrian, every verse. Pins red on main's index, green on the new one. Last
  fix: R-A6-OLEH-SHALSHELET.

## 2026-12-10 reference batch qa3: the shewa'd vav before a quiescent alef, and the ±year buttons from a Rosh Chodesh row (speech and picker; shots/qa3, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per item, defaults (Accent blank).
- **Item 1, GEN45:14-45:14**: a custom reading, type Torah, Rishon = the verse (the only field set), Open, "Ashkenazic -
  Common Melody", toolbar Play from w1 to the end: marks 0..45, 1835 B, 1 verse end. Golden
  tests/fixtures/golden/qa3-1-gen45_14.txt; gate tests/corpus/speak-qa3.test.ts.
  - (AL-CAW.:)R"71Y is sung `[VV<0,138>AX<82,138>JH<10,> ][R <0,207>'EY<326,207>-]` (marks 11-12): the quiescent alef
    stays with the shewa'd vav, `V AX JH | R EY`. Ours (R-SHEWA-OPEN as shipped in 523cd60) was `V AX | JH R EY`: the
    gate was red at mark 11 on main and is byte for byte now.
  - **R-SHEWA-OPEN restated** (syllabify.ts lettered; docs/EXCEPTIONS.md E11, tt-le55 closed): a vocal shewa's
    syllable does not close on a sounded letter. The vowelless letters after it open the next syllable from the first
    letter that is not a quiescent alef; a quiescent alef right after the shewa stays its coda. Words changed against
    main: Gen 45:14 (captured) and Jud 5:30 L:/CAW.:)R"71Y (the same stem, uncaptured). Ps 34:10 and 1Sa 12:24 Y:R74)W.
    keep the resh moved (ps-book1 14300-14301 byte for byte). The goldens' only `AX` mark with a coda is now qa3-1 mark
    11's `JH<10,>`.
- **Item 2, the ±year buttons** (clock 10-Dec-2026 05:48 UTC, Wine 12/10/2026; All Readings, Annual). Session 1: open,
  −year, −year; session 2: a fresh relaunch, +year, +year. Gate tests/corpus/picker-qa3.test.ts.
  | shot | range | selected row (option) | ours before |
  |---|---|---|---|
  | a, d open | 20-Nov.-2025 .. 30-Dec.-2027 | Rosh Chodesh Tevet 10/11-Dec-2026 (Chanukah Day 6) | the same |
  | b −1 | 20-Nov.-2024 .. 30-Dec.-2026 | Rosh Chodesh Kislev 21-Nov-2025 (Rosh Chodesh) | 3-Sept.-2024 .. 13-Oct.-2026, Rosh Hashanah 5786 |
  | c −2 | 2-Nov.-2023 .. 11-Dec.-2025 | Rosh Chodesh Kislev 1/2-Dec-2024 (Rosh Chodesh) | 14-Sept.-2023 .. 23-Oct.-2025, Rosh Hashanah 5785 |
  | e +1 | 12-Sept.-2026 .. 21-Oct.-2028 | Rosh Hashanah 2/3-Oct-2027 (Shabbat Rosh Hashanah Day 1-Holiday Melody) | 10-Dec.-2026 .. 18-Jan.-2029, Rosh Chodesh Tevet 30-Dec-2027 |
  | f +2 | 2-Sept.-2027 .. 11-Oct.-2029 | Rosh Hashanah 21/22-Sep-2028 (Rosh Hashanah Day 1-Holiday Melody) | 29-Nov.-2027 .. 7-Jan.-2030, Rosh Chodesh Tevet 18-Dec-2028 |
  - **R-YEAR-RC** (picker.ts stepYear): a Rosh Chodesh row has no counterpart a year on or back.
    - "+ year" goes to 1 Tishrei of the row's Hebrew year + 1 and selects Rosh Hashanah (R-YEAR-NO-MATCH-TISHREI), even
      when the same Rosh Chodesh is listed a year on (Rosh Chodesh Tevet 30-Dec-2027, Thu/Fri). b60's Rosh Chodesh Adar
      II 9-Mar-2027 (Israel) went there too. Rosh Hashanah then matches itself a year on (f).
    - "− year" centres the range on the row's day one calendar year back (10-Dec-2026 → 10-Dec-2025; 21-Nov-2025 →
      21-Nov-2024) and selects the Rosh Chodesh row nearest that day, without re-centring on it (b: Kislev 21-Nov-2025,
      19 days before; Tevet 5786 lies in Chanukah on Sat/Sun and is not listed. c: Kislev 1-Dec-2024, 10 days after).
    - UNVERIFIED: a calendar year against 365 days (no 29 February in either step); "nearest Rosh Chodesh" against
      "same label, else nearest" (both fit b and c); the asymmetry itself is observed, not explained.
  - Settles tt-6rrw (closed): b73-2's 2-Nov.-2023 .. 11-Dec.-2025 is the −2 range, and speak-b73 now takes it from
    pickerRange(10-Dec-2026, -2) instead of pinned dates.
- Validation index regenerated after the rebase onto b74, qa2 and the Psalms melody fix (tt-ev7j): 617 of 1075 verified
  (unchanged; by capture 306), verses 2972 -> 2973 (the Torah range GEN45:14-45:14 `all` in Common Melody, captured whole). Every other capture gate stays
  byte for byte (the full suite). Last fix: R-SHEWA-OPEN (the alef kept with the shewa, Genesis 45:14).

## 2026-12-10 reference batch 75: batch 2 of the verify plan, five whole readings, each in its melody (speech; shots/b75, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, All Readings, the default range 20-Nov.-2025 .. 30-Dec.-2027 (clock 10-Dec-2026), a
fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), the melody set in What you hear
(*-style.png), toolbar Play from the first tab's w1 to the end. The planner's b76. Gate: tests/corpus/speak-b75.test.ts
(copies in tests/fixtures/golden/b75-*.txt). Each is opened from the row, cycle and line its *-picker.png shows
(rowOptions; the row's lines are asserted as the shots list them, a long haftarah label as far as the shot shows it),
and the rows around each pick in the default range are pinned to the capture day.
- **1 Acharei 1-May-2027, cycle "Triennial reading - year 2" (set by hand, checked in Details), "Shabbat Triennial year
  2"**, Moroccan (Idelsohn) (Lev 17:1-7, 8-12, 13-16, 18:1-5, 6-21, 22-25, 26-30, Maftir 18:26-30; 90,337 B, 0-2263, 51
  verse ends): exact at the first run. Lines: Shabbat Triennial year 2, Shabbat afternoon (K'doshim), Weekday, Haftarah:
  Ashkenazim, Haftarah: Sephardim. Status bar "(LEV 17:1) Trope: MA'ARIKH".
- **2 Vayakhel+P'kudei 14-Mar-2026 "Shabbat afternoon (Vayikra)"**, Common Melody (Lev 1:1-4, 5-9, 10-13; 29,099 B,
  0-758, 13 verse ends): exact at the first run. Lines: Shabbat HaChodesh, Shabbat afternoon (Vayikra), Weekday and six
  Shabbat HaChodesh haftarot. Status bar "(LEV 1:1) Trope: TIPCHA".
- **3 Tzav 28-Mar-2026 "Shabbat afternoon (Sh'mini)"**, Common Melody (Lev 9:1-6, 7-10, 11-16; 33,196 B, 0-860, 16 verse
  ends): exact at the first run. Status bar "(LEV 9:1) Trope: PASHTA".
- **4 Ki Tissa 7-Mar-2026 "Shabbat afternoon (Vayakhel)"**, Common Melody (Exo 35:1-3, 4-10, 11-20; 34,058 B, 0-880, 20
  verse ends): exact at the first run. Status bar "(EXO 35:1) Trope: MUNACH".
- **5 B'chukotai 29-May-2027 "Shabbat"**, Moroccan (Idelsohn) (Lev 26:3-5, 6-9, 26:10-46, 27:1-15, 16-21, 22-28, 29-34,
  Maftir 27:32-34; 151,626 B, 0-3805, 81 verse ends). Status bar "(LEV 26:3) Trope: TARCHA". The marks matched but
  the golden is 2 chars longer than our 151,624: a sung difference in exactly two places, the book's last verse Lev 27:34
  at the end of Sh'vi'i (marks 3662-3666) and again at the end of the Maftir (3800-3804). Its closing clause B.:/HA90R
  SIYNF75Y00 is sung TIPCHA `^f10 g8` and SILLUQ `^a8 g2`, `[B <0,174>AX<122,174> ][H <0,196>'AH<326,196>R <0,196> ]
  [JH<326,>-][S <0,220>IY<326,220> ][N <0,196>'AH<1304,196>Y <0,196>.]`; we sang the DEFAULTs `^b-8 a8` and `^g8 ^C8
  a4` (`B AX<122,233> | H 'AH<326,220>R | S IY<326,261> | N 'AH<652,220>Y`), as at every other aliyah end of the
  reading (Shishi's end 27:28, marks 3428-3430, sings the DEFAULT silluq in the golden too). The original's notes are
  this style's TROPE_GROUP="END_OF_BOOK" contexts. **R-GROUP-BOOK-END** (context.ts, units.ts eobCarry): unlike
  TROPE_GROUP="END_OF_ALIYAH" (R-GROUP-ALIYAH, reference b45-3: never holds), TROPE_GROUP="END_OF_BOOK" holds in the closing
  extent of the verse that ends its book (B1's extent), not where END_OF_BOOK is only carried into the next part (B2,
  UNVERIFIED, left out as END_OF_CHAPTER is at R-EOC-CARRY). The 2 chars are the two silluq durations, 1304 for 652.
  - Red/green: the b75-5 byte gate is red on the old engine (first difference mark 3662), green with the rule; a
    counterfactual with the style's TROPE_GROUP="END_OF_BOOK" contexts removed is red at 3662 with the DEFAULTs.
  - Reach: Moroccan (Idelsohn) Torah holds the data's only TROPE_GROUP="END_OF_BOOK" contexts (MERCHA, TIPCHA, SILLUQ;
    its MERCHA and TIPCHA ones have the TROPE_GROUP="SOF_PASUK" notes), so the rule changes the closing clause of the
    five Torah book ends (Gen 50:26, Exo 40:38, Lev 27:34, Num 36:13, Deu 34:12) in that style only, and the tutor's
    `]B` phrases in it (UNVERIFIED, no capture). No other captured Idelsohn reading holds a book end; every other
    gate stays byte for byte (the full suite). Not a one-off by the EXCEPTIONS bar (a style-wide rule over every book end).
- Reds: each golden against Moses Gaster, Acharei's golden against its Triennial year 3 and Annual "Shabbat" lines, the
  three afternoons against Binder Mod 2, B'chukotai against Common Melody.
- Validation index regenerated after the rebase onto b74, qa2, qa3 and the Psalms melody fix: 617 -> 645 of 1075
  verified (by capture 306 -> 323; verses 2973 -> 3143), +28 as the request expected (577 -> 605 on its base); pins red on
  main's index, green on the new one. Acharei "Shabbat Triennial year 2" 46/46 and
  B'chukotai "Shabbat" 78/78 by capture in Moroccan (Idelsohn); Vayakhel+P'kudei "Shabbat afternoon (Vayikra)" 13/13,
  Tzav "Shabbat afternoon (Sh'mini)" 16/16 and Ki Tissa "Shabbat afternoon (Vayakhel)" 20/20 in Common Melody.

## 2026-12-10 reference batch qa4: the paseq hints and a tipcha before its silluq (speech; shots/qa4, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank). A custom reading, Reading 1
(Rishon) = the one verse (the only field set), Open, the melody set in What you hear (*-style.png), toolbar Play from w1.
Goldens tests/fixtures/golden/qa4-*.txt; gate tests/corpus/speak-qa4.test.ts.
| # | range (type) | melody | marks | the word asked about | original | ours before | now |
|---|---|---|---|---|---|---|---|
| 1 | GEN28:9-28:9 (Torah) | Schubert | 0..68 (2683 B) | )E75T-MFX:ALA74T05]+, marks 24-31 | MUNACH_LEGARMEH: `EH \| M AH \| CH A1` on g, `L 'AH` f g a f g, then the paseq pause | the same | byte for byte, no change |
| 2 | ISA42:5-42:5 (Haftarah) | Common Melody | 0..77 (3012 B) | HF/)"74L05]-, marks 8-9 | plain MUNACH: `H AH<326,165> \| JH 'EY<326,220>L`, then the 326 ms paseq pause | MUNACH_LEGARMEH (the revia rule; first differing mark 9) | byte for byte after the fix |
| 3 | NUM15:21-15:21 (Torah) | Common Melody | 0..34 (1421 B) | L:/DORO73T"Y/KE75M00, marks 27-33 | the tipcha's `R O` notes carry no `'`; the silluq's `CZ 'EH` does | the same | byte for byte, no change |
- **Settles docs/EXCEPTIONS.md E15 (R-LEGARMEH-HINT).** Gen 28:9's hinted munach + paseq is in the AZLA group and the
  next word is B.AT-YI$:MF("63)L, a kadma. It sings the legarmeh, so the `05]+` decides. The competing hypothesis, "a
  munach + paseq before a mahpach is a legarmeh", is refuted: it predicts a plain munach here.
- **The converse, `05]-` (R-LEGARMEH-HINT, item 2):** the data's one `05]-`, Isa 42:5, is in a REVIA group, where an
  unhinted munach + paseq sings MUNACH_LEGARMEH. Common Melody (Haftarah) has a MUNACH_LEGARMEH (`a D D- D E D`) that
  differs from its MUNACH (`a D`), and the original sings the plain MUNACH. So a paseq written `05]-` keeps its unit's base
  trope in any group (tropeNames.ts legarmehName; red first at mark 9). `]+` means "a legarmeh", `]-` "not a legarmeh".
- **Settles E14 (R-TIPCHA-SILLUQ) outside Leviticus:** Num 15:21 in Common Melody, byte for byte at the first run. Hos
  11:6, the data's third such word, stays uncaptured.
- Reds (speak-qa4): each golden in the other melody (Schubert <-> Common Melody); each rule's feature taken from the data
  (Gen 28:9 without the `]+` sings MUNACH, Isa 42:5 without the `]-` sings the legarmeh figure from mark 9, Num 15:21
  without the silluq's 75 stresses the tipcha's `R 'O` at mark 29).
- Gates: speak-qa4 (new), speak-b74.
- Validation index regenerated after the rebase onto qa3, the Psalms melody fix and b75: 645 of 1075 verified (unchanged;
  by capture 323), verses 3143 -> 3146 (the three ranges captured whole: GEN28:9-28:9 in Schubert, NUM15:21-15:21 and
  ISA42:5-42:5 in Common Melody, `all`); nothing else moved. Floor pins raised. Last fix: R-LEGARMEH-HINT (the `05]-`
  converse, Isaiah 42:5).

## 2026-12-10 reference batch 76: batch 3 of the verify plan, six whole readings (speech; shots/b76, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, All Readings, a fresh launch per capture, defaults (Accent blank), every tab ticked, the
melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Goldens
tests/fixtures/golden/b76-*.txt; gate tests/corpus/speak-b76.test.ts. The reference called each a size match; the gate holds
each byte for byte.
| # | row > line (range) | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | Pesach 2-Apr-2026 > "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17)" (default) | Moses Gaster | 0..1130 | 42,920 | byte for byte |
| 2 | Pinchas 4-Jul-2026 > "Shabbat afternoon (Mattot)" (Num 30:2-17, default) | Common Melody | 0..950 | 36,444 | byte for byte |
| 3 | M'tzora 17-Apr-2027, "Triennial reading - year 1" > "Shabbat Triennial year 1" (Lev 14:1-32) | Moroccan (Idelsohn) | 0..1870 | 74,164 | byte for byte |
| 4 | Mattot 19-Jul-2014 > "Shabbat afternoon (Masei)" (Num 33:1-10; "− year" ×12) | Landau | 0..514 | 19,644 | byte for byte |
| 5 | Tazria+M'tzora 29-Apr-2028 > "Haftarah" (2Ki 7:3-20; "+ year" ×1) | Common Melody | 0..1510 | 58,143 | byte for byte |
| 6 | Vayeilech 27-Sep-2025 > "Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur" (Hos 14:2-10, Joel 2:11-27, Mic 7:18-20; "− year" ×1) | Moses Gaster | 0..1697 | 64,976 | byte for byte |
- **Picker, R-RKS-SHABBAT-CHM (new; picker.ts rowOptions).** b76-1-picker.png shows "Megillah readings (Pesach)"
  "Shir HaShirim" under Pesach 2026's haftarot; we listed no Ruth/Kohelet/Shir HaShirim on any holiday row
  (R-RKS-NOT-LISTED, which had left Pesach UNVERIFIED). Rule: a holiday row lists its Ruth/Kohelet/Shir HaShirim option when
  one of its days is an intermediate day on Shabbat (Pesach 4-Apr-2026); Shavuot (b60) and Sukkot 2026 (m7 r5) have none.
  "Pesach always, the others never" fits the same shots: tt-arja asks for Sukkot 7-Oct-2025 (our rule lists Kohelet) and
  Pesach 13-Apr-2025 (lists no Shir HaShirim). m7-picker's UNREACHABLE loses Pesach #40 and Sukkot #33.
- **Picker, the year presses.** One "+ year" (12-Sept.-2026..21-Oct.-2028) and one "− year" (20-Nov.-2024..30-Dec.-2026)
  from 10-Dec-2026 match R-YEAR-RC. Twelve "− year" presses show 7-Sept.-2013..17-Oct.-2015 (centre 27-Sep-2014,
  Ha'azinu 5775); ours keep Rosh Chodesh Kislev selected at every press and end at 23-Oct.-2013..2-Dec.-2015. Presses 3-11
  were not recorded: tt-ar8h, an it.fails pin. Picker only; Mattot 19-Jul-2014 is in both ranges, and the Julys from 2015
  list Mattot+Masei combined (as the README says).
- Reds (speak-b76): each golden in a neighbour melody (Gaster <-> Common Melody); neighbour lines (Pesach's
  EZE36:37-37:17 haftarah, Vayeilech's Hertz haftarah, M'tzora's Annual "Shabbat"; its triennial year 2 reads the same
  verses and sings the same string); the Pesach row without its Shabbat intermediate day lists no Shir HaShirim.

## 2026-12-10 reference batch qa5: Tehillim by Chapter 25 played whole (speech; shots/qa5, SHA256SUMS checked; tt-wbom)
TT6 6.0.422 under Wine, a fresh launch, defaults. Tehillim > Tehillim by Chapter > "Tehillim Chapter 25" (PSA25:1-25:22),
Sephardic - Syrian (the default), one tab "Ch. 25", toolbar Play from the first word: marks 0..550, 21,523 B, 22 verse
ends. Golden tests/fixtures/golden/qa5-1-psa25.txt; gate tests/corpus/speak-qa5.test.ts. **Byte for byte at the first run.**
- **The question (tt-wbom): does 25:1, opening the reading, sing as it does inside the by-Book capture?** No. Opening the
  call, 25:1 L:/DFWI83D = has the one-word first stich's empty note `[<0,147>'<326,147><0,147> ]` at mark 5, after the
  stich's rest; inside ps-book1 (25:1 at marks 9801-9817) the same verse has none, and its marks after the stich are the
  opening's one mark earlier. This is R-PSALM-EMPTY-SYL at a call's start (units.ts joinEmptyStich), now seen on a whole
  chapter Play. So the "Tehillim by Chapter~N" badges of 26, 27, 28, 34, 35, 37, 98, 103, 138 and 144 (m-1: their first
  verse matched only inside a by-Book capture) are right to differ there; they wait on captures of their own. Red: with
  25:1's bare `=` taken out of the data, first differing mark 5.
- Validation index regenerated after b76 and qa5: 645 -> 670 of 1075 verified (by capture 323 -> 342), verses 5676 -> 5774.
  Tehillim by Chapter 25 is Verified by capture, 22 of 22 (was 21 of 22). Floor pins raised. Last fix unchanged (the
  picker rule is not audible; acknowledged).

## 2026-12-10 reference batch 77: batch 2 of the verify plan (b77), five whole readings (speech; shots/b77, SHA256SUMS checked)
TT6 6.0.422 under Wine, All Readings, the default range 20-Nov.-2025..30-Dec.-2027, a fresh launch per capture, defaults
(Accent blank), every tab ticked, the melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to
the end. Diaspora but item 2 (In Israel). Goldens tests/fixtures/golden/b77-*.txt; gate tests/corpus/speak-b77.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | T'rumah 21-Feb-2026 > "Shabbat: Shlishi at Exodus 25:31" (Exo 25:1-27:19 in eight) | Moroccan (Idelsohn) | 0..4454 | 176,885 | byte for byte |
| 2 | Sh'mini Atzeret 3-Oct-2026 (In Israel) > "Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad" (Jos 1:1-18) | Moses Gaster | 0..1357 | 51,938 | byte for byte after R-BARE-ALEF-SHUREQ (ours 51,945) |
| 3 | Sh'mot 10-Jan-2026 > "Shabbat afternoon (Va'eira)" (Exo 6:2-13 in three) | Moses Gaster | 0..673 | 26,246 | byte for byte |
| 4 | Sh'mot 10-Jan-2026 > "Haftarah: Sephardim" (Jer 1:1-2:3) | Rosowsky | 0..1292 | 49,574 | byte for byte after R-SHUREQ-SHEWA-CONJ (ours 0..1291, 49,544) |
| 5 | Noach 17-Oct-2026 > "Haftarah: Sephardim and Chabad" (Isa 54:1-10) | Common Melody | 0..528 | 20,329 | byte for byte |
- **2, the 7 characters: R-BARE-ALEF-SHUREQ (new; syllabify.ts Q2r and lettered; docs/EXCEPTIONS.md E23).** Jos 1:12
  W:/LF/R75)W.B"NIY: the golden sings `L AH | R JH U` (marks 797-798), ours `L O R | JH U`. The resh has no vowel sign
  at all (the text writes no shewa); it opens the alef-shureq syllable, and the qamats before it, now in an open
  syllable, is gadol. Rule: a letter with no vowel sign, no dagesh and not ) H W Y, inside its sub-word, right before a
  vowelless alef and its shureq, joins that syllable's onset; a qamats before it is gadol. Reach: the gentilic re'uveni,
  seven words (Num 26:7, 34:14; Deu 3:12, 3:16, 4:43, 29:7; Jos 1:12); a mater yod keeps its place (yavi'u).
- **4, the extra mark: R-SHUREQ-SHEWA-CONJ (new; syllabify.ts W6u; docs/EXCEPTIONS.md E22).** Jer 1:19 W:/LO)-Y74W.K:LW.:
  the golden sings `Y 'U | CZ AX<61> | L U` (marks 1086-1088), ours `Y 'U CZ | L U`, so every later mark was one short;
  the conjunction's upbeat then compresses one more step (`V AX<82>`, mark 1084, ours 122). Rule: outside Psalms a stem
  shureq stressed by a conjunctive (74, 71, 93) before a bare shewa and a plain letter makes the shewa vocal, as W6q does
  for such a qamats (R-QAMATS-SHEWA-CONJ). Reach: Jer 1:19 alone.
- Reds (speak-b77): each golden in a neighbour melody (Gaster <-> Common Melody); neighbour lines (T'rumah's "Shabbat
  afternoon (T'tazaveh)", the Sephardim Simchat Torah-Israel haftarah, Sh'mot's Ashkenazim haftarah); Jos 1:12 with its qamats
  hinted qatan differs at mark 797; Jer 1:19 with the shewa hinted silent is one mark short from 1084.
  T'rumah's "Shabbat: Shlishi at Exodus 26:1" sings the same string as item 1 (the same verses, split at another
  place; a toolbar Play shows no tab split), so item 1 verifies that line too.
- Validation index regenerated after b77 and qa6: 670 -> 693 of 1075 verified (by capture 342 -> 358), verses 5774 ->
  5921 (the plan's 692, plus T'rumah's "Shlishi at Exodus 26:1"). Floor pins raised (red on main's index). Last fix:
  R-BARE-ALEF-SHUREQ.

## 2026-12-10 reference batch qa6: twelve "− year" presses, and the Megillah lines of Sukkot and Pesach 2025 (picker; shots/qa6, SHA256SUMS checked)
TT6 6.0.422 under Wine, clock 12/10/2026, Diaspora, All Readings, Annual. Gate tests/corpus/picker-qa6.test.ts.
- **Item 1, the twelve presses** (qa6-1-press00..12.png). Ours matched presses 0-2 and left the trail at press 3 (ours
  Rosh Chodesh Kislev 14-Nov-2023 at every press after, ending at 23-Oct.-2013..2-Dec.-2015). Every press now matches:
  | press | range | selected row |
  |---|---|---|
  | 00 | 20-Nov.-2025 .. 30-Dec.-2027 | Rosh Chodesh Tevet 10/11-Dec-2026 |
  | 01 | 20-Nov.-2024 .. 30-Dec.-2026 | Rosh Chodesh Kislev 21-Nov-2025 |
  | 02 | 2-Nov.-2023 .. 11-Dec.-2025 | Rosh Chodesh Kislev 1/2-Dec-2024 |
  | 03 | 27-Aug.-2022 .. 5-Oct.-2024 | Rosh Hashanah 16/17-Sep-2023 |
  | 04 | 6-Sept.-2021 .. 16-Oct.-2023 | Ha'azinu 8-Oct-2022 |
  | 05-12 | 29-Aug.-2020 .. 8-Oct.-2022, …, 7-Sept.-2013 .. 17-Oct.-2015 | Ha'azinu 18-Sep-2021, 26-Sep-2020, 12-Oct-2019, 22-Sep-2018, 23-Sep-2017, 15-Oct-2016, 26-Sep-2015, 27-Sep-2014 |
  - **R-YEAR-RC-NO-DATE (new; picker.ts stepYear).** Press 2→3: "− year" from a Rosh Chodesh row whose first day has no
    Hebrew date a year back is R-YEAR-NO-MATCH-TISHREI: Rosh Chodesh Kislev 1-Dec-2024 opens on 30 Cheshvan 5785, and
    5784's Cheshvan has 29 days, so the range centres on 1 Tishrei 5784 (Rosh Hashanah 16-Sep-2023). Presses 0→1 (30
    Kislev 5787 → 5786 has it) and 1→2 (1 Kislev) keep R-YEAR-RC (the calendar year back, the nearest Rosh Chodesh
    selected). b60's Rosh Chodesh Adar II (no Adar II a year on) is the same failure. "+ year" from a Rosh Chodesh row
    stays Tishrei whatever the date (qa3 e: 30 Kislev 5788 exists).
  - **R-YEAR-SHABBAT-HOLIDAY (new; picker.ts stepYear).** Press 3→4: Rosh Hashanah 16-Sep-2023 is a Shabbat with no
    parsha row of its own, and Rosh Hashanah a year back (26-Sep-2022) is a Monday. "− year" centres the range on that
    Rosh Hashanah (the same-label rule) but the list selects Ha'azinu 8-Oct-2022: the parsha rule applied to the first
    parsha row after the selected one (Ha'azinu 23-Sep-2023). The first form (any holiday whose first day is a Shabbat)
    went red on two older captures, which fix its conditions: b60 x-rcadar2-3 (Rosh Hashanah 2-Oct-2027, a Shabbat, −year
    → Rosh Hashanah 12-Sep-2026, also a Shabbat, selected) and b17 (Chanukah 5-Dec-2026, a Shabbat that has its
    Vayeishev row, stays Chanukah). "+ year" from a Shabbat Rosh Hashanah selects Rosh Hashanah (qa3 f: 2-Oct-2027 →
    21-Sep-2028, a Thursday). UNVERIFIED beyond Rosh Hashanah: tt-n3ht asks for "− year" from Yom Kippur 12-Oct-2024 (a
    Shabbat; the rule centres on Yom Kippur 25-Sep-2023, a Monday, and selects B'reisheet 14-Oct-2023).
  - Presses 4→12: the parsha rule (reference b22), Ha'azinu a year back each time. Closes tt-ar8h (b76 item 4's range; the
    it.fails pin in speak-b76 is now a plain test). tt-9ucd stays open: no press crosses a 29 February on a Rosh Chodesh
    step, and presses 1 and 2 fit "nearest Rosh Chodesh" and "same label, else nearest" alike.
- **Item 2, the Megillah lines: R-RKS-LATER-SHABBAT (replaces R-RKS-SHABBAT-CHM; picker.ts rowOptions).** Sukkot
  7-Oct-2025 > 12-Oct-2025 lists "Megillah readings (Sukkot)" "Kohelet/Ecclesiastes" (its Shabbat 11-Oct-2025 is the
  fifth day, "Intermed. Day 3 - Shabbat"); Pesach 13-Apr-2025 > 20-Apr-2025 lists "Shir HaShirim" though its only Shabbat,
  19-Apr-2025, is the seventh day ("Day 7 (Shabbat)"), not Chol HaMoed. Neither shot lists Ruth. So R-RKS-SHABBAT-CHM (a
  Shabbat Chol HaMoed) fails on Pesach 2025, and "Pesach always, the others never" fails on Sukkot 2025. Rule: a holiday
  row lists its Ruth/Kohelet/Shir HaShirim option when a Shabbat falls on one of its days after the festival's opening
  Yom Tov days (two in the Diaspora, one in Israel): the Shabbat the megillah is read on. It also fits Pesach 2026
  (Shabbat the third day), Sukkot 2026 (Shabbat the first day: none) and Shavuot 2026 (Shabbat the second: no Ruth). A
  Diaspora Pesach always lists it (its first day is never a Friday). Closes tt-arja.
- **Item 2, the Pesach 2025 haftarot: R-CHM-HAFTARAH-SHABBAT (new; picker.ts rowOptions).** The shot lists Pesach Day 1,
  Day 2, Day 7 - Diaspora and Day 8; we listed the four "Pesach Shabbat Chol HaMoed" haftarot too. A haftarah named
  "Shabbat Chol HaMoed" is listed only when an intermediate day is a Shabbat (Pesach 2026 lists all four, b76-1).
  Sukkot's, spelled "Shabbat Chol Hamoed", is listed either way (Sukkot 2026 has no Shabbat Chol HaMoed and lists it, m7
  pg06-r07): the name test reads as case-sensitive (UNVERIFIED as a mechanism; nothing else in the data parts them). With
  it, each whole option list of both rows matches the shots.

## 2026-12-10 reference batch 78: batch 2 of the verify plan (b78), eight whole readings (speech; shots/b78, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, All Readings, a fresh launch per capture, defaults (Accent blank), every tab ticked, the
melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. The default range
20-Nov.-2025..30-Dec.-2027 but item 7. Goldens tests/fixtures/golden/b78-*.txt; gate tests/corpus/speak-b78.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | Acharei+K'doshim 25-Apr-2026 > "Haftarah: Sephardim and Italian" (Eze 20:2-20) | Schubert | 0..1261 | 48,501 | byte for byte |
| 2 | Vayeitzei 29-Nov-2025 > "Haftarah: Sephardim (HOS11:7-12:12)" (Hos 11:7-12:14) | Moses Gaster | 0..921 | 35,124 | byte for byte |
| 3 | Vayeitzei 29-Nov-2025 > "Shabbat afternoon (Vayishlach)" (Gen 32:4-13 in three) | Common Melody | 0..626 | 23,860 | byte for byte |
| 4 | Pesach 2-Apr-2026 > "Diaspora - Day 1 (Weekday)" (Exo 12:21-51, Num 28:16-25) | Moroccan (Idelsohn) | 0..1830 | 72,842 | byte for byte |
| 5 | P'kudei 13-Mar-2027 > "Haftarah: Ashkenazim" (1Ki 7:51-8:21) | Propis | 0..1405 | 54,501 | byte for byte |
| 6 | Sh'lach 13-Jun-2026 > "Shabbat afternoon (Korach)" (Num 16:1-13 in three) | Hungarian | 0..701 | 26,998 | byte for byte |
| 7 | Tzav 19-Mar-2022 > "Haftarah: Chabad" (Jer 7:21-28, 9:22-23) | Common Melody | 0..635 | 24,577 | byte for byte |
| 8 | Vayikra 21-Mar-2026 > "Shabbat afternoon (Tzav)" (Lev 6:1-11 in three) | Common Melody | 0..665 | 25,518 | byte for byte |
- Item 7's path: a fresh launch, four "− year" presses (6-Sept.-2021..16-Oct.-2023, qa6 press 04), the row Tzav
  19-Mar-2022, whose haftarah list is "Haftarah" and "Haftarah: Chabad" (b78-7-picker.png). Ours gives the same range and
  list (pinned); no Tzav row of the default range lists "Haftarah: Chabad".
- The year step follows the SELECTED row (reference note): in a session whose last click was P'kudei 13-Mar-2027, four "− year"
  presses gave 26-Feb.-2022..6-Apr.-2024, not the fresh launch's 6-Sept.-2021..16-Oct.-2023. Ours gives the same range
  by the parsha rule (b22): Vayakhel+P'kudei 14-Mar-2026, P'kudei 29-Mar-2025, P'kudei 16-Mar-2024, Vayakhel+P'kudei
  18-Mar-2023 (the selected rows are ours; the reference reported the range only). Pinned in picker-qa7.
- Reds (speak-b78): each golden in a neighbour melody (Gaster <-> Common Melody); neighbour lines (Vayeitzei's Chabad
  haftarah, Acharei+K'doshim's Ashkenazim haftarah, P'kudei's Sephardim haftarah, Tzav's "Haftarah"). Not a red: Vayeitzei's
  "Haftarah: Sephardim (HOS11:7-12:12)" opens HOS11:7-12:14, the Chabad line's verses, so item 2 verifies that line too.
- Validation index regenerated after b78 and qa7: 693 -> 715 of 1075 verified (by capture 358 -> 377), verses 5921 ->
  6057 (the plan's 715). Floor pins raised (red on main's index). Last fix unchanged (no sung fix).

## 2026-12-10 reference batch qa7: "− year" from Yom Kippur 12-Oct-2024, a Shabbat (picker; shots/qa7, SHA256SUMS checked; tt-n3ht)
TT6 6.0.422 under Wine, clock 12/10/2026, Diaspora, All Readings, Annual. Gate tests/corpus/picker-qa7.test.ts.
A fresh launch, "− year" twice (2-Nov.-2023..11-Dec.-2025), Yom Kippur 12-Oct-2024 clicked (its list opens on "Shabbat
Yom Kippur-Shacharit-Holiday Melody"), "− year" once: 4-Sept.-2022..13-Oct.-2024, Yom Kippur 25-Sep-2023 selected
("Shacharit-Holiday Melody"). R-YEAR-SHABBAT-HOLIDAY (qa6) predicted B'reisheet 14-Oct-2023: refuted as stated.
- **R-YEAR-SHABBAT-MINCHA-PARSHA (new; narrows R-YEAR-SHABBAT-HOLIDAY; picker.ts stepYear).** The step from a Shabbat
  holiday goes to a parsha only when the holiday's Shabbat afternoon reads the coming parsha. Shabbat Rosh Hashanah's list
  carries "Mincha on Shabbat - Ashkenazim (Ha'azinu)" / "- Sephardim (Ha'azinu)" (qa6-1-press03.png), the link to
  Ha'azinu 8-Oct-2022; Yom Kippur's Shabbat afternoon is its own reading (Lev 18, "Minchah-..." lines) and it keeps its
  label as any holiday does. Over 2016-2036, every holiday row on a Shabbat without a parsha row lists a parsha's Shabbat
  afternoon except Yom Kippur (OWN_SHABBAT_MINCHA, derived from sedrot.xml in the test). The V'zot Hab'rachah period
  (Yom Kippur 12-Oct-2024 lies inside "Mon,Thu+Shab from 7-Oct-2024"; Rosh Hashanah never does) parts the same cases.
- **R-SHABBAT-FORM-REPLACES (new; picker.ts holidayTorah).** Yom Kippur 12-Oct-2024's list (qa7-1-a) opens on the five
  Shabbat forms ("Shabbat Yom Kippur-Shacharit-Holiday Melody", "-Standard Melody", "-Some Sephardim-Std. Melody",
  "Shabbat Shacharit Reform-Holiday/Standard Melody"), then the Minchah lines; ours listed the five plain morning lines
  ("Shacharit-Holiday Melody" …, "Shacharit Reform Alt. …") first, and the Shabbat forms after them. Rule: a one-day holiday
  on a Shabbat whose day takes a SPECIAL="Shabbat Day 1" option drops the plain morning options (CYCLE 5, no SPECIAL).
  Yom Kippur 25-Sep-2023, a Monday (qa7-1-b), lists the plain lines and no Shabbat form, as before.
- **Known diff, the centre (tt-n3ht stays open, P3).** The shot's range is centred on 24-Sep-2023 (9 Tishrei 5784), a day
  before the Yom Kippur row; ours centres on the row (5-Sept.-2022..14-Oct.-2024). Both ranges list the same rows. No
  feature we have gives 9 Tishrei here while Rosh Hashanah 5784 -> 5783 (qa6) centres on 1 Tishrei and Chanukah (b17) on
  25 Kislev; pinned it.fails, not fitted.

## 2026-12-10 reference batch 79: batch 2 of the verify plan (b79), nine whole readings (speech; shots/b79, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, All Readings, the default range 20-Nov.-2025..30-Dec.-2027, a fresh launch per capture,
defaults (Accent blank), every tab ticked, the melody set in What you hear (*-style.png), toolbar Play from the first tab's
w1 to the end. Goldens tests/fixtures/golden/b79-*.txt; gate tests/corpus/speak-b79.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | B'shalach 31-Jan-2026 > "Shabbat afternoon (Yitro)" (Exo 18:1-12 in three) | Propis | 0..683 | 26,329 | byte for byte |
| 2 | Nasso 30-May-2026 > "Shabbat afternoon (B'ha'alotcha)" (Num 8:1-14 in three) | Binder Mod 2 | 0..651 | 25,345 | byte for byte |
| 3 | Bo 24-Jan-2026 > "Shabbat afternoon (B'shalach)" (Exo 13:17-14:8 in three) | Kreinces | 0..744 | 28,927 | byte for byte |
| 4 | T'tzaveh 28-Feb-2026 > "Shabbat afternoon (Ki Tissa)" (Exo 30:11-21 in three) | Rosowsky | 0..603 | 23,224 | byte for byte |
| 5 | Chukkat+Balak 27-Jun-2026 > "Haftarah" (Mic 5:6-6:8) | Eliot Vogel | 0..829 | 31,731 | byte for byte |
| 6 | Noach 17-Oct-2026 > "Shabbat afternoon (Lech L'Cha)" (Gen 12:1-13 in three) | Common Melody | 0..722 | 27,864 | byte for byte |
| 7 | B'har+B'chukotai 9-May-2026 > "Haftarah" (Jer 16:19-17:14) | Chabad | 0..841 | 32,380 | byte for byte |
| 8 | Shoftim 15-Aug-2026 > "Shabbat afternoon (Ki Teitzei)" (Deu 21:10-21 in three) | Common Melody | 0..755 | 28,584 | byte for byte |
| 9 | Lech L'cha 24-Oct-2026 > "Shabbat afternoon (Vayeira)" (Gen 18:1-14 in three) | Common Melody | 0..731 | 28,040 | byte for byte |
- All nine byte for byte at the first run. Each row's option list and Details match the *-picker.png shots (pinned).
- Reds (speak-b79): each golden in a neighbour melody (Common Melody, or Gaster for the Common Melody captures, and Propis
  for those too); neighbour lines (the Weekday line of B'shalach, Bo, Noach and Shoftim; Noach's "Haftarah: Most
  Ashkenazim").

## 2026-12-10 reference batch qa8: "− year" from a weekday Yom Kippur and a Shabbat Pesach (picker; shots/qa8, SHA256SUMS checked; tt-n3ht)
TT6 6.0.422 under Wine, clock 12/10/2026, Diaspora, All Readings, Annual. Gate tests/corpus/picker-qa8.test.ts.
1. From qa7's state (4-Sept.-2022..13-Oct.-2024, Yom Kippur 25-Sep-2023, a Monday, selected; then clicked), "− year":
   14-Sept.-2021..24-Oct.-2023 (centre 4-Oct-2022, 9 Tishrei 5783), Ha'azinu 8-Oct-2022 selected, not Yom Kippur 5-Oct-2022.
   Ours: 15-Sept.-2021..25-Oct.-2023, Yom Kippur 5-Oct-2022.
2. A fresh launch, "− year" ×4 (6-Sept.-2021..16-Oct.-2023), Pesach 16-Apr-2022 > 23-Apr-2022 (a Shabbat, "Diaspora - Day 1
   (Shabbat)") clicked, "− year": 8-Mar.-2020..17-Apr.-2022 (centre 28-Mar-2021, the row's first day), Pesach 28-Mar-2021 >
   4-Apr-2021 selected ("Diaspora - Day 1 (Weekday)"). Ours: the same range, Acharei+K'doshim 24-Apr-2021 (R-YEAR-SHABBAT-
   MINCHA-PARSHA: the Pesach row lists "Shabbat afternoon (Acharei)", the coming parsha, so the mincha test did not part it).
- **R-YEAR-YK-EVE (new; picker.ts stepYear, EVE_CENTRED; docs/EXCEPTIONS.md E24).** A step landing on Yom Kippur centres
  the range on 9 Tishrei, its eve: qa7 (24-Sep-2023) and qa8 1 (4-Oct-2022). Rosh Hashanah (qa6), Pesach (qa8 2) and
  Chanukah (b17) centre on their first day. Closes qa7's known diff (its it.fails is a plain test); red with Yom Kippur out
  of the set. UNVERIFIED for "+ year".
- **R-YEAR-HOLIDAY-WEEK-PARSHA (new; replaces R-YEAR-SHABBAT-HOLIDAY and R-YEAR-SHABBAT-MINCHA-PARSHA).** "− year" from a
  holiday row with no parsha row on its days selects the parsha of the holiday's week, a year back by the parsha rule (b22);
  the range still centres on the same-label row. A Shabbat holiday: the parsha on the NEXT Shabbat (Rosh Hashanah
  16-Sep-2023 → Ha'azinu 23-Sep-2023, qa6; Yom Kippur 12-Oct-2024's next Shabbat is Sukkot and Pesach 16-Apr-2022's its
  eighth day, so both keep their label, qa7 and qa8 2). A holiday none of whose days is a Shabbat: the parsha on the
  Shabbat before it, when in the same Hebrew year (Yom Kippur 25-Sep-2023 → Ha'azinu 23-Sep-2023 → Ha'azinu 8-Oct-2022, qa8
  1). Not when the same-label row a year back is a Shabbat (b60), not with a parsha row on one of its days (b17 Chanukah),
  not "+ year" (qa3 f). Reds: each branch taken out (WEEK_PARSHA) gives Yom Kippur 5-Oct-2022 and Rosh Hashanah
  26-Sep-2022; the old first-parsha-after form gives Acharei+K'doshim for Pesach. Every older picker pin (m7, qa3, qa6, qa7,
  b60, b78) unchanged.
- **Still open as a question (pinned UNVERIFIED in picker-qa8, not a diff):** the weekday branch rests on one observation.
  Two readings fit qa8 1 alike: the source's week (the Shabbat before Yom Kippur 5784, Ha'azinu) and "the Shabbat after the
  same-label row" (Yom Kippur 5783 on a Wednesday, then Ha'azinu 8-Oct-2022). They part on Yom Kippur 5-Oct-2022 −year:
  ours gives 26-Aug.-2020..5-Oct.-2022 | Vayeilech 11-Sep-2021; the other would give the row of 18-Sep-2021. Weekday
  Rosh Hashanah (its Shabbat before is the previous year: keeps its label), Purim, the fasts and a weekday Shavuot follow
  the rule untested.

## 2026-12-10 reference batch 80: batch 2 of the verify plan (b80), eight whole readings (speech; shots/b80, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, All Readings, a fresh launch per capture, defaults (Accent blank), every tab ticked, the
melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Goldens
tests/fixtures/golden/b80-*.txt; gate tests/corpus/speak-b80.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | B'ha'alotcha 6-Jun-2026 > "Shabbat afternoon (Sh'lach)" (Num 13:1-20 in three) | Common Melody | 0..703 | 26,981 | byte for byte |
| 2 | Vaychi 3-Jan-2026 > "Shabbat afternoon (Sh'mot)" (Exo 1:1-17 in three) | Common Melody | 0..740 | 28,438 | byte for byte |
| 3 | B'reisheet 10-Oct-2026 > "Shabbat afternoon (Noach)" (Gen 6:9-22 in three) | Common Melody | 0..800 | 30,351 | byte for byte |
| 4 | Custom haftarah, Reading 1 = ISA42:5-42:7 (for "Demo - B'reisheet Haftarah") | Spiro | 0..181 | 6,958 | byte for byte |
| 5 | K'doshim 11-May-2024 (−2 year, "Triennial reading - year 3") > "Shabbat Triennial year 3" (Lev 19:23-20:27, Maftir 20:25-27) | Moroccan (Idelsohn) | 0..2202 | 87,504 | byte for byte |
| 6 | Tol'dot 22-Nov-2025 > "Shabbat afternoon (Vayeitzei)" (Gen 28:10-22 in three) | Landau | 0..785 | 30,058 | byte for byte |
| 7 | Va'eira 17-Jan-2026 > "Shabbat afternoon (Bo)" (Exo 10:1-11 in three) | Common Melody | 0..817 | 31,189 | byte for byte |
| 8 | Ha'azinu 4-Oct-2025 (−1 year) > "Haftarah" (2Sa 22:1-51) | Common Melody | 0..1452 | 56,515 | byte for byte after R-KETIV-GAP-A6-ALL-BOOKS (3 marks differed) |
- Seven of eight byte for byte at the first run; item 8 differed at marks 684-686 only (below), byte for byte after the
  fix. Each row's option list and Details match the *-picker.png shots (pinned),
  with the ranges −1 year (20-Nov.-2024..30-Dec.-2026) and −2 year (2-Nov.-2023..11-Dec.-2025).
- Item 3: B'reisheet's Torah list has four lines, "Shabbat", "Shabbat - Shishi at v5:1", "Shabbat afternoon (Noach)",
  "Weekday", then "Haftarah: Shabbat Erev Rosh Chodesh" (b80-3-picker.png): ours the same; the afternoon line is the third.
- Item 4, **the Demo readings**: the activated original offers "Demo - Haftarah" in no list (the reference's README, as reference
  b53 found for all eight Demo readings: "Demo readings" above). Ours lists none either (pickerRows never emits one; pinned
  in speak-b80 over ten years either side, every filter). The reference reached the reading through the Custom reading dialog:
  type Haftarah, Reading 1 = "ISA42:5-42:7", nothing else (b80-4-dialog.png), one tab "Section 1". So the Haftarah type
  takes a verse range in Reading 1 (the planner had assumed whole chapters, b64: tt-will). Our "Demo - B'reisheet
  Haftarah" sings that custom call byte for byte. The planner no longer proposes Demo readings (scripts/verify-plan.ts
  CONTROL (d), scripts/lib/verify-plan-captured.ts NOT_OFFERED; red/green in tests/unit/verify-plan-captured.test.ts);
  their verses are credited by whatever capture covers them.
- Item 5: the cycle dropdown set after the row was selected; Details show Kohen LEV19:23-19:25 .. Maftir LEV20:25-20:27, 8
  tabs, as ours. The seventh haftarah line again shows no "Haftarah: " prefix ("Ashkenazim (when Special Haftarah read
  for Acharei: AMO9:7-15)"): tt-zybq, unchanged (picker text).
- **R-KETIV-GAP-A6-ALL-BOOKS (new; widens R-KETIV-GAP-A6 past Tehillim; events.ts).** Item 8, 2Sa 22:23 K.I71Y
  KFL-*MI$:P.F+OW **MI$:P.F+F73Y/W (ketiv mishpato, qere mishpatav, the read prefix KOL- lent to the qere: K1): the golden
  sings the TIPCHA's upbeats over KOL, MISH, PA at k = 3, `O <326>`, `IY<326>`, `AH<326>` (marks 684-686); ours sang A6's
  k + 1 after the MERCHA on KI (245). The unread ketiv between the MERCHA and the qere hides the MERCHA from A6 in every
  book, as R-KETIV-GAP-A6 found for Ps 77:1, still only for a K1 qere: golden b69-7 (Gaster) Jer 2:15 (FRF71Y/W
  *NIC.:TFH **NIC.:T73W. (no read prefix) sings A6 (`N IY<245>`, mark 706), red when the K1 condition is dropped. Reach:
  the data's 62 K1 ketivs (a read prefix bound by maqaf), in every A6 style. Red: the rule off (KETIV_A6_ALL_BOOKS) moves
  exactly marks 684-686 to 245 (speak-b80 "the rule").
- Reds (speak-b80): each golden in a neighbour melody (Common Melody, or Gaster for the Common Melody captures; Landau for
  three of them); neighbour lines (Weekday; "Shabbat - Shishi at v5:1"; K'doshim year 1); the custom range one verse longer.

## 2026-12-10 reference batch qa9: "− year" from a Wednesday Yom Kippur and a Wednesday Shavuot (picker; shots/qa9, SHA256SUMS checked; tt-08me)
TT6 6.0.422 under Wine, clock 12/10/2026, Diaspora, All Readings, Annual. Gate tests/corpus/picker-qa9.test.ts.
1. From qa8 1's state (14-Sept.-2021..24-Oct.-2023, Ha'azinu 8-Oct-2022), Yom Kippur 5-Oct-2022 (a Wednesday) clicked,
   "− year": 26-Aug.-2020..5-Oct.-2022 (centre 15-Sep-2021, 9 Tishrei 5782: R-YEAR-YK-EVE again), Ha'azinu 18-Sep-2021
   selected. Ours: the same range, Vayeilech 11-Sep-2021 (the Shabbat before the source, a year back).
2. A fresh launch, "− year" ×2 (2-Nov.-2023..11-Dec.-2025), Shavuot 12-Jun-2024/13-Jun-2024 (Wed/Thu) clicked, "− year":
   6-May-2022..14-June-2024 (centre 26-May-2023, the row's first day), Shavuot 26-May-2023/27-May-2023 selected ("Day 1").
   Ours: the same range, B'midbar 20-May-2023.
- **R-YEAR-WEEKDAY-HOLIDAY-NEXT-SHABBAT (new; the weekday branch of R-YEAR-HOLIDAY-WEEK-PARSHA; picker.ts stepYear,
  sameRowParsha).** "− year" from a holiday none of whose days is a Shabbat selects the parsha row on the Shabbat of the
  SAME-LABEL ROW's week a year back (the first Shabbat on or after its first day), unless that Shabbat is one of that row's
  own days (then the label stays). qa8 1: Yom Kippur 5-Oct-2022 (Wed) → Ha'azinu 8-Oct-2022; qa9 1: Yom Kippur 16-Sep-2021
  (Thu) → Ha'azinu 18-Sep-2021; qa9 2: Shavuot 26/27-May-2023 (Fri/Sat), its Shabbat its own second day → Shavuot. Ruled
  out: the source's Shabbat before (qa9 1 Vayeilech, qa9 2 B'midbar), the source's Shabbat after (qa8 1 Sukkot, qa9 2
  Nasso), the next parsha row after the same-label row however far (qa9 2 Nasso 3-Jun-2023). The Shabbat branch stays
  source-side (qa6, qa7, qa8 2, b60): the target side would send qa6 to Vayeilech 1-Oct-2022. Reds: the weekday branch
  out (Yom Kippur 16-Sep-2021; qa8 1 Yom Kippur 5-Oct-2022), the old form (Vayeilech 11-Sep-2021, B'midbar 20-May-2023).
  Every older picker pin unchanged. UNVERIFIED (pinned as predictions in picker-qa9; settling captures in tt-08me): a
  weekday Rosh Hashanah (26-Sep-2022 → Vayeilech 11-Sep-2021, where the old rule kept Rosh Hashanah), Purim (24-Mar-2024 →
  Ki Tissa 11-Mar-2023), and Shavuot in Israel (one day, 26-May-2023, a Friday → Nasso 27-May-2023).

## 2026-12-10 reference batch qa10: "− year" from a Monday Rosh Hashanah, a Sunday Purim, and Shavuot In Israel (picker; shots/qa10, SHA256SUMS checked; tt-ebpm)
TT6 6.0.422 under Wine, clock 12/10/2026, All Readings, Annual, a fresh launch per item. Gate tests/corpus/picker-qa10.test.ts.
The three settling captures for R-YEAR-WEEKDAY-HOLIDAY-NEXT-SHABBAT (qa9). All three predictions were wrong.
1. Diaspora, "− year" ×3 (27-Aug.-2022..5-Oct.-2024), Rosh Hashanah 26-Sep-2022/27-Sep-2022 (Mon/Tue) clicked, "− year":
   18-Aug.-2020..27-Sept.-2022 (centre 7-Sep-2021, Rosh Hashanah 5782's first day), Ha'azinu 18-Sep-2021 selected. We
   predicted Vayeilech 11-Sep-2021, the Shabbat of Rosh Hashanah 5782's own week.
2. Diaspora, "− year" ×2 (2-Nov.-2023..11-Dec.-2025), Purim 24-Mar-2024 (Sun) clicked, "− year": 15-Feb.-2022..26-Mar.-2024
   (centre 7-Mar-2023, a Tuesday), Purim 7-Mar-2023 selected. We predicted Ki Tissa 11-Mar-2023.
3. "− year" ×2, In Israel, Shavuot 12-Jun-2024 (one day, Wed; its list "Day 1", "Haftarah Day 1", "Megillat Ruth") clicked,
   "− year": 6-May-2022..14-June-2024 (centre 26-May-2023, a Friday), still In Israel, Shavuot 26-May-2023 selected ("Day 1",
   "Haftarah Day 1"). We predicted Nasso 27-May-2023.
- The ranges: all three centre on the same-label row's first day, as ours already did (R-YEAR-YK-EVE stays Yom Kippur's
  alone). No range change.
- **R-YEAR-AWE-AFTER-YK (new; replaces R-YEAR-HOLIDAY-WEEK-PARSHA with both its branches, the Shabbat one and
  R-YEAR-WEEKDAY-HOLIDAY-NEXT-SHABBAT; picker.ts stepYear, afterYomKippurParsha).** "− year" from a Rosh Hashanah or Yom
  Kippur row selects the parsha row on the first Shabbat after Yom Kippur a year back when that Shabbat has one:
  Ha'azinu, in a year whose Rosh Hashanah is a Monday or Tuesday (5782, 5783). Otherwise, and for every other holiday,
  the same-label row (b17). The range centres on the same-label row either way. It is decided by the year back alone,
  not by the source row's weekday: jumps qa6 (Rosh Hashanah 16-Sep-2023, Sat), qa8 1 (Yom Kippur 25-Sep-2023, Mon), qa9
  1 (Yom Kippur 5-Oct-2022, Wed), qa10 1 (Rosh Hashanah 26-Sep-2022, Mon); keeps the label qa7 (Yom Kippur 12-Oct-2024 →
  5784, where Ha'azinu 23-Sep-2023 comes before Yom Kippur and Sukkot falls on the Shabbat after) and b60 x-rcadar2-3
  (Rosh Hashanah 2-Oct-2027 → 5787, the same); every other holiday keeps it: qa8 2 Pesach, qa9 2 Shavuot, qa10 2 Purim,
  qa10 3 Shavuot In Israel, b17 Chanukah.
- Ruled out (each computed over all eleven "− year" holiday observations in picker-qa10): the same label always (misses
  qa6, qa8 1, qa9 1, qa10 1); the target week's Shabbat parsha for every holiday, qa9's rule (qa6, qa10 1-3); the
  source's next Shabbat parsha a year back (eight misses); the row nearest the calendar date a year back (all eleven)
  and the parsha row on or before it (ten: a year back is not a Gregorian year, and the label decides); the parsha the
  source row's "Shabbat afternoon (X)" line names (five: no Rosh Hashanah or Yom Kippur list leads to Ha'azinu, and
  Pesach 16-Apr-2022's names Acharei yet keeps its label); the first parsha row after Yom Kippur however far (qa7 would
  select B'reisheet 14-Oct-2023). "The parsha after Yom Kippur" is the only feature found that separates qa6/qa8 1/qa9
  1/qa10 1 from qa7/b60.
- **R-RKS-SHAVUOT-RUTH (new; picker.ts rowOptions).** qa10-3-a shows Shavuot 12-Jun-2024 In Israel with "Megillah
  readings (Shavuot): Megillat Ruth", and qa9-2-a the same Diaspora row (Wed/Thu) with it too; ours listed none
  (R-RKS-LATER-SHABBAT gives Shavuot nothing). Not listed: Friday Shavuot 26-May-2023 (qa9 2-b Diaspora, qa10 3-b
  Israel) and 22-May-2026 (b60, m7). "Megillat Ruth" (Shavuot #8) leaves m7-picker's UNREACHABLE list. The rule: Shavuot
  lists Megillat Ruth unless the day after its first day is a Shabbat. Israel 26-May-2023 (one day, no Shabbat among its
  days, no Ruth) rules out "no Shabbat on the row's days". Red: the rule off, 12-Jun-2024 has no Ruth in either locale.
  UNVERIFIED: a Monday or a Sunday Shavuot (2-Jun-2025, 5-Jun-2022), never captured.
- **R-AFTERNOON-DAY-N-SHABBAT (new; picker.ts holidayTorah).** qa9-2-a (Shavuot 12/13-Jun-2024, Wed/Thu, Diaspora) lists
  "Day 1", "Day 2 (Weekday)", "Haftarah Day 1", "Haftarah Day 2", "Megillat Ruth": no "Shabbat afternoon Day 2 (Nasso
  …)", which ours listed and which the Fri/Sat Shavuot 26/27-May-2023 lists (qa9 2-b). A "Shabbat afternoon Day N" line
  is listed only when the row's day N is a Shabbat (Shavuot's two lines are the only ones so named). Red: the rule off
  lists both Nasso lines on 12-Jun-2024.
- Reds: Rosh Hashanah out of the rule (qa10 1 selects Rosh Hashanah 7-Sep-2021; qa6 Rosh Hashanah 26-Sep-2022), Yom
  Kippur out (qa8 1 and qa9 1 keep Yom Kippur), the refuted qa9 rule (Vayeilech 11-Sep-2021, Ki Tissa 11-Mar-2023, Nasso
  27-May-2023). Every older picker pin unchanged.
- UNVERIFIED (tt-ebpm): the label set. The data cannot tell "Rosh Hashanah and Yom Kippur" from "every row of the Ten
  Days of Repentance": the one capture that settles it is the Fast of Gedalia 28-Sep-2022 (Diaspora), "− year" once
  (ours: Fast of Gedalia 9-Sep-2021, range 20-Aug.-2020..29-Sept.-2022; the wider set: Ha'azinu 18-Sep-2021; pinned as a
  prediction in picker-qa10). Also not seen: "+ year" into a jump year from Rosh Hashanah (qa3 f keeps the label into
  5789, a Thursday year).

## 2026-12-10 reference batch qa11: "− year" from the Fast of Gedalia, a Monday Shavuot's list, three presses from launch (picker; shots/qa11, SHA256SUMS checked; tt-ebpm)
TT6 6.0.422 under Wine, clock 12/10/2026, Diaspora, All Readings, Annual, a fresh launch per item. Gate tests/corpus/picker-qa11.test.ts.
0. (side observation) A fresh launch, "− year" ×3, nothing clicked: 27-Aug.-2022..5-Oct.-2024, Rosh Hashanah
   16-Sep-2023/17-Sep-2023 selected and scrolled into view, its list showing ("Shabbat Rosh Hashanah Day 1-Holiday Melody"
   highlighted). Ours the same (qa6 press 03); the Torah group and the first four haftarot pinned as shown.
1. From there, Fast of Gedalia 28-Sep-2022 (Wed, 3 Tishrei) clicked: "Public Fast Day", "Haftarah for Public Fast Day -
   Minchah" (ours the same). "− year": 20-Aug.-2020..29-Sept.-2022, Ha'azinu 18-Sep-2021 selected. We predicted Fast of
   Gedalia 9-Sep-2021 (picker-qa10); the range matched.
2. A fresh launch, "− year" ×1 (20-Nov.-2024..30-Dec.-2026), Shavuot 2-Jun-2025/3-Jun-2025 (Mon/Tue): "Day 1", "Day 2
   (Weekday)", "Haftarah Day 1", "Haftarah Day 2", "Megillat Ruth", and no "Shabbat afternoon" line. Ours the same:
   R-RKS-SHAVUOT-RUTH and R-AFTERNOON-DAY-N-SHABBAT confirmed on a Monday Shavuot (the list pinned whole).
- **R-YEAR-AWE-AFTER-YK widened (picker.ts stepYear, AWE_ROWS, inTenDays).** The rows are no longer the labels Rosh
  Hashanah and Yom Kippur but every holiday row whose first day falls in the Ten Days of Repentance (1-10 Tishrei): Rosh
  Hashanah, the Fast of Gedalia (3 Tishrei, or 4 when postponed) and Yom Kippur, the only such rows over 1990-2060 in either
  locale. "− year" from one selects the parsha row on the first Shabbat after Yom Kippur a year back when there is one,
  else the same-label row; the range centres on the same-label row. It fits all ten Diaspora "− year" holiday
  observations; the old set misses qa11 1 alone. Red: the old set gives Fast of Gedalia 9-Sep-2021.
- Parsha rows of the Ten Days keep the parsha rule (b22). The data cannot decide: for a Ten-Days Ha'azinu the two rules
  always agree (checked 1991-2060; qa6's presses from Ha'azinu 26-Sep-2020 and 23-Sep-2017 are such rows), and no press
  from a Ten-Days Vayeilech has been captured. Every older pin unchanged (qa3, qa6-qa10, b60, b61, m7).
- UNVERIFIED (tt-ebpm): Diaspora, "− year" ×3, Vayeilech 1-Oct-2022 (6 Tishrei 5783) clicked, "− year" once. Ours:
  22-Aug.-2020..1-Oct.-2022, Vayeilech 11-Sep-2021 (the parsha rule); the rule widened to parsha rows: Ha'azinu
  18-Sep-2021, the same range. Also never seen: "+ year" into a jump year, and a Ten-Days "− year" In Israel; a Sunday
  Shavuot (5-Jun-2022) for Ruth.

## 2026-12-10 reference batch qa13: "− year" from the Ten-Days Vayeilech, a Sunday Shavuot's list, Rosh Hashanah In Israel (picker; shots/qa13, SHA256SUMS checked; tt-ebpm)
TT6 6.0.422 under Wine, clock 12/10/2026, All Readings, Annual, a fresh launch per item. Gate tests/corpus/picker-qa13.test.ts.
1. Diaspora, "− year" ×3 (27-Aug.-2022..5-Oct.-2024), Vayeilech 1-Oct-2022 (6 Tishrei 5783) clicked: Torah "Shabbat",
   "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", "Weekday"; four "Between Rosh
   Hashanah and Yom Kippur" haftarot (cut off at the list's edge; ours match as far as shown). "− year":
   22-Aug.-2020..1-Oct.-2022, Ha'azinu 18-Sep-2021 selected. We predicted Vayeilech 11-Sep-2021 (the parsha rule); the
   range we predicted.
2. Diaspora, "− year" ×4 (6-Sept.-2021..16-Oct.-2023), Shavuot 5-Jun-2022/6-Jun-2022 (Sun/Mon): "Day 1", "Day 2
   (Weekday)", "Haftarah Day 1", "Haftarah Day 2", "Megillat Ruth". Ours the same: R-RKS-SHAVUOT-RUTH on a Sunday Shavuot.
3. In Israel, "− year" ×3 (27-Aug.-2022..5-Oct.-2024). Nothing clicked, the Torah list begins "Shabbat Rosh Hashanah Day
   1-Holiday Melody": Rosh Hashanah 16-Sep-2023 auto-selected, as in Diaspora. Rosh Hashanah 26-Sep-2022/27-Sep-2022 In
   Israel: seven Torah lines (Day 1 Holiday/Standard, Reform Svc 2 Holiday/Standard, Day 2 Holiday/Standard/Sephardim) and
   four haftarot, ours the same exactly. "− year": 18-Aug.-2020..27-Sept.-2022, In Israel, Ha'azinu 18-Sep-2021 selected
   (ours the same); its list and the Israel rows around it (no Simchat Torah row) match.
- **R-YEAR-AWE-AFTER-YK widened to every dated row of the Ten Days (picker.ts stepYear, AWE_ROWS).** "− year" from any
  dated row whose first day is in 1-10 Tishrei (Rosh Hashanah, the Fast of Gedalia, Yom Kippur, a Vayeilech or Ha'azinu
  there; a V'zot Hab'rachah row starting there, never pressed) selects the parsha row on the first Shabbat after the
  Yom Kippur of the year back when there is one; otherwise what its kind selects on its own (a parsha the parsha rule
  b22, any other row its same-label row). The range keeps its kind's centre. It fits all ten Ten-Days "− year"
  observations (qa6 Rosh Hashanah and two Ha'azinu presses, qa7, qa8 1, qa9 1, qa10 1, qa11 1, qa13 1, qa13 3 In Israel);
  qa11's holiday-only set misses qa13 1 alone. Red: the holiday-only set gives Vayeilech 11-Sep-2021. Every older pin
  unchanged (qa3, qa6-qa11, b60, b61, m7). No option-list fixes were needed.
- Still UNVERIFIED (tt-ebpm closed; the rest on a P4 bead): "+ year" into a year whose Shabbat after Yom Kippur is
  Ha'azinu (ours never jumps on "+ year"), and "− year" from a V'zot Hab'rachah row starting in the Ten Days.

## 2026-12-10 reference batch 81: batch 2 of the verify plan (b81), three whole readings (speech; shots/b81, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, All Readings, the default range 20-Nov.-2025..30-Dec.-2027, a fresh launch per capture,
defaults (Accent blank), every tab ticked, the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Goldens tests/fixtures/golden/b81-*.txt; gate tests/corpus/speak-b81.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | Vayigash 27-Dec-2025 > "Shabbat afternoon (Vaychi)" (Gen 47:28-48:9 in three) | Common Melody | 0..842 | 32,210 | byte for byte |
| 2 | Vayeira 31-Oct-2026 > "Shabbat afternoon (Chayei Sarah)" (Gen 23:1-16 in three) | Common Melody | 0..862 | 32,893 | byte for byte |
| 3 | Vayakhel+P'kudei 14-Mar-2026 > "Shabbat HaChodesh" (Exo 35:1-40:38 in seven, Maftir Exo 12:1-20) | Moroccan (Idelsohn) | 0..10934 | 438,859 | byte for byte after R-QAMATS-BATIM (1 mark differed) |
- Items 1 and 2 byte for byte at the first run; item 3 differed at mark 7903 only (below). Each row's option list and
  Details match the *-picker.png shots (pinned), as do the rows around each pick.
- Item 3, **plain Vayakhel+P'kudei "Shabbat" is in no picker row.** The plan asked for it (Maftir EXO40:34-38). The
  original's only V+P row in the default range, 14-Mar-2026, lists "Shabbat HaChodesh", "Shabbat afternoon (Vayikra)",
  "Weekday" (then six HaChodesh haftarot), and no plain "Shabbat"; the reference opened "Shabbat HaChodesh". Ours lists the
  same. Over two hundred years (1926-2126), Diaspora and Israel alike, our picker has 120 V+P rows: 83 "Shabbat
  HaChodesh", 37 "Shabbat Parah", none plain (pinned in speak-b81). The combined reading always falls on one of the two
  (a non-leap year's last Shabbat before Nisan or the one before it). So the plan's reading is unreachable, and
  verify-plan no longer proposes a reading no row in its searchable span offers (scripts/lib/verify-plan-captured.ts
  offeredPaths + reachableCands, by reading id, so a line with a date-specific Maftir such as "Shabbat HaChodesh" counts
  as its own reading; CONTROL (e) in scripts/verify-plan.ts: plain V+P must be dropped, Noach and V+P HaChodesh kept, or
  the run stops; red/green in tests/unit/verify-plan-captured.test.ts). pickerPath reads the same map, so the request
  now also gives a row for a date-specific Maftir reading (it gave none before). This also covers tt-7zw8 (the Rosh Chodesh
  Tazria, ThreeTorahs, in no row of the span). The "no picker row found ... say how you reached it" request text is gone:
  a candidate with no path now stops the run.
- Red: plain V+P "Shabbat" in Moroccan has 10025 marks and first differs from the golden past mark 9000 (its Maftir).
- **R-QAMATS-BATIM (new; narrows R-QAMATS-BGDKPT; syllabify.ts Q3t).** Item 3, Exo 39:34 HA/M:]-)FD.FMI80YM
  (me'oddamim): the golden sings `H AH M | JH O | DD AH` (mark 7903, `JH<10,>O <326,220>`); ours sang `JH AH`, Q3b's gadol
  before a doubled begadkefat. In the data every other unstressed qamats before a doubled begadkefat is batim (B + qamats
  + T.: 53 words; 24 captured mark for mark in 21 verses, every one `B AH`, Ps 49:12 the b36 word). So Q3's exception is
  batim alone, and Q3 holds before D. here. The other five me'oddamim spellings write the qatan hint (M:)F]+D.FMI) and
  read `O` by it. Reach: 39:34 alone (docs/EXCEPTIONS.md E25). Red: the rule off moves mark 7903 alone, back to `JH AH`.
- Reds (speak-b81): each golden in a neighbour melody (Gaster for the Common Melody captures, Common Melody for
  Moroccan; Landau for items 1 and 2), the Weekday line for items 1 and 2, plain V+P "Shabbat" for item 3.

## 2026-12-10 reference batch qa12: the 5-Dec-2026 rows, Vayeishev on Chanukah's first day (picker; shots/qa12, SHA256SUMS checked; tt-4gnr)
TT6 6.0.422 under Wine, Diaspora, All Readings, Annual, range 20-Nov.-2025..30-Dec.-2027. Gate tests/corpus/picker-qa12.test.ts.
1. Vayeishev 5-Dec-2026: "Shabbat: Chanukah Day 1" (selected; Details Kohen GEN37:1-37:11 … Shvii GEN40:1-40:23, Maftir
   NUM7:1-7:17), "Shabbat afternoon (Mikeitz)", "Weekday"; haftarah "Haftarah" alone (its Details not shot).
2. Chanukah 5-Dec-2026 > 12-Dec-2026, one row for all eight days: "Day 1 (Shabbat Vayeishev)" (selected, the same aliyot
   and Maftir), Days 2-5 "Weekday - Ashkenazim"/"- Sephardim", "Day 6 Weekday - Rosh Chodesh", "Day 7 Weekday - Rosh
   Chodesh", "Day 8 (Shabbat Mikeitz)"; "Haftarah: Shabbat Chanukah", "Haftarah: Shabbat Chanukah II". Then Rosh Chodesh
   Tevet 10-Dec-2026/11-Dec-2026, Mikeitz 12-Dec-2026.
- Ours matched every row, line, selection and Details line at the first run. No rule added. Red: dropping the
  never-by-date rule for the Shabbat Chanukah haftarot (picker.ts parshaOptions) adds "Haftarah: Shabbat Chanukah" to
  Vayeishev and turns two pins red.
- **tt-4gnr settled (no gap).** The catalogue reading "Vayeishev / Shabbat Chanukah" the verify-plan reachability filter
  dropped is Vayeishev's HAFTARAH #13 (SPECIAL "Shabbat Chanukah", ZEC2:14-4:7), not the Torah line "Shabbat: Chanukah
  Day 1" (that is `Vayeishev~0~m11`, offered). The original lists only the plain "Haftarah" on the date it could apply
  to, as on Mikeitz 2025 and 2026 (b21, b61), so it is in no list of the original: m7-picker's UNREACHABLE already
  had "Vayeishev #13". The filter is right; the same verses are offered as the Chanukah row's "Haftarah: Shabbat
  Chanukah" (Chanukah's own haftarah, another id).
- Reachability recount (offeredPaths, today 9-Dec-2026): 136 of 1,067 non-Demo catalogue readings in no row of the
  span (144 of 1,075 with the 8 Demo). 30 are m7-picker's UNREACHABLE (never offered on any date, reference evidence); every
  other one is offered by our picker outside the span. A search for rows in the span whose date carries a missed
  option's SPECIAL found only the Shabbat Chanukah haftarot (observed never by date), the ThreeTorahs and Shekalim Torah
  options (offered only with a date-specific Maftir, as `~m` ids, like V+P "Shabbat" in b81), and T'rumah #20
  "Shabbat Rosh Chodesh" on 1-Mar-2025, Shekalim on Rosh Chodesh, left out by the Mishpatim 2026 rule and not itself
  observed.

## 2026-12-10 reference batch 82: batch 2 of the verify plan (b82), five whole readings (speech; shots/b82, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked, the melody set in
What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Goldens tests/fixtures/golden/b82-*.txt;
gate tests/corpus/speak-b82.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | Mishpatim 6-Feb-2027 ("Triennial reading - year 1") > "Shabbat Triennial year 1" (Exo 21:1-22:3 in seven, Maftir 21:37-22:3) | Moroccan (Idelsohn) | 0..1724 | 67,726 | byte for byte |
| 2 | T'rumah 21-Feb-2026 > "Shabbat afternoon (T'tazaveh)" (Exo 27:20-28:12 in three) | Common Melody | 0..951 | 36,063 | byte for byte |
| 3 | Ha'azinu 19-Sep-2026 ("Triennial reading - year 1") > "Shabbat Triennial year 1" (Deu 32:1-52 in seven) | Common Melody | 0..2369 | 91,910 | byte for byte |
| 4 | Sh'mini Atzeret 12-Oct-2028 (+1 year) > "Weekday - Diaspora - Most communities (RA opt 2)" (Deu 14:22-16:17 in five, Maftir Num 29:35-30:1) | Moroccan (Idelsohn) | 0..3125 | 123,096 | byte for byte |
| 5 | Tehillim > Tehillim by Chapter > "Tehillim Chapter 35" (Ps 35:1-28) | Syrian | 0..868 | 33,720 | byte for byte |
- All five byte for byte at the first run. Each row's Details match the *-picker.png shots (pinned), with the range +1
  year 12-Sept.-2026..21-Oct.-2028 for item 4.
- Item 2: T'rumah's Torah list is "Shabbat: Shlishi at Exodus 25:31", "Shabbat: Shlishi at Exodus 26:1", "Shabbat
  afternoon (T'tazaveh)", "Weekday", then "Haftarah" (b82-2-picker.png): ours the same; the afternoon line is the third.
- Item 3: Ha'azinu's triennial years 2 and 3 open the same seven aliyot (Deu 32:1-52) and sing b82-3 byte for byte.
- Item 4: "Weekday - Diaspora (RA opt 1)" (the same verses in five other aliyot) sings b82-4 byte for byte in Moroccan;
  "Shabbat - Diaspora" (seven aliyot) does not, and is credited verse by verse.
- Item 5: Ps 35:1 opens the call with the one-word stich's empty note at mark 5 (`[<0,147>'<326,147><0,147> ]`), as qa5
  found for Ps 25:1 (R-PSALM-EMPTY-SYL): the second of the eleven chapter openings that differ from the by-Book capture
  confirmed. Red: 35:1's bare `=` taken from the data moves mark 5.
- Item 4, **R-AFTERNOON-NEEDS-SHABBAT (new; picker.ts holidayTorah; a picker-list difference, no sung one).** Sh'mini
  Atzeret 12-Oct-2028, a Thursday, lists "Weekday - Diaspora - Most communities (RA opt 2)", "Weekday - Diaspora (RA opt
  1)" and the two Diaspora haftarot (b82-4-picker.png); ours also listed "Shabbat afternoon - Diaspora (V'zot
  Hab'rachah)". Rule: a holiday's CYCLE 4 option naming a Shabbat ("Shabbat afternoon …", "Israel Shabbat afternoon
  (B'reisheet)", "Mincha on Shabbat - … (Ha'azinu)") is listed only when a day of the row is a Shabbat. Control: Sh'mini
  Atzeret 3-Oct-2026 (a Shabbat, m7 pg06-r09) keeps it. Red: the rule off lists it third again. Sukkot and Pesach always
  hold a Shabbat. Rosh Hashanah 26-Sep-2022 (Mon/Tue, qa10-1-a-rh2022-selected.png) lists seven Torah lines and no "Mincha
  on Shabbat" line, as ours (a control only: its next parsha is Vayeilech, so afternoonFits drops them too; a weekday Rosh
  Hashanah before Ha'azinu, where only this rule drops them, is UNVERIFIED).
- Reds (speak-b82): each golden in a neighbour melody (Common Melody, or Gaster for the Common Melody captures); neighbour
  lines (T'rumah's two Shlishi lines and Weekday; Mishpatim year 2; Ha'azinu "Weekday - Ashkenazim"; Sh'mini Atzeret's
  Most Ashkenazim haftarah; Tehillim Chapter 36).
- Validation index regenerated after b81 and b82: 775 -> 793 of 1075 verified (by capture 422 -> 435), verses 6483 ->
  6579 (the plan's 793). "Tehillim by Chapter~34" (Ps 35) is Verified by capture, 28 of 28 (was 27 of 28 by verses).
  Floor pins raised (red on main's index). Last fix unchanged (no sung fix; R-AFTERNOON-NEEDS-SHABBAT is a picker rule).

## 2026-12-10 reference batch qa14: T'rumah 1-Mar-2025, Shabbat Shekalim on Rosh Chodesh Adar (picker; shots/qa14, SHA256SUMS checked; tt-1plt)
TT6 6.0.422 under Wine, Diaspora, All Readings, Annual, a fresh launch and "-year" once: range 20-Nov.-2024..30-Dec.-2026.
Gate tests/corpus/picker-qa14.test.ts.
1. T'rumah 1-Mar-2025: "Shabbat: Shlishi at Exodus 25:31 (Shvi'i:Rosh Chodesh): Shabbat Shek…" (selected; cut at the
   list edge, the Details title whole: "… (Shvi'i:Rosh Chodesh): Shabbat Shekalim"; Kohen EXO25:1-25:16 … Shishi
   EXO27:1-27:19, Shvii NUM28:9-28:15, Maftir EXO30:11-30:16), "Shabbat: Shlishi at Exodus 26:1 (Shvi'i:Rosh Chodesh):
   Shabbat Sheka…" (cut), "Shabbat afternoon (T'tazaveh)", "Weekday"; haftarot "Haftarah: Shabbat Shekalim: Most
   Ashkenazim", "…: Sephardim and Chabad" only, no "Shabbat Rosh Chodesh" line.
2. Rosh Chodesh Adar 28-Feb-2025/1-Mar-2025, the row above: "Rosh Chodesh" alone (Kohen NUM28:1-28:3, Levi NUM28:3-28:5,
   Shlishi NUM28:6-28:10, Revii NUM28:11-28:15), no haftarah section. Rows: Mishpatim | Rosh Chodesh Adar | T'rumah |
   T'tzaveh | Fast of Esther | Purim.
- One difference: ours joined the three-Torah option and its Shekalim Maftir with a space ("… (Shvi'i:Rosh Chodesh)
  Shabbat Shekalim"). **R-THREE-TORAHS-COLON** (picker.ts torahLabel): a ThreeTorahs option is its name, " (Shvi'i:Rosh
  Chodesh)", then ": " and the Maftir's name, like every "name: Maftir" label; a Chanukah Maftir alone keeps a bare
  " Day n" (Mikeitz 20-Dec-2025, m7-picker). Red: the pre-fix label fails two qa14 pins; the Mikeitz pin stays green
  with the rule. Every other row, line, order, selection and Details line matched. UNVERIFIED for HaChodesh on Rosh
  Chodesh (Tazria/Vayikra "Shabbat" ThreeTorahs: would read "Shabbat (Shvi'i:Rosh Chodesh): Shabbat HaChodesh").
- **tt-1plt settled (no gap).** The original lists no Shabbat Rosh Chodesh haftarah when Shekalim falls on Rosh Chodesh,
  as parshaOptions' rule (from Mishpatim 2026) says. T'rumah #20 "Shabbat Rosh Chodesh" is out of the span by calendar
  coincidence only (offered elsewhere, per the tt-4gnr recount: T'rumah 1-Feb-2014).

## 2026-12-10 reference batch 83: batch 3 of the verify plan (b83), seven whole readings (speech; shots/b83, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked, the melody set in
What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Goldens tests/fixtures/golden/b83-*.txt;
gate tests/corpus/speak-b83.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | D'varim 18-Jul-2026 > "Shabbat afternoon (Va'etchanan)" (Deu 3:23-4:8 in three) | Kreinces | 0..917 | 35,434 | byte for byte |
| 2 | Ki Teitzei 22-Aug-2026 > "Shabbat afternoon (Ki Tavo)" (Deu 26:1-15 in three) | N.Schwartz | 0..1108 | 42,451 | byte for byte |
| 3 | Shavuot 22-May-2026/23-May-2026 > "Day 1" (Exo 19:1-20:23 in five, Maftir Num 28:26-31) | Moroccan (Idelsohn) | 0..2590 | 103,008 | one mark (1941), fixed: R-G2-SHUREQ-ONSET |
| 4 | Nitzavim 20-Sep-2025 (-1 year) > "Haftarah" (Isa 61:10-63:9) | Binder | 0..1364 | 52,164 | byte for byte |
| 5 | R'eh 8-Aug-2026 > "Shabbat afternoon (Shoftim)" (Deu 16:18-17:13 in three) | Rosowsky | 0..1151 | 44,151 | byte for byte |
| 6 | Custom reading, Torah, Rishon = EXO23:25-23:26 only | Common Melody | 0..92 | 3,616 | byte for byte |
| 7 | Eikev 1-Aug-2026 > "Shabbat afternoon (R'eh)" (Deu 11:26-12:10 in three) | Moses Gaster | 0..1114 | 43,186 | byte for byte |
- Six byte for byte at the first run; every row's option list (exactly, as the *-picker.png shots show it) and Details
  match. Item 1: D'varim lists "Shabbat", "Shabbat - Sheni at v1:11", "Shabbat afternoon (Va'etchanan)", "Weekday", then
  two haftarot (Eichah and Standard melody): ours the same; the afternoon line is the third. Item 4's range -1 year is
  20-Nov.-2024..30-Dec.-2026; its shot shows the original's known calendar slip "Nitzavim+Vayeilech 13-Sep-2025" above
  the row (m7; ours Ki Tavo), not a new finding.
- Item 3, **R-G2-SHUREQ-ONSET (new; generate.ts intervocalic; a sung difference).** The golden is 9 B longer than our
  call, at one mark: Exo 20:15 WA/Y.FNU80(W. ("they trembled"), mark 1941 `[AL<0,220>U <652,220> ]`, ours `[U <652,220> ]`.
  Rule: a vowelless alef/ayin whose next letter is its shureq W. takes that U for G2, so it sings `AL` after a written u
  vowel (qubuts). Not after a shureq vav (G2v's case: an ayin there stays silent): ps-book5 Ps 107:27 YFN25W.(W. mark 640
  and 109:10 YFN74W.(W. mark 1606 sing `U`, as before. Red: the rule off is red at mark 1941 alone, 102,999 B. It reaches
  three words (Isa 6:4 and Qoh 12:3 UNVERIFIED): docs/EXCEPTIONS.md E26.
- Reds (speak-b83): each golden in a neighbour melody (Common Melody, or Gaster for item 6); neighbour lines (D'varim
  "Shabbat - Sheni at v1:11", Ki Teitzei, R'eh and Eikev "Weekday", Shavuot "Day 2 (Shabbat)", Nitzavim's afternoon line);
  the custom range one verse longer.
- Validation index regenerated: 793 -> 809 of 1075 verified (by capture 435 -> 448), verses 6579 -> 6721 (the plan's
  809). The custom range EXO23:25-23:26 is Verified by capture in Common Melody, 2 of 2. Floor pins raised (red on main's
  index). Last fix R-G2-SHUREQ-ONSET.

## 2026-12-10 reference batch qa15: "+ year" from Rosh Hashanah 7-Sep-2021 (picker; shots/qa15, SHA256SUMS checked; tt-418h)
TT6 6.0.422 under Wine, clock 12/10/2026, Diaspora, All Readings, Annual. Gate tests/corpus/picker-qa15.test.ts.
1. Fresh launch, "− year" ×4 (6-Sept.-2021..16-Oct.-2023), Rosh Hashanah 7-Sep-2021/8-Sep-2021 clicked, "+ year" once:
   the range unchanged, 6-Sept.-2021..16-Oct.-2023 (the list still runs from Rosh Hashanah 7-Sep-2021 to Rosh Chodesh
   Heshvan 15-Oct-2023/16-Oct-2023); Ha'azinu 8-Oct-2022 selected (Shabbat, Details DEU32:1-32:6 ...), the list scrolled
   to the 2022 Tishrei rows. We predicted Rosh Hashanah 26-Sep-2022 selected; the range we predicted.
- **R-YEAR-AWE-PLUS (new; picker.ts stepYear, AWE_PLUS).** R-YEAR-AWE-AFTER-YK applies to "+ year" too: from a dated
  row of the Ten Days the list selects the parsha row on the first Shabbat after the Yom Kippur a year on, when there is
  one (Ha'azinu 8-Oct-2022). Red: "− year" only selects Rosh Hashanah 26-Sep-2022. Control: qa3 f (Rosh Hashanah
  2-Oct-2027 → 21-Sep-2028, 5789, Sukkot on the Shabbat after Yom Kippur) keeps the label either way.
- **The range: no new rule.** The press centres on the same-label row a year on, Rosh Hashanah 26-Sep-2022, as before;
  that row is already the centre of the "− year" ×4 range (R-YEAR-AWE-AFTER-YK's "− year" off Rosh Hashanah 16-Sep-2023
  centred there), so nothing moves. A "keep the range when the target is listed" rule is refuted by the older pins:
  of the first six "− year" presses from a fresh launch (qa3 2, qa6, qa13), five select a row inside the old range and
  every one re-centres (20-Nov.-2024..30-Dec.-2026, 2-Nov.-2023..11-Dec.-2025, …, 7-Sept.-2019..16-Oct.-2021; press 3,
  R-YEAR-RC-NO-DATE's jump to Rosh Hashanah 16-Sep-2023, is the one that leaves it). Every older pin unchanged.
- tt-418h (1) settled. Still UNVERIFIED: "+ year" from a Ten-Days parsha row (ours jumps as "− year" does), and "− year"
  from a V'zot Hab'rachah row starting in the Ten Days.

## 2026-12-11 reference batch 84: batch 4 of the verify plan (b84), seven whole readings (speech; shots/b84, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked, the melody set in
What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Goldens tests/fixtures/golden/b84-*.txt;
gate tests/corpus/speak-b84.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | Tazria+M'tzora 29-Apr-2028 (+1 year), cycle "Triennial reading - year 3" > "Shabbat Triennial year 3" (Lev 14:33-15:33 in seven, Maftir 15:31-33) | Moroccan (Idelsohn) | 0..2782 | 111,006 | byte for byte |
| 2 | Chayei Sarah 7-Nov-2026 > "Shabbat afternoon (Tol'dot)" (Gen 25:19-26:5 in three) | Common Melody | 0..1128 | 43,378 | byte for byte |
| 3 | Pesach 2-Apr-2026 > 9-Apr-2026 > "Diaspora - Intermed. Day 4" (Num 9:1-14 in three, Num 28:19-25) | Common Melody | 0..1206 | 46,143 | byte for byte |
| 4 | Rosh Hashanah 12-Sep-2026/13-Sep-2026 > "Rosh Hashanah Day 2-Standard Melody" (Gen 22 in five, Maftir Num 29:1-6) | Moroccan (Idelsohn) | 0..1518 | 60,044 | byte for byte |
| 5 | Yom Kippur 21-Sep-2026 > "Haftarah: Shacharit" (Isa 57:14-58:14) | Syrian - Halab (Aleppo) | 0..1172 | 45,907 | byte for byte |
| 6 | Tehillim only > Tehillim by Chapter > "Tehillim Chapter 138" (Ps 138:1-8) | Syrian | 0..267 | 10,495 | byte for byte |
| 7 | Custom reading, Torah, Rishon = EXO23:24-23:26 only | Common Melody | 0..159 | 6,201 | byte for byte |
- All seven byte for byte at the first run; no new rule. Every row's option list (as the *-picker.png shots show it,
  cut lines by their start) and Details match. Item 4: Rosh Hashanah 2026's Day 1 is a Shabbat, and ours lists the nine
  Torah lines exactly as the shot: "Shabbat Rosh Hashanah Day 1-Holiday Melody", "Shabbat Rosh Hashanah Day 1-Standard
  Melody", the two Reform lines, "Mincha on Shabbat - Ashkenazim (Ha'azinu)", "Mincha on Shabbat - Sephardim (Ha'azinu)",
  Day 2-Holiday, Day 2-Standard (the eighth), Day 2-Sephardim; then the haftarot (the fourth, cut, is the data's
  "Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)" spelling). Item 5: the shot shows the list's last twelve lines
  (scrolled); ours the same. Item 1's range + year is 12-Sept.-2026..21-Oct.-2028, as b82's.
- Reds (speak-b84): each golden in a neighbour melody (Common Melody, or Gaster for the Common Melody items); neighbour
  lines (Tazria+M'tzora year 2, Chayei Sarah "Weekday", Pesach "Intermed. Day 3 (on Monday)", Rosh Hashanah "Shabbat Rosh
  Hashanah Day 1-Standard Melody", Yom Kippur "Haftarah: Shacharit - Alternate", Tehillim Chapter 137); the custom range
  one verse shorter (EXO23:25-23:26, b83's). Control: Rosh Hashanah 2022 (Mon/Tue) lists no Shabbat line and its Day
  2-Standard sings b84-4 byte for byte.
- Validation index regenerated: 809 -> 824 of 1075 verified (by capture 448 -> 459), verses 6721 -> 6866 (the plan's
  824). "Tehillim by Chapter~137" (Chapter 138) is Verified by capture in Syrian, 8 of 8; the custom range EXO23:24-23:26
  is Verified by capture in Common Melody, 3 of 3. Floor pins raised (red on main's index, green on the new one).

## 2026-12-11 reference batch 85: batch 5 of the verify plan (b85), four whole readings (speech; shots/b85, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked, the melody set in
What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Goldens tests/fixtures/golden/b85-*.txt;
gate tests/corpus/speak-b85.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | Tehillim only > Tehillim by Chapter > "Tehillim Chapter 98" (Ps 98:1-9) | Syrian | 0..277 | 10,847 | byte for byte |
| 2 | Sh'mini Atzeret 3-Oct-2026 > "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad" (1Ki 8:54-66, one tab) | N.Schwartz | 0..933 | 36,153 | byte for byte after **R-BEFORE-LEGARMEH-BASE** (ours was 0..932, 36,120) |
| 3 | B'shalach 31-Jan-2026 > "Shabbat" (Exo 13:17-17:16 in seven, Maftir 17:14-16) | Moroccan (Idelsohn) | 0..6019 | 240,141 | byte for byte |
| 4 | Tehillim only > Tehillim by Chapter > "Tehillim Chapter 26" (Ps 26:1-12) | Syrian | 0..310 | 12,179 | byte for byte |
- Items 1, 3 and 4 byte for byte at the first run (item 4's 26:1 is the verse R-NAME-SHUREQ-PREFIX was written from).
  Every row's option list and Details match the *-picker.png shots (Sh'mini Atzeret: two Torah lines, two haftarot;
  B'shalach: three Torah lines, two haftarot; Tehillim by Chapter 97..110 and 25..38 in order).
- Item 2, the one difference: first differing mark 783, 1Ki 8:65 MI/L.:/BO71W) (a mercha) before X:AMF74T05 (munach +
  paseq in a revia group: MUNACH_LEGARMEH, sung alike by both, `^d d d e f d g`, marks 787-792). The original sings the
  mercha with N.Schwartz's MERCHA DEFAULT `^d6 f10 d4`: `M IY<489,165> | L AX<163,165> | V 'O<326,196>- | 'O<652,165>`
  (four marks); ours sang the style's MERCHA BEFORE="MUNACH_LEGARMEH" `^d8 d4`, one note on the stressed syllable (three
  marks, 33 characters fewer). Every other mark the same after the shift.
- **R-BEFORE-LEGARMEH-BASE** (src/core/melody/context.ts, widening L1): BEFORE compares the next unit's base name, so a
  munach legarmeh is "MUNACH" there and BEFORE="MUNACH_LEGARMEH" never holds. The data agrees: its 39 "Should be Before
  MUNACH_LEGARMEH" comments all sit on MERCHA BEFORE="MUNACH" contexts (L1's evidence, m553c Ex 20:4, m663-2 1Sa 20:21).
  Reach, every style over its books: 22 merchas move to their DEFAULT (9 in N.Schwartz Haftarah, 1Ki 8:65 the captured
  one; 13 in Zemel Torah, the data's other BEFORE="MUNACH_LEGARMEH") and 3 Yerushalmi PASHTAs before a munach legarmeh
  (Exo 29:22, 32:1, Lev 7:21) newly take PASHTA BEFORE="MUNACH" (UNVERIFIED: no capture of a non-mercha before a legarmeh). Red/green in speak-b85:
  with the context forced to hold, item 2 is our old call (0..932, 36,120 B, first difference at mark 783); every other
  corpus gate unchanged.
- Reds (speak-b85): each Torah/Haftarah golden in Common Melody; Sh'mini Atzeret "Most Ashkenazim", B'shalach "Weekday";
  Tehillim Chapters 97 and 25.
- Validation index regenerated: 824 -> 836 of 1075 verified (by capture 459 -> 464), verses 6866 -> 6950 (the plan's
  836). "Tehillim by Chapter~97" (Chapter 98, 9 of 9) and "Tehillim by Chapter~25" (Chapter 26, 12 of 12) are Verified by
  capture in Syrian; the Sh'mini Atzeret Sephardim and Chabad haftarah (13 of 13) in N.Schwartz, the matrix's first
  haftarot x N.Schwartz speech cell; B'shalach "Shabbat" in Moroccan (Idelsohn). Floor pins raised (red on main's index,
  green on the new one).

## 2026-12-11 reference batch 86: batch 6 of the verify plan (b86), five whole readings (speech; shots/b86, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked, the melody set in
What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Goldens tests/fixtures/golden/b86-*.txt;
gate tests/corpus/speak-b86.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | Rosh Hashanah 21-Sep-2028 (range + year: 12-Sept.-2026..21-Oct.-2028) > "Rosh Hashanah Day 1-Standard Melody" (Gen 21:1-34 in five, Maftir Num 29:1-6) | Moroccan (Idelsohn) | 0..1716 | 68,074 | byte for byte |
| 2 | Va'etchanan 25-Jul-2026 > "Shabbat afternoon (Eikev)" (Deu 7:12-8:10 in three) | Landau | 0..1640 | 63,401 | byte for byte |
| 3 | Tehillim only > Tehillim by Chapter > "Tehillim Chapter 28" (Ps 28:1-9) | Syrian | 0..351 | 13,606 | byte for byte |
| 4 | Rosh Hashanah 12-Sep-2026 > "Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)" (Neh 7:72-8:3, 8:9-10, two tabs) | Weisberg | 0..542 | 20,695 | byte for byte |
| 5 | Vayikra 21-Mar-2026 > "Shabbat" (Lev 1:1-5:26 in seven, Maftir 5:24-26) | Moroccan (Idelsohn) | 0..5959 | 237,926 | byte for byte |
- All five byte for byte at the first run; no rule changed. Item 5 is the reference's recapture (its first run opened Tzav
  28-Mar-2026 and was discarded; b86-5-picker.png shows the Vayikra row and its Details).
- Every row's option list and Details match the *-picker.png shots: Rosh Hashanah 2028 (not a Shabbat: seven Torah
  lines, no "Shabbat ..." or "Mincha" lines, four haftarot), Rosh Hashanah 2026 (nine Torah lines, four haftarot),
  Va'etchanan and Vayikra (three Torah lines, one haftarah), Tehillim by Chapter 28..41 in order.
- Rosh Hashanah "Day 1-Holiday Melody" reads the same tabs as "Day 1-Standard Melody": in the same melody (Moroccan) our
  call for it is item 1's string (pinned in speak-b86).
- Reds (speak-b86): each Torah/Haftarah golden in Common Melody; Rosh Hashanah 2028 "Day 2-Standard Melody",
  Va'etchanan "Weekday", Rosh Hashanah 2026 "Haftarah Rosh Hashanah Day 1", Vayikra "Weekday"; Tehillim Chapter 27.
- Validation index regenerated: 836 -> 851 of 1075 verified (by capture 464 -> 472), verses 6950 -> 7109 (the plan's
  851). "Tehillim by Chapter~27" (Chapter 28) is Verified by capture in Syrian, 9 of 9 (was 8: 28:1 opens the call);
  Va'etchanan "Shabbat afternoon (Eikev)" (25 of 25) in Landau, the matrix's first deu x Landau speech cell (Eikev~9,
  25 of 25, follows; Eikev "Shabbat" partly); Rosh Hashanah Day 1 Standard and Holiday lines (40 of 40) and Vayikra
  "Shabbat" (111 of 111) with its triennial and Maftir variants in Moroccan (Idelsohn); the Nehemiah haftarah (6 of 6)
  in Weisberg. Floor pins raised (red on main's index, green on the new one).

## 2026-12-11 reference batch 87: batch 7 of the verify plan (b87), Mattot+Masei whole in Moroccan (speech; shots/b87, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch, defaults (Accent blank), every tab ticked (b87-1-top.png), Moroccan
(Idelsohn) set in What you hear (b87-1-style.png), toolbar Play from the first tab's w1 to the end. Golden
tests/fixtures/golden/b87-1-mattot-masei.txt; gate tests/corpus/speak-b87.test.ts (one call, one comparison).
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | Mattot+Masei 11-Jul-2026 > "Shabbat" (Num 30:2-36:13 in seven, Maftir 36:11-13) | Moroccan (Idelsohn) | 0..10636 | 426,213 | byte for byte |
- Byte for byte at the first run (247 verse ends); no rule changed.
- The row's option list and Details match b87-1-picker.png: three Torah lines ("Shabbat", "Shabbat afternoon
  (D'varim)", "Weekday") and two haftarot ("Most Ashkenazim", "Sephardim"); eight tabs Rishon..Maftir as b87-1-top.png.
- Reds (speak-b87): the golden in Common Melody; Mattot+Masei "Weekday" in Moroccan; a one-byte change to our call.
- Validation index regenerated: 851 -> 864 of 1075 verified (by capture 472 -> 477), verses 7109 -> 7264 (the plan's
  864). Mattot+Masei "Shabbat" (244 of 244) and its Maftir and triennial variants, Mattot and Masei read apart, in
  Moroccan (Idelsohn). Floor pins raised (red on main's index, green on the new one).

## 2026-12-11 reference batch 88: batch 8 of the verify plan (b88), seven whole readings and Exo 20:12-14 (speech; shots/b88, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), the
melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Item 8 from the Custom
reading dialog (b88-8-dialog.png: type Torah, Rishon = EXO20:12-20:14, nothing else), one speak call. Goldens
tests/fixtures/golden/b88-*.txt; gate tests/corpus/speak-b88.test.ts.
| # | row > line | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | Sh'mini Atzeret 3-Oct-2026 > "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim" (1Ki 8:54-9:1) | Kreinces | 0..955 | 37,216 | byte for byte |
| 2 | Vayeitzei 29-Nov-2025 > "Haftarah: Most Ashkenazim (HOS12:13-14:10)" | Moses Gaster | 0..1347 | 51,354 | byte for byte |
| 3 | Tehillim only > Tehillim by Chapter > "Tehillim Chapter 144" (Ps 144:1-15) | Syrian | 0..517 | 20,085 | byte for byte |
| 4 | B'har 22-May-2027 > "Haftarah: Most Ashkenazim and Sephardim" (Jer 32:6-27) | Moses Gaster | 0..1543 | 59,040 | byte for byte |
| 5 | Yitro 7-Feb-2026 > "Haftarah: Most Ashkenazim" (Isa 6:1-7:6, 9:5-6, two tabs) | Moses Gaster | 0..1440 | 54,802 | byte for byte |
| 6 | Tehillim only > Tehillim by Chapter > "Tehillim Chapter 27" (Ps 27:1-14) | Syrian | 0..553 | 21,436 | byte for byte |
| 7 | Tehillim only > Tehillim by Chapter > "Tehillim Chapter 34" (Ps 34:1-23) | Syrian | 0..557 | 21,962 | byte for byte |
| 8 | Custom reading, Torah, Rishon = EXO20:12-20:14 | Common Melody | 0..152 | 5,869 | byte for byte |
- All eight byte for byte at the first run; no rule changed. Item 5's first reference run opened Yitro's Torah "Shabbat" by
  mistake and was discarded (README); the gated file is the recapture of the haftarah. Every row's option list and
  Details match the *-picker.png shots (Vayeitzei: three Torah lines, four haftarot; Tehillim by Chapter 136..149, 25..38
  and 34..47 in order).
- **Item 1 and R-BEFORE-LEGARMEH-BASE.** 1Ki 8:65 is the verse b85-2 (N.Schwartz) fixed. Kreinces (Haftarah) has no
  MERCHA BEFORE="MUNACH_LEGARMEH"; it has MERCHA BEFORE="MUNACH" `^a8 a8` (the data's "Should be Before MUNACH_LEGARMEH"
  comment on it) and DEFAULT `^a8 C6`. The original sings MI/L.:/BO71W) before the munach legarmeh X:AMF74T05 with
  BEFORE="MUNACH" (marks 760-762, all 165 Hz: `M IY<326,165> | L AX<122,165> | V 'O<326,165>`). So the rule's reading,
  a legarmeh is MUNACH to BEFORE, holds in a second style with the opposite outcome (a specific context, not the
  DEFAULT). Red (speak-b88): with that MERCHA context removed, item 1 differs at 1Ki 8:65.
- **Item 8, the first capture of Exo 20:13** (rule S5, until now gated only on Deut 5:17, m663-4). The original sings the
  data's one text (ta'am elyon): 20:12, then lo tirtzach, lo tinaf, lo tignov and lo ta'aneh... each as its own verse
  (6 verse ends in 3 verses). Each short commandment: "lo" on 233 Hz falling to 207 Hz (`L 'O<326,233>- 'O<652,207>`),
  a 326 ms rest, then the verb with the sof-pasuk cadence, its unstressed syllable at 207 Hz, the stress at 233 Hz
  (489 ms) falling to 185 Hz (652 ms) with `.`, then a 978 ms verse-end rest (marks 53-59, 60-66, 67-73); 20:12 and
  lo ta'aneh's "shaker" close the same way (marks 50-52, 87-89).
- Reds (speak-b88): each Torah/Haftarah golden in Common Melody (item 8 in Moses Gaster); the neighbour lines (Sh'mini
  Atzeret Sephardim and Chabad, Vayeitzei Some Ashkenazim, B'har Chabad, Yitro "Shabbat"); Tehillim Chapters 143, 26
  and 33; EXO20:12-20:13; a one-byte change to our call.
- Validation index regenerated: 864 -> 874 of 1075 verified (by capture 477 -> 486), verses 7264 -> 7325 (the plan's
  874). Verified by capture: the Sh'mini Atzeret Most Ashkenazim haftarah in Kreinces (14 of 14); the Vayeitzei Most
  Ashkenazim (28 of 28; its Some Ashkenazim line, + Joel 2:26-27, 30 of 30), B'har (22 of 22; its Chabad line, 17 of 17) and Yitro
  Most Ashkenazim (21 of 21; its Sephardim and Chabad line, 13 of 13) haftarot in Moses Gaster; Tehillim by Chapter 144, 27 and 34 in Syrian,
  each now whole (the chapter's first verse opens the call); the custom range EXO20:12-20:14 in Common Melody (captured
  whole). Floor pins raised (red on main's index, green on the new one).

## 2026-12-11 reference batch 89: the High Holiday melodies, one whole reading per HiHoliday melody (speech; shots/b89, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, default range, a fresh launch per capture, defaults (Accent blank), every tab ticked
(*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Each line
opened from its row in the picker (*-picker.png: the row's Torah lines, the line selected, its Details). Goldens
tests/fixtures/golden/b89-*.txt; gate tests/corpus/speak-b89.test.ts. No planner estimate: our call computed and
compared byte for byte.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Rosh Hashanah 12-Sep-2026 > "Shabbat Rosh Hashanah Day 1-Holiday Melody" (Gen 21:1-34, Maftir Num 29:1-6) | Binder High Holiday | 8 | 0..2196 | 84,393 | byte for byte |
| 2 | Rosh Hashanah 12-Sep-2026 > "Rosh Hashanah Day 2-Holiday Melody" (Gen 22:1-24, Maftir Num 29:1-6) | Jacobson High Holiday | 6 | 0..1887 | 72,633 | byte for byte |
| 3 | Yom Kippur 21-Sep-2026 > "Shacharit-Holiday Melody" (Lev 16:1-34, Maftir Num 29:7-11) | Spiro High Holiday | 7 | 0..2811 | 107,737 | byte for byte |
| 4 | Yom Kippur 21-Sep-2026 > "Shacharit Reform Alt.-Holiday Melody" (Deu 29:9-14, 30:1-20) | Chabad High Holiday | 6 | 0..2028 | 77,116 | byte for byte |
| 5 | Yom Kippur 21-Sep-2026 > "Minchah-Holiday Melody (Some Congregations)" (Lev 18:1-30) | N.Schwartz High Holy Days high key | 3 | 0..1317 | 50,984 | byte for byte |
| 6 | Rosh Hashanah 12-Sep-2026 > "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)" (Gen 1:1-2:3, Maftir Num 29:1-6) | Binder Hi Holiday (Mod) | 6 | 0..2335 | 89,929 | byte for byte |
- All six byte for byte at the first run; no rule changed. The first whole High Holiday readings captured, and the first
  capture of "Ashkenazic - N.Schwartz High Holy Days high key" (until now matched only on one staff shot, b28 2a).
- The picker: Rosh Hashanah 12-Sep-2026/13-Sep-2026 lists exactly its nine Torah lines (then four haftarot); Yom Kippur
  21-Sep-2026 begins with the thirteen Torah lines in view (the shot's list scrolls), "Shacharit Reform  Alt.-Standard
  Melody" with its two spaces as the data has it. Every Details matches our tabs (MAFTIR included on items 1, 2, 3, 6).
- **The melody menu.** Each of the six lines opens as type HiHoliday, labelled "High Holiday Torah", and What you hear
  offers exactly the six HiHoliday melodies in the original list's order: Binder Hi Holiday (Mod), Jacobson High Holiday,
  Binder High Holiday, Chabad High Holiday, Spiro High Holiday, N.Schwartz High Holy Days high key (stylesOfType, file
  order). Gated (speak-b89 MELODY MENU); red: the same rows' Standard Melody lines open as Torah, whose menu holds none of
  the six.
- Reds (speak-b89): each golden in the next HiHoliday melody; each against a neighbour HiHoliday line; a one-byte change.
- Validation index regenerated: 874 -> 880 of 1075 verified (by capture 486 -> 492), verses 7325 unchanged (these verses
  were already counted in other melodies). Verified by capture: the six lines above, each in its melody, every verse
  (40, 30, 39, 26, 30, 40). Pins red on main's index, green on the new one (mobile-validation.test.ts).

## 2026-12-11 reference batch 90: batch 10 of the verify plan, five whole readings (speech; shots/b90, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), the
melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Each line opened from the
range, cycle, row and line its *-picker.png shows (the Details pane = our tabs). Goldens tests/fixtures/golden/b90-*.txt;
gate tests/corpus/speak-b90.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Vaychi 3-Jan-2026 > "Shabbat" (Gen 47:28-50:26) | Moroccan (Idelsohn) | 8 | 0..4231 | 168,794 | byte for byte |
| 2 | Tehillim > Tehillim by Chapter > "Tehillim Chapter 103" (Ps 103:1-22) | Syrian | 1 | 0..583 | 22,919 | byte for byte |
| 3 | B'reisheet 14-Oct-2028 (+1 year) > "Haftarah: Sephardim, Chabad and Frankfurt a.M." (Isa 42:5-21) | Schubert | 1 | 0..808 | 30,952 | byte for byte |
| 4 | Mishpatim 6-Feb-2027 (cycle "Triennial reading - year 3") > "Shabbat Triennial year 3" (Exo 23:20-24:18) | Common Melody | 8 | 0..2012 | 77,834 | byte for byte |
| 5 | Vayeishev 13-Dec-2025 > "Haftarah" (Amos 2:6-3:8) | Spiro | 1 | 0..961 | 36,998 | byte for byte |
- All five byte for byte at the first run; no rule changed. The reference's size check (marks and length) matched on all five.
- The picker: each row lists exactly the lines its shot shows; with the cycle on "Triennial reading - year 3" Mishpatim
  lists "Shabbat Triennial year 3" in place of "Shabbat". Tehillim by Chapter lists Chapters 103..116 in order.
- **Item 3, the list's end (picker, not sung; tt-well, second sighting after b66):** after +year (12-Sept.-2026..21-Oct.-2028)
  the original's All Readings list ends B'reisheet 14-Oct-2028, Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028; ours also
  listed Noach 21-Oct-2028 (a Shabbat on the range's last day). **Fixed** by R-RANGE-END-FIRST-DAY (tt-well, below);
  speak-b90 now pins the list ending at Rosh Chodesh Heshvan.
- Reds (speak-b90): each Torah/haftarah golden in another melody (Common Melody, or Idelsohn for item 4); each against a
  neighbour line (Weekday; the other B'reisheet haftarah; Mishpatim's Annual "Shabbat"); Ps 103 against chapters 102 and
  104; a one-byte change.
- Validation index regenerated: 880 -> 890 of 1075 verified (by capture 492 -> 498), verses 7325 -> 7424. Verified by
  capture: Vaychi "Shabbat" in Idelsohn (85 of 85; the index also credits Vaychi~2, Vaychi~9 and Vayigash~8 in Idelsohn by this capture), Tehillim by Chapter 103
  in Syrian (22 of 22: Ps 103:1 now opens a call, so "Tehillim by Chapter~102" is whole, was 21 of 22 verse by verse),
  B'reisheet's Sephardim haftarah in Schubert (17 of 17), Mishpatim Triennial year 3 in Common Melody (32 of 32),
  Vayeishev's haftarah in Spiro (19 of 19). Floor pins red on main's index, green on the new one (mobile-validation.test.ts).

## 2026-12-11, tt-well: no row starts on the range's last day (R-RANGE-END-FIRST-DAY)
Evidence: every list end in the shots. A scan of the 513 Select-reading dialog shots (1000x620 crops) for a left-list
scrollbar at its top or bottom found 41 tops and 9 bottoms (positive controls b66-3, b90-3, qa11-1-pre-top found), plus
the m7 r8 whole-list strips (16-Sept-2023..25-Oct-2025, 23-Nov-2024..2-Jan-2027 both modes, 12-Nov-2028..22-Dec-2030,
6-Dec-2034..14-Jan-2037).

| Observation (list end) | 'to' or 'from' day | (a) first day < to | (b) dropped only when another row covers the day | (c) both ends exclusive |
|---|---|---|---|---|
| b66 3, b90 3, b82 4, b86 1: no Noach 21-Oct-2028 (Shabbat RC), RC Heshvan 20/21-Oct listed | to | fits | fits | fits Noach; RC (ends on to) needs first-day reading |
| m7 r8: no Noach 25-Oct-2025 (plain Shabbat) | to | fits | **refuted** | fits |
| m7 r8 (D and I): no Sh'mot 2-Jan-2027 (plain Shabbat) | to | fits | **refuted** | fits |
| b21 holidays-bottom (Holidays only): no Fast of Gedalia 30-Sep-2030 (one-day holiday) | to | fits | **refuted** | fits |
| qa15 bottom: RC Heshvan 15/16-Oct-2023 (ends on to) listed | to | fits | fits | fits (first-day) |
| qa11/qa13 tops (D and I): R'eh, RC Elul 27-Aug-2022 listed | from | fits | fits | **refuted** |
| b22/b60 tops: Vayikra 21-Mar-2026; m7 r8: Rosh Hashanah 16-Sep-2023, Chayei Sarah 23-Nov-2024 listed | from | fits | fits | **refuted** |

- **Rule:** a row (and the V'zot Hab'rachah row) is listed only if its first day is before 'to', in All Readings and
  Holidays only alike. 'from' is inclusive. `picker.ts` `pickerRows`; gated by `tests/corpus/picker-range-end.test.ts`
  (red on the old code: 4 of 9; the from-day controls green both ways) and speak-b90's range pin.
- **Not decided here (tt-9ar1):** a row running PAST 'to'. b21 all-bottom (All Readings, 17-Nov-2025..27-Dec-2027) ENDS
  with Chanukah 25-Dec-2027 > 1-Jan-2028, but m7 r8 (12-Nov-2028..22-Dec-2030) ends at Vayeishev 21-Dec-2030 without
  Chanukah 21-Dec-2030 > 28-Dec. Ours keeps "every day in range" for All, which matches r8 and not b21.
  **Decided** by reference QA16 (below): R-RANGE-END-OVERHANG, a row is listed iff its last day is at most 'to'+5.

## 2026-12-11 reference batch 91: the greedy verify plan, seven whole readings (speech; shots/b91, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), the
melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Each line opened from the
range, cycle, row and line its *-picker.png shows (the Details pane = our tabs). Goldens tests/fixtures/golden/b91-*.txt;
gate tests/corpus/speak-b91.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Vaychi 3-Jan-2026 > "Haftarah" (1Ki 2:1-12) | Chabad | 1 | 0..812 | 31,430 | byte for byte |
| 2 | Yitro 7-Feb-2026 (cycle "Triennial reading - year 1") > "Shabbat Triennial year 1" (Exo 18:1-27) | Moroccan (Idelsohn) | 8 | 0..1589 | 62,481 | byte for byte |
| 3 | Tisha B'Av 23-Jul-2026 > "Tisha B'Av - Shacharit" (Deu 4:25-40) | Propis | 3 | 0..1162 | 44,730 | byte for byte |
| 4 | Mishpatim 6-Feb-2027 (cycle "Triennial reading - year 2") > "Shabbat Triennial year 2" (Exo 22:4-23:19) | Common Melody | 8 | 0..2317 | 89,947 | byte for byte |
| 5 | Yom Kippur 21-Sep-2026 > "Minchah (Alt. Gates of Rep. Holiday Melody)" (Lev 19:1-4, 11-18, 32-37; High Holiday Torah) | Binder Hi Holiday (Mod) | 3 | 0..866 | 32,968 | byte for byte |
| 6 | K'doshim 11-May-2024 (-2 years) > "Haftarah: Some Ashkenazim (EZE22:1-19)" | Common Melody | 1 | 0..850 | 32,736 | byte for byte |
| 7 | Bo 24-Jan-2026 > "Haftarah" (Jer 46:13-28) | Rosowsky | 1 | 0..985 | 37,513 | byte for byte |
- All seven byte for byte at the first run; no rule changed. The reference's size check (marks and length) matched on all seven.
- The picker: each row lists exactly the lines its shot shows (Yom Kippur: the twelve lines its scrolled shot shows, in
  order), with the Details' tabs; the range after "-year" twice is 2-Nov.-2023..11-Dec.-2025.
- **Item 6, the fourth K'doshim haftarah line (picker text, not sung; tt-zybq, third sighting after b70 and b80):** the
  shot shows "Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)" with no "Haftarah: " prefix; ours prefixes
  it. Still one name in evidence (the Mattot/Masei "... Haftarah with ..." lines the wider rule would reach are unshown), so
  it stays open; speak-b91 reads only that exact line through it and pins ours as it is, so a fix turns it red.
- Reds (speak-b91): each golden in another melody (Common Melody, or Idelsohn for the Common Melody items; item 5 in
  Chabad High Holiday); each against a neighbour line (Weekday; Tisha B'Av Minchah; the Alt. Gates of Rep. Std Melody
  line; K'doshim's EZE22:1-16 haftarah); a one-byte change.
- Validation index regenerated: 890 -> 899 of 1075 verified (by capture 498 -> 505), verses 7424 -> 7482, the +9 the
  request expected. Verified by capture, each in its melody, every verse: Vaychi's haftarah in Chabad (12), Yitro
  Triennial year 1 in Idelsohn (27; the Annual "Shabbat" and Yitro~9 also whole in Idelsohn by it), Tisha B'Av Shacharit
  in Propis (16), Mishpatim Triennial year 2 in Common Melody (46), Yom Kippur Minchah (Alt. Gates of Rep. Holiday
  Melody) in Binder Hi Holiday (Mod) (18), K'doshim's EZE22:1-19 haftarah in Common Melody (19), Bo's haftarah in
  Rosowsky (16). The matrix gains a deu x Propis speech cell. Floor pins red on main's index (9 of 10), green on the new
  one (mobile-validation.test.ts).

## 2026-12-11 reference batch 92: the greedy verify plan, five whole readings (speech; shots/b92, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b92-*.txt; gate tests/corpus/speak-b92.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Sh'mini 11-Apr-2026 > "Haftarah: Chabad and Sephardim" (2Sa 6:1-19) | Syrian - Halab (Aleppo) | 1 | 0..1154 | 44,886 | byte for byte |
| 2 | Vayishlach 6-Dec-2025 > "Haftarah: (Obadiah 1:1-1:21)" | Schubert | 1 | 0..1180 | 45,072 | byte for byte |
| 3 | Lech L'cha 24-Oct-2026 > "Haftarah" (Isa 40:27-41:16) | Common Melody | 1 | 0..918 | 35,708 | byte for byte |
| 4 | Ki Tissa 27-Feb-2027 > "Haftarah: Most Ashkenazim" (1Ki 18:1-39) | Eliot Vogel | 1 | 0..2613 | 101,617 | byte for byte |
| 5 | D'varim 18-Jul-2026 > "Shabbat" (Deu 1:1-3:22) | Moroccan (Idelsohn) | 8 | 0..5789 | 230,320 | byte for byte |
- All five byte for byte at the first run; no rule changed. The reference's size check (marks and length) matched on all five.
- The picker: each row lists exactly the lines its shot shows, with the Details' tabs.
- Item 5: "Shabbat - Sheni at v1:11" splits the same verses at other tab ends (Kohen 1:1-10, Levi 1:11-21), so its whole
  Play is the same string as the golden; speak-b92 pins that, and uses Weekday as item 5's neighbour-line red.
- Reds (speak-b92): each golden in another melody (Common Melody, or Chabad for the Common Melody item); each against a
  neighbour line (Sh'mini's Most Ashkenazim haftarah; Vayishlach's Hosea haftarah; Lech L'cha Weekday; Ki Tissa's
  Sephardim and Chabad haftarah; D'varim Weekday); a one-byte change.
- Validation index regenerated: 899 -> 909 of 1075 verified (by capture 505 -> 512), verses 7482 -> 7656, the +10 the
  request expected. Newly whole, each in its melody: Sh'mini's 2Sa 6:1-19 haftarah in Halab (19), Vayishlach's Obadiah
  haftarah in Schubert (21), Lech L'cha's haftarah in Common Melody (21), Ki Tissa's Most Ashkenazim haftarah in Eliot
  Vogel (39) and with it the Sephardim and Chabad haftarah (1Ki 18:20-39, 20), D'varim "Shabbat" in Idelsohn (105) and
  with it "Shabbat - Sheni at v1:11" (105) and Triennial years 1, 2 and 3 (47, 29, 29). Floor pins red on main's index
  (7 of 8; the melody-only red holds on both), green on the new one (mobile-validation.test.ts).

## 2026-12-11 reference QA16: the list's end past 'to', and the "Haftarah: " prefix (picker; shots/qa16, SHA256SUMS checked; tt-9ar1, tt-zybq)
TT6 6.0.422 under Wine, All Readings, Annual. Items 1-4: the clock shifted to the given date, fresh launch, the left list
scrolled to its end (qa16-N-c-bottom); every range as predicted. Gate tests/corpus/picker-qa16.test.ts.

**R-RANGE-END-OVERHANG (tt-9ar1).** A row running past 'to' is listed iff its last day is at most 'to'+5, in All readings
and Holidays only alike (one test in `picker.ts` `pickerRows`; it replaces R-HOLIDAYS-ONLY-FIRST-DAY and All's "every day
in range"). R-RANGE-END-FIRST-DAY stays: the first day must be in ['from', 'to'). Evidence (first and last day against
'to'; Y = listed):

| Observation | list | first | last | seen | C1 first<=to-2 | C2 last<=to+5 | C3 default first-day, ±year every day | C4 first-day | old code |
|---|---|---|---|---|---|---|---|---|---|
| QA16 1: Chanukah 25-Dec-2027 > 1-Jan-2028, to 26-Dec-2027 (D, default) | All | to-1 | to+6 | N | N | **N** | Y ✗ | Y ✗ | N |
| QA16 2: Sukkot 16 > 21-Oct-2027, to 17-Oct-2027 (D, default) | All | to-1 | to+4 | Y | N ✗ | **Y** | Y | Y | N ✗ |
| QA16 3: Pesach 22 > 28-Apr-2027, to 23-Apr-2027 (I, default) | All | to-1 | to+5 | Y | N ✗ | **Y** | Y | Y | N ✗ |
| QA16 4: Chanukah 13 > 20-Dec-2028, to 16-Dec-2028 (D, +year) | All | to-3 | to+4 | Y | Y | **Y** | N ✗ | Y | N ✗ |
| b21 all-bottom: Chanukah 25-Dec-2027 > 1-Jan-2028, to 27-Dec-2027 (D, default) | All | to-2 | to+5 | Y | Y | **Y** | Y | Y | N ✗ |
| m7 r8: Chanukah 21 > 28-Dec-2030, to 22-Dec-2030 (D and I, ±year) | All | to-1 | to+6 | N | N | **N** | N | Y ✗ | N |
| b60 8: Chanukah 25-Dec-2027 > 1-Jan-2028, to 28-Dec-2027 (I, default) | Holidays | to-3 | to+4 | Y | Y | **Y** | Y | Y | Y |
| QA16 side note: Chanukah 25-Dec-2027 > 1-Jan-2028, to 31-Dec-2027 (D, default) | Holidays | to-6 | to+1 | Y | Y | **Y** | Y | Y | Y |

✗ = refuted. Only C2 fits all eight; every other picker gate (picker-*, m7-*, the speak-b* picker pins) is unchanged under
it. Other readings refuted: last<=to+4 (QA16 3, b21), "overhang at most the days in range" (QA16 3), "up to the first
Shabbat on or after 'to'" (QA16 1: that Shabbat is 1-Jan-2028, not listed). The Holidays-only list follows the same rule
(the old code took any row starting in range there); no Holidays-only shot runs past to+5 yet, so that half is the
consistency choice, pinned in the gate as "rule, not observed". Effect today: the default range at the real clock
(21-Nov-2025..31-Dec-2027) now lists Chanukah 25-Dec-2027 > 1-Jan-2028 in All readings too (to+1).
- Item 4 also pins the press: as opened 18-Oct.-2025..27-Nov.-2027 on Chayei Sarah 7-Nov-2026; "+year" gives
  7-Nov.-2026..16-Dec.-2028 with Chayei Sarah 27-Nov-2027 selected (ours as it was).
- Reds (old code): items 2, 3, 4, b21 all-bottom and the Holidays-only consistency pin; items 1, m7 r8, b60 and the side note
  were already right.

**R-HAFTARAH-WORD (tt-zybq).** A haftarah line reads "Haftarah: <name>" unless the name contains the word "Haftarah"
anywhere (was: starts with it). `picker.ts` `haftarahLabel` (also the Recent list's line names). Item 5 (real clock,
"− year", 20-Nov-2024..30-Dec-2026, Mattot+Masei 26-Jul-2025): Torah "Shabbat Rosh Chodesh", "Shabbat afternoon
(D'varim)", "Weekday"; the four haftarah lines unprefixed: "Mattot+Haftarah with first + last Rosh Chodesh verses -
Ashkenazim" (the data's own spelling), "Mattot+Masei Haftarah ... - Sephardi[m]" (cut at the edge), "... - Chabad",
"Haftarah Shabbat Rosh Chodesh (some congregations)". With K'doshim's "Ashkenazim (when Special Haftarah read for Acharei:
AMO9:7-15)" (b70, b80, b91) that is four names with the word inside. The rule changes eight labels in sedrot.xml: those
four, the three Masei "Masei Haftarah with first + last Rosh Chodesh verses - ..." lines and "Demo - B'reisheet Haftarah"
(item 6: no Demo row could be found, unshown). "Haftarat ..." and "Haftarh ..." names are not the word and keep the
prefix, as before. Every other haftarah label is unchanged.
- Reds (old code): picker-qa16 item 5 and the K'doshim pin; speak-b70, speak-b80 and speak-b91 now pin the reference's
  unprefixed line (their known-diff and "ours" pins flipped).
- Both are picker rules, not audible fixes: last-fix.json unchanged, the rule list acknowledged.

## 2026-12-11 reference batch 93: the greedy verify plan, four whole readings (speech; shots/b93, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b93-*.txt; gate tests/corpus/speak-b93.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Sh'mini 11-Apr-2026 > "Shabbat" (Lev 9:1-11:47 in seven, Maftir 11:45-47) | Moroccan (Idelsohn) | 8 | 0..4474 | 179,024 | byte for byte after **R-K1-PREV**, **R-PREPOS-SHARED-STRESS** and **R-PESIK-CONJ-ALL-BOOKS** (ours was 0..4475, 179,054) |
| 2 | Emor 2-May-2026 > "Haftarah" (Eze 44:15-31) | Common Melody | 1 | 0..1012 | 39,108 | byte for byte |
| 3 | Pesach 2-Apr-2026 > 9-Apr-2026 > "Haftarah: Pesach Day 2" (2Ki 23:1-9, 21-25) | Weisberg | 2 | 0..1366 | 52,525 | byte for byte |
| 4 | Nasso 30-May-2026 > "Haftarah" (Jud 13:2-25) | Kreinces | 1 | 0..1340 | 52,492 | byte for byte |
- Items 2, 3 and 4 byte for byte at the first run. Item 4 is the reference's recapture (README: two earlier runs, one that
  opened the Torah reading and one that selected nothing, were discarded).
- The picker: each row lists exactly the lines its shot shows, with the Details' tabs. Nasso 2026 has two Weekday lines,
  "Weekday (Num 4:21-4:33)" and "Weekday (Num 4:21-4:37)", as b93-4-picker.png shows (pinned). Pesach's shot is the top of
  a scrolled list (its first twelve lines pinned).
- Item 1 differed in three verses (first differing mark 995); the rest of the 4,475 marks were the same after each
  shift. Each is fixed by a general rule:
  - **R-K1-PREV** (events.ts; the mirror of R-K1-NEXT, every book). Lev 9:22 )AH:ARO94N )ET-*YFDOW **YFDF91Y/W: a DARGA,
    then the qere that took its ketiv's read prefix )ET- (K1) with the TEVIR. The original sings TEVIR DEFAULT `^g4 f8 g8 a4`
    (`JH EH<652,196>T | Y AH<652,196> | D 'AH<326,174>- 'AH<326,196>- 'AH<652,220>V`, marks 995-999); ours sang TEVIR
    AFTER="DARGA" `^f4 a8 g11 a11 b-8` (174 upbeats, four notes on DA, one mark more). The DARGA itself already sang
    DEFAULT, not BEFORE="TEVIR" (R-K1-NEXT): the unread ketiv between them hides each from the other's context. The rule:
    a unit on a K1 qere, with the ketiv between it and the unit before, has no previous unit (AFTER=X matches nothing).
    Reach (every style over its books, each K1 verse alone, rule on vs off): 27 (verse, style) pairs in 13 verses:
    Lev 9:22 (Common Melody, Chabad, Casablanca, Idelsohn (captured), Halab), Gen 33:4 (Rosowsky, Rosowsky (High Silluq),
    Weisberg, Binder, Binder/Mod 1, Spiro, Yerushalmi, Halab), Gen 34:3 (Casablanca), Gen 34:12 (Spiro, Yerushalmi), Exo
    22:4 (Casablanca), Deu 2:33 (Yerushalmi), 22:21 (Casablanca, Gaster), 27:10 (Casablanca, Gaster), 32:13 (Chabad), 1Ki
    6:10, 2Ki 4:34, Jer 17:19 (Gaster), 2Sa 22:23 (Binder). Every other captured K1 verse is unchanged in its captured
    style (every corpus gate green). UNVERIFIED beyond Lev 9:22 in Idelsohn. Also hiding AFTER=DISJUNCTIVE (R-KETIV-GAP,
    Tehillim) in every book gave the same verses, styles and first marks, so it is left out and R-KETIV-GAP keeps its
    Tehillim scope.
  - **R-PREPOS-SHARED-STRESS** (stress.ts; narrows S2's "a prepositive with no companion stresses its own first
    letter"). Lev 10:4 14QIR:B62W.]3 (telisha gedola, no companion, and gershayim): the original sings `K IY<652,220>R`
    unstressed, then on `V 'U` the GERSHAYIM's `D F E D C# b` and the TELISHA_GEDOLA's `g a b- a g a` (marks 1373-1386:
    the R-UNIT ORD order Gen 5:29 14ZE62H showed). Ours stressed QIR and sang the telisha's melisma there. The rule: a
    prepositive with no companion on a sub-word that has a stressing accent of its own takes that accent's syllable. Reach:
    the data's two such words, Lev 10:4 (every Torah style changes there) and Gen 5:29 (one syllable, unchanged).
    docs/EXCEPTIONS.md E27.
  - **R-PESIK-CONJ-ALL-BOOKS** (units.ts; widens R-PESIK-CONJ past Tehillim). Lev 10:12 W:/)EL-)I63YTFMF71R05? B.FNFY/W02
    (kadma + mercha + paseq): `M 'AH<326,233>- 'AH<326,220>R` and straight on to `B AH<326,220>` (marks 1790-1792), no
    rest; ours rested e (`[JH<326,>-]`). Reach: in the catalogue only Lev 10:12 (every Torah style: the rest goes; in the
    Ashkenazic styles and Casablanca the notes before it move too, as the unit is no group head: UNVERIFIED); Neh 8:7
    W:/$"R"71B:YF74H05]3 is in no catalogue reading. docs/EXCEPTIONS.md E28.
  - Interactions: R-BEFORE-LEGARMEH-BASE and L1 decide BEFORE (the next unit) on a munach legarmeh; none of the three
    words is one, and R-K1-PREV changes only AFTER. The mercha + paseq of Lev 10:12 keeps its name (no MERCHA_LEGARMEH:
    no REVIA group, no `]+` hint), so the legarmeh rules do not reach it. S1/S5 place the gershayim's stress on the shureq
    of B.W. as before; R-PREPOS-SHARED-STRESS only moves the telisha there. The Moroccan (Idelsohn) rules of earlier
    batches (R-BB-ZARKA-TWICE, R-GROUP-ALIYAH, R-GROUP-BOOK-END, R-QAMATS-BATIM, R-G2-SHUREQ-ONSET) hold on item 1 and
    on their own gates (speak-b45, b71, b75, b81, b83, b87, b92 green).
- Red/green (speak-b93): each rule's marks pinned to the golden; with one rule off only its own verse's marks differ (Lev
  9:22 marks 995-1000, Lev 10:4 1373-1386, Lev 10:12 1792); all three off give our old call (0..4475, 179,054 B, first
  difference at mark 995). Reds: each golden in another melody (Common Melody, or Chabad for the Common Melody item) and
  against a neighbour line (Sh'mini and Emor Weekday, Pesach Day 1's haftarah, Nasso Weekday (Num 4:21-4:37)); a one-byte
  change.
- Validation index regenerated: 909 -> 916 of 1075 verified (by capture 512 -> 517), verses 7656 -> 7786, the +7 the
  request expected. Newly whole, each in its melody: Sh'mini "Shabbat" in Idelsohn (91) and with it Triennial years 1, 2
  and 3 (35, 41, 47), Emor's haftarah in Common Melody (17), Pesach Day 2's haftarah in
  Weisberg (14), Nasso's haftarah in Kreinces (24). Sh'mini Weekday and the Shabbat afternoon (Sh'mini) lines of Tzav and
  Pesach (Lev 9:1-16) gain Idelsohn (16, already Verified in Common Melody). Floor pins red on main's index (5 of 6; the
  melody-only red holds on both), green on the new one (mobile-validation.test.ts).
- Audible fixes: last-fix.json now names R-PREPOS-SHARED-STRESS (Lev 10:4); the rule list acknowledged.

## 2026-12-11 reference batch 94: the greedy verify plan, four whole readings (speech; shots/b94, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b94-*.txt; gate tests/corpus/speak-b94.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Vayeira 31-Oct-2026 > "Haftarah: Most Ashkenazim" (2Ki 4:1-37) | Moses Gaster (Spanish-Portuguese) | 1 | 0..2261 | 87,628 | byte for byte |
| 2 | Rosh Hashanah 12-Sep-2026/13-Sep-2026 > "Haftarah Rosh Hashanah Day 2" (Jer 31:1-19) | Common Melody | 1 | 0..1103 | 42,387 | byte for byte |
| 3 | B'shalach 31-Jan-2026 > "Haftarah: Ashkenazim" (Jud 4:4-5:31) | Common Melody | 1 | 0..2944 | 115,083 | byte for byte |
| 4 | Chayei Sarah 7-Nov-2026 > "Shabbat" (Gen 23:1-25:18 in seven, Maftir 25:16-18) | Moroccan (Idelsohn) | 8 | 0..5039 | 200,810 | byte for byte |
- All four byte for byte at the first run. No rule changed.
- The picker: Vayeira, B'shalach and Chayei Sarah 2026 list exactly the lines their shots show, with the Details' tabs;
  Rosh Hashanah's shot is the top of a scrolled list (its first twelve lines pinned).
- Reds (speak-b94): each golden in another melody (Common Melody, or Chabad for the Common Melody items) and against a
  neighbour line (Vayeira's and B'shalach's Sephardic haftarot, Rosh Hashanah Day 1's haftarah, Chayei Sarah Weekday); a
  one-byte change.
- Validation index regenerated: 916 -> 925 of 1075 verified (by capture 517 -> 523), verses 7786 -> 7957, the +9 the
  request expected. Newly whole, each in its melody: Vayeira's Most Ashkenazim haftarah in Gaster (37) and with it the
  Sephardim and Frankfurt line (2Ki 4:1-23, 23), Rosh Hashanah Day 2's haftarah in Common Melody (19), B'shalach's
  Ashkenazim haftarah in Common Melody (52) and with it the Sephardim line (Jud 5:1-31, 31), Chayei Sarah "Shabbat" in
  Idelsohn (105) and Triennial years 1, 2 and 3 (29, 43, 33). Vayeira's Shabbat afternoon (Chayei Sarah) and Chayei
  Sarah Weekday (Gen 23:1-16) gain Idelsohn (16). Floor pins red on main's index (6 of 7; the melody-only red holds on
  both), green on the new one (mobile-validation.test.ts).

## 2026-12-11 reference batch 95: the greedy verify plan, three whole readings (speech; shots/b95, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b95-*.txt; gate tests/corpus/speak-b95.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Va'etchanan 25-Jul-2026 > "Haftarah" (Isa 40:1-26) | Common Melody | 1 | 0..1102 | 42,649 | byte for byte |
| 2 | Korach 20-Jun-2026 > "Shabbat" (Num 16:1-18:32 in seven, Maftir 18:30-32) | Moroccan (Idelsohn) | 8 | 0..5149 | 205,143 | byte for byte |
| 3 | Tzav 28-Mar-2026 > "Shabbat" (Lev 6:1-8:36 in seven, Maftir 8:33-36) | Moroccan (Idelsohn) | 8 | 0..4896 | 196,129 | byte for byte |
- All three byte for byte at the first run. No rule changed.
- Item 3: the reference says it is byte-identical to the Tzav it opened by mistake in b86. That capture was discarded (b86
  README) and is not in the handoff (no 196,129 B file but b95-3), so there is no repeatability control.
- The picker: Va'etchanan, Korach and Tzav 2026 list exactly the lines their shots show, with the Details' tabs.
- Reds (speak-b95): each golden in another melody (Chabad for item 1, Common Melody for 2 and 3) and against the
  neighbour line Weekday; a one-byte change.
- Validation index regenerated: 925 -> 934 of 1075 verified (by capture 523 -> 528), verses 7957 -> 8151, the +9 the
  request expected. Newly whole, each in its melody: Va'etchanan's haftarah in Common Melody (26), Korach "Shabbat" in
  Idelsohn (95) and Triennial years 1, 2 and 3 (50, 40, 36), Tzav "Shabbat" in Idelsohn (97) and Triennial years 1, 2
  and 3 (33, 28, 36); the date-specific Maftir variants of both follow. Korach~9, Sh'lach~8, Tzav~9 and Vayikra~12 gain
  Idelsohn (13, 13, 11, 11). Floor pins red on main's index (5 of 5), green on the new one (mobile-validation.test.ts).

## 2026-12-11 reference batch 96: the greedy verify plan, seven whole readings (speech; shots/b96, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), the
melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Each line opened from the row
and line its *-picker.png shows (the Details pane = our tabs). Item 1 in the +1 year range (12-Sept.-2026..21-Oct.-2028),
item 7 in the -1 year range (20-Nov.-2024..30-Dec.-2026), item 6 under Tehillim only, the rest in the default range.
Goldens tests/fixtures/golden/b96-*.txt; gate tests/corpus/speak-b96.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | B'midbar 27-May-2028 > "Haftarah" (Hos 2:1-22) | Common Melody | 1 | 0..1157 | 44,825 | byte for byte |
| 2 | Pesach 2-Apr-2026 > 9-Apr-2026 > "Haftarah: Pesach Day 8" (Isa 10:32-12:6) | Chabad | 1 | 0..1165 | 45,429 | byte for byte |
| 3 | T'tzaveh 20-Feb-2027 > "Haftarah" (Eze 43:10-27) | Common Melody | 1 | 0..1170 | 44,935 | byte for byte after **R-LENT-SPLIT** (ours was the same size, 3 marks different) |
| 4 | Ki Tavo 29-Aug-2026 > "Haftarah" (Isa 60:1-22) | Common Melody | 1 | 0..1142 | 44,466 | byte for byte after **R-LONG-SHEWA-CONJ** (ours was 0..1141, 44,435) |
| 5 | T'rumah 21-Feb-2026 > "Haftarah" (1Ki 5:26-6:13) | Common Melody | 1 | 0..1158 | 44,933 | byte for byte after **R-HIRIQ-VAV** (ours was 44,924) |
| 6 | Tehillim by Chapter > "Tehillim Chapter 37" (Ps 37:1-40) | Syrian | 1 | 0..1073 | 41,889 | byte for byte |
| 7 | Mishpatim 22-Feb-2025 > "Haftarah" (Jer 34:8-22, 33:25-26) | Rosowsky | 2 | 0..1364 | 52,424 | byte for byte |
- Items 1, 2, 6 and 7 byte for byte at the first run. Item 3 matched in size only (the README's "size-match" is not a byte
  comparison): its bytes differed at marks 143, 144 and 147. Items 4 and 5 differed in size, as the README says.
- Item 3, **R-LENT-SPLIT** (allocate.ts, events.ts; widens K2 / R-LENT-UNIT). Eze 43:11 W:/KFL-*CW.RFTOW
  **C63W.ROTF70/YW: the qere took its ketiv's read prefix W:/KFL- (two syllables, K1) and has two accents, KADMA on CU and
  MAHPAKH on TF. The original sings the KADMA's upbeats on the lent syllables at k = 0 (`V AX<163>`, `CZ O<489>L`; ours k 2:
  122, 326) and the MAHPAKH's one upbeat on RO at s. 245 (k 1 + the 2 lent syllables + A6; ours k 1 + A6, e 326). The rule:
  a unit that is not its word's last and owns only lent pre-tonic syllables compresses as k = 0 for any number of lent
  syllables (it was one only: 1Sa 20:38), and the word's last unit counts the lent syllables an earlier unit sings. Reach
  (every Haftarah style, each qere verse of the data alone, rule on vs off): Eze 43:11 alone, in 25 styles (docs/EXCEPTIONS.md E31).
- Item 4, **R-LONG-SHEWA-CONJ** (syllabify.ts shewa W6l; completes W6q qamats and W6u shureq). Isa 60:21 YI74YR:$W.: the
  munach's hiriq-yod is long, and the shewa after it is vocal, `Y 'IY | R AX<61> | SH U` (marks 1070-1072; ours `Y 'IY R |
  SH U`, one mark short). The rule: outside Psalms, after a hiriq-yod, holam or tsere stressed by a munach, mercha or galgal
  (a quiescent mater may stand between), a bare shewa before a plain letter with a full vowel is vocal; Psalms' W6c
  already reads so (Ps 37:22, the same word, vocal in ps-book1 and in item 6). Reach: 14 words outside Psalms, Isa 60:21 the
  only one captured; the holam and tsere ones (Gen 19:5, 26:32, Hab 2:8, 2:17, Isa 29:20, 51:7, Jer 17:19, 46:8, 46:9, Eze
  22:27, 36:14, Amo 9:5, Mic 6:11) are UNVERIFIED: the whole corpus suite is the same with them in or out (both runs made).
  docs/EXCEPTIONS.md E30.
- Item 5, **R-HIRIQ-VAV** (generate.ts letter). 1Ki 6:1 ZI81W, the month Ziv: the original sings the vav,
  `'IY<652,165>V <0,165>` (mark 459; ours had no V, 9 B short). M2 silenced every bare vav right after a hiriq, which is
  right only for the perpetual qere hi' written HIW) (200 words, each before its alef). The rule: silent only before an
  alef. Reach: 1Ki 6:1 and 6:37 ZI75W00, the data's only such words (docs/EXCEPTIONS.md E29).
- Interaction with the recent rules: R-K1-PREV off changes none of items 3-5 (the KADMA of Eze 43:11 sings the same
  context either way). R-KETIV-GAP-A6-ALL-BOOKS is engaged and confirmed twice more: off, item 3 differs at marks 143-144
  (the lent W:/KFL- would be assimilated by the TELISHA_KETANA before the ketiv) and item 5 at marks 972-974 (another
  qere of 1Ki 6). R-LENT-SPLIT's k = 0 for the KADMA is taken with A6 hidden, as that rule says. R-PREPOS-SHARED-STRESS,
  R-PESIK-CONJ-ALL-BOOKS and R-BEFORE-LEGARMEH-BASE reach none of the changed words; their gates (speak-b88, b93) and the
  whole corpus suite (174 files, in seven chunks) are green with the three rules.
- Red/green (speak-b96): each rule's marks pinned to the golden; with one rule off only its own marks differ (item 3 marks
  143-147, item 4 1070-1071, item 5 459) and the other two items stay byte for byte; off, each gives our old call (0..1170
  44,935; 0..1141 44,435; 0..1158 44,924). Reds: each golden in another melody (Chabad, or Common Melody for items 2 and 7;
  Syrian is Tehillim's only style, so item 6 is checked against Chapters 36 and 38) and against a neighbour line; a
  one-byte change.
- The picker: each row lists the lines its shot shows. T'rumah 2026's afternoon line reads "Shabbat afternoon
  (T'tazaveh)" (sic, as the shot). Pesach's three "(Some - EZE...)" lines carry a trailing blank in sedrot.xml that the shot
  cannot show; the gate compares labels with it trimmed. Pesach and Tehillim by Chapter are scrolled: the shown run is pinned.
- Repeatability control (b95 item 3): the b86 session's Tzav capture, first said discarded, is now in the handoff
  (shots/b86/control/b86-5-tzav.txt, reference #52512, in b86's SHA256SUMS). Its sha256
  ba602fc1da16b312ff3f82aba27a6d7045509a00860b0521b9465c5d4bc38d5d equals b95-3's and our golden's: two separate sessions,
  same reading and melody, byte-identical (196,129 B). Pinned as a constant in speak-b95 (it does not read the handoff).
- Also: syllables-shewa-psalms' golden scan (no AX mark with a sounded coda) lists b94-3 mark 2880 `VV AX<82,247>JH<10,>`
  (the same quiescent alef as qa3-1's Gen 45:14) since b94; the expectation now names both.
- Validation index regenerated: 934 -> 941 of 1075 verified (by capture 528 -> 535), verses 8151 -> 8274, the +7 the
  request expected. Newly whole, each in its melody: the haftarot of B'midbar (Common Melody, 22), Pesach Day 8 (Chabad,
  25), T'tzaveh (Common Melody, 18), Ki Tavo (Common Melody, 22), T'rumah (Common Melody, 20) and Mishpatim (Rosowsky,
  17); Tehillim by Chapter 37 in Syrian 39 -> 40 of 40 (37:1 opens the call), now Verified. Floor pins red on main's index
  (8 of 9; the melody-only red holds on both),
  green on the new one (mobile-validation.test.ts).

## 2026-12-11 reference batch 97: the greedy verify plan, two whole readings (speech; shots/b97, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b97-*.txt; gate tests/corpus/speak-b97.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Tol'dot 22-Nov-2025 > "Shabbat" (Gen 25:19-28:9 in seven, Maftir 28:7-9) | Moroccan (Idelsohn) | 8 | 0..5118 | 203,828 | byte for byte with b96's **R-LONG-SHEWA-CONJ** (main before b96: 0..5117, 203,790) |
| 2 | T'tzaveh 20-Feb-2027 > "Shabbat" (Exo 27:20-30:10 in seven, Maftir 30:8-10) | Moroccan (Idelsohn) | 8 | 0..5270 | 209,691 | byte for byte |
- Item 2 byte for byte at the first run (the reference's size-match was a byte match too).
- Item 1 differed from the call the request was made from (main at b95) at one word, first differing mark 2218: Gen 26:32
  WA/Y.O71)M:RW. L/O73W ("and they said to him"), the holam of YO stressed by a mercha (71), no meteg, then the quiescent
  alef and M:. The original sings `V AH | YY 'O | M AX<61,174> | R U | L 'O` (marks 2217-2221): the shewa under the mem is
  vocal, a syllable of its own. We sang `V AH | YY 'O M | R U` (W6: silent after the stressed vowel), one mark and 38
  characters short, every later mark numbered one off and otherwise the same.
  - The same phenomenon as b96 4 (Isa 60:21 YI74YR:$W.), fixed there while this batch was diagnosed: **R-LONG-SHEWA-CONJ**
    (syllabify.ts W6l) reads the bare shewa after a hiriq-yod, holam or tsere stressed by a conjunctive (74 71 93; a
    quiescent mater between allowed) as vocal outside Psalms. Gen 26:32 was one of its 13 UNVERIFIED words; b97 is its
    first holam golden (docs/EXCEPTIONS.md E30 updated). No second rule: a holam-only W6o, written here first, reached
    exactly the 12 holam words of W6l's 14 and was dropped for W6l on the rebase. Reach unchanged: 14 words outside
    Psalms, now 2 captured (Isa 60:21, Gen 26:32).
- Red/green (speak-b97): the rule's marks pinned to the golden; with R-LONG-SHEWA-CONJ off our call is the old one
  (0..5117, 203,790 B, first difference at mark 2218) and every other mark matches the golden's one place on. Reds: each
  golden in Common Melody, and against the neighbour line Weekday; a one-byte change.
- Validation index regenerated (on main after b96): 941 -> 949 of 1075 verified (by capture 535 -> 539), verses 8274 ->
  8445, the +8 the request expected. Newly whole, each in Idelsohn: Tol'dot "Shabbat" (106) and Triennial years 1, 2 and
  3 (38, 40, 28), T'tzaveh "Shabbat" (101) and Triennial years 1, 2 and 3 (32, 31, 38). The Weekday lines (Tol'dot~9,
  T'tzaveh~9) and the week before's Shabbat afternoon lines (Chayei Sarah~8, T'rumah~14) gain Idelsohn (21, 14, 21, 14).
  Floor pins red on main's index, green on the new one (mobile-validation.test.ts).
- No new rule name: last-fix.json keeps b96's R-LONG-SHEWA-CONJ (the same rule this batch's fix is).

## 2026-12-11 reference batch 100: the greedy verify plan, two whole readings (speech; shots/b100, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b100-*.txt; gate tests/corpus/speak-b100.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Sh'lach 13-Jun-2026 > "Shabbat" (Num 13:1-15:41 in seven, Maftir 15:37-41) | Moroccan (Idelsohn) | 8 | 0..5540 | 221,266 | byte for byte |
| 2 | Emor 2-May-2026 > "Shabbat" (Lev 21:1-24:23 in seven, Maftir 24:21-23) | Moroccan (Idelsohn) | 8 | 0..5644 | 225,658 | byte for byte |
- Both byte for byte at the first run (the reference's size-match was a byte match too). No engine change, no new rule.
- Reds (speak-b100): each golden against Common Melody, and against the neighbour line Weekday; a one-byte change. Picker:
  each row lists exactly the lines its shot shows; the rows either side pinned from the capture day's range.
- Validation index regenerated (on main after b97): 949 -> 957 of 1075 verified (by capture 539 -> 543), verses 8445 ->
  8543, the +8 the request expected (its 963 -> 971 counted b98 and b99 in flight). Newly whole, each in Idelsohn:
  Sh'lach "Shabbat" (119) and Triennial years 1, 2 and 3 (40, 45, 34), Emor "Shabbat" (124; main had 53) and Triennial
  years 1, 2 and 3 (40, 39, 45). The Weekday lines (Sh'lach~9, Emor~9) and the week before's Shabbat afternoon lines
  (B'ha'alotcha~8, Acharei+K'doshim~8, K'doshim~12) gain Idelsohn (20, 15, 20, 15, 15).
  - Side effect, by the index's own rules: Sh'lach opens (mark 0) with Num 13:1 "va-y'dabber YHVH el Moshe lemor", the
    words and marks of Exo 30:11, the first verse of Ki Tissa and of the Shekalim Maftir. So Ki Tissa gains that verse in
    Idelsohn (38 -> 39 of 139), and the Shabbat Shekalim variants (`~m<i>` of Mishpatim, T'rumah, Vayakhel, P'kudei,
    Vayakhel+P'kudei, Ki Tissa), indexed only once their Maftir reads a verse in question, now appear in Idelsohn at their
    base counts plus that verse. Likewise one verse each (text Sh'lach shares) in Nasso, B'ha'alotcha, Pinchas, Balak, the Chanukah days. None
    becomes Verified. Floor pins red on main's index (5 of 5), green on the new one (mobile-validation.test.ts).
- last-fix.json unchanged (no rule).
## 2026-12-11 reference batch 99: the greedy verify plan, four whole readings (speech; shots/b99, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b99-*.txt; gate tests/corpus/speak-b99.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | D'varim 18-Jul-2026 > "Haftarah - Standard melody" (Isa 1:1-27) | Common Melody | 1 | 0..1242 | 48,041 | byte for byte |
| 2 | Shoftim 15-Aug-2026 > "Shabbat" (Deu 16:18-21:9 in seven, Maftir 21:7-9) | Moroccan (Idelsohn) | 8 | 0..5455 | 216,356 | byte for byte after **R-MATER-VAV-BEFORE-VAV** (ours was 216,347) |
| 3 | Sh'mot 10-Jan-2026 > "Haftarah: Ashkenazim" (Isa 27:6-28:13, 29:22-23) | Common Melody | 2 | 0..1262 | 48,725 | byte for byte after **R-SHEWA-DAGESH-ALEF** (ours was 0..1261, 48,688) |
| 4 | Sukkot 26-Sep-2026 > 1-Oct-2026 > "Haftarah: Sukkot Shabbat Chol Hamoed" (Eze 38:18-39:16) | Common Melody | 1 | 0..1308 | 50,418 | byte for byte |
- Items 1 and 4 byte for byte at the first run. Items 2 and 3 differed from the request's call (made on main at b95) and
  still differed on main after b96 and b97: b96's R-LONG-SHEWA-CONJ, R-HIRIQ-VAV and R-LENT-SPLIT reach neither word.
- Item 2, **R-MATER-VAV-BEFORE-VAV** (generate.ts letter), first differing mark 1910: Deu 18:10 B.:N/O75W-W./BIT./O73W
  ("his son or his daughter"). The original sings `B AX | N <0,233>O <245,233>V <0,233> | U | V IY | T 'O`: the holam
  male's vav, before the maqaf and the conjunction W., is the coda V. We sang `N O` (M2: a bare vav right after O is
  silent), 9 characters short, every other mark the same. The rule: a vav mater is silent after O (or IY, or O and a
  quiescent alef) unless the next letter is a vav. Reach: the data's only vav mater before a vav (text search over every
  reading), captured in Idelsohn (docs/EXCEPTIONS.md E33).
- Item 3, **R-SHEWA-DAGESH-ALEF** (syllabify.ts shewa W5a), first differing mark 66: Isa 27:8 B.:/SA)S.:)F73H ("in
  measure"). The original sings `B AX<82> | S AH JH<10,> | SS AX<82> | JH<10,>'AH<489>` (marks 66-69): the shewa under the
  doubled samekh is vocal. We sang `B AX<122> | S AH JH SS | JH 'AH` (W5 needs the dagesh letter right after the vowel;
  the quiescent alef between sent it to W7, silent after the short patach), one mark and 37 characters short, every later
  mark numbered one off and otherwise the same. The rule: W5 also with only quiescent alefs between the vowel and the
  dagesh letter (after a vowel sound a dagesh is forte). Reach (every word of the readings, rule on vs off): Isa 27:8 alone
  (docs/EXCEPTIONS.md E34).
- Red/green (speak-b99): each rule's marks pinned to the golden; each rule off gives our old call (item 2 216,347 B,
  first difference at mark 1910 and no other mark; item 3 0..1261, 48,688 B, first difference at mark 66, every later
  mark the golden's one place on), and each rule off leaves the other items byte for byte. Reds: each golden in another
  melody, and against a neighbour line (Weekday; Haftarah: Sephardim; Haftarah: Sukkot Day 2); a one-byte change.
  D'varim's "Haftarah - Eichah Melody" line is the same Isa 1:1-27, so in Common Melody it gives the same string.
- Validation index regenerated (on main after b100): 957 -> 964 of 1075 verified (by capture 543 -> 548), verses 8543 ->
  8668. Newly whole: Shoftim "Shabbat" (97) and Triennial years 1, 2 and 3 (30, 30, 37) in Idelsohn, Sh'mot "Haftarah:
  Ashkenazim" (23) and Sukkot "Haftarah: Sukkot Shabbat Chol Hamoed" (22) in Common Melody, and D'varim "Haftarah -
  Standard melody" 26 -> 27 in Common Melody. Shoftim's Weekday line and R'eh's Shabbat afternoon line gain Idelsohn (18,
  18). Floor pins red on main's index, green on the new one (mobile-validation.test.ts).

## 2026-12-11 reference batch 102: the greedy verify plan, two whole readings (speech; shots/b102, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs); item 2
with the row selected first, then the cycle dropdown on "Triennial reading - year 2".
Goldens tests/fixtures/golden/b102-*.txt; gate tests/corpus/speak-b102.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Bo 24-Jan-2026 > "Shabbat" (Exo 10:1-13:16 in seven, Maftir 13:14-16) | Moroccan (Idelsohn) | 8 | 0..5835 | 233,632 | byte for byte |
| 2 | Va'etchanan 25-Jul-2026, Triennial year 2 > "Shabbat Triennial year 2" (Deut 5:1-6:25 in seven, Maftir 6:23-25) | Common Melody | 8 | 0..3693 | 143,044 | byte for byte |
- Both byte for byte at the first run (the reference's size-match was a byte match too). No engine change, no new rule.
- Reds (speak-b102): each golden against another melody (Common Melody / Chabad), and against the neighbour line Weekday;
  item 2 against the Annual "Shabbat" line of the same row; a one-byte change. Picker: each row lists exactly the lines
  its shot shows (item 2 under the year-2 cycle; Annual lists "Shabbat", year 3 "Shabbat Triennial year 3"); the rows
  either side pinned from the capture day's range.
- Validation index regenerated (on main after b99/b100): 964 -> 970 of 1075 verified (by capture 548 -> 551), verses
  8668 -> 8697 (the request's 975 -> 981 counted batches in flight). Newly whole: Bo "Shabbat" in Idelsohn (106; main had
  51) and Triennial years 1, 2 and 3 (32, 35, 39), the Bo Weekday line and Va'eira's Shabbat afternoon (Bo) line (11
  each); Va'etchanan Triennial years 2 and 3 in Common Melody (55, main 51; 66, main 63). Side effect, by the index's own
  rules: Exo 13:1-16 is the Torah reading of the Pesach intermediate days that read it (Diaspora day 1 and day 2 on
  Sunday, Israel day 2 and day 3 on Sunday), so those become whole in Idelsohn (7 -> 23 of 23). Floor pins red on
  main's index, green on the new one (mobile-validation.test.ts).
- last-fix.json unchanged (no rule).

## 2026-12-11 reference batch 103: the greedy verify plan, three whole readings (speech; shots/b103, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b103-*.txt; gate tests/corpus/speak-b103.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Lech L'cha 24-Oct-2026 > "Shabbat" (Gen 12:1-17:27 in seven, Maftir 17:24-27) | Moroccan (Idelsohn) | 8 | 0..5864 | 234,527 | byte for byte |
| 2 | Vayikra 21-Mar-2026 > "Haftarah" (Isa 43:21-44:23) | Eliot Vogel | 1 | 0..1540 | 59,689 | byte for byte |
| 3 | Sukkot 26-Sep-2026 > 1-Oct-2026 > "Haftarah: Sukkot Day 1" (Zec 14:1-21) | Common Melody | 1 | 0..1451 | 56,255 | byte for byte |
- All three byte for byte at the first run (the reference's size-match was a byte match too). No engine change, no new rule.
- Reds (speak-b103): each golden against another melody (Common Melody / Chabad), and against a neighbour line (Weekday,
  Weekday, Haftarah: Sukkot Day 2); a one-byte change. Picker: each row lists exactly the lines its shot shows; the rows
  either side pinned from the capture day's range.
- Validation index regenerated (on main after b102): 970 -> 976 of 1075 verified (by capture 551 -> 555), verses
  8697 -> 8862 (the request's 981 -> 987 counted batches in flight). Newly whole: Lech L'cha "Shabbat" in Idelsohn (126;
  main had none) and Triennial years 1, 2 and 3 (38, 45, 43), the Lech L'cha Weekday line and Noach's Shabbat afternoon
  (Lech L'Cha) line (13 each); the Vayikra haftarah in Eliot Vogel (31); the Sukkot Day 1 haftarah in Common Melody (21).
  Floor pins red on main's index, green on the new one (mobile-validation.test.ts).
- last-fix.json unchanged (no rule).
## 2026-12-11 reference batch 101: the greedy verify plan, four whole readings (speech; shots/b101, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row (and, for 2 and 4, then the cycle dropdown) and line its *-picker.png
shows (the Details pane = our tabs). Goldens tests/fixtures/golden/b101-*.txt; gate tests/corpus/speak-b101.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Tol'dot 22-Nov-2025 > "Haftarah" (Mal 1:1-2:7) | Common Melody | 1 | 0..1346 | 52,183 | byte for byte |
| 2 | Ki Tavo 29-Aug-2026, Triennial year 1 > "Shabbat Triennial year 1" (Deu 26:1-27:10, Maftir 27:7-10) | Avery/Binder | 8 | 0..2232 | 86,744 | byte for byte after **R-EOA-KQ-BACK** (ours was 0..2234, 86,812) |
| 3 | D'varim 18-Jul-2026 > "Haftarah - Eichah Melody" (Isa 1:1-27) | Common Melody; Eichah Melody: Spiro (default) | 1 | 0..1464 | 55,586 | byte for byte |
| 4 | Ki Tavo 29-Aug-2026, Triennial year 2 > "Shabbat Triennial year 2" (Deu 26:12-28:6, Maftir 28:4-6) | Binder Mod 2 | 8 | 0..2358 | 91,861 | byte for byte |
- Items 1, 3 and 4 byte for byte at the first run (on main after b99).
- Item 3's melody: b101-3-style.png shows two rows, "Melody: Ashkenazic - Common Melody" and "Eichah Melody: Ashkenazic -
  Spiro" (the TYPEAUX="Eichah" row on its default). The line sings Isa 1:1 and 1:27 in Common Melody and 1:2-26 in
  Spiro's Eichah melody (H19, as b25 3a): the golden is b25-3a's string (Play to end of Aliyah) plus the toolbar Play's
  closing mark 1464. All Common Melody (the "Standard melody" line's call) is red.
- Item 2, **R-EOA-KQ-BACK** (core/speak/sections.ts eoaKqBack), first differing mark 1964: Deut 27:9 LA/YHWF73H
  ):ELOHE75Y/KF ("to the LORD your God"). The original closes 27:9 with END_OF_ALIYAH, TIPCHA `^d10 C8 a8` and SILLUQ
  `^a10 g8 d3` (`L A1<245,155> | D O<245,155> | N 'AH<326,277> 'AH<326,233>Y | … CZ AH<652,155>`), in Sh'vi'i
  (DEU27:5-27:10, marks 1964-1972) and again in the Maftir (DEU27:7-27:10, 2166-2173), as it closes 27:10. We sang 27:9
  plain (TIPCHA DEFAULT `^g8 a10 C12 g8`, one mark more each time), 2 marks and 68 characters more. Every other verse
  close of the 33 is the golden's (END_OF_ALIYAH on the eight part ends only). Not the style's data: Avery/Binder's
  TIPCHA and SILLUQ have no other context with those notes (only END_OF_ALIYAH), and forcing END_OF_ALIYAH on 27:9 alone
  makes the call byte for byte. The same 27:9 and 27:10 end item 4's Chamishi (DEU27:6-27:10, then Shishi from 27:11),
  and there 27:9 closes plain (Binder Mod 2 ends it on f, 185 Hz; its END_OF_ALIYAH would end on d); so does Exo 22:25
  in b91 4 (Mishpatim year 2, R'vi'i ending on the ketiv/qere verse 22:26, then 22:27). The rule: a Torah part whose
  last verse has a ketiv/qere (27:10 *MIC:WOT/OW **MIC:WOT/FYW), and after which the call does not go on to the next
  verse (the Maftir jumps back to 27:7; the Maftir ends the call), closes its verse before the last with END_OF_ALIYAH
  too. Its mechanism is UNVERIFIED; the binary question (layout or style) and the captures that settle it are in
  docs/EXCEPTIONS.md E35. Reach (every Torah option with its Maftir, every tab played): Ki Tavo year 1's Sh'vi'i and
  Maftir only; a call that ends on another tab with a ketiv/qere last verse (played alone, Play to end of Aliyah) too,
  UNVERIFIED (E35 lists them).
- Red/green (speak-b101): the rule off gives our old call (0..2234, 86,812 B, first difference at mark 1964) and leaves
  item 4 byte for byte; the rule without its layout condition is red on item 4 (mark 1321, 27:9 in Chamishi) and on b91
  4. Reds: each golden in another melody, against a neighbour line (Weekday; "Haftarah - Standard melody"), Avery/Binder
  and Binder Mod 2 swapped, a one-byte change.
- Validation index regenerated (on main after b103): 976 -> 980 of 1075 verified (by capture 555 -> 559), verses 8862 ->
  8904. Newly whole: Tol'dot "Haftarah" (21) and D'varim "Haftarah - Eichah Melody" (26 -> 27) in Common Melody, Ki Tavo
  "Shabbat Triennial year 1" in Avery/Binder (29) and "Shabbat Triennial year 2" in Binder Mod 2 (40). Ki Tavo's other
  lines and Ki Teitzei's Shabbat afternoon line gain some verses in both styles (none Verified). Floor pins red on main's
  index (5 of 6; the sixth is the other-melody red), green on the new one (mobile-validation.test.ts).
- last-fix.json -> b101 (R-EOA-KQ-BACK).


## 2026-12-11 reference batch 98: the greedy verify plan, four whole readings (speech; shots/b98, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row, cycle and line its *-picker.png shows (the Details pane = our tabs);
item 4 with the cycle dropdown on "Triennial reading - year 2", set after the row.
Goldens tests/fixtures/golden/b98-*.txt; gate tests/corpus/speak-b98.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Vayigash 27-Dec-2025 > "Shabbat" (Gen 44:18-47:27 in seven, Maftir 47:25-27) | Moroccan (Idelsohn) | 8 | 0..5247 | 209,341 | byte for byte after **R-PREPOS-75** (ours was 0..5248, 209,373) |
| 2 | Pesach 2-Apr-2026 > 9-Apr-2026 > "Haftarah: Pesach Day 1" (Jos 3:5-7, 5:2-15, 6:1, 6:27) | Propis | 4 | 0..1301 | 50,104 | byte for byte |
| 3 | Shoftim 15-Aug-2026 > "Haftarah" (Isa 51:12-52:12) | Propis | 1 | 0..1289 | 49,640 | byte for byte |
| 4 | Ki Teitzei 22-Aug-2026 > "Shabbat Triennial year 2" (Deu 23:8-24:13 in seven, Maftir 24:10-13) | Schubert | 8 | 0..1922 | 74,433 | byte for byte |
- Items 2, 3 and 4 byte for byte at the first run (the README's size-match was a byte match each time, checked).
- Item 1 differed at one word, first differing mark 1853: Gen 45:23 14NO75&:)O44T ("carrying", telisha gedola with its
  companion on )O, a 75 on the holam of NO). The original sings `N O S | JH 'O` (marks 1853-1854): the shewa silent.
  Ours was `N O | S AX | JH 'O` (W7: a long holam with a meteg before the shewa → vocal), one mark and 32 characters too
  many, every later mark numbered one off and otherwise the same. b96's rules (R-LONG-SHEWA-CONJ and the rest) did not
  move it: the holam is unstressed.
  - **R-PREPOS-75** (syllabify.ts shewa W7t): outside Psalms, in a word whose stress a prepositive's companion places
    (in the prose books only the telisha gedola 14 + 44 has one), a 75 on the vowel before a bare shewa makes the shewa
    silent, as a stress there would (W6). Controls that bound it: the same verse's NO35&:)I73YM (a 35, tipcha) is vocal
    in the same golden, `N O | S AX | JH 'IY M` (marks 1830-1832); Lev 4:15 14W:/SF35M:K44W. (telisha with a 35) is
    vocal, golden b86-5 `S AH | M AX | CZ 'U` (marks 3232-3234); Gen 42:34 W:/)"75D:(F81H (a 75, no prepositive) is
    vocal, golden b2-1 marks 4906-4908; Psalms' dechi with a companion and a 75, 106:30 13P.I75YN:XF25S, is vocal,
    golden m506-ps106 `P IY | N AX | CH 'AH S` (marks 757-759).
  - Reach (every word of readings.jsonl, rule on vs off): Gen 45:23 alone. docs/EXCEPTIONS.md E32, with the binary
    question (the telisha, or the holam?) and the captures that would answer it (Gen 37:25 or Deu 31:25 NO75&:)...).
  - Opposite in sign to b97's Tol'dot difference (one mark short, Gen 26:32 WA/Y.O71)M:RW.): that one is a holam
    STRESSED by a conjunctive, read vocal by b96's R-LONG-SHEWA-CONJ (W6l, the stressed-vowel branch); this one an
    UNSTRESSED holam with a 75, read silent by R-PREPOS-75 (W7t, the unstressed branch, `!stress.has(pi)`). The two
    branches cannot both decide one shewa, and no word is in both reaches. speak-b97 green with R-PREPOS-75.
- Red/green (speak-b98): the rule's marks pinned to the golden, and its control word's; with the rule off our call is the
  old one (0..5248, 209,373 B, first difference at mark 1853) and the only differing run is ours 1853-1854 against the
  golden's 1853. Reds: each golden in Common Melody, against a neighbour line (Weekday, Haftarah: Pesach Day 2), item 4
  against Triennial year 1; a one-byte change.
- Validation index regenerated (on main after b97, b99-b103): 980 -> 987 of 1075 verified (by capture 559 -> 564),
  verses 8904 -> 9070, the +7 the request expected (by capture +5, one more than its +4). Newly whole: Vayigash "Shabbat" in Idelsohn
  (106; main had 11 in Common Melody only) and Triennial year 1 (44), Pesach Day 1 haftarah in Propis (Pesach~28, 19),
  Shoftim's haftarah in Propis (Shoftim~10, 24), Ki Teitzei "Shabbat Triennial year 2" in Schubert (Ki Teitzei~4, 32; the
  matrix gains deu x Schubert). Vayigash Triennial years 2 and 3 (28, 34) whole by their verses; Mikeitz~13 and
  Vayigash~9 gain Idelsohn (13, 13); Ki Teitzei "Shabbat" 28 of 110 in Schubert. Floor pins red on main's index (5 of 6; the melody-only red holds on both),
  green on the new one (mobile-validation.test.ts).
- Audible fix: last-fix.json now names R-PREPOS-75 (Gen 45:23); the rule list acknowledged.
- Also: syllables-shewa-psalms' coda scan lists b98-1 mark 1410 `VV AX<82,220>JH<10,>` (Gen 45:14, qa3-1's quiescent alef
  again); the expectation names it.

## 2026-12-11 reference batch 106b: R-PREPOS-75's binary question, telisha or holam (speech; shots/b106b, SHA256SUMS checked)
Follow-up to b98 (docs/EXCEPTIONS.md E32). Two custom readings (as b88 item 8): type Torah, a one-verse range in the
Rishon slot (*-dialog0.png before, *-dialog.png after Set), Open, "Ashkenazic - Common Melody" (*-style.png), toolbar
Play, one speak call each. Goldens tests/fixtures/golden/b106b-*.txt; gate tests/corpus/speak-b106b.test.ts.
| # | custom range | the word | marks | B | result |
|---|---|---|---|---|---|
| 1 | GEN37:25-37:25 | NO75&:)I81YM (a 75 on the holam, revia; no prepositive) | 0..94 | 3,652 | byte for byte |
| 2 | DEU31:25-31:25 | NO75&:)"91Y (a 75 on the holam, telisha qetana; no prepositive) | 0..35 | 1,493 | byte for byte |
- Both byte for byte at the first run, with R-PREPOS-75 on or off (it does not reach either word).
- **The answer: the telisha.** Both sing the shewa after the meteg'd holam VOCAL, `N O | S AX`: golden b106b-1 marks
  62-63 `N <0,207>O <326,207>`, `S <0,207>AX<122,207>`; golden b106b-2 marks 14-15 `N <0,138>O <326,138>`,
  `S <0,138>AX<122,138>`. So the 75 on the holam does not close the syllable by itself; Gen 45:23's silent shewa
  (b98-1, `N O S | JH 'O`) needs the telisha gedola. R-PREPOS-75 keeps its prepositive condition and its name; the
  engine is unchanged (only a test-only knob, PREPOS_75.anyWord, off in the app, to run the refuted reading).
- Reach (every word of readings.jsonl, 137,363 words): the rule on vs off still Gen 45:23 alone (the b98 figure,
  reproduced). The refuted "holam/75 alone" reading (anyWord) would change 688 word occurrences, these two among them.
- Red/green (speak-b106b): the word's three marks pinned to the golden in each; the rule off gives the same two calls;
  anyWord breaks both goldens at the word (first difference at mark 62 and 14, one mark short). Reds: each golden
  against its neighbour verse (Gen 37:26, Deu 31:24), against Kreinces, and a one-byte change.
- E32's binary question answered (the telisha); its other styles stay UNVERIFIED (no other telisha gedola word with a 75
  before a shewa in the data). No audible change: last-fix.json unchanged.
- Validation index regenerated (inputs hash; output changed only in the captured ranges): 987 of 1075 verified (by
  capture 564), verses 9070, unchanged; GEN37:25 and DEU31:25 join the Common Melody captured ranges.

## 2026-12-11 reference batch 104: the greedy verify plan, four whole readings (speech; shots/b104, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), the
melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Each line opened from the
range, row (and, for 2, then the cycle dropdown) and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b104-*.txt; gate tests/corpus/speak-b104.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Chayei Sarah 7-Nov-2026 > "Haftarah" (1Ki 1:1-31) | Syrian - Halab (Aleppo) | 1 | 0..1766 | 68,857 | byte for byte |
| 2 | Ki Teitzei 22-Aug-2026, Triennial year 3 > "Shabbat Triennial year 3" (Deu 24:14-25:19, Maftir 25:17-19) | Common Melody | 8 | 0..1807 | 69,397 | byte for byte after **R-SHEWA-ALEF-CLOSED** (ours was 0..1809, 69,471) |
| 3 | B'reisheet 14-Oct-2028 (the range +1 year, 12-Sept.-2026..21-Oct.-2028) > "Haftarah: Most Ashkenazim" (Isa 42:5-43:10) | Common Melody | 1 | 0..1468 | 57,338 | byte for byte |
| 4 | Tisha B'Av 23-Jul-2026 > "Eichah/Lamentations" (Lam 1-5, tabs Ch. 1..Ch. 5; Details "Reading section 1: LAM1:1-5:22, Reading section 2: LAM5:21-5:21") | Spiro (the default) | 5 | 0..6427 | 249,029 | byte for byte |
- Items 1, 3 and 4 byte for byte at the first run (the reference's size-match was a byte match too).
- Item 4's melody list (README): Spiro (the default), Spiro:No detours, Rosen/JTS. Ours is the same list in the same
  order (the Eichah TYPE's styles in tropedef megillot.xml order) with the same default (pinned in speak-b104).
- Item 2, **R-SHEWA-ALEF-CLOSED** (core/syllables/syllabify.ts shewa W7a), first differing mark 1415: Deu 25:17
  B.:/C"35)T/:KE71M ("when you came out"). The original sings `B AX<122> | T S EY JH<10,>T | CZ 'EH M`: the shewa under T
  is silent, T closes the syllable after the quiescent alef (marks 1415-1417 in Sh'vi'i, 1627-1629 in the Maftir). We
  sang it vocal (W7: a tsere is long), `B AX<82> | T S EY JH<10,> | T AX<82> | CZ 'EH M`, one mark and 37 B more each
  time: 2 marks and 74 B over the call; every other mark the golden's. Not b101's R-EOA-KQ-BACK (that is a verse close;
  Deu 25:19 has no ketiv/qere). The rule: with a quiescent alef between the vowel and the shewa'd letter, the shewa is
  silent, except after a holam (O)M: is a holam male: WA/Y.O)M:RW. and kin, vocal in 168 captured words). A tsere right
  before the shewa'd letter stays vocal (captured: 1Ki 8:66, 18:37, 2Ki 7:12). The data's own hints agree: every other
  tsere or qamats + alef + shewa word writes `]+` (11 words: Deu 16:3 C"75)T:]+/KF, 23:5, Gen 32:7 LI/Q:RF75)T:]+/KF80,
  ...), a hint needed only if the unhinted word reads silent. Reach (scripts/shewa-study.ts, rule on vs off, every word
  of the readings): 4 words change, Deu 25:17 (captured) and the unhinted 1Ki 2:37, 2:42, Mic 7:15 C")T/:KF
  (UNVERIFIED); the patach + alef words (Gen 2:2 M:LA)K:T./O73W, Deu 1:44, Exo 32:30 ...) were silent already (W7 short)
  and stay so. One-off log: docs/EXCEPTIONS.md E36.
- Red/green (speak-b104): the rule off gives our old call (0..1809, 69,471 B, first difference at mark 1415, only that
  word moves, twice) and leaves items 1 and 3 byte for byte; the syllables of the controls (a tsere with no alef, a
  holam + alef, the hinted form, a patach + alef) are unchanged by it. Reds: each golden in another melody (Common
  Melody / Chabad / Rosen/JTS, and Spiro:No detours for item 4), against a neighbour line (Weekday; the Sephardim
  haftarah), the Annual line for item 2, a one-byte change.
- Item 2 re-checked on main after b101 (R-EOA-KQ-BACK) and b98 (R-PREPOS-75): with R-SHEWA-ALEF-CLOSED off the call is
  still our old 0..1809 (first difference at mark 1415). b101's rule does not reach it (Deu 25:19 has no ketiv/qere), and
  the difference is not a cadence: it is a syllable inside the verse.
- Audible fix: last-fix.json -> b104 (R-SHEWA-ALEF-CLOSED, Deu 25:17); the rule list acknowledged.
- Validation index regenerated (on main after b98): 987 -> 993 of 1075 verified (by capture 564 -> 570), verses 9070 ->
  9253. Newly whole: the Chayei Sarah haftarah in Halab (31), Ki Teitzei "Shabbat Triennial year 3" in Common Melody (28),
  the B'reisheet "Haftarah: Most Ashkenazim" in Common Melody (31), and Eichah in Spiro on its three lines (Tisha B'Av,
  Megillot, Megillat Eichah: 44 -> 154). Partly: Ki Teitzei's annual Shabbat line (10 -> 32), the date-specific Zachor
  Maftirs (Deu 25:17-19) of T'rumah, T'tzaveh, Tzav and Vayikra, the B'reisheet Sephardim haftarah (16). Floor pins
  red on main's index, green on the new one (mobile-validation.test.ts).

## 2026-12-11 reference batch 106a: b101's Ki Tavo years 1 and 2 with the melodies swapped (speech; shots/b106a, SHA256SUMS checked)
Ki Tavo 29-Aug-2026, row then cycle, Diaspora, the default range, a fresh launch per capture, defaults, every tab ticked,
toolbar Play from Rishon w1 to the end. Goldens tests/fixtures/golden/b106a-*.txt; gate tests/corpus/speak-b106a.test.ts.
| # | line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | "Shabbat Triennial year 1" (Deu 26:1-27:10, Maftir 27:7-10) | Binder Mod 2 | 8 | 0..2200 | 85,651 | byte for byte |
| 2 | "Shabbat Triennial year 2" (Deu 26:12-28:6, Maftir 28:4-6) | Avery/Binder | 8 | 0..2424 | 94,105 | byte for byte |
- The README's "0..2199" and "0..2423" are one short: the files' last marks are 2200 and 2424 (2201 and 2425 marks); the
  lengths are as stated.
- **R-EOA-KQ-BACK is the layout, not the melody** (settles docs/EXCEPTIONS.md E35's question, bead tt-6xmz): year 1 closes
  Deut 27:9 with END_OF_ALIYAH in Binder Mod 2 too (Sh'vi'i marks 1928-1931 `N 'AH<489,277> | 'AH<652,233>Y`, and the
  Maftir), and year 2 closes it plain in Avery/Binder too (Chamishi, marks 1351-1354, then Shishi from 27:11): b101 with
  the melodies exchanged. Both byte for byte at the first run with the rule as b101 wrote it; no change.
- Red/green (speak-b106a): the rule off, item 1 goes red at mark 1928 (0..2194, 85,449 B) and item 2 stays byte for
  byte; without its layout condition, item 2 goes red at mark 1351 and item 1 stays. Each golden in b101's melody is red.
- b104-2 (Ki Teitzei year 3) is not this rule: its difference was a syllable (R-SHEWA-ALEF-CLOSED, reference batch 104).
- Validation index (with b104): Ki Tavo year 1 now whole in Binder Mod 2 (29) and year 2 in Avery/Binder (40); both lines
  were already Verified in the other melody, so the front page stays 993 of 1075 (by capture 570), verses 9253.
- mobile-validation's b101 melody red named year 2 in Avery/Binder, which b106a has now captured; it names N. Schwartz
  (4 of 40) instead.
## 2026-12-12 reference batch 108: the greedy verify plan, three whole readings (speech; shots/b108, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent blank), every tab
ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Each
line opened from the row (and, for 1, then the cycle dropdown) and line its *-picker.png shows (the Details pane = our
tabs). Goldens tests/fixtures/golden/b108-*.txt; gate tests/corpus/speak-b108.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | R'eh 8-Aug-2026, Triennial year 1 > "Shabbat Triennial year 1" (Deu 11:26-12:28 in seven, Maftir 12:26-28) | Binder | 8 | 0..2612 | 101,980 | byte for byte |
| 2 | Korach 20-Jun-2026 > "Haftarah" (1Sa 11:14-12:22) | Common Melody | 1 | 0..1656 | 64,401 | byte for byte |
| 3 | B'midbar 16-May-2026 > "Shabbat" (Num 1:1-4:20 in seven, Maftir 4:17-20) | Moroccan (Idelsohn) | 8 | 0..6790 | 272,238 | byte for byte |
- All three byte for byte at the first run (the reference's size-match was a byte match too). No engine change, no new rule.
- The midnight move: items 1 and 2 were picked on 2026-12-11 (range 21-Nov.-2025..31-Dec.-2027); item 3 after local
  midnight, on 2026-12-12, when the default range had moved to 22-Nov.-2025..1-Jan.-2028 (one row fewer at the top; the
  reference's first attempt at item 3 hit the Rosh Chodesh Sivan row and was discarded). Ours gives both ranges from each
  pick's own day (pickerRange), and the 12th's list is the 11th's less its first row; rows and dates unchanged. The gate
  pins each item's capture day, never the clock.
- Reds (speak-b108): each golden against another melody (Common Melody, Chabad, Common Melody) and a neighbour line
  (Weekday each); item 1 against the Annual "Shabbat" line; a one-byte change. Picker: each row lists exactly the lines
  its shot shows (B'midbar: both "Shabbat afternoon (Nasso: ...)" lines and "Haftarah: Shabbat Erev Rosh Chodesh").
- Validation index regenerated (on main after b104): 993 -> 999 of 1075 verified (by capture 570 -> 574), verses
  9253 -> 9438 (the request's 1014 -> 1020 counted batches in flight). Newly whole: R'eh "Shabbat Triennial year 1" in
  Binder (35; main had none), with R'eh's annual Shabbat line gaining 30 and the lines R'eh~9 and Eikev~8 17 each;
  the Korach haftarah in Common Melody (24); B'midbar "Shabbat" in Moroccan (Idelsohn) (159) and its Triennial years
  1, 2 and 3 (54, 47, 58), and the lines B'midbar~10, B'chukotai~12 and B'har+B'chukotai~8 (19 each).
  Floor pins red on main's index, green on the new one (mobile-validation.test.ts). last-fix.json unchanged (no rule).
## 2026-12-12 reference batch 108a: R-SHEWA-ALEF-CLOSED on 1Ki 2:37 and Mic 7:15 (speech; shots/b108a, SHA256SUMS checked)
Two custom readings, type Haftarah, a one-verse range in the Reading 1 slot (*-dialog.png), Open, "Ashkenazic - Common
Melody" (*-style.png), toolbar Play, one speak call each. Goldens tests/fixtures/golden/b108a-*.txt; gate
tests/corpus/speak-b108a.test.ts.
| # | custom range | marks | B | the word | result |
|---|---|---|---|---|---|
| 1 | 1KI2:37-2:37 | 0..57 | 2,280 | marks 10-11 C")T/:KF `T S EY JH<10,>T \| CZ 'AH` | byte for byte |
| 2 | MIC7:15-7:15 | 0..24 | 1,099 | marks 3-4 C")T/:KF `T S EY JH<10,>T \| CZ 'AH` | byte for byte |
- The original sings the shewa after the tsere and quiescent alef SILENT in both, as R-SHEWA-ALEF-CLOSED predicts
  (b104-2's Deu 25:17). E36 confirmed on 3 of the rule's 4 words (1Ki 2:42 is the same word, uncaptured); bead tt-d80a
  closed. Red: the rule's switch off breaks both at the word, one mark more each.
- The Haftarah type's book list (README): the 19 prophets 1 Kings .. Zechariah, the same list and order as ours. The
  README writes "Nehemiah"; the original's list (m553c c22-haf-books.png) and ours spell it "Nechemiah": no difference.

## 2026-12-11 reference batch 105: the greedy verify plan, three whole readings (speech; shots/b105, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b105-*.txt; gate tests/corpus/speak-b105.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Va'eira 17-Jan-2026 > "Haftarah" (Eze 28:25-29:21) | Common Melody | 1 | 0..1517 | 59,057 | byte for byte |
| 2 | Pesach 2-Apr-2026 > 9-Apr-2026 > "Shir HaShirim" (Song 1:1-8:14, Ch. 1 .. Ch. 8) | Spiro | 8 | 0..5687 | 218,042 | byte for byte with R-QAMATS-SHEWA-W8 |
| 3 | Va'eira 17-Jan-2026 > "Shabbat" (Exo 6:2-9:35 in seven, Maftir 9:33-35) | Moroccan (Idelsohn) | 8 | 0..6248 | 250,227 | byte for byte |
- 1 and 3 byte for byte at the first run. 2 differed at one mark of 5688: Song 7:3 $FR:R/"K:03 (shorrekh, "your navel"),
  mark 4395, the original `SH O | R AX | R 'EY CZ`, ours `SH AH`. R-QAMATS-SHEWA-W8 (syllabify.ts qamats Q1w): Q1q and
  Q1u (R-QAMATS-SHEWA, R-QAMATS-SHEWA-U) hold for W8's vocal shewa too (the first of two identical letters): an unhinted,
  unstressed qamats with no meteg before it is qatan, gadol when the word ends in -u. Reach (every word of the data, rule
  on vs off): Song 7:3 and Isa 10:31 NFD:DF73H (UNVERIFIED: not captured); docs/EXCEPTIONS.md E37. Red: the switch off
  puts the gate's first difference back at mark 4395.
- Picker: each row lists the lines its shot shows (Va'eira exactly; Pesach the run its scrolled shot shows, ending in
  "Shir HaShirim", compared trimmed: three "(Some - EZE...)" lines of the data end in a space no shot can show). The
  Shir HaShirim melody list is Spiro (the default) then Rosowsky/JTS, as the reference's list. Reds (speak-b105): each golden
  against another melody (Eliot Vogel, Rosowsky/JTS, Common Melody) and a neighbour line (Weekday, Haftarah: Pesach
  Day 8, Weekday); a one-byte change.
- Validation index regenerated (on main after b108): 999 -> 1007 of 1075 verified (by capture 574 -> 580), verses
  9438 -> 9671 (the request's 993 -> 1001 counted from before b108). Newly whole: the Va'eira haftarah in Common Melody (23); Shir HaShirim
  in Spiro on its three lines (Pesach, Megillot, Megillat Shir HaShirim: 16 -> 117); Va'eira "Shabbat" in Idelsohn (121)
  and Triennial years 1, 2 and 3 (36, 37, 48). Floor pins red on main's index (4 of 5; the melody red stays green), green
  on the new one (mobile-validation.test.ts).
- last-fix.json: R-QAMATS-SHEWA-W8 (Song 7:3), the newest audible fix.

## 2026-12-12 reference batch 107: the greedy verify plan, three whole readings (speech; shots/b107, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (21-Nov.-2025..31-Dec.-2027), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b107-*.txt; gate tests/corpus/speak-b107.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Sh'lach 13-Jun-2026 > "Haftarah" (Jos 2:1-24) | Common Melody | 1 | 0..1626 | 63,073 | byte for byte |
| 2 | Shavuot 22-May-2026/23-May-2026 > "Haftarah Day 1" (Eze 1:1-28, 3:12) | Common Melody | 2 | 0..1609 | 62,671 | byte for byte |
| 3 | Noach 17-Oct-2026 > "Shabbat" (Gen 6:9-11:32 in seven, Maftir 11:29-32) | Moroccan (Idelsohn) | 8 | 0..6547 | 261,055 | byte for byte |
- All three byte for byte at the first run (on main before b105, and again on main after it). No engine change, no new rule.
- Reds (speak-b107): each golden against another melody (Eliot Vogel, Eliot Vogel, Common Melody) and a neighbour line
  (Weekday, Haftarah Day 2, Weekday); a one-byte change. Picker: each row lists exactly the lines its shot shows; the rows
  either side pinned from the capture day's range.
- Validation index regenerated (on main after b105): 1007 -> 1013 of 1075 verified (by capture 580 -> 584), verses
  9671 -> 9862 (the request's 1008 -> 1014 counted batches in flight). Newly whole: the Sh'lach haftarah (24) and the
  Shavuot Haftarah Day 1 (29) in Common Melody; Noach "Shabbat" in Idelsohn (153) and Triennial years 1, 2 and 3 (52, 69,
  32). Floor pins red on main's index (4 of 5; the melody red stays green), green on the new one (mobile-validation.test.ts).
- last-fix.json unchanged (no rule).
## 2026-12-12 reference batch 109: the greedy verify plan, two whole readings in Moroccan (Idelsohn) (speech; shots/b109, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range 22-Nov-2025..1-Jan-2028 (picked 2026-12-12), a fresh launch per
capture, defaults (Accent blank), every tab ticked (*-top.png), "Sephardic - Moroccan - (Idelsohn)" set in What you hear
(*-style.png), toolbar Play from the first tab's w1 to the end, one speak call each. Each line opened from the row and
line its *-picker.png shows (the Details pane = our tabs). Goldens tests/fixtures/golden/b109-*.txt; gate
tests/corpus/speak-b109.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | B'ha'alotcha 6-Jun-2026 > "Shabbat" (Num 8:1-12:16 in seven, Maftir 12:14-16) | 8 | 0..6698 | 266,646 | byte for byte after R-EXTRA-A11 |
| 2 | Eikev 1-Aug-2026 > "Shabbat" (Deu 7:12-11:25 in seven, Maftir 11:22-25) | 8 | 0..6722 | 268,520 | byte for byte |
- Item 1: the README's "marks equal" was off by one: the golden runs 0..6698 (6,699 marks), ours (and the plan) 0..6697.
  Re-checked on main after b104 (R-SHEWA-ALEF-CLOSED) and b105: the same. First difference mark 5388, Num 11:26
  HF/)O92H:EL/FH (ETNACHTA `^a8 a4 c20 EXTRA`, mil'el, two post-tonic syllables). The original sings the chataf HE
  `H E1<245,220>-] [E1<61,131>`: the copied `a` short (A11) and then the EXTRA `c`, short the A11 way (20 → 25 × 3,
  f. 61); LAH `a` 652 + `c` 122 as ours. Ours sang the EXTRA on the last post-tonic syllable only: one mark, 32 B.
- R-EXTRA-A11 (allocate.ts EXTRA_A11): a post-tonic syllable before the last sings the EXTRA notes after its A11 note,
  each Round(d × 5/4) × 3. Reach (830 distinct Torah options, Idelsohn and Casablanca, on vs off): Num 11:26 alone
  (annual and triennial B'ha'alotcha), captured in Idelsohn, Casablanca UNVERIFIED. docs/EXCEPTIONS.md E38. Red: the
  switch off gives mark 5388 back, 32 B short; on, byte for byte. Item 2 the same either way.
- Item 2: the reference's first attempt opened R'eh (wrong row) and was discarded; the recapture's picker shot shows Eikev.
- Reds (speak-b109): each golden against Common Melody and against the Weekday line; a one-byte change. Picker: each row
  lists exactly the lines its shot shows; the rows around each pick, from the capture day's range.
- Validation index regenerated (on main after b107): 1013 -> 1021 of 1075 verified (by capture 584 -> 588), verses
  9862 -> 9981 (the request's 1020 -> 1028 counted batches in flight). Newly whole in Moroccan (Idelsohn):
  B'ha'alotcha "Shabbat" (136, Num 11:26 by R-EXTRA-A11; main had 1) and its Triennial years 1-3 (40, 43, 53), Eikev
  "Shabbat" (111; main had none) and its years 1-3 (38, 37, 36); the lines B'ha'alotcha~9, Nasso~8 (14 each),
  Eikev~9, Va'etchanan~8 (25 each) and Pesach~10/~25 (21 each); the Chanukah and Mikeitz lines that read Num 8:1-4 gain
  those 4. Floor pins red on main's index, green on the new one (mobile-validation.test.ts). last-fix.json -> b109
  (R-EXTRA-A11).


## 2026-12-12 reference batch 110: the greedy verify plan, two whole readings (speech; shots/b110, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), a fresh launch per capture, defaults
(Accent blank), every tab ticked (*-top.png), the melody set in What you hear (*-style.png), toolbar Play from the first
tab's w1 to the end. Each line opened from the row and line its *-picker.png shows (the Details pane = our tabs).
Goldens tests/fixtures/golden/b110-*.txt; gate tests/corpus/speak-b110.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Tisha B'Av 23-Jul-2026 > "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody" (Jer 8:13-9:23) | Weisberg; "Eichah Melody:" row Spiro (default) | 1 | 0..2119 | 80,797 | byte for byte |
| 2 | Vayishlach 6-Dec-2025 > "Shabbat" (Gen 32:4-36:43 in seven, Maftir 36:40-43) | Moroccan (Idelsohn) | 8 | 0..6870 | 273,999 | byte for byte |
- Both byte for byte at the first run (the reference's size-match was a byte match too). No engine change, no new rule.
- Item 1's melodies, verse by verse (mark numbers stripped, since the two melodies split words into different mark
  counts): Jer 8:13-9:21 (32 verses) are NOT the all-Weisberg call's verses; 9:22-23 are, byte for byte. So the
  Tisha B'Av Shacharit line sings every verse but the last two in the Eichah melody (Spiro), the last two in the
  Haftarah melody, as H19 says and auxMelody.ts STANDARD_ENDS 'JER8:13-9:23' {first 0, last 2} has it (b25 3c sang
  the same split). It is NOT b101 3's D'varim pattern (first and last verse standard): 8:13 is in
  the Eichah melody here. Reds: the all-Weisberg call (no second melody) is not the golden; the second melody in
  Rosen/JTS changes 8:13-9:21 and leaves 9:22-23 identical.
- Picker: each row lists exactly the lines its shot shows (Tisha B'Av: two Torah lines, four haftarah lines, Eichah;
  Vayishlach: Shabbat, Shabbat afternoon (Vayeishev), Weekday, the Obadiah and Hosea haftarot). Reds (speak-b110):
  each golden against Common Melody and a neighbour line (the "Standard Melody" line, Weekday); a one-byte change.
- Validation index regenerated (on main after b109): 1021 -> 1026 of 1075 verified (by capture 588 -> 591), verses
  9981 -> 10010 (the request's 1028 -> 1033 counted batches in flight). Newly whole: the Tisha B'Av Shacharit
  "Eichah Melody" line in Weisberg (Tisha B'Av~3, 34; its 9:22-23 also count for the "Standard Melody" line, 2);
  Vayishlach "Shabbat" in Idelsohn (153) and Triennial years 1, 2 and 3 (50, 46, 57), with the lines Vayishlach~9
  and Vayeitzei~8 (10 each). Floor pins red on main's index (3 of 4; the melody red stays green), green on the new
  one (mobile-validation.test.ts). last-fix.json unchanged (no rule).


## 2026-12-12 reference batch 106: the greedy verify plan, four whole readings (speech; shots/b106, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), the
melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Each line opened from the
row and line its *-picker.png shows (the Details pane = our tabs); item 2 in the range +1 year (12-Sept.-2026..21-Oct.-2028).
Goldens tests/fixtures/golden/b106-*.txt; gate tests/corpus/speak-b106.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Eikev 1-Aug-2026 > "Haftarah" (Isa 49:14-51:3) | Common Melody | 1 | 0..1513 | 58,859 | byte for byte |
| 2 | Chukkat 1-Jul-2028 > "Haftarah" (Jud 11:1-33) | Spiro | 1 | 0..2128 | 82,770 | byte for byte |
| 3 | Tazria 10-Apr-2027 > "Haftarah" (2Ki 4:42-5:19) | Common Melody | 1 | 0..1584 | 61,415 | two rules; byte for byte since b111c (was one known diff, tt-1t1x) |
| 4 | Sh'mot 10-Jan-2026 > "Shabbat" (Exo 1:1-6:1 in seven, Maftir 5:22-6:1) | Moroccan (Idelsohn) | 8 | 0..6361 | 253,961 | byte for byte |
- Items 1, 2 and 4 byte for byte at the first run. Item 3 (the README's "0..1583" is the reference's count; the file's
  last mark is 1584, 1585 marks) differed from our call (0..1579, 61,214 B) in two places, 5 marks and 201 B in all:
  not a ketiv/qere of the range, a verse or a range difference, nor a variant: one prefixed divine name and one ketiv.
- 2Ki 5:17 K.I73Y )IM-LA/YHWF75H, marks 1447-1451: the original sings `IY M | L AH | AL A1 | D O | N 'AH` (the prefix's
  own patach, then the yod's A1 with its AL onset); ours `L A1 | D O`, as Gen 4:3 LA75/YHWF75H, one mark short.
  R-NAME-PREFIX-MAQAF (syllabify.ts nameOfHashem, switch NAME_PREFIX_MAQAF): a vowelled prefix before YHWH (Adonai) in
  a sub-word after a maqaf keeps its vowel; the yod sings A1. Reach: this word only (readings.jsonl: the one prefixed
  name after a maqaf; the prayer texts: 152 files with LA/YHWH, none after a maqaf). docs/EXCEPTIONS.md E39. Red: the
  switch off puts the first difference back at mark 1447.
- KNOWN DIFF (tt-1t1x), 2Ki 5:18 YIS:LAX- *NF)- Y:HWF71H, golden marks 1542-1547: the data's only ketiv with no qere
  that ends in a maqaf (Ruth 3:12 *)IM, no maqaf, is silent in the original, m5-6-ruth). Ours sings none of the three
  words. The original sings 4 marks: `[<0,165>'<326,165><0,165> ]` (a stressed syllable with no phonemes), `AL A1`,
  `D O<196>-` `O<165>` (the MERCHA's two notes on DO, no `N 'AH Y`); YIS:LAX- is unsung in both; the next word's AH
  then sings 245 (ours 326). No general mechanism found that this one word can tell apart; pinned exactly (RATCHET
  test), everything else in the reading byte-equal. A probe of the verse alone in two melodies would settle it.
  FIXED by reference batch 111c (below): R-KETIV-MAQAF-LEAD, the reading byte for byte, the RATCHET now a byte gate.
- Picker: each row lists exactly the lines its shot shows; the rows around each pick, from the capture day's range.
  Reds (speak-b106): each golden against a neighbour melody and against the Weekday line; a one-byte change.
- Validation index regenerated (on main after b110): 1026 -> 1032 of 1075 verified (by capture 591 -> 595), verses
  10010 -> 10197 (the request's 1001 -> 1008 counted batches in flight). Newly whole: the Eikev haftarah in Common
  Melody (27), the Chukkat haftarah in Spiro (33), Sh'mot "Shabbat" in Idelsohn (124) and Triennial years 1-3 (47, 39,
  38) and Vaychi~8 / Sh'mot~9 (17 each); the Tazria haftarah partly (20 of 22: 5:18-19 lie past the known diff).
  Floor pins red on main's index, green on the new one (mobile-validation.test.ts). last-fix.json -> b106
  (R-NAME-PREFIX-MAQAF).

## 2026-12-12 reference batches 111 (items 2-4) and 111a: three whole readings; Isa 10:31 alone (speech; shots/b111, shots/b111a, SHA256SUMS checked)
b111: TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), a fresh launch per capture,
defaults (Accent blank), every tab ticked (b111-N-top.png), the melody set in What you hear (b111-N-style.png), toolbar
Play from the first tab's w1 to the end, opened from the row, cycle and line b111-N-picker.png shows (the Details pane =
our tabs). b111a: Custom readings, type Haftarah, ISA10:31-10:31 in the Reading 1 slot (b111a-1-dialog.png), Open,
"Ashkenazic - Common Melody" (b111a-1-style.png), toolbar Play. One speak call each. Goldens
tests/fixtures/golden/b111-{2,3,4}-*.txt, b111a-1-*.txt; gate tests/corpus/speak-b111.test.ts. (b111 item 1, the Yom
Kippur Reform-Holiday line, is below: "reference batch 111 item 1 and b111c".)
| # | row > line / range | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| b111 2 | Vayeira 31-Oct-2026 > "Shabbat Triennial year 1" (Gen 18:1-33, Maftir 18:31-33) | Common Melody | 8 | 0..2046 | 79,205 | byte for byte |
| b111 3 | Vayeitzei 29-Nov-2025 > "Shabbat Triennial year 3" (Gen 31:17-32:3, Maftir 32:1-3) | Kreinces | 8 | 0..2223 | 87,551 | byte for byte |
| b111 4 | Rosh Hashanah 12-Sep-2026 > "Haftarah Rosh Hashanah Day 1" (1Sa 1:1-2:10) | Schubert | 1 | 0..2220 | 85,536 | byte for byte after R-GROUP-NEXT-HEAD |
| b111a 1 | Custom ISA10:31-10:31, type Haftarah | Common Melody | 1 | 0..23 | 1,006 | byte for byte |
- Items 2, 3 and b111a 1 byte for byte at the first run. Item 4 first differed at mark 1333: 1Sa 1:22 (A74D (a MUNACH
  in the PASHTA clause of HA/N.A33(AR03, then the REVIA WA/H:ABI)OTI81Y/W, the PASHTA W:/NIR:)FH03 and the ZAKEF_KATON
  Y:HWF80H) sings MUNACH DEFAULT `^g8 g8 f10 g10 a8 g4`: `'AH<326,220> <326,196> <326,220> <326,247> <652,220>D`
  (marks 1333-1337); ours sang MUNACH TROPE_GROUP="ZAKEF_KATON" `^g8 g12 f12 g12 a12 g12` (`<245>` x 5): the same
  pitches, the PASHTA's outer head taken as the ZAKEF_KATON across the two rank-3 heads in between.
- R-GROUP-NEXT-HEAD (units.ts OUTER_NEXT_HEAD): a head's outer head (E1's TROPE_GROUP second chance) is a later head of
  a higher rank only if no head of its own rank comes first; a rank-3 head after a rank-3 head closes the search. E1's
  evidence (Esther: a PASHTA right before its ZAKEF_KATON) keeps its outer head. Reach (every verse x every style,
  single-verse calls, rule on vs off): 651 verses change an outer head, 16 change a sung note (1Sa 1:22, Gen 11:6, 20:6,
  Exo 11:1, Num 22:5, Deu 12:11, Jdg 4:14, 2Ki 4:13, 7:13, Jer 9:11, 31:14, 31:31, Eze 28:2, 36:7, Qoh 3:22, 9:11), in
  about 15 styles each; not a one-off (no EXCEPTIONS entry). Every corpus gate stays green (193 files, 4261 tests). Red:
  the rule off breaks item 4 at marks 1333-1337 and nowhere else; off, items 2 and 3 stay byte for byte. UNVERIFIED: a
  rank-4 head between the two (taken as not closing the search; no capture has one).
- b111a 1 settles E37: Isa 10:31 NFD:DF73H sings `N O | D AX | D 'AH` (marks 0-2), the qamats qatan, as
  R-QAMATS-SHEWA-W8 (syllabify.ts Q1w) predicts; -ah does not keep it gadol (only -u does). Red: QAMATS_SHEWA_W8 off sings
  `N AH`, the first difference at mark 0. E37 confirmed on both words of its reach.
- Picker: the Vayeira (cycle "Triennial reading - year 1") and Vayeitzei (year 3) rows list exactly the lines their
  shots show; the Rosh Hashanah row's list is scrolled in the shot, so the 13 lines it shows are pinned as a window, in
  order; the rows around each pick from the capture day's range. Reds (speak-b111): each golden against a neighbour melody
  (Kreinces; Common Melody) and a neighbour line (Weekday; Haftarah Rosh Hashanah Day 2), Isa 10:31 against 10:32 and
  Chabad, a one-byte change.
- Validation index regenerated (on main after b112): 1036 -> 1039 of 1075 verified (by capture 597 -> 600), verses
  10267 -> 10325. Newly whole: Vayeira triennial year 1 in Common Melody (33; main had 14), Vayeitzei triennial year 3 in
  Kreinces (41) and the Rosh Hashanah Day 1 haftarah in Schubert (38). Floor pins red on main's index, green on the new
  one (mobile-validation.test.ts). last-fix.json -> b111 (R-GROUP-NEXT-HEAD).

## 2026-12-12 reference batches 112 and 111b: Nasso whole in Idelsohn; Num 11:26 alone in Casablanca (speech; shots/b112, shots/b111b, SHA256SUMS checked)
b112: TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), a fresh launch, defaults (Accent
blank), every tab ticked (b112-1-top.png), the melody set in What you hear (b112-1-style.png), toolbar Play from Rishon
w1 to the end, opened from the row and line b112-1-picker.png shows (the Details pane = our tabs). b111b: Custom
readings, type Torah, NUM11:26-11:26 in the Rishon slot (b111b-1-dialog.png), Open, "Sephardic - Moroccan - Casablanca"
(b111b-1-style.png), toolbar Play. One speak call each. Goldens tests/fixtures/golden/b112-1-*.txt, b111b-1-*.txt;
gate tests/corpus/speak-b112.test.ts.
| # | row > line / range | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| b112 1 | Nasso 30-May-2026 > "Shabbat" (Num 4:21-7:89 in seven, Maftir 7:87-89) | Moroccan (Idelsohn) | 8 | 0..8060 | 322,342 | byte for byte |
| b111b 1 | Custom NUM11:26-11:26, type Torah | Moroccan - Casablanca | 1 | 0..116 | 4,363 | byte for byte |
- Both byte for byte at the first run. No engine change, no new rule.
- b111b 1 settles E38 for Casablanca: Num 11:26 HF/)O92H:EL/FH (ETNACHTA `^d ^c e-4 7-20 EXTRA`, two post-tonic
  syllables) sings `'O 652 | H E1<245,196>, E1<61,116> | L AH<652,196>, AH<122,116>` (marks 98-102): the chataf HE
  passes the copied note on short and then the EXTRA note, as R-EXTRA-A11 (allocate.ts EXTRA_A11) says. The rule is
  not Idelsohn-only. Red: EXTRA_A11 off puts the first difference at mark 99, one mark and 31 B short (b109-1 lost 32:
  its added mark number had four digits); off, b112 1 stays byte for byte (outside the rule's reach). E38 confirmed for
  Casablanca; tt-qkpq closed.
- Picker: the Nasso row lists exactly Shabbat, Shabbat afternoon (B'ha'alotcha), Weekday (Num 4:21-4:33), Weekday (Num
  4:21-4:37), Haftarah; the rows around it (Shavuot, B'ha'alotcha) from the capture day's range. Reds (speak-b112): each
  golden against a neighbour melody (Common Melody; Idelsohn) and a neighbour line or verse (Weekday 4:21-37; Num
  11:27); a one-byte change.
- Side check (the reference, with b111b): the custom dialog's Haftarah type offers per book only the chapters with haftarah
  text: 2 Kings 04 05 07 11 12 23; Isaiah 01 06 07 09 10 11 12 27 28 29 40 41 42 43 44 49 50 51 52 54 55 56 57 58 60
  61 62 63 66; verse lists whole chapters. Ours (custom.ts chapterList) is the same, list for list (pinned in
  speak-b112); 2Ki 4 lists all 44 verses. One open point: our Isa 66 verse list ends at 25, because readings.jsonl has a
  placeholder 66:25 "PPP" (the corpus's only one); whether the original shows 25 is not known (tt-qmqe). Settled by
  reference b111c: the original lists 01..24 (below, "reference batch 111 item 1 and b111c").
- Validation index regenerated (on main after b106): 1032 -> 1036 of 1075 verified (by capture 595 -> 597), verses
  10197 -> 10267. Newly whole: Nasso "Shabbat" in Idelsohn (176; main had 17) and Triennial years 1, 2 and 3 (39, 48,
  89); Idelsohn also gains Num 7 verses in the Chanukah lines, the Mikeitz Chanukah maftirs and Rosh Chodesh/Vayeishev
  Chanukah lines (the princes' offerings, by verse). Casablanca gains Num 11:26 in the two B'ha'alotcha lines that read
  it. Floor pins red on main's index (3 of 4; the melody red stays green), green on the new one
  (mobile-validation.test.ts). last-fix.json unchanged (no rule).

## 2026-12-12 reference batch 111 item 1 and b111c: the Yom Kippur Reform-Holiday line's book-less tabs; Isaiah 66 in the custom dialog (speech, picker, dialog; shots/b111, shots/b111c, SHA256SUMS checked)
b111 1: TT6 6.0.422 under Wine, Diaspora, the +1 year range (12-Dec.-2026..20-Jan.-2029), a fresh launch, defaults (Accent
blank), every tab ticked, "Ashkenazic - Binder Hi Holiday (Mod)" in What you hear, toolbar Play. Golden
tests/fixtures/golden/b111-1-yk-reform-holiday.txt (sha256 cf735cfb...); gate tests/corpus/speak-b111-yk.test.ts.
| # | row > line | melody | tabs played | marks | B | result |
|---|---|---|---|---|---|---|
| b111 1 | Yom Kippur 30-Sep-2028 > "Shabbat Shacharit Reform-Holiday Melody" | Binder Hi Holiday (Mod) | 1-3 (DEU29:9-30:4) | 0..739 | 27,702 | byte for byte (tabs 1-3 ticked) |
- **The original's data writes this line's tabs 4-7 with no book**: sedrot.xml `REVII="30:5-30:7" CHAMISHI="30:8-30:10"
  SHISHI="30:11-30:16" SHVII="30:17-30:20"` (Kohen..Shlishi carry DEU). Its tab row reads "Deu. 29:9-29:11", "Deu.
  29:12-29:14", "Deu. 30:1-30:4", then "30:. 5-30:7", "30:. 8-30:10", "30:. 11-30:16", "30:. 17-30:20"; the Details pane
  "Revii: 30:5-30:7, Chamishi: 30:8-30:10, Shishi: 30:11-30:16, Shvii: 30:17-30:20", also without a book.
- **The original cannot reach them.** Play, every tab ticked, makes ONE speak call, tabs 1-3 only (10 verses, ending
  "[:index mark 739][JH<978,>-]  [JH]"), the same string in three fresh runs; a 1,200 s wait brought no second call and
  the status line stayed "(DEU 30:4) Trope: SOF PASUK". The tab probe (shots/b111/tabprobe): a click on Sheini works
  (control), a click on R'vi'i or Chamishi leaves Rishon selected and returns the text to the top.
- **Ours: all seven tabs play, deliberate (jes ruled 2026-12-12, "try to fix it"; tt-w8ej).** A known non-sung difference, an
  improvement on the original. sedrot.ts infers a book-less range's book from the previous range of the same OPTION
  (`prevBook`, core/catalog/sedrot.ts; range.ts parseRange `inheritBook`), so tabs 4-7 are Deu 30:5-30:20 and our tab
  labels read "Deu. 30:5-30:7" .. "Deu. 30:17-30:20" (AliyahTabs rangeLabel, from the inferred range; pinned). Our Play,
  every tab ticked, is the golden's first 739 marks, mark for mark, and then Deu 30:5-30:20 (26 verse ends in all);
  pinned as "known diff: original stops after tab 3; we play all 7". The byte gate is our call with tabs 1-3 ticked.
  To copy the original instead: drop the `prevBook` inheritance for this line (a book-less range would then throw in
  parseSedrot today, so it would need an explicit "unreachable" part). bd records the decision.
- The only other book-less range in sedrot.xml: Yom Kippur "Shacharit-Some Sephardim-Standard Melody" SHISHI="16:19-16:34"
  (after LEV16:16-16:18). Captured in reference batch 116a (below, "reference batch 116a"): the original skips it.
- Reds (speak-b111-yk): the golden against Binder High Holiday (a neighbour HiHoliday melody), against Rishon..Sheini
  only, against the row's "Reform-Standard Melody" line (the same seven ranges, TYPE Torah: Common Melody), and a
  one-byte change.

b111c (Isaiah 66): Custom readings, type Haftarah, book Isaiah, Starting chapter 66: the ":verse" list runs 01..24, End
selects 24 (verse-list-after-End.png), Return shows 66 :verse 24. No verse 25.
- **R-PPP-ROW (tt-qmqe), ours now the same.** readings.jsonl uses "PPP" as its placeholder marker: four Torah book ends in
  the translation (Exo 40:39, Lev 27:35, Num 36:14, Deu 34:13, empty text: already no verse), and Isa 66:25 in the text
  ("PPP "). core/readings.ts classifyRow: a text that is only P's is a placeholder (`marker`), not a verse. So the custom
  verse list (custom.ts verseList, from chapterVerses) is 01..24, lastVerse is 24, and ISA66:1-66:25 is no longer a
  valid custom range; the mobile nice-URL table (nice-slugs.json) gives Isaiah 66 24 verses. Reach: Isa 66:25 is the
  only row whose text is all P; no sedrot.xml line reads it (the Shabbat Rosh Chodesh haftarah is ISA66:1-66:24, then
  66:23 again), so no reading's call changes. The English-only rows after 66:24
  (store.ts trailingEnglish reads db.rows) are unchanged. Red: R-PPP-ROW off (readings.ts PPP_ROW) lists 25 again.
  tt-qmqe closed.
- Validation index regenerated (on main after b111c): readings 1040 of 1075 verified (by capture 601), verses 10327, all
  unchanged; the verse total 12012 -> 12011 (Isa 66:25 is no longer a verse). The b111 1 golden credits Binder Hi
  Holiday (Mod) with 9-10 verses of the two YK lines that read Deu 29:9-30:4 (7 by capture on this line). last-fix.json
  unchanged: R-PPP-ROW changes no sound (acknowledged in last-fix-rules.txt).

## 2026-12-12 reference batch 113: the greedy verify plan, three whole readings (speech; shots/b113, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), the
melody set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end, one speak call each. Each
reading opened from the row and line its *-picker.png shows (the Details pane = our tabs). Goldens
tests/fixtures/golden/b113-*.txt; gate tests/corpus/speak-b113.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Rosh Hashanah 21-Sep-2028/22-Sep-2028 > "Rosh Hashanah Day 1-Holiday Melody" (range +1 year) | Binder Hi Holiday (Mod) | 6 | 0..2204 | 84,668 | byte for byte |
| 2 | Yom Kippur 21-Sep-2026 > "Haftarah: Minchah (Jonah)" (Jon 1:1-4:11, Mic 7:18-20) | Binder | 2 | 0..3072 | 118,479 | byte for byte |
| 3 | Sh'mini 11-Apr-2026 > "Haftarah: Most Ashkenazim" (2 Sam 6:1-7:17) | Rosowsky | 1 | 0..2614 | 101,275 | byte for byte |
- All three byte for byte at the first run. No engine change, no new rule.
- Item 1 is a HiHoliday line (as b89): it opens as "High Holiday Torah" and What you hear offers exactly the six
  HiHoliday melodies; the row's "Rosh Hashanah Day 1-Standard Melody" opens as Torah, whose menu holds none of them
  (pinned). The pick was made in the +1 year range of 2026-12-12: 12-Dec.-2026..20-Jan.-2029, rows Nitzavim+Vayeilech
  16-Sep-2028, Rosh Hashanah 21-Sep-2028/22-Sep-2028, Ha'azinu 23-Sep-2028; the default range of that day does not
  reach it (pinned red). 21-Sep-2028 is a Thursday, so the row lists the weekday Day 1 lines (no Shabbat line), all
  eleven lines exactly as the shot shows.
- Picker: Yom Kippur 2026's list matches the shot's lines in view (Minchah-Standard Melody (Many Congregations) down to
  Haftarah: Minchah (Jonah), the list's last line); Sh'mini 2026's five lines exactly; the rows around each pick from
  the capture day's range. Reds (speak-b113): each golden against a neighbour melody (Jacobson High Holiday; Common
  Melody) and a neighbour line (Day 2-Holiday Melody; Haftarah: Shacharit; Haftarah: Chabad and Sephardim); a one-byte
  change.
- Validation index regenerated (on main after b115): 1042 -> 1045 of 1075 verified (by capture 603 -> 606), verses
  10327 -> 10395. Newly whole: Rosh Hashanah "Day 1-Holiday Melody" in Binder Hi Holiday (Mod) (40; main had 10), the
  Yom Kippur Minchah haftarah in Binder (51; none), the Sh'mini haftarah "Most Ashkenazim" in Rosowsky (40; none).
  Also: "Shabbat Rosh Hashanah Day 1-Holiday Melody" in Binder Mod 38 of 40, the Sh'mini "Chabad and Sephardim"
  haftarah (2 Sam 6:1-19) in Rosowsky 18 of 19, Mic 7:18-20 in Binder in the Shabbat Shuva haftarot (Ha'azinu,
  Vayeilech lines) and Tisha B'Av "Minchah-Sephardim". Floor pins red on main's index, green on the new one (mobile-validation.test.ts). last-fix.json
  unchanged (no rule).

## 2026-12-12 reference batch 114: the greedy verify plan, three whole triennial readings (speech; shots/b114, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), a fresh launch per capture, the row
selected first and then the cycle dropdown (*-picker.png), defaults (Accent blank), every tab ticked (*-top.png), the
melody set in What you hear (*-style.png), toolbar Play from Rishon w1 to the end, one speak call each. Details = our
tabs. Goldens tests/fixtures/golden/b114-*.txt; gate tests/corpus/speak-b114.test.ts.
| # | row > line (cycle) | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Ki Tissa 27-Feb-2027 > "Shabbat Triennial year 1" (Exo 30:11-31:17, Maftir 31:15-17) | Spiro | 8 | 0..2372 | 92,559 | byte for byte |
| 2 | Ki Tissa 27-Feb-2027 > "Shabbat Triennial year 2" (Exo 31:18-33:11, Maftir 33:9-11) | Hungarian | 8 | 0..3041 | 118,735 | byte for byte |
| 3 | Ki Teitzei 22-Aug-2026 > "Shabbat Triennial year 1" (Deu 21:10-23:7, Maftir 23:4-7) | Chabad | 8 | 0..3247 | 125,545 | byte for byte |
- All three byte for byte at the first run. No engine change, no new rule. Item 2 is the first Hungarian capture in
  Exodus (the matrix's exo x Hungarian speech cell).
- Picker: each row lists exactly the five lines its shot shows (the triennial year's Shabbat line, Shabbat afternoon,
  Weekday, two haftarot), and in Annual the same rows offer no triennial line (pinned); the rows around each pick from
  the capture day's range. Reds (speak-b114): each golden against a neighbour melody (Common Melody) and the row's
  Weekday line; a one-byte change.
- Validation index regenerated (on main after b113): 1045 -> 1048 of 1075 verified (by capture 606 -> 609), verses
  10395 -> 10422. Newly whole: Ki Tissa "Shabbat Triennial year 1" in Spiro (45; main had none), "Shabbat Triennial
  year 2" in Hungarian (47; none), Ki Teitzei "Shabbat Triennial year 1" in Chabad (50; none). Also: the annual Ki
  Tissa and Ki Teitzei lines in part (Spiro 39 and Hungarian 41 of 139; Chabad 46 of 110), verses of Exo 32:11-14 in
  Hungarian on the fast-day lines (3 of 14), and of Exo 30:11-16 in Spiro on the Shabbat Shekalim maftir lines (4-5). Floor pins
  red on main's index, green on the new one (mobile-validation.test.ts). last-fix.json unchanged (no rule).

## 2026-12-12 reference batch 116a: the Yom Kippur Some Sephardim line's book-less Shishi, the second book-less tab (speech, tabs; shots/b116a, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), a fresh launch, defaults, every tab
ticked, the default melody "Ashkenazic - Common Melody" (b116a-1-style.png), toolbar Play from Rishon. Golden
tests/fixtures/golden/b116a-1-yk-some-sephardim.txt (sha256 2f25e49e...); gate tests/corpus/speak-b116a-yk.test.ts.
| # | row > line | melody | tabs played | marks | B | result |
|---|---|---|---|---|---|---|
| b116a 1 | Yom Kippur 21-Sep-2026 > "Shacharit-Some Sephardim-Standard Melody" | Common Melody | 1-5 + Maftir (LEV16:1-18, NUM29:7-11) | 0..1527 | 58,559 | byte for byte (every tab but Shishi ticked) |
- **The original's data writes this line's Shishi with no book**: sedrot.xml `SHISHI="16:19-16:34"` (Kohen..Chamishi carry
  LEV, Maftir NUM). Its tab reads "16:. 19-16:34"; Details "Shishi: 16:19-16:34".
- **The original drops the part.** Play, every tab ticked, makes ONE speak call (a 1,500 s wait, no second call): 23 verse
  ends, LEV16:1-18 then NUM29:7-11, straight from Chamishi into the Maftir, ending "[:index mark 1527][JH<978,>-]  [JH]".
  Afterwards the status reads "(NUM 29:11) Trope: SILLUQ" and the tab row highlights Shishi, not Maftir. Tab clicks without
  playing (shots/b116a/tabprobe): Chamishi selects normally (control); Shishi highlights itself but the text and staff jump
  to NUM 29:7 ("Maftir 29:7"); Maftir does NOT select: Rishon is highlighted and the text returns to LEV 16:1. So the
  original's tab list loses the book-less part and the tabs after it shift by one. (b111 1 differs: there every book-less
  tab came last, and Play stopped at the first of them.)
- **Ours: all seven tabs play, deliberate (jes's standing decision, tt-w8ej: the original's own broken data is fixed in
  ours).** The second instance of b111 1's known non-sung difference. sedrot.ts `prevBook` gives Shishi Chamishi's book,
  so Shishi is Lev 16:19-34, its tab reads "Lev. 16:19-16:34" (AliyahTabs rangeLabel; pinned). Our Play, every tab ticked, adds Lev 16:19-34 between Chamishi and the Maftir (39 verse
  ends); pinned as "known diff: the original drops the book-less Shishi". The byte gate is our call with every tab but
  Shishi ticked: equal to the golden byte for byte, so the marks and the tab order up to and after the gap are the same.
- Reds (speak-b116a-yk): the golden against every tab ticked (Shishi included), against the row's "Shacharit-Standard
  Melody" line (Lev 16:1-34 in six, the same Maftir), against Ashkenazic - Binder, and a one-byte change.
- Validation index regenerated (on main after b116): readings 1051 of 1075 verified (by capture 611), verses 10507,
  unchanged. New: Common
  Melody credits for Lev 16 (Lev 16:1-18, the first capture of these verses in it): 15 readings gain a Common Melody
  partial count (Acharei and its combinations and triennial lines, M'tzora~12, Pesach~38, Tazria+M'tzora~8, and four
  Yom Kippur lines, 12-18 verses each), all still Partly verified; Lev 16's custom-range positions in Common Melody are
  written. The index lays a capture over our every-tab call by mark number; ours inserts Lev 16:19-34 before the Maftir,
  so the golden's Num 29:7-11 marks do not line up on this line and credit nothing here.

## 2026-12-12 Stage 3's resize CPU gate under parallel gates (tt-2puj)

Not a behaviour of the original: our own gate. `continuous-e2e.ts` stage 3 judged the median resize CPU over the median
yardstick (both of five) and fired falsely twice under 3-4 parallel heavy gates: 3.15 (alert 643, cpuMs
[444,647,467,375,260], refMs [230,140,147,141,127]) and 3.04 (alert 650, cpuMs [447,1752,2260,324,337], refMs
[161,975,137,139,147]). Load bursts hit resizes and yardsticks that did not pair up, so the two medians came from
different moments. Now the gate pairs them. A yardstick runs before the first resize and after each one, each resize's
ratio is its CPU over the mean of the yardsticks on either side of it, and the gate is the median of the five ratios
under 3. A breach runs the five again with the widths reversed and fails only if that median breaches too. The old
ratio is still logged as `oldRatio`.
- Replay of the logged samples (each ratio over the yardstick after the resize): alert 643 gives 3.15 -> 2.66 and
  alert 650 gives 3.04 -> 2.33. Over 83 logged sweeps the old math's top values are 2.79-3.15 and the paired median's
  are 2.63-2.95 (median 2.20).
- Green, live: idle 1.70. Under 2 steady and 3 bursty nice-0 burners: 2.24, 2.18, 2.03 (the 3 s gross wall bound goes
  red there, because the burners starve the nice-19 browser). Under 2 steady and 8 bursty nice-19 burners: 2.13, 2.19,
  1.92, 2.25 (old 2.06-2.36). The bursty runs did not reproduce the old false red live; the replay above shows it.
- Red, live, `--slow-resize=300` (fixed work, about 2x the ~300 ms resize): idle 3.73 then 3.56 on the retry; under
  the nice-19 burners 4.35/3.93, 4.45/3.99 and 4.04/3.51. That is 4 of 4 runs red, with both attempts breaching.

## 2026-12-12 reference batch 111c: 2Ki 5:18's ketiv with no qere, alone and after 5:17, in two melodies (speech; shots/b111c, SHA256SUMS checked)
The probe b106's known diff (tt-1t1x) asked for. TT6 6.0.422 under Wine. Custom readings, type Haftarah, the range in
the Reading 1 slot (b111c-N-dialog.png), Open, the melody set in What you hear (b111c-N-style.png), toolbar Play, one
speak call each. Goldens tests/fixtures/golden/b111c-*.txt; gate tests/corpus/speak-b111c.test.ts.
| # | custom range | melody | marks | B | result |
|---|---|---|---|---|---|
| 1 | 2KI5:18-5:18 | Common Melody | 0..106 | 4,152 | byte for byte |
| 2 | 2KI5:18-5:18 | Spiro | 0..118 | 4,548 | byte for byte |
| 3 | 2KI5:17-5:18 | Common Melody | 0..203 | 7,783 | byte for byte |
- The word, 2Ki 5:18 B."74YT RIM.O80N YIS:LAX- *NF)- Y:HWF71H L:/(AB:D./:KF73: the data's only ketiv with no qere that
  ends in a maqaf. All three captures sing it as b106 3 did. After RIM.O80N's rest: a stressed note with no phonemes,
  `AL A1`, the MERCHA on `D O`, and no `N 'AH Y`; YIS:LAX- sings nothing; the next word's upbeats `L AX<82> | AH<245>V |
  DD AX<82>`.
  | capture | empty note | `AL A1` | `D O` (MERCHA) |
  |---|---|---|---|
  | b106-3 (Common Melody, mid-reading), marks 1542-1545 | 326 ms, 165 | 326, 165 | `D O<326,196>-` `O<489,165>` |
  | b111c-1, -3 (Common Melody, the reading's last verse), marks 88-90, 185-187 | 326, 220 | 326, 220 | `D O<326,293>` |
  | b111c-2 (Spiro, last verse), marks 99-101 | 326, 185 | 326, 185 | `D O<652,247>` |
  The verse's first half sings a plain YIS:LA71X Y:HWF73H whole in the same calls (b111c-1 marks 8-13: `Y IY S | L 'AH |
  'AH CH`, `AL A1 | D O | N 'AH Y`).
- What depends on the melody: only the MERCHA's own notes (and the upbeats' pitch), each the melody's MERCHA for the
  place. What does not: three notes, the first empty and stressed, the name's last syllable missing, the accent on the
  last note sung.
- R-KETIV-MAQAF-LEAD (units.ts joinMaqafWords, switch KETIV_MAQAF_LEAD; docs/EXCEPTIONS.md E40): a ketiv with no qere
  written with a maqaf and then a space is joined to the next word as its first syllable, stressed as a word of its own
  (as R-MAQAF-SPACE joins a read word, Ps 68:13), with no phonemes (the note of R-PSALM-EMPTY-SYL). Not read, it adds
  nothing to the syllable count: the joined word keeps the next word's own number of syllables, its syllables move one
  place on and the last is not sung; the accent sings on the last one left. The 245 is A6 after the MERCHA, which we did
  not sing before: no rule of its own. We sang none of the three words (the ketiv's tokens, joined by R-MAQAF-SPACE,
  silenced the name).
- Reach (speak-b111c's reach test: every row of readings.jsonl, the engine's syllables with the rule on against off):
  one word, this one, in every melody (the rule is in the words, before any melody). The data's other ketiv with no
  qere, Ruth 3:12 *)IM, has no maqaf and still sings nothing (golden m5-6-ruth, byte for byte). UNVERIFIED, and the
  data cannot ask: a ketiv of two syllables; a next word that is not the divine name; a Play starting on the name.
- Staff (b111c-1-opened.png, third system): after RIM.O80N's rest, a note with no lyric under it, then `a - do - l' -
  av - d' - cha`: the name's two sung syllables keep their hyphens, "do -" too, as syllables of a word cut before its
  last ("nay" is printed nowhere), and nothing is bold. The first half prints `yis - lach __  a - do - nay` whole. Ours
  now prints the same (staff/model.ts, the lyric functions shift the word as the engine does); the Hebrew-under-music
  and tropes-on-transliteration forms follow the same shift, UNVERIFIED (no shot).
- Text pane (b111c-1-opened.png, text-na-zoom-x3.png): the unread NA is drawn inline between YISLACH- and the name, in
  smaller RED letters with its vowel, a red maqaf and a red accent mark under it, set slightly higher than the main
  text; the maqaf after YISLACH is light grey. Not bracketed, not missing. (Text, not gated here.)
- The Haftarah type's "Starting chapter" list offers only some chapters (README: 2 Kings 04 05 07 11 12 23; Isaiah 01
  06 07 09 10 11 12 27 28 29 40 41 42 43 44 49 50 51 52 54 55 56 57 58 60 61 62 63 66; chapterlist-*.png). Not gated.
- Red (speak-b111c, speak-b106): the switch off puts the first difference at the empty note in all four goldens (three
  marks short, four in b106-3, the next word's AH 326); each golden against a neighbour range and another melody; a
  one-byte change. b106's RATCHET pin on the Tazria haftarah is now a byte gate: all four b106 readings byte for byte.
- Validation index regenerated (on main after b111): 1039 -> 1040 of 1075 verified (by capture 600 -> 601), verses
  10325 -> 10327. Newly whole: the Tazria haftarah in Common Melody (22 of 22; 2Ki 5:18-19 lay past the known diff).
  Captured ranges: 2KI5:18-5:18 in Common Melody and in Spiro, 2KI5:17-5:18 in Common Melody. Floor pins and the
  Tazria pin (20 of 22 -> 22 of 22) in mobile-validation.test.ts. last-fix.json -> b111c (R-KETIV-MAQAF-LEAD).

## 2026-12-12 reference batch 115: the greedy verify plan, two whole readings (speech; shots/b115, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (b115-N-top.png),
the melody set in What you hear (b115-N-style.png), toolbar Play from Rishon w1 to the end, opened from the row and line
b115-N-picker.png shows (the Details pane = our tabs). One speak call each. Goldens tests/fixtures/golden/b115-*.txt;
gate tests/corpus/speak-b115.test.ts.
| # | row > line | range, cycle | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | Yom Kippur 30-Sep-2028 > "Shabbat Yom Kippur-Shacharit-Holiday Melody" (Lev 16:1-34 in seven, Maftir Num 29:7-11) | +1 year (12-Dec.-2026..20-Jan.-2029), Annual | Binder Hi Holiday (Mod) | 8 | 0..2761 | 106,064 | byte for byte |
| 2 | Vayeitzei 29-Nov-2025 > "Shabbat Triennial year 2" (Gen 30:14-31:16 in seven, Maftir 31:14-16) | default (22-Nov.-2025..1-Jan.-2028), Triennial year 2 (row selected first) | Common Melody | 8 | 0..2831 | 109,409 | byte for byte |
- Both byte for byte at the first run, and again after rebasing on R-KETIV-MAQAF-LEAD. No engine change, no new rule,
  no known diff.
- Picker: the Yom Kippur row's Torah group begins with the fourteen lines in view (b115-1-picker.png), Shabbat Yom
  Kippur lines first; the Vayeitzei row on Triennial year 2 lists Shabbat Triennial year 2, Shabbat afternoon
  (Vayishlach), Weekday; neither the Annual nor the year-1 dropdown offers the year-2 line. The +1 year range from the
  capture day is 12-Dec.-2026..20-Jan.-2029 and holds Yom Kippur 30-Sep-2028; the default range does not (red).
- Melody menu (as b89): the YK line opens as "High Holiday Torah" and What you hear offers exactly the six HiHoliday
  melodies in the list's order; its "Standard Melody" neighbour opens as Torah with none of them.
- Reds (speak-b115): each golden against a neighbour melody (Binder High Holiday; Binder) and a neighbour line (Shabbat
  Shacharit Reform-Holiday Melody; Weekday); Vayeitzei Triennial years 1 and 3 against item 2; a one-byte change.
- Validation index regenerated (on main after R-KETIV-MAQAF-LEAD): 1040 -> 1042 of 1075 verified (by capture 601 ->
  603), verses 10327 (unchanged: every verse was already counted in some melody). Newly whole, by capture: the Shabbat
  YK Holiday Melody line in Binder Hi Holiday (Mod) (39; main had 4) and Vayeitzei Triennial year 2 in Common Melody
  (46; main had 41). The weekday YK "Shacharit-Holiday Melody" in Binder Hi Holiday (Mod) counts every verse too (39;
  main had 5). Floor pins (mobile-validation.test.ts) red on main's index, green on the new one. last-fix.json
  unchanged (no rule).

## 2026-12-12 reference batch 116: the greedy verify plan, Pinchas whole in Moroccan (Idelsohn) (speech; shots/b116, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), Annual, a fresh launch, defaults
(Accent blank), every tab ticked (b116-1-top.png), the melody set in What you hear (b116-1-style.png), toolbar Play from
Rishon w1 to the end, opened from the row and line b116-1-picker.png shows (the Details pane = our tabs). One speak
call. Golden tests/fixtures/golden/b116-1-pinchas-shabbat.txt; gate tests/corpus/speak-b116.test.ts.
| # | row > line | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Pinchas 4-Jul-2026 > "Shabbat" (Num 25:10-30:1 in seven, Maftir 29:35-30:1) | Moroccan (Idelsohn) | 8 | 0..7447 | 296,625 | byte for byte |
- Byte for byte at the first run (174 verse ends: 168 verses and the six-verse maftir). No engine change, no new rule,
  no known diff.
- Picker: the Pinchas row lists exactly Shabbat, Shabbat afternoon (Mattot), Weekday, Haftarah: After 17th of Tammuz;
  the rows around it (Fast of Tammuz, Mattot+Masei) from the capture day's range. Reds (speak-b116): the golden against
  a neighbour melody (Common Melody) and a neighbour line (Weekday); a one-byte change.
- Validation index regenerated (on main after b114): 1048 -> 1051 of 1075 verified (by capture 609 -> 611), verses
  10422 -> 10507. Newly whole in Idelsohn: Pinchas "Shabbat" (168; main had 72), Triennial years 1 and 2 (60, 52; main
  had 1 and 15) and Weekday (13). Idelsohn also gains single verses in Nasso, B'ha'alotcha, Sh'lach, T'rumah and
  Tazria/M'tzora maftir lines (repeated text, by mark), and 13 in the Balak lines. Floor pins (mobile-validation.test.ts)
  red on main's index, green on the new one. last-fix.json unchanged (no rule).

## 2026-12-12 reference batch 117: the greedy verify plan, two whole readings (speech; shots/b117, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), a fresh launch per capture, defaults
(Accent blank), every tab ticked (b117-N-top.png), the melody set in What you hear (b117-N-style.png), toolbar Play from
Rishon w1 to the end, opened from the row and line b117-N-picker.png shows (the Details pane = our tabs). One speak call
each. Goldens tests/fixtures/golden/b117-*.txt; gate tests/corpus/speak-b117.test.ts.
| # | row > line | range, cycle | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | Simchat Torah 4-Oct-2026 > "Some Sephardim" (Deu 33:1-34:12 in six, Chatan Bereisheet Bara Gen 1:1-2:3, Maftir Num 29:35-30:1) | default, Annual | N.Schwartz | 8 | 0..4091 | 160,330 | byte for byte |
| 2 | Ki Tissa 27-Feb-2027 > "Shabbat Triennial year 3" (Exo 33:12-34:35 in seven, Maftir 34:33-35) | default, Triennial year 3 (row selected first) | Common Melody | 8 | 0..2984 | 115,451 | byte for byte |
- Both byte for byte at the first run, and again after rebasing on the corpus count fix (R-PPP-ROW), b114, b116 and b116a. No engine
  change, no new rule, no known diff. Item 1 is the first whole N.Schwartz capture of a Genesis passage (gen x
  N.Schwartz newly checked).
- Picker: the Simchat Torah row's Torah group lists Ashkenazim and some Sephardim, Some Sephardim (between Sh'mini
  Atzeret 3-Oct-2026 and B'reisheet 10-Oct-2026); the Ki Tissa row on Triennial year 3 lists Shabbat Triennial year 3,
  Shabbat afternoon (Vayakhel), Weekday (between T'tzaveh 20-Feb-2027 and Vayakhel 6-Mar-2027); neither Annual nor
  years 1 and 2 offer the year-3 line. Both open as Torah with their melody on the menu.
- Reds (speak-b117): each golden against a neighbour melody (Common Melody; Binder) and a neighbour line (Ashkenazim
  and some Sephardim; Weekday); Ki Tissa Triennial years 1 and 2 against item 2; a one-byte change.
- Validation index regenerated (on main after b116a): 1051 -> 1053 of 1075 verified (by capture 611 -> 613),
  verses 10507 (unchanged: every verse was already counted in some melody). Newly whole, by capture: Simchat Torah
  "Some Sephardim" in N.Schwartz (81; main had none) and Ki Tissa Triennial year 3 in Common Melody (47; main had 45).
  Simchat Torah "Ashkenazim and some Sephardim" in N.Schwartz counts 79 of 81 as a spillover. Floor pins
  (mobile-validation.test.ts) red on main's index, green on the new one. last-fix.json unchanged (no rule).

## 2026-12-12 reference batch 118: the greedy verify plan, two whole triennial readings (speech; shots/b118, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), a fresh launch per capture, defaults
(Accent blank), every tab ticked (b118-N-top.png), the melody set in What you hear (b118-N-style.png), toolbar Play from
Rishon w1 to the end, opened from the row b118-N-picker.png shows, then the cycle dropdown on "Triennial reading - year 2"
(the Details pane = our tabs). One speak call each. Golden tests/fixtures/golden/b118-1-reeh-tri2.txt; gate
tests/corpus/speak-b118.test.ts.
| # | row > line | range, cycle | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | R'eh 8-Aug-2026 > "Shabbat Triennial year 2" (Deu 12:29-14:29 in seven, Maftir 14:22-29) | default, Triennial year 2 (row selected first) | Syrian - Halab (Aleppo) | 8 | 0..3290 | 129,750 | byte for byte |
| 2 | Vayeira 31-Oct-2026 > "Shabbat Triennial year 2" (Gen 19:1-20:18 in seven, Maftir 20:15-18) | default, Triennial year 2 (row selected first) | Rosowsky (plain, not High Silluq) | 8 | 0..3458 | 134,994 | byte for byte after R-GROUP-NEXT-SAME and R-SHEWA-PATACH-HE-HOLAM (first ours 0..3455, 134,898) |
- Item 1 byte for byte at the first run. No engine change, no new rule.
- Item 2: the same text and tabs (Details GEN19:1-20:18, all 8 tabs ticked); three regions, each one mark more in the
  original, all sung or pronounced:
  - A, the first differing mark 2487: Gen 20:6 G.A74M, a MUNACH before the MAPACH )FNOKI70Y in the PASHTA clause of
    YFDA33(:T.IY03, followed by the PASHTA B:/TFM-L:BF35B/:KF03 and the ZAKEF_KATON Z.O80)T. The original sings MUNACH
    TROPE_GROUP="ZAKEF_KATON" (`GG 'AH<326,277> | 'AH<326,233> | 'AH<326,277>M`, C a C); ours sang MUNACH DEFAULT
    (`<326,233> | <326,207>`, a g). Ours is R-GROUP-NEXT-HEAD (b111 4), whose reach list names Gen 20:6. Its evidence, 1Sa
    1:22 (A74D, has a REVIA as the intervening head; Gen 20:6 has a second PASHTA. A rule that fits both: a same-rank head
    closes the outer-head search only if it is a different accent (a repeated PASHTA does not). A units scan of every
    non-Psalms verse: this changes only the 15 PASHTA-PASHTA verses of R-GROUP-NEXT-HEAD's reach; a "two heads close"
    variant would also move 26 verses with one YETIV, ZARKA or TEVIR in between.
  - B, marks 3210 and 3403 (Sh'vi'i and the Maftir): Gen 20:17 W:/)AM:HOTF73Y/W. The original sounds the shewa,
    `V AX | JH AH<245> | M AX<82> | H O<245>`; ours closes the syllable, `JH AH<326> M | H O<326>` (W7, after a short
    patach). Shewa before He is captured silent after short vowels elsewhere (Exo 22:15 YIM:HFR/EN.FH `Y IY M | H AH`,
    Exo 35:1 WA/Y.AQ:H"L, Isa 44:8 T.IR:HW.). Before a He with holam, after a short vowel, Gen 20:17 is the only
    capture; the others are 2Sa 6:20 )AM:HOWT and Neh 7:67 (the same word), Deu 28:28 W./B:/TIM:HOWN and Jer 46:9
    W:/HIT:HOL:LW. "He with holam" and "the amhot word" both fit, so the rule waits on a reference capture of Deu 28:28 (and
    Jer 46:9). Item 2 is left out until then (bead tt-nhk9).
- Picker: the R'eh row on Triennial year 2 lists Shabbat Triennial year 2, Shabbat afternoon (Shoftim), Weekday, then
  "Haftarah readings (R'eh)" with Haftarah (between Eikev 1-Aug-2026 and Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026);
  Annual and years 1 and 3 do not offer the year-2 line. It opens as Torah with Halab on the menu.
- Reds (speak-b118): the golden against Common Melody, the Weekday line, triennial years 1 and 3, and a one-byte change.
- Validation index regenerated (on main after b117): 1053 -> 1054 of 1075 verified (by capture 613 -> 614), verses
  10507 -> 10550. Newly whole, by capture: R'eh triennial year 2 in Halab (51; main had none). Spillover in Halab: R'eh
  "Shabbat" 47, and the Deu 14:22-29 holiday readings (Pesach, Shavuot, Sh'mini Atzeret) 7 or 8 each. Floor pins
  (mobile-validation.test.ts) red on main's index, green on the new one. last-fix.json unchanged (no rule).
- b118 2, difference A settled by R-GROUP-NEXT-SAME (units.ts OUTER_NEXT_SAME): R-GROUP-NEXT-HEAD's closing head must be
  a different accent of the same rank; a repeated PASHTA does not close the search, so the first PASHTA's outer head is
  the ZAKEF_KATON again. Gen 20:6 G.A74M now sings MUNACH TROPE_GROUP="ZAKEF_KATON" as golden (marks 2487-2489); 1Sa 1:22
  (b111 4, a REVIA in between) keeps MUNACH DEFAULT. Reach (every verse x every style, single-verse calls, rule on vs
  off): 302 verses change an outer head, 15 change a sung note: exactly R-GROUP-NEXT-HEAD's sung reach less 1Sa 1:22
  (Gen 11:6, 20:6, Exo 11:1, Num 22:5, Deu 12:11, Jdg 4:14, 2Ki 4:13, 7:13, Jer 9:11, 31:14, 31:31, Eze 28:2, 36:7, Qoh
  3:22, 9:11), in 1 to 18 styles each (Rosowsky and its kin in most). Not a one-off (no EXCEPTIONS entry). Proof
  (speak-b118 item 2): with the rule the golden and ours agree to mark 3210 and differ only in Gen 20:17
  W:/)AM:HOTF73Y/W, twice (marks 3211 and 3405, one mark short each, difference B); off, the first difference is mark
  2487. Every corpus gate green; speak-b111's rule-off red still breaks 1Sa 1:22 alone. The Vayeira golden is committed
  as a known diff (manifest status known-diff) until reference b118a settles B. last-fix.json -> b118 (R-GROUP-NEXT-SAME).

## 2026-12-12 reference batch 118a: Deu 28:28 and Jer 46:9 alone, custom ranges in Common Melody (speech; shots/b118a, SHA256SUMS checked)
Asked to settle b118 item 2's difference B (Gen 20:17 W:/)AM:HOTF73Y/W sounds its shewa; bead tt-nhk9). Readings > Custom
readings, a fresh launch, the range in the first slot only (b118a-N-dialog.png), Open, "Ashkenazic - Common Melody"
(b118a-N-style.png), toolbar Play from w1, one speak call each. Goldens tests/fixtures/golden/b118a-*.txt; gate
tests/corpus/speak-b118a.test.ts.
| # | custom range | type, slot | marks | B | result |
|---|---|---|---|---|---|
| 1 | DEU28:28-28:28 | Torah, Rishon | 0..29 | 1,256 | byte for byte; W./B:/TIM:HOWN `T IYM | H 'O | 'O N` (silent) |
| 2 | JER46:9-46:9 | Haftarah, Reading 1 (Jeremiah 46 in the chapter list, chapterlist-jeremiah.png) | 0..63 | 2,491 | byte for byte; W:/HIT:HOL:LW. `V AX | H IYT | H O | L AX | L 'U` (silent) |
- Both byte for byte at the first run. Both shewas before a He with holam are silent after a hiriq, so the wider
  "He with holam" reading is out; the two captures agree.
- R-SHEWA-PATACH-HE-HOLAM (syllabify.ts shewa W7h, switch SHEWA_PATACH_HE_HOLAM; docs/EXCEPTIONS.md E41): a bare shewa
  right after an unstressed patach, on the letter before a He with a holam haser, is vocal. The holam haser because
  golden b113-3 (Sh'mini haftarah, Rosowsky) sings 2Sa 6:20 )AM:HO74WT (holam male) silent, `JH AH M | H 'O` (mark 1377):
  the first draft, without it, broke that gate there. 2Sa 6:20 also differs by its stress (munach on the He's holam) and
  its missing W:/ prefix; all three readings agree on the catalogue. Reach (every word, rule on vs off): Gen 20:17
  (captured) and Neh 7:67 W:/)AM:HO75T"Y/HEM03 (in no catalogue reading; UNVERIFIED).
- b118 item 2 (Vayeira triennial year 2, Rosowsky) is now byte for byte (speak-b118 BYTE GATE: 2-vayeira-tri2). Reds:
  R-GROUP-NEXT-SAME off breaks it at mark 2487; R-SHEWA-PATACH-HE-HOLAM off breaks it at mark 3211, one mark short twice
  (3211, 3405) and nowhere else; High Silluq, the Weekday line and triennial years 1 and 3 differ. Reds (speak-b118a): the
  next verse, another melody (Rosowsky for the Torah range: Chabad sings Deu 28:28 exactly as Common Melody), a one-byte
  change. Every corpus gate green.

## 2026-12-12 reference batch 120: the greedy verify plan, two whole readings (speech; shots/b120, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), a fresh launch per capture, defaults
(Accent blank), every tab ticked (b120-N-top.png), the melody set in What you hear (b120-N-style.png), toolbar Play from
Rishon w1 to the end, opened from the row and line b120-N-picker.png shows (item 1: the row, then the cycle dropdown on
"Triennial reading - year 2"; the Details pane = our tabs). One speak call each. Goldens tests/fixtures/golden/b120-*.txt;
gate tests/corpus/speak-b120.test.ts.
| # | row > line | range, cycle | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | Vayeira 31-Oct-2026 > "Shabbat Triennial year 2" (Gen 19:1-20:18 in seven, Maftir 20:15-18) | default, Triennial year 2 (row selected first) | Binder Mod 2 | 8 | 0..3368 | 131,927 | byte for byte with R-SHEWA-PATACH-HE-HOLAM (planned 0..3366, 131,865) |
| 2 | Ki Tavo 29-Aug-2026 > "Shabbat" (Deu 26:1-29:8 in seven, Maftir 29:6-8) | default, Annual | Yerushalmi | 8 | 0..8891 | 340,312 | byte for byte |
- Item 1 was planned before R-SHEWA-PATACH-HE-HOLAM; its two extra marks are Gen 20:17 W:/)AM:HOTF73Y/W's vocal shewa,
  `JH AH<245> | M AX<82> | H O<245>` at marks 3128-3130 (Sh'vi'i) and 3315-3317 (the Maftir): the rule's second golden,
  in a second melody (b118 2 is Rosowsky). Rule off, item 1 breaks at mark 3128, one mark short twice. Item 2 byte for
  byte at the first run.
- Picker: the Vayeira row on Triennial year 2 lists Shabbat Triennial year 2, Shabbat afternoon (Chayei Sarah), Weekday,
  then Haftarah: Most Ashkenazim, Haftarah: Sephardim and Frankfurt a.M.; the Ki Tavo row lists Shabbat, Shabbat
  afternoon (Nitzavim), Weekday, then Haftarah; the rows around each pick from the capture day's range.
- Reds (speak-b120): each golden against Common Melody and the Weekday line; a one-byte change.
- Validation index regenerated (with b118a, on main after R-GROUP-NEXT-SAME): 1054 -> 1057 of 1075 verified (by capture
  614 -> 616), verses 10604 -> 10678. Newly whole, by capture: Vayeira triennial year 2 in Rosowsky (56; main had 54) and
  in Binder Mod 2 (56), Ki Tavo "Shabbat" in Yerushalmi (122). Spillover in Yerushalmi: Ki Tavo triennial years and Ki
  Teitzei readings that share Deu 26-29 verses. Floor pins (mobile-validation.test.ts) red on main's index, green on the
  new one. last-fix.json -> b118a (R-SHEWA-PATACH-HE-HOLAM).
  Regenerated again after merging main's b119 (1058, 617, 10762 there): 1058 -> 1061 of 1075 (by capture 617 -> 619),
  verses 10762 -> 10836.

## 2026-12-12 reference b118a (Custom readings, Haftarah, Jeremiah): R-CUSTOM-READ-CHAPTER
- The reference: Custom readings, type Haftarah, book Jeremiah, the Starting chapter list is 01 02 03 04 07 08 09 16 17 31 32
  33 34 46. Ours listed 48 as well.
- What Jeremiah 48 is: readings.jsonl holds two rows there and nothing else. idx 6359, "Jer 48:8", text
  "(IZ.I73YM LA/Y.O75WM00 " (23 chars, no translation): the last two words of Eze 45:23 (idx 3708), verbatim; idx 6360,
  "Jer 48:28", empty text, alt_idx null: the empty row every book block in the file ends with (1Ki 20:1, Amo 9:16, ...).
  So it is a stray fragment at the end of Jeremiah's block. No sedrot.xml line reads Jeremiah 48. classifyRow made the
  fragment a verse, so the chapter had "text". Two more chapters have the same shape, a fragment as a book block's
  last row before the end row, read by no line: Eze 47:1 (idx 3735, the tail of Isa 55:3 and more) and Jdg 15:1 (idx
  6640).
- **R-CUSTOM-READ-CHAPTER (tt-l1x3), ours now the same.** The custom dialog's chapter lists offer a book's chapter only
  if some sedrot.xml reading reads it (custom.ts readChapters, via chapterLimit; High Holidays Torah keeps its observed
  table). A rule on the list, not on db.verses: verse counts, the validation index and every reading are unchanged.
  Reach (every book with a sedrot.xml range): Jeremiah loses 48, Ezekiel 47, Judges 15; no other list changes (every
  Torah, megillah and Tehillim chapter is read). Consistent with the three reference-checked lists (2 Kings, Isaiah b112;
  Jeremiah b118a) and with the two the rule predicted, reference-checked after (tt-l1x3, shots/tt-l1x3-chlists, SHA256SUMS
  checked): Ezekiel 01 03 20 22 28 29 36 37 38 39 43 44 45 46 (End: 46 last, the list complete), Judges 04 05 11 13. All
  five pinned in speak-b112. Hosea 01 (listed by the
  original, no text here) stays R-CUSTOM-HOS1. Red: R-CUSTOM-READ-CHAPTER off (custom.ts READ_CHAPTER) lists Jeremiah 48,
  Ezekiel 47 and Judges 15 again (speak-b112). last-fix.json unchanged: no sound changes (acknowledged in
  last-fix-rules.txt).

## 2026-12-12 reference batch 119: the greedy verify plan, two whole readings (speech; shots/b119, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (b119-N-top.png),
the melody set in What you hear (b119-N-style.png), toolbar Play from the first tab's w1 to the end, opened from the row
and line b119-N-picker.png shows (the Details pane = our tabs). One speak call each. Goldens
tests/fixtures/golden/b119-*.txt; gate tests/corpus/speak-b119.test.ts.
| # | row > line | range | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | Yom Kippur 21-Sep-2026 > "Shacharit Reform Alt.-Holiday Melody" (Deu 29:9-14, 30:1-20 in six) | default (22-Nov.-2025..1-Jan.-2028) | Binder Hi Holiday (Mod) | 6 | 0..1982 | 75,528 | byte for byte |
| 2 | Sukkot 5-Oct-2028 > 10-Oct-2028 > "Kohelet/Ecclesiastes" (Qoh 1:1-12:14, then 12:13 again) | +1 year (12-Dec.-2026..20-Jan.-2029) | Spiro | 12 | 0..12299 | 478,985 | byte for byte |
- Both byte for byte at the first run. No engine change, no new rule, no known diff.
- Item 1: every tab carries "Deu." (b119-1-top.png) and the original plays to DEU 30:20 (b119-1-after-*.png, 26 verse
  ends). This is the whole Deu 29:9-30:20 that b111 1's line ("Shabbat Shacharit Reform-Holiday Melody", the same
  verses in seven, R'vi'i..Shv'i'i book-less) could not reach in the original. Ours played on that line (all seven tabs,
  as jes ruled) sings every verse as this golden except Deu 29:11, the end of b111's KOHEN (29:9-11), where ours closes
  a tab; this line's first tab runs on to 29:14 (first differing mark 175). Deu 30:5-20 on b111's line is therefore
  credited by verse in the index (below).
- Item 2: Details "Reading section 1: QOH1:1-12:14, Reading section 2: QOH12:13-12:13" (sedrot.xml R1, R2). Ours shows
  twelve chapter tabs of R1 and plays R2 after 12:14: 223 verse ends (222 verses + the repeat), the repeat of 12:13 the
  same words as 12:13 and closing with the reading's cadence, as the golden. With R2 removed ours stops at 222 (red).
- Picker: the Yom Kippur 21-Sep-2026 row (between Ha'azinu 19-Sep-2026 and V'zot Hab'rachah Mon,Thu+Shab from
  24-Sep-2026) lists 14 Torah lines and 3 Haftarah lines; this line opens as High Holiday Torah with the six HiHoliday
  melodies on the menu. The Sukkot 5-Oct-2028 > 10-Oct-2028 row (between Yom Kippur 30-Sep-2028 and Hoshana Rabbah
  11-Oct-2028; in the +1 year range only) lists 9 Torah, 3 Haftarah and 1 Megillah line; Kohelet opens as Ruth, Kohelet
  and Shir HaShirim with Spiro and Rosowsky/JTS on the menu.
- Reds (speak-b119): each golden against a neighbour melody (Binder High Holiday; Rosowsky/JTS), item 1 against the
  row's "Shacharit Reform  Alt.-Standard Melody" line and with Shishi unticked (22 verse ends), item 2 without R2, and a
  one-byte change.
- Validation index regenerated (on main after R-CUSTOM-READ-CHAPTER): 1054 -> 1058 of 1075 verified (by capture 614 ->
  617), verses 10604 -> 10762. Newly whole, by capture: Yom Kippur "Shacharit Reform Alt.-Holiday Melody" in Binder Hi
  Holiday (Mod) (26; main had 9) and Kohelet in Spiro on its three lines (Sukkot, Megillot, Megillat Kohelet; 222 each;
  main had 38). Spillover: b111 1's "Shabbat Shacharit Reform-Holiday Melody" in Binder Hi Holiday (Mod) 10 -> 26 of 26
  (Deu 30:5-20 credited by verse). Floor pins (mobile-validation.test.ts) red on main's index, green on the new one.
  last-fix.json unchanged (no rule).

## 2026-12-12 reference batch 121: the greedy verify plan, three whole readings (speech; shots/b121, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (b121-N-top.png),
the melody set in What you hear (b121-N-style.png), toolbar Play from Rishon w1 to the end, opened from the row and line
b121-N-picker.png shows (the Details pane = our tabs). One speak call each. Goldens tests/fixtures/golden/b121-*.txt;
gate tests/corpus/speak-b121.test.ts. All three picks made on 2026-12-12 (pinned as the capture day).
| # | row > line | range, cycle | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | Vayeitzei 29-Nov-2025 > "Shabbat Triennial year 1" (Gen 28:10-30:13 in seven, Maftir 30:9-13) | default (22-Nov.-2025..1-Jan.-2028), Triennial year 1 (row selected first) | Kreinces | 8 | 0..3044 | 119,505 | byte for byte |
| 2 | Nitzavim 20-Sep-2025 > "Shabbat afternoon (Vayeilech)" (Deu 31:1-13 in three) | -1 year (30-Nov.-2024..9-Jan.-2027), Annual | Moses Gaster (Spanish-Portuguese) | 3 | 0..935 | 35,938 | byte for byte |
| 3 | Va'etchanan 25-Jul-2026 > "Shabbat" (Deu 3:23-7:11 in seven, Maftir 7:9-11) | default, Annual | Moroccan (Idelsohn) | 8 | 0..7102 | 282,800 | byte for byte |
- All three byte for byte at the first run, and again after rebasing on b119 and on b118a/b120 (R-SHEWA-PATACH-HE-HOLAM). No engine change, no new rule, no known
  diff.
- Picker: each row's Torah and Haftarah groups exactly as shown (Vayeitzei on Triennial year 1: Shabbat Triennial year 1,
  Shabbat afternoon (Vayishlach), Weekday, then four Haftarah lines with their refs; Nitzavim: Shabbat, Shabbat afternoon
  (Vayeilech), Weekday, Haftarah; Va'etchanan: Shabbat, Shabbat afternoon (Eikev), Weekday, Haftarah). Annual and years
  2 and 3 do not offer the year-1 line. Item 2's row is outside the default range (one "-year" click, pinned). Rows
  around: Tol'dot 22-Nov-2025 / Vayishlach 6-Dec-2025; Tisha B'Av 23-Jul-2026 / Eikev 1-Aug-2026; for Nitzavim, Rosh
  Hashanah 23-Sep-2025/24-Sep-2025 after, and before it the original's known calendar slip "Nitzavim+Vayeilech
  13-Sep-2025" where ours has Ki Tavo 13-Sep-2025 (m7, speak-b83 the same; picker, not sung). All open as Torah.
- Reds (speak-b121): each golden against a neighbour melody (Common Melody; Yerushalmi; Casablanca) and a neighbour line
  (Weekday; Weekday; Shabbat afternoon (Eikev)); Vayeitzei triennial years 2 and 3 and Annual Shabbat against item 1;
  Nitzavim "Shabbat" against item 2; a one-byte change.
- Validation index regenerated (on main after b118a, b119 and b120): 1061 -> 1064 of 1075 verified (by capture 619 ->
  624), verses 10836 -> 10862. Newly whole, by capture: Vayeitzei triennial year 1 in Kreinces (61), Nitzavim "Shabbat afternoon
  (Vayeilech)" in Gaster (13), Va'etchanan "Shabbat" in Idelsohn (122); main had none of them. Spillover: Kreinces,
  Vayeitzei Weekday and Tol'dot "Shabbat afternoon (Vayeitzei)" (13 each), Vayeitzei "Shabbat" 36 -> 93 of 148; Gaster,
  Vayeilech Weekday (13), Vayeilech and Nitzavim+Vayeilech lines partly (6 to 12 verses); Idelsohn, Va'etchanan triennial
  years 1-3 (74, 55, 66), Weekday (15), D'varim "Shabbat afternoon (Va'etchanan)" (15), Tisha B'Av Shacharit (16).
  Floor pins (mobile-validation.test.ts) red on main's index, green on the new one. b102's red (Va'etchanan year 2 not
  whole in Idelsohn) now names Casablanca instead. last-fix.json unchanged (no rule).

## 2026-12-12 The Tikkun's longest-task CPU gate under load (tt-z5mu)

Not a behaviour of the original: our own gate. `tikkun-perf-e2e.ts` opened B'reisheet once per scenario and judged the
longest main-thread task's CPU over the median of six yardsticks (three before, three after). Verify of 08ee27f went red
on that alone: breisheet-flow 11.43 against 11, one 1,762 ms task with 1,542 ms of CPU, while the yardsticks around it
read 130-170 ms (a parallel corpus run; the same run's breisheet-breaks read 6.62, the 11 sweeps before 5.5-8.6). The
burst hit the task and not the yardsticks. Now each gated scenario opens the reading 3 times, each in a fresh page. Each
open's ratio is its longest task's CPU over the mean of the yardstick medians just before and just after it, and the
gate is the median of the 3 ratios under 11. A breach runs 3 more opens and fails only if their median breaches too.
The gross bounds (5,000 ms CPU, 20,000 ms wall) are unchanged and now apply to the median of the first 3. The old ratio
is still logged as `oldRatio`.
- Replay of the 97 logged sweeps per scenario: one per-open ratio reaches 11 in each (flow 11.46 on 08ee27f; breaks
  13.81 on c96f777, whose old ratio was 10.96), so no median of 3 can. Over consecutive sweeps taken 3 at a time the
  median is at most 8.61 (flow) and 8.11 (breaks).
- Replay live: the new script on 08ee27f's code, twice at load ~7: flow 8.14 and 7.15, breaks 5.98 and 5.75. Green.
- Green live, the new script on main at load 8-9: breaks 6.52 and 6.90, flow 7.39 and 7.47. In the first run one flow
  open hit a burst (16,639 ms wall, 4,604 ms CPU, ratio 29.23) and the median of the other two held it at 7.39. The old
  gate would have failed that run.
- Red live, `--slow=1000` (about 2x the ~1,000 ms task, fixed work): 4 of 4 runs red at load 7.5-9.5, both scenarios in
  each, with both attempts breaching. First and retry medians: breaks 13.69/14.02, 11.85/13.40, 12.15/11.14,
  14.79/12.72; flow 13.50/13.29, 14.89/11.97, 14.22/14.25, 15.45/14.89. Each run takes 70-180 s, up from about 30 s.
## 2026-12-12 reference batch 122: the greedy verify plan, five whole readings (speech; shots/b122, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (b122-N-top.png),
the melody set in What you hear (b122-N-style.png), toolbar Play from the first tab's w1 to the end, opened from the row
and line b122-N-picker.png shows (the Details pane = our tabs). One speak call each. Goldens
tests/fixtures/golden/b122-*.txt; gate tests/corpus/speak-b122.test.ts. All five picks made on 2026-12-12 (pinned as the
capture day).
| # | row > line | range, cycle | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | Mattot+Masei 11-Jul-2026 > "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three) | default (22-Nov.-2025..1-Jan.-2028), Annual | Schubert | 3 | 0..697 | 26,673 | byte for byte |
| 2 | B'har 22-May-2027 > "Haftarah: Chabad" (Jer 32:6-22) | default, Annual | Weisberg | 1 | 0..1203 | 45,947 | byte for byte |
| 3 | Ki Teitzei 22-Aug-2026 > "Shabbat" (Deu 21:10-25:19 in seven, Maftir 25:17-19) | default, Annual | Kreinces | 8 | 0..5937 | 233,802 | byte for byte |
| 4 | Vayeilech 27-Sep-2025 > "Weekday" (Deu 31:1-13 in three) | -1 year (30-Nov.-2024..9-Jan.-2027), Annual | Spiro | 3 | 0..948 | 36,360 | byte for byte |
| 5 | the same as 4 | the same | Weisberg | 3 | 0..944 | 36,230 | byte for byte |
- All five byte for byte at the first run. No engine change, no new rule, no known diff.
- Picker: each row's Torah and Haftarah groups exactly as shown (Mattot+Masei: Shabbat, Shabbat afternoon (D'varim),
  Weekday, Haftarah: Most Ashkenazim, Haftarah: Sephardim; B'har: Shabbat, Shabbat afternoon (B'chukotai), Weekday,
  Haftarah: Most Ashkenazim and Sephardim, Haftarah: Chabad; Ki Teitzei: Shabbat, Shabbat afternoon (Ki Tavo), Weekday,
  Haftarah, Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)). Vayeilech 2025 (the reference's note):
  Shabbat, "Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", then Weekday, ours
  in the same order (pinned, both afternoon lines open Deu 32:1); its four Haftarah lines, cut short in the shot, begin
  as shown. Items 4-5's row is outside the default range (one "-year" click, pinned). Rows around: Pinchas 4-Jul-2026 /
  Rosh Chodesh Av 15-Jul-2026; Emor 15-May-2027 / B'chukotai 29-May-2027; Shoftim 15-Aug-2026 / Ki Tavo 29-Aug-2026;
  Fast of Gedalia 25-Sep-2025 / Yom Kippur 2-Oct-2025. Item 2 opens as Haftarah, the rest as Torah.
- Reds (speak-b122): each golden against a neighbour melody (Common Melody; Common Melody; Common Melody; Weisberg for
  4, Spiro for 5) and a neighbour line (Weekday; Haftarah: Most Ashkenazim and Sephardim; Shabbat afternoon (Ki Tavo);
  the Ashkenazim and Sephardim afternoon lines and "Shabbat" for 4 and 5); item 1 in Weisberg; a one-byte change. The
  gate itself was seen red (a wrong tab, a wrong picker line and an extra byte: 6 failures), then restored.
- Validation index regenerated (on main after b121): 1064 -> 1065 of 1075 verified (by capture 624 -> 625), verses
  10862 -> 10862 (every verse here was already whole in some melody). Newly whole, by capture: Ki Teitzei "Shabbat" in
  Kreinces (110; the new reading), Mattot+Masei "Shabbat afternoon (D'varim)" in Schubert (11), B'har "Haftarah: Chabad"
  in Weisberg (17), Vayeilech Weekday in Spiro and in Weisberg (13 each); main had none of them in those melodies.
  Spillover: Masei and D'varim afternoon lines in Schubert (11); Nitzavim "Shabbat afternoon (Vayeilech)" in Spiro and
  Weisberg (13); B'har "Haftarah: Most Ashkenazim and Sephardim" in Weisberg 16 of 22; Ki Teitzei triennial and weekday
  lines in Kreinces partly. Floor pins (mobile-validation.test.ts) red on main's index, green on the new one.
  last-fix.json unchanged (no rule).

## 2026-12-12 R-QAMATS-NUN-MAQAF: Ps 16:5 M:NFT- reads its qamats gadol (tt-6xne; docs/EXCEPTIONS.md E1)
- **The diff** (pinned in m5-gates-known-diffs.json since the Psalms captures): golden ps-book1 mark 5095, Ps 16:5
  M:NFT-XEL:Q/I71Y, `[N <0,147>AH<326,147>T <0,147> ]`; ours `N O T` (Q1: an unstressed closed syllable before a maqaf).
  It was the last pin of the m5 ratchet, and it blocked 5 readings in Sephardic - Syrian (Tehillim Chapter 16, Book 1,
  Day 2 of the month, Sunday of the week, Hoshana Rabbah's Book 1).
- **R-QAMATS-NUN-MAQAF** (syllabify.ts Q1n): a qamats under a NUN, closed by a bare letter that ends the sub-word before
  a maqaf, is gadol. Every captured qatan of that shape has another letter under the qamats (89:48, 25:7, 74:18 Z:KFR-;
  145:8 W./G:DFL-; 37:37 $:MFR-; 37:3 $:KFN-; qa1-2 1Sa 11:1 K.:RFT-), so the nun is the one feature the text offers.
  A letter rule written for its one word: under the HIGH bar (CLAUDE.md) a port of what the original does, not fitting.
- Reach over the whole data: Ps 16:5 alone (the other qamats under a nun closed before a maqaf, T.:NFH-, NF)- …, end in a
  quiescent he or alef: gadol by Q2 already). Pinned in tests/corpus/syllables-qamats-psalms.test.ts.
- Red/green: the rule off reads `N O T` (red), on `N AH T` (green, the golden); ps-book1 now matches its golden whole
  (the m5 ratchet entry emptied). Every other gate stays byte for byte (tests/corpus in full).
- Validation index regenerated (on main after b122): 1065 -> 1070 of 1075 readings verified (by capture 625 -> 628): Tehillim Chapter 16,
  Book 1, Day 2 (month), Sunday (week) and Hoshana Rabbah's Book 1, in Sephardic - Syrian.

## 2026-12-12 reference batch 123: the greedy verify plan, seven whole readings (speech; shots/b123, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (b123-N-top.png),
the melody set in What you hear (b123-N-style.png), toolbar Play from the first tab's w1 to the end, opened from the row
and line b123-N-picker.png shows (the Details pane = our tabs). One speak call each. Goldens
tests/fixtures/golden/b123-*.txt; gate tests/corpus/speak-b123.test.ts. All seven picks made on 2026-12-12 (pinned as the
capture day).
| # | row > line | range, cycle | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | Nitzavim 20-Sep-2025 > "Shabbat afternoon (Vayeilech)" (Deu 31:1-13 in three) | -1 year (30-Nov.-2024..9-Jan.-2027), Annual | Propis | 3 | 0..928 | 35,703 | byte for byte |
| 2 | B'har 22-May-2027 > "Haftarah: Chabad" (Jer 32:6-22) | default (22-Nov.-2025..1-Jan.-2028), Annual | Eliot Vogel | 1 | 0..1117 | 43,009 | byte for byte |
| 3 | the same as 2 | the same | Chabad | 1 | 0..1065 | 41,255 | byte for byte |
| 4 | Nasso 30-May-2026 > "Haftarah" (Jud 13:2-25) | default, Annual | N.Schwartz | 1 | 0..1369 | 53,530 | byte for byte |
| 5 | the same as 1 | the same | J.Jacobson | 3 | 0..942 | 36,204 | byte for byte |
| 6 | the same as 2 | the same | Propis | 1 | 0..1128 | 43,393 | byte for byte |
| 7 | Mattot+Masei 11-Jul-2026 > "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three) | default, Annual | Rosowsky | 3 | 0..680 | 26,117 | byte for byte |
- All seven byte for byte at the first run. No engine change, no new rule, no known diff.
- Picker: each row's Torah and Haftarah groups exactly as shown (Nitzavim 2025: Shabbat, Shabbat afternoon (Vayeilech),
  Weekday, Haftarah; B'har 2027 as b122; Nasso 2026, the reference's note: Shabbat, Shabbat afternoon (B'ha'alotcha), two
  Weekday lines "Weekday (Num 4:21-4:33)" and "Weekday (Num 4:21-4:37)", then Haftarah, pinned; Mattot+Masei 2026 as
  b122). Items 1 and 5's row is outside the default range (one "-year" click, pinned). Rows around: Rosh Hashanah
  23-Sep-2025/24-Sep-2025 below Nitzavim, and above it the original's known calendar slip "Nitzavim+Vayeilech
  13-Sep-2025" where ours has Ki Tavo 13-Sep-2025 (m7, speak-b83 and speak-b121 the same; picker, not sung); Emor
  15-May-2027 / B'chukotai 29-May-2027; Shavuot 22-May-2026/23-May-2026 / B'ha'alotcha 6-Jun-2026; Pinchas 4-Jul-2026 /
  Rosh Chodesh Av 15-Jul-2026. Items 2-4 and 6 open as Haftarah, 1, 5 and 7 as Torah.
- Reds (speak-b123): each golden against a neighbour melody (J.Jacobson for 1, Chabad for 2, Propis for 3, Common Melody
  for 4, Propis for 5, Eliot Vogel for 6, Schubert for 7) and a neighbour line (Weekday; Haftarah: Most Ashkenazim and
  Sephardim; Weekday for 7; Nasso has one Haftarah line); item 7's golden differs from b122-1 (the same reading in
  Schubert); a one-byte change. The gate itself was seen red (a wrong tab, a wrong picker line and an extra byte: 4
  failures), then restored.
- Validation index regenerated (on main after R-QAMATS-NUN-MAQAF): 1070 -> 1070 of 1075 verified (by capture 628 -> 628),
  verses 10863 -> 10863; the request predicted no change too (every reading and verse here was already verified in some
  melody). Newly
  whole, by capture: Nitzavim "Shabbat afternoon (Vayeilech)" in Propis and in J.Jacobson (13 each; Vayeilech Weekday
  too), B'har "Haftarah: Chabad" in Eliot Vogel, Chabad and Propis (17 each; the Most Ashkenazim and Sephardim line 16
  of 22 in each), Nasso "Haftarah" in N.Schwartz (24), Mattot+Masei "Shabbat afternoon (D'varim)" in Rosowsky (11; Masei's
  line too); main had none of them in those melodies. Floor pins (mobile-validation.test.ts) red on main's index (4),
  green on the new one. last-fix.json unchanged (no rule).

## 2026-12-13 reference batch 124: the greedy verify plan, five whole readings (speech; shots/b124, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (b124-N-top.png),
the melody set in What you hear (b124-N-style.png), toolbar Play from the first tab's w1 to the end, opened from the row
and line b124-N-picker.png shows (the Details pane = our tabs). One speak call each. Goldens
tests/fixtures/golden/b124-*.txt; gate tests/corpus/speak-b124.test.ts. All five picks made on 2026-12-13, a new capture
day: the default range now reads 23-Nov.-2025..2-Jan.-2028 (the picker shots; one day on from b123's), pinned as the
capture day, not the clock.
| # | row > line | range, cycle | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | Vayeira 31-Oct-2026 > "Shabbat" (Gen 18:1-22:24 in seven, Maftir 22:20-24) | default (23-Nov.-2025..2-Jan.-2028), Annual | Kreinces | 8 | 0..7642 | 304,052 | byte for byte |
| 2 | Mattot+Masei 11-Jul-2026 > "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three) | default, Annual | Binder | 3 | 0..679 | 26,084 | byte for byte |
| 3 | the same as 2 | the same | Binder/Mod 1 | 3 | 0..678 | 26,051 | byte for byte |
| 4 | Sh'mot 10-Jan-2026 > "Shabbat afternoon (Va'eira)" (Exo 6:2-13 in three) | default, Annual | Landau | 3 | 0..685 | 26,645 | byte for byte |
| 5 | the same as 4 | the same | Hungarian | 3 | 0..648 | 25,419 | byte for byte |
- All five byte for byte at the first run, and each the size the request predicted. No engine change, no new rule, no
  known diff.
- Picker: each row's Torah and Haftarah groups exactly as shown (Vayeira 2026: Shabbat, Shabbat afternoon (Chayei Sarah),
  Weekday; Haftarah: Most Ashkenazim, Haftarah: Sephardim and Frankfurt a.M.; Mattot+Masei 2026 as b122/b123; Sh'mot 2026:
  Shabbat, Shabbat afternoon (Va'eira), Weekday; Haftarah: Ashkenazim, Haftarah: Sephardim). Rows around: Lech L'cha
  24-Oct-2026 / Chayei Sarah 7-Nov-2026; Pinchas 4-Jul-2026 / Rosh Chodesh Av 15-Jul-2026; Sh'mot is the first row under
  the Sh'mot/Exodus heading, then Va'eira 17-Jan-2026, Rosh Chodesh Shevat 19-Jan-2026, Bo 24-Jan-2026. All five open as
  Torah. Red: the 2026-12-12 range is not this capture's.
- Reds (speak-b124): each golden against a neighbour melody (Common Melody for 1, Binder/Mod 1 for 2, Binder for 3,
  Hungarian for 4, Landau for 5) and a neighbour line (Shabbat afternoon (Chayei Sarah) for 1, Weekday for 2-5); items 2
  and 3 differ from b122-1 and b123-7 (the same reading in Schubert and Rosowsky); a one-byte change. The gate itself was
  seen red (a wrong Maftir tab, a wrong Haftarah line, a wrong size, a wrong neighbour row and a wrong melody: 4 failures),
  then restored.
- Validation index regenerated (on main after b123): 1070 -> 1071 of 1075 verified (by capture 628 -> 629), verses
  10863 -> 10863 (every verse already verified in some melody). The new reading is Vayeira "Shabbat", whole in Kreinces
  (147; no melody had it whole). Newly whole, by capture: Mattot+Masei "Shabbat afternoon (D'varim)" in Binder and in
  Binder/Mod 1 (11 each; Masei's line and D'varim Weekday too), Sh'mot "Shabbat afternoon (Va'eira)" in Landau and in
  Hungarian (12 each; Va'eira Weekday too). Floor pins (mobile-validation.test.ts) red on main's index (4), green on the
  new one. last-fix.json unchanged (no rule).

## 2026-12-13 reference batch 125: the greedy verify plan, four whole readings (speech; shots/b125, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (b125-N-top.png),
the melody set in What you hear (b125-N-style.png), toolbar Play from the first tab's w1 to the end, opened from the row
and line b125-N-picker.png shows (the Details pane = our tabs). One speak call each (item 4 run first). Goldens
tests/fixtures/golden/b125-*.txt; gate tests/corpus/speak-b125.test.ts. Capture day 2026-12-13, the same as b124: the
default range 23-Nov.-2025..2-Jan.-2028 (the picker shots), pinned as the capture day, not the clock.
| # | row > line | range, cycle | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | Mattot+Masei 11-Jul-2026 > "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three) | default (23-Nov.-2025..2-Jan.-2028), Annual | Landau | 3 | 0..698 | 26,709 | byte for byte |
| 2 | the same as 1 | the same | Hungarian | 3 | 0..667 | 25,679 | byte for byte |
| 3 | Sh'mot 10-Jan-2026 > "Shabbat afternoon (Va'eira)" (Exo 6:2-13 in three) | default, Annual | Schubert | 3 | 0..688 | 26,742 | byte for byte |
| 4 | R'eh 8-Aug-2026 > "Shabbat" (Deu 11:26-16:17 in seven, Maftir 16:13-17) | default, Annual | Rosowsky | 8 | 0..8458 | 330,279 | byte for byte |
- All four byte for byte at the first run, and each the size the request predicted. No engine change, no new rule, no
  known diff.
- Picker: each row's Torah and Haftarah groups exactly as shown (Mattot+Masei 2026 and Sh'mot 2026 as b124; R'eh 2026:
  Shabbat, Shabbat afternoon (Shoftim), Weekday; Haftarah). Rows around R'eh: Eikev 1-Aug-2026 above, Rosh Chodesh Elul
  13-Aug-2026/14-Aug-2026 and Shoftim 15-Aug-2026 below. All four open as Torah. Red: the 2026-12-12 range is not this
  capture's.
- Reds (speak-b125): each golden against a neighbour melody (Hungarian for 1, Landau for 2 and 3, Common Melody for 4) and a
  neighbour line (Weekday for 1-3, Shabbat afternoon (Shoftim) for 4); items 1 and 2 differ from the four earlier captures
  of the same reading (b122-1, b123-7, b124-2, b124-3), item 3 from b124-4 and b124-5; a one-byte change. The gate itself
  was seen red (a wrong Maftir tab, a wrong Haftarah line, a wrong size, a wrong neighbour row and a wrong melody: 5
  failures), then restored.
- Validation index regenerated (on main after b124): 1071 -> 1072 of 1075 verified (by capture 629 -> 630), verses
  10863 -> 10863 (every verse already verified in some melody). The new reading is R'eh "Shabbat", whole in Rosowsky
  (126; no melody had it whole). Newly whole, by capture: Mattot+Masei "Shabbat afternoon (D'varim)" in Landau and in
  Hungarian (11 each; Masei's line and D'varim Weekday too), Sh'mot "Shabbat afternoon (Va'eira)" in Schubert (12; Va'eira
  Weekday too). Floor pins (mobile-validation.test.ts) red on main's index (4), green on the new one. last-fix.json
  unchanged (no rule).

## 2026-12-13 reference batch 126: the greedy verify plan, six whole readings (speech; shots/b126, SHA256SUMS checked)
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab ticked (b126-N-top.png),
the melody set in What you hear (b126-N-style.png), toolbar Play from the first tab's w1 to the end, opened from the row
and line b126-N-picker.png shows (the Details pane = our tabs). One speak call each. Goldens tests/fixtures/golden/b126-*.txt;
gate tests/corpus/speak-b126.test.ts. Capture day 2026-12-13, the same as b124/b125: the default range
23-Nov.-2025..2-Jan.-2028, and for items 3 and 5 the range one "-year" click back, 7-Dec.-2024..16-Jan.-2027 (the picker
shots), pinned as the capture day, not the clock. The reference's first tries at items 4 and 6 opened the wrong option (item 4
the plain "Shabbat HaChodesh: Some Sephardim and Chabad" line, EZE45:18-46:15 alone; item 6 nothing selected, B'reisheet
opened) and were discarded unsent (README).
| # | row > line | range, cycle | melody | tabs | marks | B | result |
|---|---|---|---|---|---|---|---|
| 1 | Sh'mot 10-Jan-2026 > "Shabbat afternoon (Va'eira)" (Exo 6:2-13 in three) | default, Annual | Propis | 3 | 0..659 | 25,791 | byte for byte |
| 2 | Mattot+Masei 11-Jul-2026 > "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three) | default, Annual | Sephardic - Moroccan - Casablanca | 3 | 0..721 | 27,478 | byte for byte |
| 3 | R'eh 23-Aug-2025 > "Haftarah R'eh with first & last Shabbat Erev Rosh Chodesh verses" (Isa 54:11-55:5, 1Sa 20:18, 1Sa 20:42) | -1 year (7-Dec.-2024..16-Jan.-2027), Annual | Weisberg | 3 | 0..799 | 30,456 | byte for byte |
| 4 | Vayakhel+P'kudei 14-Mar-2026 > "Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)" (Eze 45:18-46:15, 1Sa 20:18, 1Sa 20:42) | default, Annual | Spiro | 3 | 0..1640 | 62,898 | byte for byte |
| 5 | Nitzavim 20-Sep-2025 > "Shabbat afternoon (Vayeilech)" (Deu 31:1-13 in three) | -1 year, Annual | Chabad | 3 | 0..983 | 37,516 | byte for byte |
| 6 | Chayei Sarah 7-Nov-2026 > "Haftarah" (1Ki 1:1-31) | default, Annual | Binder | 1 | 0..2019 | 77,411 | byte for byte |
- All six byte for byte at the first run, and each the size the request predicted. No engine change, no new rule, no
  known diff.
- Picker: each row's Torah and Haftarah groups exactly as shown (Sh'mot 2026 and Mattot+Masei 2026 as b124/b125; R'eh 2025:
  three Haftarah lines, Shabbat Erev Rosh Chodesh, the Erev Rosh Chodesh verses line and its -Chabad twin; Vayakhel+P'kudei
  2026: Shabbat HaChodesh, Shabbat afternoon (Vayikra), Weekday and six Haftarah lines; Nitzavim 2025 as b123; Chayei Sarah
  2026: Shabbat, Shabbat afternoon (Tol'dot), Weekday; Haftarah). Rows around: Eikev 16-Aug-2025 above R'eh 2025, Rosh
  Chodesh Elul and Shoftim below; Ki Tissa above Vayakhel+P'kudei, Rosh Chodesh Nisan below; Vayeira above Chayei Sarah,
  Rosh Chodesh Kislev and Tol'dot below; Nitzavim 2025's rows from the pick down (the row above is the m7 calendar slip,
  "Nitzavim+Vayeilech 13-Sep-2025", ours Ki Tavo, as b123). Items 1, 2, 5 open as Torah, 3, 4, 6 as Haftarah. Reds: items 3
  and 5's rows are not in the default range; the 2026-12-12 ranges are not this capture's.
- Reds (speak-b126): each golden against a neighbour melody (Landau for 1, Sephardic - Moroccan - (Idelsohn) for 2, Common
  Melody for 3, 4 and 6, Propis for 5) and a neighbour line (Weekday for 1, 2, 5; Haftarah Shabbat Erev Rosh Chodesh for 3;
  the plain HaChodesh Some Sephardim and Chabad line, EZE45:18-46:15 alone, for 4; item 6's row has no other Haftarah
  line); item 1 differs from b124-4, b124-5, b125-3, item 2 from the six earlier captures of the same reading, item 5 from
  b123-1 and b123-5; a one-byte change. The gate itself was seen red (a wrong melody, a wrong tab list, a wrong size, a
  wrong reading type and a wrong neighbour row: 5 failures), then restored.
- Validation index regenerated (on main after the verify-plan picker fix 7e4fa83): 1072 -> 1072 of 1075 verified (by
  capture 630 -> 635), verses 10863 -> 10863 (every verse already verified in some melody). Newly whole by a capture of
  the reading itself (each was verified before only verse by verse): R'eh's "Haftarah R'eh with first & last Shabbat Erev
  Rosh Chodesh verses" and its -Chabad twin in Weisberg (14), and "Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim and
  Chabad" in Spiro (25) in the Vayakhel+P'kudei, P'kudei and Tazria rows. Also whole, by capture: Sh'mot "Shabbat afternoon
  (Va'eira)" in Propis (12), Mattot+Masei "Shabbat afternoon (D'varim)" in Casablanca (11; Masei's line and D'varim
  Weekday too), Nitzavim "Shabbat afternoon (Vayeilech)" in Chabad (13), Chayei Sarah "Haftarah" in Binder (31). The
  matrix gains the speech cell deu x Sephardic - Moroccan - Casablanca. Floor pins (mobile-validation.test.ts) red on
  main's index (5), green on the new one. last-fix.json unchanged (no rule).

## 2026-12-13 reference batch 127: the front page's last three readings, as custom Haftarah readings (speech; shots/b127, SHA256SUMS checked)
Why custom: reference batch 126a (shots/b126a, picker only, SHA256SUMS checked, TT6 6.0.422, captured 2026-12-13) found that
in none of the six range x location combinations (default 23-Nov-2025..2-Jan-2028, -1 year 7-Dec-2024..16-Jan-2027, +1
year; Diaspora and In Israel, the same rows and lists in both) does any row offer Vayakhel "Sephardim and Chabad"
(1KI7:13-26), Tzav "Haftarah" (JER7:21-8:3 + JER9:22-23) or Pinchas "Before 17th of Tammuz" (1KI18:46-19:21). What the
rows offer instead: Vayakhel alone is Shabbat Parah (22-Mar-2025: "Shabbat Parah:Sephardim and Chabad", "Shabbat
Parah:Ashkenazim") or Shabbat Shekalim (6-Mar-2027: the two Shekalim lines); Vayakhel+P'kudei 2026 and 2028 are Shabbat
HaChodesh (six HaChodesh lines); Tzav 2025, 2026, 2028 is Shabbat HaGadol ("Haftarah: Shabbat HaGadol" only) and Tzav
2027 is Shabbat Parah; Pinchas 2025-2028 always falls after the Fast of Tammuz (13-Jul-2025, 2-Jul-2026, 22-Jul-2027,
11-Jul-2028), so its only line is "Haftarah: After 17th of Tammuz". Our picker agrees row for row. So the reference played each
line as a Custom reading with the line's own slots.
TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, Readings > Custom readings, TYPE Haftarah, the slots set
with the Edit dialog and nothing else (no name, not saved: b127-N-dialog0.png before, b127-N-dialog.png after Set), Open,
"Ashkenazic - Common Melody" (b127-N-style.png), every tab ticked (b127-N-opened.png), toolbar Play from w1, one speak
call each. Goldens tests/fixtures/golden/b127-*.txt; gate tests/corpus/speak-b127.test.ts. The dialog took a Reading 2
without complaint; the Haftarah-type chapter list for 1 Kings is 01-09, 18, 19 (chapterlist-1kings*.png).
| # | custom slots (dialog shot) | = catalogue line | tabs | marks | B | result |
|---|---|---|---|---|---|---|
| 1 | Reading 1 = 1KI7:13-7:26 | Vayakhel~24 "Sephardim and Chabad" | 1 | 0..997 | 38,021 | byte for byte |
| 2 | Reading 1 = JER7:21-8:3, Reading 2 = JER9:22-9:23 | Tzav~10 "Haftarah" | 2 | 0..1310 | 50,828 | byte for byte |
| 3 | Reading 1 = 1KI18:46-19:21 | Pinchas~11 "Before 17th of Tammuz" | 1 | 0..1537 | 59,753 | byte for byte |
- All three byte for byte at the first run, each the size the request predicted. No engine change, no new rule, no known
  diff.
- The catalogue gate: our call for each catalogue line (opened as the app opens it, every tab ticked, toolbar Play) is
  byte-identical to the golden and to our custom call, so the capture verifies the catalogue reading itself.
- Reds (speak-b127): each golden against Spiro and Chabad, against a neighbour line of the same row (Vayakhel "Most
  Ashkenzim" 1KI7:40-50, Tzav "Haftarah: Chabad" JER7:21-28 + JER9:22-23, Pinchas "After 17th of Tammuz"), a one-byte
  change; Tzav with Reading 2 left out (fewer marks); a slot one verse short (1KI7:13-7:25, 1KI18:46-19:20).
  The gate itself was seen red (Spiro for Common Melody and Tzav's Chabad line for its plain line: 8 failures), then
  restored.
- Validation index regenerated: 1072 -> 1075 of 1075 verified (by capture 635 -> 638), verses 10863 -> 10908. No index
  change was needed: the captures are declared speech entries (rows haftarot, Common Melody), so step 2 shortlists the
  catalogue lines by their verses and step 3 lays each capture over our catalogue call by mark number; that call is the
  golden byte for byte, so every verse is captured in the reading itself (Vayakhel~24 14/14, Tzav~10 19/19, Pinchas~11
  22/22, all by capture). Items 1 and 3 also carry their one-slot `range`, so 1KI7:13-7:26 and 1KI18:46-19:21 are
  captured ranges, whole (step 3b); item 2 has two slots, which a `range` cannot name, so it credits through step 3
  alone. Tzav's "Haftarah: Chabad" (JER7:21-28 + JER9:22-23) is credited too (8 verses from b127-2 by mark number, as
  before 10/10 in Common Melody). Floor pins (mobile-validation.test.ts) red on main's index (6), green on the new one;
  mobile-info's "total > verified" became "total >= verified" (the front page now reads 1,075 of 1,075). Matrix speech
  cells unchanged (haftarot x Common Melody was checked). last-fix.json unchanged (no rule).
- b127b (shots/b127b, picker only, SHA256SUMS checked, captured 2026-12-13, the year buttons clicked right after opening
  the picker): the original DOES offer all three lines, on the rows our model predicted, further out than b126a looked.
  Tzav 19-Mar-2022, Diaspora, -4 years (11-Dec.-2021..20-Jan.-2024): "Haftarah", "Haftarah: Chabad" (Vayikra, Fast of
  Esther, Purim above; Sh'mini below). Pinchas 16-Jul-2022, In Israel, -4 years: "Haftarah: Before 17th of Tammuz" only
  (the Fast of Tammuz is the next day, 17-Jul-2022; Mattot 23-Jul, Rosh Chodesh Av 29-Jul, Masei 30-Jul below). Vayakhel
  3-Mar-2035, Diaspora, +8 years (26-Nov.-2033..5-Jan.-2036): "Haftarah: Most Ashkenzim", "Haftarah: Sephardim and Chabad"
  (Ki Tissa above; P'kudei, Rosh Chodesh Adar II below). Option 1 of each row is "Shabbat". Pinned in speak-b127 from
  capture day 2026-12-13 (range labels, the rows around, the groups and lines, and that the line opens the gated call),
  with b126a's finding as a red: no Vayakhel, Tzav or Pinchas row of the default or ±1 year ranges, in either location,
  offers any of the three lines.

## 2026-12-13 The front page's denominator: the readings the original offers (tt-sfbi)
jes (bead tt-sfbi): "I want a real number for the page". The info page counted every non-Maftir catalogue option with
parts (1075), including 38 the original lists on no row. It now counts **the readings the original offers**: the 1075
less the options PROVEN unoffered, from one list with a reason per entry, src/core/catalog/unoffered.ts (UNOFFERED). The
same list is m7-picker.test.ts's reachability pin (UNREACHABLE), so it cannot drift from the picker model.
- The model run: each of the 38, every ±year offset -30..+30 from 13-Dec-2026, Diaspora and In Israel, every filter and
  cycle. None is offered on any row (the model offers 1037 of the 1075 somewhere: 1075 - 38). Positive control: the same
  run finds b127b's far rows (Tzav~10 19-Mar-2022 at -4, Pinchas~11 16-Jul-2022 In Israel at -4, Vayakhel~23/~24
  3-Mar-2035 at +8). So no entry is a far-row case waiting on the reference; the 38 sort into two groups, both excluded:
- A, structural (29): the 8 Demo readings (offered nowhere, b21 1, b80 4); the five separate Megillat READINGs (the
  Megillot rule, below); Sukkot #3 "Diaspora - Shabbat Day 2" (Sukkot day 1 is never a Friday, lo ADU); Rosh Chodesh #2
  "Chanukah Day 7" (Rosh Chodesh Tevet always starts on Chanukah day 6, and the row offers its first day's line); and 14
  haftarot whose date never occurs: Acharei+K'doshim on Erev Rosh Chodesh (#12) or HaGadol (#13), M'tzora on Rosh Chodesh
  (#15), P'kudei on Parah (#30/#31), Tazria on a Rosh Chodesh other than 1 Nisan (#21), Tazria+M'tzora on HaGadol (#14),
  Vayakhel on HaChodesh (#32-#34), Vayakhel+P'kudei on a plain Shabbat (#9/#10) or Shekalim (#12/#13). Checked over
  Hebrew years 5600-6000, which hold all 14 year types, so in every year (tests/corpus/unoffered.test.ts; its positive
  controls find the C dates, which do occur).
- C, observed (9): the date occurs, the original's list there lacks the line (m7 r5, b21, b53 item 3) and the model offers
  it nowhere: Acharei+K'doshim "Regular" #14/#15, Tazria+M'tzora "Regular" #15, Mikeitz's Shabbat Chanukah haftarot
  #21-#24 and Vayeishev's #13 (the rows list only "Haftarah"; the lines are the Chanukah row's #43-#45), Vayakhel #22
  "Maftir Parashas Shekalim" (Vayakhel on Shekalim lists "Shabbat Shekalim" with that Maftir, b21 4).
- The Megillot rule: count only what the original lists. Its "Megillot only" opens the "Megillot" reading (b21
  meg-esther.png), whose options #0-#4 have the five separate READINGs' ranges; those five options stay counted and the
  five separate READINGs are left out, so each Megillah is counted once (mobile-validation.test.ts pins the ranges).
- validation.json: stats.verified/total/byCapture are now over the offered readings, and stats.catalogue keeps the
  whole catalogue's counts (1075 of 1075), which the historical floor pins in mobile-validation.test.ts read. The info
  page: "{{N}} of the {{M}} whole readings the original offers", with a sentence on what the count leaves out.
- Validation index regenerated: 1075 of 1075 -> 1037 of 1037 readings the original offers (by capture 638 -> 607: 31 of the 38 were credited by a capture of their own),
  catalogue unchanged at 1075 of 1075 (638), verses unchanged (10908). A new entry may be added to UNOFFERED only with a
  proof (A) or an observation of the original's list (C); a line the model offers only on a far row needs the reference first.

## 2026-12-13 reference batch 128: verify plan phase 2, eight readings whole in Common Melody (speech; shots/b128, SHA256SUMS checked)
The first phase-2 batch (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, Diaspora, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b128-N-style.png),
toolbar Play from the first tab's w1 to the end, one speak call each. Catalogue items opened from the row and line
b128-N-picker.png shows (the Details pane = our tabs), the default range 23-Nov.-2025..2-Jan.-2028 on capture day
2026-12-13 (pinned, not the clock). Custom items 4 and 6 as b64: Readings > Custom readings, type Torah, Rishon only
(book, start chapter, start verse, To chapter, To verse), unnamed, not saved (b128-N-dialog0.png, b128-N-dialog.png),
Open, one tab "Rishon" (b128-N-opened.png). Goldens tests/fixtures/golden/b128-*.txt; gate tests/corpus/speak-b128.test.ts.
| # | row > line, or custom range | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Vayakhel+P'kudei 14-Mar-2026 > "Haftarah: Shabbat HaChodesh: Most Ashkenazim" (Eze 45:16-46:18) | 1 | 0..1784 | 69,087 | byte for byte |
| 2 | Vayakhel+P'kudei 14-Mar-2026 > "Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial 45:18-46:15)" | 1 | 0..1423 | 54,841 | byte for byte |
| 3 | Sukkot 26-Sep-2026 > 1-Oct-2026 > "Diaspora - Intermed. Day 4 - weekday" (Num 29:26-34 in four) | 4 | 0..757 | 28,427 | byte for byte |
| 4 | Custom Torah, Rishon = EXO33:19-33:19 | 1 | 0..79 | 3,093 | byte for byte |
| 5 | Sukkot 26-Sep-2026 > 1-Oct-2026 > "Diaspora - Intermed. Day 1 - weekday" (Num 29:17-25 in four) | 4 | 0..796 | 29,904 | byte for byte |
| 6 | Custom Torah, Rishon = DEU32:3-32:3 | 1 | 0..26 | 1,135 | byte for byte |
| 7 | Mishpatim 14-Feb-2026 > "Haftarah: Shabbat Shekalim: Sephardim and Chabad" (2Ki 11:17-12:17) | 1 | 0..1337 | 52,304 | byte for byte |
| 8 | Mishpatim 14-Feb-2026 > "Haftarah: Shabbat Shekalim+Rosh Chodesh: Most Ashkenazim" (2Ki 12:1-17, Isa 66:1, Isa 66:23) | 3 | 0..1142 | 44,489 | byte for byte |
- All eight byte for byte at the first run, each the size the request predicted. No engine change, no new rule, no known
  diff.
- Picker: each row's Torah and Haftarah groups exactly as shown. Vayakhel+P'kudei 2026 as b126-4 (Ki Tissa above, Rosh
  Chodesh Nisan below, six HaChodesh Haftarah lines); Sukkot 26-Sep-2026 > 1-Oct-2026: eight Torah lines (Diaspora -
  Shabbat Day 1, Day 2, Day 2 - Some Sephardim, Intermed. Day 1-4 - weekday, Shabbat afternoon (V'zot Hab'rachah)) and
  three Haftarah lines, V'zot Hab'rachah above, Hoshana Rabbah, Sh'mini Atzeret, Simchat Torah below; Mishpatim 2026:
  Shabbat Shekalim, Shabbat afternoon (T'rumah), Weekday and six Shekalim Haftarah lines, Yitro above, Rosh Chodesh Adar
  and T'rumah below. Items 3 and 5 open as Torah in four tabs (Kohen, Levi, Shlishi, Revii = Kohen..Levi again).
- Reds (speak-b128): each golden against Spiro and Binder, against a neighbour line of the same row (Most Sephardim for 1,
  the +Erev Rosh Chodesh twin for 2, Intermed. Day 3 for 3, Day 2 for 5, Most Ashkenazim for 7, +Erev Rosh Chodesh for 8)
  or the custom range one verse longer (EXO33:19-33:20, DEU32:3-32:4); item 8 without its Isaiah sections (fewer marks);
  a one-byte change; the 2026-12-12 range is not this capture's. The gate itself was seen red (Binder for Common Melody,
  a wrong tab, a wrong row line, a wrong row above Mishpatim, a wrong size: 19 failures), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 607 -> 613; catalogue 1075 of 1075,
  by capture 638 -> 645), verses 10908 unchanged. Readings whole in Common Melody: 71 more index entries (355 -> 426),
  e.g. the HaChodesh and Shekalim Haftarah lines in Vayakhel, P'kudei, Vayakhel+P'kudei, Tazria, Sh'mini, Vayikra,
  T'rumah, Mishpatim; Sukkot's Intermediate-day lines in both locations and Hoshana Rabbah; Ha'azinu, Vayeilech and
  Nitzavim+Vayeilech "Ashkenazim (Ha'azinu)" lines (DEU32:3); EXO33:19 and DEU32:3 are captured ranges, whole. Verify plan
  phase 2 (scripts/verify-plan.ts, today, nothing pending): readings Verified in Common Melody 281 -> 352 of 846, as the request predicted. Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged
  speech cells (every row x Common Melody was checked). Floor pins (mobile-validation.test.ts). last-fix.json unchanged
  (no rule).
## 2026-12-13 reference batch 128a: a second row of the original for each unoffered 'C' entry (picker only; shots/b128a, SHA256SUMS checked)
TT6 6.0.422 under Wine, Readings > Select reading, no audio, captured 13-Dec-2026. One shot per row: the row selected,
its Torah and Haftarah lists whole (nothing scrolled), the Details pane. Launch 1: the default range 23-Nov-2025..
2-Jan-2028 (rows 3-4 In Israel, then rows 1-2 In Diaspora); launch 2: Diaspora, +year x3 = 25-Nov-2028..4-Jan-2031.
Every line looked for is ABSENT, as our picker model predicted, and our lists for each row are the shot's exactly:
| # | shot | row | Torah lines | Haftarah lines | absent (unoffered.ts C) |
|---|---|---|---|---|---|
| 1 | b128a-1-mikeitz.png | Mikeitz 12-Dec-2026, Diaspora | Shabbat: Chanukah Day 8; Shabbat afternoon (Vayigash); Weekday | Haftarah | Mikeitz #21-#24 (Shabbat Chanukah lines) |
| 2 | b128a-2-vayeishev.png | Vayeishev 5-Dec-2026, Diaspora | Shabbat: Chanukah Day 1; Shabbat afternoon (Mikeitz); Weekday | Haftarah | Vayeishev #13 |
| 3 | b128a-3-israel-acharei-kdoshim.png | Acharei+K'doshim 25-Apr-2026, In Israel | Shabbat; Shabbat afternoon (Emor); Weekday | Haftarah: Ashkenazim; Haftarah: Sephardim and Italian | Acharei+K'doshim #14/#15 ("Regular - ...") |
| 4 | b128a-4-israel-tazria-mtzora.png | Tazria+M'tzora 18-Apr-2026, In Israel | Shabbat Rosh Chodesh; Shabbat afternoon (Acharei); Weekday | Haftarah: Shabbat Rosh Chodesh | Tazria+M'tzora #15 ("Regular") |
| 5 | b128a-5-vayakhel-2030.png | Vayakhel 2-Mar-2030, Diaspora, +3 | Shabbat Shekalim (Details Maftir EXO30:11-30:16); Shabbat afternoon (P'kudei); Weekday | Haftarah: Shabbat Shekalim: Ashkenazim; ...: Sephardim and Chabad | Vayakhel #22 "Maftir Parashas Shekalim" |
- Pinned in tests/corpus/unoffered.test.ts (the two ranges, each row's lists, the absent option indices, row 5's Maftir).
- No change to the unoffered set or the front page: still 1037 of the 1037 readings the original offers. Each C entry
  now has two rows of the original without it. No engine change, no rule; last-fix.json unchanged.

## 2026-12-13 reference batch 129: verify plan phase 2, seven readings whole in Common Melody (speech; shots/b129, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, Diaspora, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b129-N-style.png),
toolbar Play from the first tab's w1 to the end, one speak call each. Catalogue items opened from the row and line
b129-N-picker.png shows (the Details pane = our tabs), the default range 23-Nov.-2025..2-Jan.-2028 on capture day
2026-12-13 (pinned, not the clock); item 6 in the range +2 years (4-Dec.-2027..12-Jan.-2030), the row selected first, then
the cycle dropdown on "Triennial reading - year 1". Custom items 1 and 2 as b64: Readings > Custom readings, type Torah,
Rishon only (book, start chapter, start verse, To chapter, To verse), unnamed, not saved (b129-N-dialog0.png,
b129-N-dialog.png), Open, one tab "Rishon" (b129-N-opened.png). Goldens tests/fixtures/golden/b129-*.txt; gate
tests/corpus/speak-b129.test.ts.
| # | row > line, or custom range | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Custom Torah, Rishon = EXO33:18-33:19 | 1 | 0..95 | 3,714 | byte for byte |
| 2 | Custom Torah, Rishon = DEU32:2-32:3 | 1 | 0..72 | 2,858 | byte for byte |
| 3 | Ki Tissa 7-Mar-2026 > "Haftarah: Shabbat Parah: Sephardim and Chabad" (Eze 36:16-36) | 1 | 0..1203 | 46,553 | byte for byte |
| 4 | Ki Tissa 7-Mar-2026 > "Haftarah: Shabbat Parah: Most Ashkenazim" (Eze 36:16-38) | 1 | 0..1329 | 51,480 | byte for byte |
| 5 | Yom Kippur 21-Sep-2026 > "Shacharit-Standard Melody" (Lev 16:1-34 in six, Maftir Num 29:7-11) | 7 | 0..2548 | 98,783 | byte for byte |
| 6 | Balak 30-Jun-2029 (+2 years, Triennial reading - year 1) > "Shabbat Triennial year 1" (Num 22:2-38 in seven, Maftir 22:36-38) | 8 | 0..2607 | 101,093 | byte for byte |
| 7 | Acharei 1-May-2027 > "Shabbat afternoon (K'doshim)" (Lev 19:1-14 in three) | 3 | 0..621 | 23,793 | byte for byte |
- All seven byte for byte at the first run, each the size the request predicted. No engine change, no new rule, no known
  diff.
- Picker: each row's Torah and Haftarah groups exactly as shown (Yom Kippur: its Torah list scrolls; the first fourteen
  lines as shown). Ki Tissa 2026: Shabbat Parah, Shabbat afternoon (Vayakhel), Weekday and two Parah Haftarah lines, Fast
  of Esther and Purim above, Vayakhel+P'kudei below; Yom Kippur 2026: Fast of Gedalia and Ha'azinu above, V'zot Hab'rachah
  and Sukkot below; Balak 2029 on Triennial year 1: Shabbat Triennial year 1, Shabbat afternoon (Pinchas), Weekday and
  Haftarah, Korach and Chukkat above, Fast of Tammuz and Pinchas below, a row only the +2 years range shows; the line
  exists only with the cycle on year 1 (not Annual, year 2 or 3). Acharei 2027: Shabbat, Shabbat afternoon (K'doshim),
  Weekday and two Haftarah lines, M'tzora and Pesach above, Rosh Chodesh Iyyar and K'doshim below.
- Reds (speak-b129): each golden against Spiro and Binder, against a neighbour line of the same row (the other Parah line
  for 3 and 4, Shacharit-Some Sephardim-Standard Melody for 5, Shabbat afternoon (Pinchas) for 6, Weekday for 7) or the
  custom range one verse longer (EXO33:18-33:20, DEU32:2-32:4); a one-byte change; the 2026-12-12 range is not this
  capture's; Balak 30-Jun-2029 is not in the default range. The gate itself was seen red (Binder for Common Melody, a
  wrong tab, a wrong row above Balak, the cycle on year 2, a wrong size: 12 failures), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 613 -> 621; catalogue 1075 of 1075,
  by capture 645 -> 653), verses 10908 unchanged. Readings whole in Common Melody: 32 more index entries (426 -> 458),
  e.g. the Parah Haftarah lines in Vayakhel, P'kudei and Vayakhel+P'kudei, Acharei and M'tzora's afternoon lines, K'doshim's
  Weekday, Chukkat's Shabbat afternoon (Balak); EXO33:18-33:19 and DEU32:2-32:3 are captured ranges, whole. Verify plan
  phase 2 (scripts/verify-plan.ts, today, nothing pending): readings Verified in Common Melody 339 -> 384 of 846, as the
  request predicted. Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged speech cells
  (every row x Common Melody was checked). The b116a pin moves: Yom Kippur "Shacharit-Some Sephardim-Standard Melody" in
  Common Melody 18 -> 37 of 39 (b129-5 credits the rest of Lev 16), still Partly verified (its Shishi known diff stands). Floor pins (mobile-validation.test.ts). last-fix.json unchanged (no rule).

## 2026-12-13 reference batch 130: verify plan phase 2, eight readings whole in Common Melody (speech; shots/b130, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, Diaspora, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b130-N-style.png),
toolbar Play from the first tab's w1 to the end, one speak call each. Catalogue items opened from the row and line
b130-N-picker.png shows (the Details pane = our tabs), the default range 23-Nov.-2025..2-Jan.-2028 on capture day
2026-12-13 (pinned, not the clock). Custom items as b64/b127: Readings > Custom readings, unnamed, not saved
(b130-N-dialog0.png, b130-N-dialog.png), Open (b130-N-opened.png): item 1 type Torah, Rishon only, one tab "Rishon"; item 8
type Haftarah, Reading 1 only (book Ezekiel, start chapter 46 v1, To chapter 46 v24), one tab "Section 1 / Eze. 46:1-46:24".
Goldens tests/fixtures/golden/b130-*.txt; gate tests/corpus/speak-b130.test.ts.
| # | row > line, or custom range | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Custom Torah, Rishon = NUM29:25-29:26 | 1 | 0..96 | 3,692 | byte for byte |
| 2 | Mattot+Masei 11-Jul-2026 > "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three) | 3 | 0..706 | 26,964 | byte for byte |
| 3 | Acharei+K'doshim 25-Apr-2026 > "Shabbat afternoon (Emor)" (Lev 21:1-15 in three) | 3 | 0..729 | 27,878 | byte for byte |
| 4 | Emor 2-May-2026 > "Shabbat afternoon (B'har)" (Lev 25:1-13 in three) | 3 | 0..730 | 27,943 | byte for byte |
| 5 | Acharei 1-May-2027 > "Haftarah: Sephardim" (Eze 22:1-16) | 1 | 0..701 | 27,032 | byte for byte |
| 6 | B'midbar 16-May-2026 > "Shabbat afternoon (Nasso: Num 4:21-4:33)" (in three) | 3 | 0..794 | 30,224 | byte for byte |
| 7 | Sh'mini 11-Apr-2026 > "Shabbat afternoon (Tazria)" (Lev 12:1-8, 13:1-5 in three) | 3 | 0..843 | 31,992 | byte for byte |
| 8 | Custom Haftarah, Reading 1 = EZE46:1-46:24 (Ezekiel 46 whole) | 1 | 0..1562 | 60,659 | byte for byte |
- All eight byte for byte at the first run, each the size the request predicted. No engine change, no new rule, no known
  diff.
- Picker: each row's Torah and Haftarah groups exactly as shown, with the left column around it (Ki Tissa .. B'har+B'chukotai
  2026 for 3, 4, 7; B'har+B'chukotai .. Mattot+Masei 2026 for 6; Korach .. Shoftim 2026 for 2; M'tzora .. B'ha'alotcha 2027
  for 5). B'midbar 2026 lists both afternoon lines, "Shabbat afternoon (Nasso: Num 4:21-4:33)" and "(Nasso: Num
  4:21-4:37)", as the reference noted; the 4:21-4:37 line (not captured) is item 6's neighbour red and runs longer.
- Custom dialog (chapterlist-ezekiel.png, chapterlist-ezekiel-end.png): the Haftarah-type Ezekiel Starting chapter list is
  01 03 20 22 28 29 36 37 38 39 43 44 45 46, 46 last: our R-CUSTOM-READ-CHAPTER list exactly (pinned again in speak-b130,
  red with the rule off: 47 appears); Ezekiel 46 lists verses 1-24.
- Reds (speak-b130): each golden against Spiro and Binder, against a neighbour line of the same row (Weekday for 2, 3, 4, 7;
  Haftarah: Ashkenazim for 5; the 4:21-4:37 afternoon line for 6) or the custom range a verse longer or shorter
  (NUM29:25-29:27, EZE46:1-46:23); a one-byte change; the 2026-12-12 range is not this capture's. The gate itself was seen
  red (Binder for Common Melody, a wrong tab, a wrong size: 11 failures; a wrong row in the left column: red), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 621, unchanged: the six catalogue lines
  were already Verified by a capture of their own in another melody; catalogue 1075 of 1075, by capture 653), verses
  10908 -> 10914. Readings whole in Common Melody: 25 more index entries (458 -> 483), e.g. Masei's "Shabbat afternoon
  (D'varim)" and D'varim's Weekday (Deu 1:1-11), K'doshim's "Shabbat afternoon (Emor)" and Emor's Weekday (Lev 21:1-15),
  B'har's and B'har+B'chukotai's Weekday, Nasso's "Weekday (Num 4:21-4:33)" and Shavuot's "Shabbat afternoon Day 2 (Nasso:
  Num 4:21-4:33)", Tazria's and Tazria+M'tzora's Weekday, Sukkot "Diaspora - Intermed. Day 3" weekday and Shabbat (Num
  29:25-26 completes them), Shabbat HaChodesh Haftarah lines in Vayikra, Tazria, P'kudei and Vayakhel+P'kudei (Eze 46 completes
  them); NUM29:25-29:26 and EZE46:1-46:24 are captured ranges, whole. Verify plan phase 2 (scripts/verify-plan.ts, today, nothing pending): readings Verified in Common Melody
  384 -> 409 of 846, as the request predicted. Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged speech cells.
  The Nasso "Shabbat" pin moves: Partly verified in Common Melody 82 -> 91 of 176 (b130-6 credits 9 of Num 4:22-33 where
  Nasso's call is the same). Floor pins (mobile-validation.test.ts). last-fix.json unchanged (no rule).

## 2026-12-13 reference batch 131: verify plan phase 2, five readings whole in Common Melody (speech; shots/b131, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, Diaspora, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b131-N-style.png),
toolbar Play from the first tab's w1 to the end, one speak call each. Catalogue items opened from the row and line
b131-N-picker.png shows (the Details pane = our tabs) on capture day 2026-12-13 (pinned, not the clock): items 4 and 5 in
the default range 23-Nov.-2025..2-Jan.-2028; item 2 in the range +1 year (19-Dec.-2026..27-Jan.-2029) with the cycle
dropdown on "Triennial reading - year 3", item 3 in the range -1 year (7-Dec.-2024..16-Jan.-2027) on "Triennial reading -
year 1", the row selected first, then the cycle. Custom item 1 as b64: Readings > Custom readings, type Torah, Rishon only
(book, start chapter, start verse, To chapter, To verse), unnamed, not saved (b131-1-dialog0.png, b131-1-dialog.png), Open,
one tab "Rishon" (b131-1-opened.png). Goldens tests/fixtures/golden/b131-*.txt; gate tests/corpus/speak-b131.test.ts.
| # | row > line, or custom range | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Custom Torah, Rishon = NUM29:24-29:26 | 1 | 0..150 | 5,719 | byte for byte |
| 2 | Chukkat 1-Jul-2028 (+1 year, Triennial reading - year 3) > "Shabbat Triennial year 3" (Num 19:1-20:21 in seven, Maftir 20:18-21) | 8 | 0..2852 | 110,874 | byte for byte |
| 3 | Nitzavim 20-Sep-2025 (-1 year, Triennial reading - year 1) > "Shabbat Triennial year 1" (Deu 29:9-30:20 in seven) | 7 | 0..2912 | 112,347 | byte for byte |
| 4 | Yom Kippur 21-Sep-2026 > "Minchah-Standard Melody (Mishk. Hanefesh)" (Lev 16:29-34, 19:1-18, 19:32-37) | 3 | 0..1482 | 57,313 | byte for byte |
| 5 | Vayakhel+P'kudei 14-Mar-2026 > "Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim" (Eze 45:16-46:18, 1Sa 20:18, 1Sa 20:42) | 3 | 0..1924 | 74,525 | byte for byte |
- All five byte for byte at the first run, each the size the request predicted. No engine change, no new rule, no sung
  known diff.
- Picker: the +1 and -1 year ranges on 2026-12-13 are ours exactly (19-Dec.-2026..27-Jan.-2029, 7-Dec.-2024..16-Jan.-2027,
  pinned in speak-b131). Each row's Torah and Haftarah groups exactly as shown (Yom Kippur: its Torah list scrolls; the
  first fourteen lines as shown, as b129-5). Chukkat 2028 on year 3: Shabbat Triennial year 3, Shabbat afternoon (Balak),
  Weekday and Haftarah, Korach and Rosh Chodesh Tammuz above, Balak and Fast of Tammuz below, a row only the +1 year range
  shows; the line exists only with the cycle on year 3. Nitzavim 2025 on year 1: Shabbat Triennial year 1, Shabbat afternoon
  (Vayeilech), Weekday and Haftarah, Rosh Hashanah, Fast of Gedalia and Vayeilech below, a row only the -1 year range shows;
  the line exists only with the cycle on year 1. The row above it is the original's known calendar slip again ("Nitzavim+
  Vayeilech 13-Sep-2025" where Ki Tavo belongs; m7, tests/unit/m7-picker.test.ts, as b83-4, b121-2, b123, b126-5): ours
  lists Ki Tavo, pinned as the one row of the six that differs (a picker diff, not sung). Vayakhel+P'kudei 2026: the six
  Haftarah lines as b128, Purim and Ki Tissa above, Rosh Chodesh Nisan and Vayikra below.
- Reds (speak-b131): each golden against Spiro and Binder, against a neighbour line of the same row (Shabbat afternoon
  (Balak) for 2, Shabbat afternoon (Vayeilech) for 3, Minchah-Standard Melody (Alt. Mishk. Hanefesh) for 4, the HaChodesh
  Most Ashkenazim line without Erev Rosh Chodesh for 5) or the custom range one verse longer (NUM29:24-29:27); a one-byte
  change; the 2026-12-12 range is not this capture's; Chukkat 1-Jul-2028 and Nitzavim 20-Sep-2025 are not in the default
  range, nor in the opposite year's range. Item 5 sings b128-1's Eze 45:16-46:18 marks first and goes on. The gate itself
  was seen red (Binder for Common Melody, a wrong +1 year range, the cycle on year 2, a wrong tab, a wrong row below
  Nitzavim, a wrong size: 9 failures), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 621 -> 622; catalogue 1075 of 1075, by
  capture 653 -> 654), verses 10914 unchanged. Readings whole in Common Melody: 22 more index entries (483 -> 505), e.g.
  further Chukkat and Chukkat+Balak lines on Num 19-20, Korach's "Shabbat afternoon (Chukkat)", Nitzavim's Shabbat and
  triennial lines, Ki Tavo's "Shabbat afternoon (Nitzavim)", a Nitzavim+Vayeilech line, Yom Kippur's Minchah lines that read Lev 16:29-34 and 19 (Alt.
  Machzor Hadash among them); NUM29:24-29:26 is a captured range, whole. Items 1 and 5 add no whole entries: b130 already
  completed the Sukkot Intermed. Day 3 lines (Num 29:25-26) and the HaChodesh+Erev Rosh Chodesh Haftarah lines (Eze 46),
  which this batch's plan had counted for itself. Verify plan phase 2 (scripts/verify-plan.ts, today, nothing pending):
  readings Verified in Common Melody 409 -> 427 of 846, the request's 427. Matrix: EX 349, IG 25, NC 26 of 400 (speech EX
  100), unchanged speech cells. The b116a pin moves: Yom Kippur "Shacharit-Some Sephardim-Standard Melody" in Common Melody
  37 -> 38 of 39 (b131-4 credits one more Lev 16 verse), still Partly verified (its Shishi known diff stands). Floor pins
  (mobile-validation.test.ts). last-fix.json unchanged (no rule).

## 2026-12-13 reference batch 132: verify plan phase 2, seven readings whole in Common Melody (speech; shots/b132, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, a fresh launch per capture,
defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b132-N-style.png), toolbar Play
from the first tab's w1 to the end, one speak call each. Every item opened from the row and line b132-N-picker.png shows (the
Details pane = our tabs; b132-N-top.png = the tab row) on capture day 2026-12-13 (pinned, not the clock): items 1-4 and 7 in
the default range 23-Nov.-2025..2-Jan.-2028, Diaspora (item 4 the row selected first, then the cycle dropdown on "Triennial
reading - year 1"); item 5 In Israel at -4 years (11-Dec.-2021..20-Jan.-2024); item 6 Diaspora at -1 year
(7-Dec.-2024..16-Jan.-2027). Goldens tests/fixtures/golden/b132-*.txt; gate tests/corpus/speak-b132.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | B'midbar 16-May-2026 > "Shabbat afternoon (Nasso: Num 4:21-4:37)" (in three) | 3 | 0..992 | 37,828 | byte for byte |
| 2 | Mattot+Masei 11-Jul-2026 > "Haftarah: Sephardim" (Jer 2:4-28, 3:4, 4:1-2) | 3 | 0..1497 | 57,845 | byte for byte |
| 3 | B'har 22-May-2027 > "Shabbat afternoon (B'chukotai)" (Lev 26:3-13 in three) | 3 | 0..501 | 19,492 | byte for byte |
| 4 | M'tzora 17-Apr-2027 (Triennial reading - year 1) > "Shabbat Triennial year 1" (Lev 14:1-32 in seven, Maftir 14:30-32) | 8 | 0..2257 | 87,265 | byte for byte |
| 5 | Mattot 23-Jul-2022 (In Israel, -4 years) > "Shabbat afternoon (Masei)" (Num 33:1-10 in three) | 3 | 0..514 | 19,640 | byte for byte |
| 6 | Mattot+Masei 26-Jul-2025 (-1 year) > "Mattot+Masei Haftarah with first + last Rosh Chodesh verses - Sephardim" (Jer 2:4-28, 4:1-2, Isa 66:1, 66:23-24, 66:23) | 5 | 0..1722 | 66,685 | byte for byte |
| 7 | B'reisheet 10-Oct-2026 > "Weekday" (Gen 1:1-13 in three) | 3 | 0..596 | 22,973 | byte for byte |
- All seven byte for byte at the first run, each the size the request predicted. No engine change, no new rule, no sung
  known diff.
- Picker: the default, -1 and -4 year ranges on 2026-12-13 are ours exactly. Each row's Torah and Haftarah groups exactly as
  shown, and the left list's visible rows around each (13-14 rows a shot) exactly ours. Mattot 23-Jul-2022 is an Israel row
  (the Diaspora reads Pinchas that day; pinned as a red). Mattot+Masei 2025 (Shabbat Rosh Chodesh Av): Shabbat Rosh Chodesh,
  Shabbat afternoon (D'varim), Weekday, and four Haftarah lines (the Sephardim line cut off at the list's edge, Details prints
  it whole). M'tzora 2027's "Shabbat Triennial year 1" exists only with the cycle on year 1. Item 7: README.txt says the
  selected B'reisheet row had scrolled just below the visible list, but b132-7-picker.png itself shows it (grey, under the
  B'reisheet/Genesis header, Rosh Chodesh Heshvan to Vayeira below); the gate pins the list the shot shows.
- Reds (speak-b132): each golden against Spiro and Binder, against a neighbour line of the same row (Num 4:21-33 for 1, Most
  Ashkenazim for 2, Weekday for 3 and 5, Shabbat afternoon (Acharei) for 4, the Ashkenazim Rosh Chodesh line for 6, Shabbat
  afternoon (Noach) for 7); a one-byte change; the 2026-12-12 range is not this capture's; Mattot 23-Jul-2022 is not a Diaspora
  row, nor in the Israel default or -1 ranges; Mattot+Masei 26-Jul-2025 is not in the default range. Item 6's same-row Chabad
  line reads the same five sections and sings the golden byte for byte too (pinned; so it is not the red neighbour). Item 1
  sings b130-6's Num 4:21-33 marks first and goes on; items 2 and 6 share Jer 2:4-28, then part. The gate itself was seen red
  (Binder for Common Melody, a wrong -4 year range, a wrong tab, a wrong Israel row order, a wrong size, the cycle on year 2:
  13 failures), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 622 -> 626; catalogue 1075 of 1075, by
  capture 654 -> 658), verses 10914 unchanged. Readings whole in Common Melody: 25 more index entries (505 -> 530), e.g.
  Nasso's "Weekday (Num 4:21-4:37)" and Shavuot's "Shabbat afternoon Day 2 (Nasso: Num 4:21-4:37)", B'chukotai's Weekday,
  Tazria's "Shabbat afternoon (M'tzora)", M'tzora's other Triennial year 1/2 lines and Weekday, Masei's Weekday and Haftarah
  lines (Sephardim and Chabad; the Rosh Chodesh lines), the Mattot+Masei Rosh Chodesh lines, Sh'mini Atzeret's "Israel Shabbat
  afternoon (B'reisheet)". Verify plan phase 2 (scripts/verify-plan.ts, today, nothing pending): readings Verified in Common
  Melody 427 -> 449 of 846 (+22, the request's gain; it counted from 432). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX
  100), unchanged speech cells. The Nasso "Shabbat" pin moves: Partly verified in Common Melody 91 -> 96 of 176 (b132-1
  credits 5 more of Num 4:22-37 where Nasso's call is the same). Floor pins (mobile-validation.test.ts). last-fix.json
  unchanged (no rule).

## 2026-12-13 reference batch 133: verify plan phase 2, eight readings whole in Common Melody (speech; shots/b133, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, a fresh launch per capture,
defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b133-N-style.png), toolbar Play
from the first tab's w1 to the end, one speak call each. Every item opened from the row and line b133-N-picker.png shows (the
Details pane = our tabs; b133-N-top.png = the tab row) on capture day 2026-12-13 (pinned, not the clock), all in the default
range 23-Nov.-2025..2-Jan.-2028: item 4 In Israel, the rest Diaspora; item 8 the row selected first, then the cycle dropdown
on "Triennial reading - year 1". Goldens tests/fixtures/golden/b133-*.txt; gate tests/corpus/speak-b133.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | T'tzaveh 28-Feb-2026 > "Shabbat afternoon (Ki Tissa)" (Exo 30:11-21 in three) | 3 | 0..635 | 24,265 | byte for byte |
| 2 | Acharei+K'doshim 25-Apr-2026 > "Haftarah: Sephardim and Italian" (Eze 20:2-20) | 1 | 0..1183 | 45,851 | byte for byte |
| 3 | Sh'mot 10-Jan-2026 > "Haftarah: Sephardim" (Jer 1:1-2:3) | 1 | 0..1213 | 46,891 | byte for byte |
| 4 | Sh'mini Atzeret 3-Oct-2026 (In Israel) > "Haftarah: Haftarat Simchat Torah-Israel: Sephardim" (Jos 1:1-9) | 1 | 0..602 | 23,186 | byte for byte |
| 5 | Mishpatim 14-Feb-2026 > "Shabbat afternoon (T'rumah)" (Exo 25:1-16 in three) | 3 | 0..626 | 23,851 | byte for byte |
| 6 | Nasso 30-May-2026 > "Shabbat afternoon (B'ha'alotcha)" (Num 8:1-14 in three) | 3 | 0..676 | 26,168 | byte for byte |
| 7 | Sh'mot 10-Jan-2026 > "Shabbat afternoon (Va'eira)" (Exo 6:2-13 in three) | 3 | 0..691 | 26,843 | byte for byte |
| 8 | Mishpatim 6-Feb-2027 (Triennial reading - year 1) > "Shabbat Triennial year 1" (Exo 21:1-22:3 in seven, Maftir 21:37-22:3) | 8 | 0..2032 | 78,186 | byte for byte |
- All eight byte for byte at the first run, each the size the request predicted. No engine change, no new rule, no sung
  known diff.
- Picker: the default range on 2026-12-13 is ours exactly. Each row's Torah and Haftarah groups exactly as shown (T'tzaveh
  2026 is Shabbat Zachor; Mishpatim 2026 is Shabbat Shekalim with six Haftarah lines, the last cut off at the list's edge), and
  the left list's visible rows around each (12-14 rows a shot) exactly ours; In Israel the list goes from Sh'mini Atzeret
  3-Oct-2026 straight to B'reisheet (no Simchat Torah row; the Diaspora has one, pinned as a red), and the Diaspora Sh'mini
  Atzeret row has no Simchat Torah-Israel Haftarah line. Mishpatim 2027's "Shabbat Triennial year 1" exists only with the
  cycle on year 1.
- Reds (speak-b133): each golden against Spiro and Binder, against a neighbour line of the same row (Weekday for 1, 5, 7 and
  8, the Ashkenazim Haftarah for 2 and 3, the Ashkenazim and Chabad Simchat Torah-Israel line for 4, Weekday (Num 4:21-4:33)
  for 6); a one-byte change; the 2026-12-12 range is not this capture's. Mishpatim 2027's "Shabbat afternoon (T'rumah)" (cycle
  year 1) reads item 5's three tabs and sings its golden byte for byte (pinned). The gate itself was seen red (Binder for
  Common Melody, a wrong range, a wrong tab, a wrong Israel row order, a wrong size, the cycle on year 2: 13 failures), then
  restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 626 unchanged; catalogue 1075 of 1075, by
  capture 658 -> 659), verses 10914 unchanged. Readings whole in Common Melody: 28 more index entries (530 -> 558), e.g. the
  Weekday lines of Ki Tissa, T'rumah, B'ha'alotcha and Va'eira, Acharei+K'doshim's "Regular - Sephardim and Italian", Yitro's
  "Shabbat afternoon (Mishpatim)", Mishpatim's Weekday, and (Jer 1:1-2:3, b133-3) Pinchas's "After 17th of Tammuz" and
  Mattot's Haftarah. The b127 red pin moves: Pinchas "After 17th of Tammuz" is now Verified in Common Melody (b133-3 reaches
  it), so its red is kept for Spiro. Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today):
  readings Verified in Common Melody 449 -> 469 of 846 (+20, the request's gain; measured on main before and on this branch after; the request's
  "from 449" is the real start). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged speech cells. Floor pins
  (mobile-validation.test.ts). last-fix.json unchanged (no rule).

## 2026-12-13 reference batch 134: verify plan phase 2, six readings whole in Common Melody (speech; shots/b134, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, a fresh launch per capture,
defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b134-N-style.png), toolbar Play
from the first tab's w1 to the end, one speak call each, Diaspora. Every item opened from the row and line b134-N-picker.png
shows (the Details pane = our tabs; b134-N-top.png = the tab row) on capture day 2026-12-13 (pinned, not the clock): items 1
and 3-5 in the default range 23-Nov.-2025..2-Jan.-2028; item 2 at -1 year (7-Dec.-2024..16-Jan.-2027); item 6 at -2 years
(16-Dec.-2023..24-Jan.-2026). Goldens tests/fixtures/golden/b134-*.txt; gate tests/corpus/speak-b134.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | B'shalach 31-Jan-2026 > "Shabbat afternoon (Yitro)" (Exo 18:1-12 in three) | 3 | 0..724 | 27,672 | byte for byte |
| 2 | Vayeilech 27-Sep-2025 (-1 year) > "Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur" (Hos 14:2-10, Mic 7:18-20, Joel 2:15-27) | 3 | 0..1324 | 51,071 | byte for byte |
| 3 | Sh'lach 13-Jun-2026 > "Shabbat afternoon (Korach)" (Num 16:1-13 in three) | 3 | 0..747 | 28,512 | byte for byte |
| 4 | P'kudei 13-Mar-2027 > "Haftarah: Ashkenazim" (1 Kgs 7:51-8:21) | 1 | 0..1344 | 52,433 | byte for byte |
| 5 | Tol'dot 14-Nov-2026 > "Shabbat afternoon (Vayeitzei)" (Gen 28:10-22 in three) | 3 | 0..795 | 30,381 | byte for byte |
| 6 | K'doshim 11-May-2024 (-2 years) > "Shabbat" (Lev 19:1-20:27 in seven, Maftir 20:25-27) | 8 | 0..3693 | 143,721 | byte for byte |
- All six byte for byte at the first run, each the size the request predicted. No engine change, no new rule, no sung
  known diff.
- Picker: the default, -1 and -2 year ranges on 2026-12-13 are ours exactly. Each row's Torah and Haftarah groups exactly as
  shown (Vayeilech 2025's four Haftarah lines cut off at the list's edge, Details prints the picked one whole; K'doshim 2024,
  a leap year apart from Acharei, with four Haftarah lines), and the left list's visible rows around each (13-14 rows a shot)
  exactly ours but one: b134-2's row above Nitzavim 20-Sep-2025 reads "Nitzavim+Vayeilech 13-Sep-2025", the original's known
  calendar slip (m7, as b131-3); RH 5786 is a Tuesday, so ours lists Ki Tavo 13-Sep-2025 there (pinned against the shot).
- Reds (speak-b134): each golden against Spiro and Binder, against a neighbour line of the same row (Weekday for 1, 3 and 5,
  the Hosea+Micah-only Ashkenazim line for 2, the Sephardim Haftarah for 4, Shabbat afternoon (Emor) for 6); a one-byte
  change; the 2026-12-12 default and -2 year ranges are not this capture's; K'doshim 11-May-2024 is not in the default or -1
  year ranges, Vayeilech 27-Sep-2025 not in the default range. The gate itself was seen red (Binder for Common Melody, a wrong -2 year range, a wrong tab, a wrong size, the slip row
  taken as ours: 15 failures), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 626 -> 629; catalogue 1075 of 1075, by
  capture 659 -> 662), verses 10914 unchanged. Readings whole in Common Melody: 23 more index entries (558 -> 581): the six
  lines captured, the Weekday lines of Yitro, Korach and Vayeitzei, Ha'azinu's Hertz and Etz Hayim haftarot, Vayakhel+P'kudei's
  Ashkenazim haftarah, Sukkot Day 2's haftarah (1 Kgs 8:2-21), K'doshim's Triennial year 1-3 lines (and their date-specific
  Maftir entries) and Acharei+K'doshim's Triennial year 3. Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today):
  readings Verified in Common Melody 469 -> 487 of 846 (+18, the request's gain; measured on main before and on this branch
  after). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged speech cells. Floor
  pins (mobile-validation.test.ts). last-fix.json unchanged (no rule).

## 2026-12-13 reference batch 135: verify plan phase 2, seven readings whole in Common Melody (speech; shots/b135, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, a fresh launch per capture,
defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b135-N-style.png), toolbar Play
from the first tab's w1 to the end, one speak call each, Diaspora. Every catalogue item opened from the row and line
b135-N-picker.png shows (the Details pane = our tabs; b135-N-top.png = the tab row) on capture day 2026-12-13 (pinned, not the
clock): items 1-3 and 5 in the default range 23-Nov.-2025..2-Jan.-2028; item 4 at +19 years (26-Nov.-2044..5-Jan.-2047) on
"Triennial reading - year 2" (the row selected first, then the cycle); item 7 at -1 year (7-Dec.-2024..16-Jan.-2027). Item 6
as b64: Readings > Custom readings, type Torah, Rishon GEN1:3-1:3 and nothing else (b135-6-dialog.png), opened, toolbar Play
from w1. Goldens tests/fixtures/golden/b135-*.txt; gate tests/corpus/speak-b135.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Bo 24-Jan-2026 > "Shabbat afternoon (B'shalach)" (Exo 13:17-14:8 in three) | 3 | 0..820 | 31,427 | byte for byte |
| 2 | Chukkat+Balak 27-Jun-2026 > "Haftarah" (Mic 5:6-6:8) | 1 | 0..799 | 30,747 | byte for byte |
| 3 | Vayeitzei 29-Nov-2025 > "Haftarah: Sephardim (HOS11:7-12:12)" (one section, Hos 11:7-12:14) | 1 | 0..801 | 31,182 | byte for byte |
| 4 | P'kudei 10-Mar-2046 (+19 years, Triennial year 2) > "Shabbat Triennial year 2" (Exo 39:22-40:38 in seven, Maftir 40:34-38) | 8 | 0..3118 | 121,690 | byte for byte after R-EOB-CARRY-FIRST (was 0..3123 / 121,860) |
| 5 | B'har+B'chukotai 9-May-2026 > "Haftarah" (Jer 16:19-17:14) | 1 | 0..853 | 32,773 | byte for byte |
| 6 | Custom Torah, Rishon = GEN1:3-1:3 | 1 | 0..16 | 802 | byte for byte |
| 7 | Vayeilech 27-Sep-2025 (-1 year) > "Shabbat" (Deut 31:1-30 in seven, Maftir 31:28-30) | 8 | 0..2590 | 100,008 | byte for byte |
- Items 1-3 and 5-7 byte for byte at the first run, each the size the request predicted.
- Item 4 (the reference: DIFFERS, 5 marks and 170 chars fewer than our call; a second fresh-launch capture byte-identical; picker,
  Details and the 8 tabs exactly ours). First differing mark 2902: the Maftir's first verse, Exo 40:34 WA/Y:KA71S HE/(FNF73N,
  right after Sh'vi'i ended the book at 40:38. Ours (B2, docs/M5-GATES.md) carried END_OF_BOOK onto the Maftir's opening
  clause up to its first disjunctive other than TIPCHA/SILLUQ, so HE/(FNF73N's TIPCHA sang the END_OF_BOOK melisma
  (207 233 207 174 185 174 138, seven notes). The original sings that TIPCHA plain (N 'AH 233 | 'AH 207 N, marks 2902-2903,
  as Sh'vi'i's 40:34 at 2681-2682), but its MERCHA before it, the Maftir's first word, carried (V AH 174 | CZ 'AH 207 S, one
  note; Sh'vi'i's plain 40:34 sings 138 | 207 174): the carry is spent on the first word. Not a range, split, repeat or
  word: a sung difference, fixed by a general rule. R-EOB-CARRY-FIRST (core/melody/units.ts EOB_CARRY_FIRST): B2's carry
  reaches the part's first unit only. m16-c's Gen 1:1 B.:]5/R")$I73YT (B2's evidence) is a first unit, unchanged; a verse
  that ends its book itself keeps its whole extent (the tutor's ]B phrases after a ]B phrase: m591-torah-16B-endofbook and
  b59's RKS End of Chapter phrases went red without that clause, green with it). Red/green (speak-b135): rule off, the old
  call (3,124 marks, 121,860 B, first diff 2902); on, byte for byte. UNVERIFIED: a part opening with two conjunctives (only
  the first carries). Reach: any part after a part that ends a Torah book (a Maftir repeating a book's end, Simchat Torah's
  Chatan Bereishit), when the carry's old extent was longer than one unit. The end-of-book gates (m5-gates incl. m16-b/c,
  b55, b59, b64, b75, b81, b87, b90, tutor, range-flags, mobile-closing, the staff b43b/b55/b56/b57, m11-custom) stay green.
- Picker: the default, -1 and +19 year ranges on 2026-12-13 are ours exactly. Each row's Torah and Haftarah groups exactly as
  shown (Vayeitzei 2025's four Haftarah lines; P'kudei 2046 on Triennial year 2, a leap year with Adar I and Adar II; Vayeilech
  2025's four Haftarah lines), and the left list's visible rows around each exactly ours but one: b135-7's row above Nitzavim
  20-Sep-2025 reads "Nitzavim+Vayeilech 13-Sep-2025", the original's known calendar slip (m7, as b131-3 and b134-2); ours
  lists Ki Tavo 13-Sep-2025 there (pinned against the shot). Item 4's line exists only with the cycle on year 2 (pinned).
- Item 3: the Sephardim line (HOS11:7-12:12) opens Hos 11:7-12:14 (its Details and tab say so), the Chabad line's section;
  the Chabad line sings the golden too (pinned).
- Reds (speak-b135): each golden against Spiro and Binder, against a neighbour line of the same row (Weekday for 1 and 4,
  Shabbat afternoon (Pinchas) / (B'midbar) for 2 / 5, the Most Ashkenazim Haftarah for 3, Shabbat afternoon - Ashkenazim
  (Ha'azinu) for 7) or the range one verse longer (6: GEN1:3-1:4); a one-byte change; the 2026-12-12 default and +19 year
  ranges are not this capture's; P'kudei 10-Mar-2046 is not in the default or +18 year ranges, Vayeilech 27-Sep-2025 not in the
  default range. The gate itself was seen red (a wrong +19 year range, a wrong custom tab, a wrong size, a missing row, the
  rule off: 4 failures), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 629 -> 638; catalogue 1075 of 1075, by
  capture 662 -> 671), verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 22
  more index entries (581 -> 603): the six lines captured, B'shalach's Weekday, Balak's Haftarah, Vayeitzei's Chabad Haftarah,
  B'chukotai's Haftarah, Vayeilech's Triennial years 1-3, P'kudei's Triennial year 2 and 3 lines (and their date-specific
  Maftir entries), Vayakhel+P'kudei's Triennial year 3, and Demo - Torah (GEN1:3). Verify plan phase 2
  (scripts/verify-plan.ts --no-pending, today): readings Verified in Common Melody 487 -> 505 of 846 (+18, the request's gain;
  measured on a clean origin/main before and on this branch after). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100),
  unchanged speech cells. Floor pins (mobile-validation.test.ts). Audible fix: last-fix.json -> b135 (R-EOB-CARRY-FIRST,
  Exo 40:34); the rule list acknowledged.

## 2026-12-13 reference batch 136: verify plan phase 2, seven readings whole in Common Melody (speech; shots/b136, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, a fresh launch per capture,
defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b136-N-style.png), toolbar Play
from the first tab's w1 to the end, one speak call each, Diaspora. The catalogue items 3-6 opened from the row and line
b136-N-picker.png shows (the Details pane = our tabs; b136-N-top.png = the tab row) on capture day 2026-12-13 (pinned, not the
clock), all in the default range 23-Nov.-2025..2-Jan.-2028; item 4 on "Triennial reading - year 2" (the row selected first,
then the cycle). Items 1, 2 and 7 as b64: Readings > Custom readings, type Torah, Rishon the range and nothing else
(b136-N-dialog.png), opened, toolbar Play from w1. Goldens tests/fixtures/golden/b136-*.txt; gate tests/corpus/speak-b136.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Custom Torah, Rishon = DEU30:3-30:3 | 1 | 0..83 | 3,166 | byte for byte |
| 2 | Custom Torah, Rishon = DEU31:9-31:10 | 1 | 0..131 | 5,065 | byte for byte |
| 3 | D'varim 18-Jul-2026 > "Shabbat afternoon (Va'etchanan)" (Deut 3:23-4:8 in three) | 3 | 0..1045 | 39,685 | byte for byte |
| 4 | Acharei 1-May-2027 (Triennial year 2) > "Shabbat Triennial year 2" (Lev 17:1-18:30 in seven, Maftir 18:26-30) | 8 | 0..2649 | 103,449 | byte for byte |
| 5 | Shavuot 22-May-2026/23-May-2026 > "Day 2 (Shabbat)" (Deut 14:22-16:17 in seven, Maftir Num 28:26-31) | 8 | 0..3666 | 141,376 | byte for byte |
| 6 | Pesach 2-Apr-2026 > 9-Apr-2026 > "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14)" (Ezek 36:37-38, 37:1-14) | 2 | 0..1032 | 39,404 | byte for byte |
| 7 | Custom Torah, Rishon = NUM29:31-29:32 | 1 | 0..94 | 3,590 | byte for byte |
- All seven byte for byte at the first run, each the size the request predicted. No rule.
- Item 3, the reference's note: D'varim's Torah list has an extra second line, "Shabbat - Sheni at v1:11", before the afternoon
  line. Ours lists the same lines in the same order (Shabbat, Shabbat - Sheni at v1:11, Shabbat afternoon (Va'etchanan),
  Weekday; Haftarah - Eichah Melody, Haftarah - Standard melody), as b83-1 found; pinned against b136-3-picker.png, with reds
  (the list without that line, or with it after the afternoon line) and Va'etchanan's list without it. The reference's first,
  mistaken capture of that line was set aside, not sent; the Sheni line sings something else (a red in the gate).
- Picker: the default range on 2026-12-13 is ours exactly; each row's Torah and Haftarah groups exactly as shown (Acharei
  2027 on Triennial year 2; Shavuot 2026's two afternoon lines; Pesach 2026's option list scrolled to its Haftarah lines:
  Most congregations, then the three "Some" lines EZE36:37-37:14, EZE37:1-37:17, EZE36:37-37:17, as ours; their catalogue
  labels end in a space, which the request's line carries too), and the left list's visible rows around each exactly ours.
  Item 4's line exists only with the cycle on year 2 (pinned).
- Reds (speak-b136): each golden against Spiro and Binder, against a neighbour line of the same row ("Shabbat - Sheni at v1:11"
  for 3, Shabbat afternoon (K'doshim) for 4, Day 1 for 5, the Some EZE36:37-37:17 line for 6) or the range one verse longer
  (1, 2, 7: DEU30:3-30:4, DEU31:9-31:11, NUM29:31-29:33); a one-byte change; the 2026-12-12 default range is not this
  capture's. The gate itself was seen red (a wrong size, a wrong tab, D'varim's list without its second line, a wrong range:
  4 failures), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 638 -> 640; catalogue 1075 of 1075, by
  capture 671 -> 673), verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 18
  more index entries (603 -> 621): the four lines captured, Va'etchanan's Weekday, Acharei's Triennial years 1 and 3 and
  Acharei+K'doshim's year 1, Shavuot's Day 2 (Weekday), Pesach's Day 8 (Weekday and Shabbat) and Most congregations Haftarah,
  Sh'mini Atzeret's Shabbat - Diaspora, Nitzavim+Vayeilech's Triennial years 1 and 2, Nitzavim's Shabbat afternoon
  (Vayeilech), Vayeilech's Weekday and Hoshana Rabbah - Diaspora; the three custom ranges captured. Verify plan phase 2
  (scripts/verify-plan.ts --no-pending, today 2026-12-13): readings Verified in Common Melody 505 -> 523 of 846 (+18, the
  request's gain; measured on a clean origin/main before and on this branch after). Matrix: EX 349, IG 25, NC 26 of 400
  (speech EX 100), unchanged speech cells. Floor pins (mobile-validation.test.ts). last-fix.json unchanged (no rule).

## 2026-12-14 reference batch 137: verify plan phase 2, ten readings whole in Common Melody (speech; shots/b137, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, a fresh launch per capture,
defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b137-N-style.png), toolbar Play
from the first tab's w1 to the end, one speak call each, Diaspora. The catalogue items 4, 9 and 10 opened from the row and
line b137-N-picker.png shows (the Details pane = our tabs; b137-N-top.png = the tab row) on capture day 2026-12-14 (pinned, not
the clock), all in the default range 24-Nov.-2025..3-Jan.-2028 (the reference: it moved one day with the date; b136's 2026-12-13
range was 23-Nov.-2025..2-Jan.-2028); item 9 on "Triennial reading - year 3" (the row selected first, then the cycle). Items
1-3 and 5-8 as b64: Readings > Custom readings, type Torah, Rishon the range and nothing else (b137-N-dialog.png), opened,
toolbar Play from w1. Goldens tests/fixtures/golden/b137-*.txt; gate tests/corpus/speak-b137.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Custom Torah, Rishon = NUM29:22-29:23 | 1 | 0..96 | 3,665 | byte for byte |
| 2 | Custom Torah, Rishon = LEV16:24-16:25 | 1 | 0..99 | 3,878 | byte for byte |
| 3 | Custom Torah, Rishon = LEV16:26-16:26 | 1 | 0..59 | 2,415 | byte for byte |
| 4 | Pesach 2-Apr-2026 > 9-Apr-2026 > "Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17)" (Ezek 37:1-17) | 1 | 0..1061 | 40,585 | byte for byte |
| 5 | Custom Torah, Rishon = LEV18:25-18:26 | 1 | 0..101 | 3,997 | byte for byte |
| 6 | Custom Torah, Rishon = LEV19:3-19:3 | 1 | 0..38 | 1,603 | byte for byte |
| 7 | Custom Torah, Rishon = LEV18:21-18:22 | 1 | 0..82 | 3,196 | byte for byte |
| 8 | Custom Torah, Rishon = NUM19:13-19:13 | 1 | 0..115 | 4,436 | byte for byte |
| 9 | B'har+B'chukotai 9-May-2026 (Triennial year 3) > "Shabbat Triennial year 3" (Lev 27:1-34 in seven, Maftir 27:32-34) | 8 | 0..2039 | 78,685 | byte for byte |
| 10 | Ki Teitzei 22-Aug-2026 > "Shabbat afternoon (Ki Tavo)" (Deut 26:1-15 in three) | 3 | 0..1175 | 44,723 | byte for byte |
- All ten byte for byte at the first run, each the size the request predicted. No rule.
- Picker: the default range on 2026-12-14 is ours exactly (24-Nov.-2025..3-Jan.-2028; 2026-12-13 gives b136's range, pinned
  as the red); each row's Torah and Haftarah groups exactly as shown (Pesach 2026's option list scrolled to its Haftarah lines,
  as b136-6; B'har+B'chukotai 2026 on Triennial year 3: Shabbat Triennial year 3, Shabbat afternoon (B'midbar), Weekday,
  Haftarah; Ki Teitzei 2026: Shabbat, Shabbat afternoon (Ki Tavo), Weekday, Haftarah, Haftarah for 14th of Elul (with R'eh
  Haftarah - some congregations)), and the left list's visible rows around each exactly ours (Ki Teitzei's run down to
  V'zot Hab'rachah "Mon,Thu+Shab from 24-Sep-2026" and Sukkot). Item 9's line exists only with the cycle on year 3 (pinned).
- Reds (speak-b137): each golden against Spiro and Binder, against a neighbour line of the same row (the Some EZE36:37-37:17
  line for 4, Shabbat afternoon (B'midbar) for 9, Weekday for 10) or the range one verse longer (1-3, 5-8: NUM29:22-29:24,
  LEV16:24-16:26, LEV16:26-16:27, LEV18:25-18:27, LEV19:3-19:4, LEV18:21-18:23, NUM19:13-19:14); a one-byte change; the
  2026-12-13 and 2026-12-15 default ranges are not this capture's. The gate itself was seen red (a wrong size, a wrong tab, a
  wrong range, a wrong row date, a swapped line: 5 failures), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 640 -> 643; catalogue 1075 of 1075, by
  capture 673 -> 676), verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 15
  more index entries (621 -> 636): the three lines captured, Pesach's Some EZE36:37-37:17 Haftarah, B'chukotai's Triennial
  year 3 (two entries), Ki Tavo's Weekday, Sukkot's Diaspora - Intermed. Day 2 - weekday, Yom Kippur's Shacharit-Some
  Sephardim, Shabbat Shacharit-Some Sephardim, Minchah (Many Congregations) and Minchah - Some Sephardim lines (b116a's line
  38 -> 39 of 39, Verified; its pin updated), Acharei+K'doshim's Triennial year 2, Chukkat's Triennial year 1 (and its dated
  Maftir entry); the seven custom ranges captured. Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today
  2026-12-14): readings Verified in Common Melody 523 -> 537 of 846 (+14, the request's gain; measured on a clean origin/main before and on this
  branch after). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged speech cells. Floor pins (mobile-validation.test.ts). last-fix.json unchanged (no rule).

## 2026-12-14 reference batch 138: verify plan phase 2, six readings whole in Common Melody (speech; shots/b138, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). TT6 6.0.422 under Wine, a fresh launch per capture,
defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b138-N-style.png), toolbar Play
from the first tab's w1 to the end, one speak call each, Diaspora. Every item opened from the row and line b138-N-picker.png
shows (the Details pane = our tabs; b138-N-top.png = the tab row) on capture day 2026-12-14 (pinned, not the clock): items 1-4
in the default range 24-Nov.-2025..3-Jan.-2028, item 5 at -1 year (7-Dec.-2024..16-Jan.-2027), item 6 at -12 years
(7-Dec.-2013..16-Jan.-2016) on "Triennial reading - year 1" (the row selected first, then the cycle). The reference's first capture of
item 6 clicked the wrong row (Tzav 15-Mar-2014); it was set aside and not sent: only the shots folder's item 6 is used. Goldens
tests/fixtures/golden/b138-*.txt; gate tests/corpus/speak-b138.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Eikev 1-Aug-2026 > "Shabbat afternoon (R'eh)" (Deut 11:26-12:10 in three) | 3 | 0..1182 | 45,483 | byte for byte |
| 2 | R'eh 8-Aug-2026 > "Shabbat afternoon (Shoftim)" (Deut 16:18-17:13 in three) | 3 | 0..1225 | 46,652 | byte for byte |
| 3 | Yom Kippur 21-Sep-2026 > "Haftarah: Shacharit" (Isa 57:14-58:14) | 1 | 0..1225 | 47,685 | byte for byte |
| 4 | Vayeitzei 29-Nov-2025 > "Haftarah: Most Ashkenazim (HOS12:13-14:10)" | 1 | 0..1215 | 46,887 | byte for byte |
| 5 | Nitzavim 20-Sep-2025 (-1 year) > "Haftarah" (Isa 61:10-63:9) | 1 | 0..1256 | 48,517 | byte for byte |
| 6 | Vayakhel 22-Feb-2014 (-12 years, Triennial year 1) > "Shabbat Triennial year 1" (Exo 35:1-36:19 in seven, Maftir 36:17-19) | 8 | 0..3299 | 128,191 | byte for byte |
- All six byte for byte at the first run, each the size the request predicted. No rule.
- Picker: the three ranges on 2026-12-14 are ours exactly (default 24-Nov.-2025..3-Jan.-2028; -1 year 7-Dec.-2024..16-Jan.-2027;
  -12 years 7-Dec.-2013..16-Jan.-2016, the reference's report and b138-6-picker.png); each row's Torah and Haftarah groups exactly as
  shown (Yom Kippur 2026's option list scrolled to its Haftarah lines: Shacharit, Shacharit - Alternate, Minchah (Jonah);
  Vayakhel 2014 on Triennial year 1: Shabbat Triennial year 1, Shabbat afternoon (P'kudei), Weekday, then "Haftarah: Most
  Ashkenzim" (the catalogue's spelling, shown so in the shot, as b127) and Sephardim and Chabad), and the left list's visible
  rows around each exactly ours, except the known -1 year slip (m7, as b134-2 and b135-7: the shot's "Nitzavim+Vayeilech
  13-Sep-2025" is Ki Tavo in ours; pinned as the only differing row). Item 6's line exists only with the cycle on year 1 (pinned).
- Reds (speak-b138): each golden against Spiro and Binder and against a neighbour line of the same row (Weekday for 1 and 2,
  Minchah (Jonah) for 3, Some Ashkenazim for 4, Shabbat afternoon (Vayeilech) for 5, Shabbat afternoon (P'kudei) for 6); a
  one-byte change; the 2026-12-13 default range and the -11 and -13 year ranges are not this capture's; Vayakhel 22-Feb-2014 is
  in none of the default, -1 and -11 year ranges. The gate itself was seen red (a wrong size, a wrong tab, a wrong -12 range, a
  wrong row date, a swapped line: 5 failing tests), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified (by capture 643, unchanged: each of the six lines was
  already Verified by a capture of itself in another melody; catalogue 1075 of 1075, by capture 676), verses 10914 unchanged; no
  index entry lost a verse in any style. Readings whole in Common Melody: 22 more index entries (636 -> 658): the six lines
  captured, R'eh's and Shoftim's Weekday, Nitzavim+Vayeilech's Haftarah, Vayeitzei's Some Ashkenazim, Yom Kippur's Shacharit -
  Alternate, and Vayakhel's Triennial years 1-3 (four entries, each with its two dated Maftir entries). Verify plan phase 2
  (scripts/verify-plan.ts --no-pending, today 2026-12-14): readings Verified in Common Melody 537 -> 551 of 846 (+14, the request's gain; measured on a
  clean origin/main before and on this branch after). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged speech
  cells. Floor pins (mobile-validation.test.ts). last-fix.json unchanged (no rule).

## 2026-12-14 reference batch 139: verify plan phase 2, five readings whole in Common Melody (speech; shots/b139, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53072. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b139-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each. Every item opened from the row and line b139-N-picker.png shows (the
Details pane = our tabs; b139-N-top.png = the tab row) on capture day 2026-12-14 (pinned, not the clock): items 1-3 in the default
range 24-Nov.-2025..3-Jan.-2028, item 4 at -1 year (7-Dec.-2024..16-Jan.-2027), item 5 at -25 years (2-Dec.-2000..11-Jan.-2003;
before selecting the row the reference checked the header against a reference shot, range5.png, after a trial run had dropped one
-year click and landed on 2001..2004). Item 1 In Israel, the rest Diaspora; items 3-5 the row selected first, then the cycle.
Goldens tests/fixtures/golden/b139-*.txt; gate tests/corpus/speak-b139.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | In Israel: Sh'mini Atzeret 3-Oct-2026 > "Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad" (Jos 1:1-18) | 1 | 0..1253 | 48,417 | byte for byte |
| 2 | Mattot+Masei 11-Jul-2026 > "Haftarah: Most Ashkenazim" (Jer 2:4-28, Jer 3:4) | 2 | 0..1395 | 53,821 | byte for byte |
| 3 | Chukkat+Balak 27-Jun-2026 (Triennial year 3) > "Shabbat Triennial year 3" (Num 22:39-25:9 in seven, Maftir 25:7-9) | 8 | 0..3482 | 135,818 | byte for byte |
| 4 | Chukkat 5-Jul-2025 (-1 year, Triennial year 2) > "Shabbat Triennial year 2" (Num 20:22-22:1 in seven, Maftir 21:34-22:1) | 8 | 0..2553 | 99,323 | byte for byte |
| 5 | Chukkat 30-Jun-2001 (-25 years, Triennial year 2) > "Shabbat Triennial year 2" (Num 21:11-22:1 in seven, Maftir 21:34-22:1) | 8 | 0..1519 | 58,542 | byte for byte |
- All five byte for byte at the first run, each the size the request predicted. No rule.
- Items 4 and 5 are the same option ("Shabbat Triennial year 2" of Chukkat) in two years with different verses (the Details panes
  of b139-4/-5-picker.png; ours opens the same tabs for each date). Both pinned; each golden is red against the other year's call.
- Picker: the three ranges on 2026-12-14 are ours exactly (default 24-Nov.-2025..3-Jan.-2028; -1 year 7-Dec.-2024..16-Jan.-2027;
  -25 years 2-Dec.-2000..11-Jan.-2003, the reference's report, b139-5-picker.png and range5.png); each row's Torah and Haftarah groups
  exactly as shown (Sh'mini Atzeret 2026 In Israel: Israel (Simchat Torah), Israel Shabbat afternoon (B'reisheet), then the two
  Haftarat Simchat Torah-Israel lines; Mattot+Masei: Most Ashkenazim and Sephardim; Chukkat+Balak on year 3 and Chukkat on year 2:
  the Triennial line, Shabbat afternoon, Weekday, Haftarah), and the left list's visible rows around each exactly ours (In Israel
  no Simchat Torah row between Sh'mini Atzeret and B'reisheet). Item 3's line exists only with the cycle on year 3, items 4 and
  5's only on year 2 (pinned).
- Reds (speak-b139): each golden against Spiro and Binder and against a neighbour line of the same row (the Sephardim haftarah
  for 1 and 2, Shabbat afternoon (Pinchas) for 3, Shabbat afternoon (Balak) for 4 and 5); items 4 and 5 crossed; a one-byte
  change; the -24 year range (the trial run's 2001..2004) and the -26 year range are not this capture's, and Chukkat 30-Jun-2001
  is in none of the default, -1 and -24 year ranges; Chukkat 5-Jul-2025 not in the default range; In Diaspora Sh'mini Atzeret
  2026 has no Israel haftarah line. The gate itself was seen red (a wrong size, a wrong tab, a wrong -25 range, a wrong row
  date, a swapped line: 5 sabotages, 7 failing tests), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified, by capture 643 -> 652 (catalogue 1075 of 1075, by capture
  676 -> 685), verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 18 more index
  entries (658 -> 676): the five lines captured (Chukkat's year 2 on both verse sets, each with its dated Maftir entry), Simchat
  Torah's Most Ashkenazim and Chabad haftarah, Masei's Most Ashkenazim, Balak's Triennial year 3 (three entries), and Chukkat's
  Triennial year 3 on both verse sets (with their dated Maftir entries). Verify plan phase 2 (scripts/verify-plan.ts --no-pending,
  today 2026-12-14): readings Verified in Common Melody 551 -> 564 of 846 (+13, the request's gain; measured on a clean origin/main before and on this
  branch after). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged speech cells. Floor pins (mobile-validation.test.ts, red on main's index, green on this one). last-fix.json
  unchanged (no rule).

## 2026-12-14 reference batch 140: verify plan phase 2, seven readings whole in Common Melody (speech; shots/b140, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53076. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b140-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each. Items 1-6 opened from the row and line b140-N-picker.png shows (the
Details pane = our tabs; b140-N-top.png = the tab row) on capture day 2026-12-14 (pinned, not the clock): the default range
24-Nov.-2025..3-Jan.-2028, item 3 at -1 year (7-Dec.-2024..16-Jan.-2027). Item 6 In Israel (set right after the picker opened), the
rest Diaspora; items 5-6 the row selected first, then the cycle. Item 7 as b64: Custom reading, type Torah, only the Rishon field
set (b140-7-dialog.png), unnamed, not saved. Goldens tests/fixtures/golden/b140-*.txt; gate tests/corpus/speak-b140.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Purim 3-Mar-2026 > "Purim" (Exo 17:8-16 in three) | 3 | 0..497 | 18,911 | byte for byte |
| 2 | Rosh Hashanah 12-Sep-2026/13-Sep-2026 > "Haftarah Rosh Hashanah Day 1 (Alt: Nehemiah 7:72)" (Neh 7:72-8:3, Neh 8:9-10) | 2 | 0..487 | 18,883 | byte for byte |
| 3 | Vayeilech 27-Sep-2025 (-1 year) > "Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur" (Hos 14:2-10, Joel 2:11-27, Mic 7:18-20) | 3 | 0..1544 | 59,787 | byte for byte |
| 4 | Va'etchanan 25-Jul-2026 > "Shabbat afternoon (Eikev)" (Deut 7:12-8:10 in three) | 3 | 0..1685 | 64,916 | byte for byte |
| 5 | B'har 22-May-2027 (Triennial year 2) > "Shabbat Triennial year 2" (Lev 25:29-26:2 in seven, Maftir 25:55-26:2) | 8 | 0..1716 | 66,006 | byte for byte |
| 6 | In Israel: B'har 22-May-2027 (Triennial year 1) > "Shabbat Triennial year 1" (Lev 25:1-28 in seven, Maftir 25:25-28) | 8 | 0..1742 | 66,882 | byte for byte |
| 7 | Custom, type Torah, Rishon = LEV25:34-25:35 | 1 | 0..94 | 3,550 | byte for byte |
- All seven byte for byte at the first run, each the size the request predicted. No rule.
- Items 5 and 6 are the same row (B'har 22-May-2027) on two cycles (year 2 Diaspora, year 1 In Israel) with other verses. Both
  pinned; each golden is red against the other's call.
- Picker: the two ranges on 2026-12-14 are ours exactly; each row's groups exactly as shown (Purim: Purim, then Megillat Esther;
  Rosh Hashanah 2026 scrolled from "Shabbat Rosh Hashanah Day 1-Holiday Melody" to the Haftarah lines, the original's spelling
  "Haftarh" in the Day 2 Alt line included; Vayeilech 2025: four Torah and four Haftarah lines, three cut off at the list's edge
  and pinned as prefixes; Va'etchanan: Shabbat, Shabbat afternoon (Eikev), Weekday, Haftarah; B'har 2027 on year 2 and, In Israel,
  year 1: the Triennial line, Shabbat afternoon (B'chukotai), Weekday, Most Ashkenazim and Sephardim, Chabad). The left list's
  visible rows around each are ours exactly, but one: b140-3's row above Nitzavim 20-Sep-2025 reads "Nitzavim+Vayeilech
  13-Sep-2025", the original's known calendar slip (m7, as b131-3, b134-2, b138-5); ours lists Ki Tavo 13-Sep-2025 there (pinned
  against the shot; picker, not sung). In Israel the rows after Shavuot 2027 are a week ahead of Diaspora's (Nasso 12-Jun-2027;
  pinned against b140-6). Item 5's line exists only with the cycle on year 2, item 6's only on year 1 (pinned).
- Reds (speak-b140): each golden against Spiro and Binder and against a neighbour line of the same row (Megillat Esther for 1,
  Haftarah Rosh Hashanah Day 1 for 2, the Ashkenazim per Hertz haftarah for 3, Weekday for 4, Shabbat afternoon (B'chukotai) for
  5 and 6) or, for 7, the range one verse longer (LEV25:34-25:36); items 5 and 6 crossed; a one-byte change; Vayeilech 27-Sep-2025
  not in the default range; the day before shows another default range; the cut-off prefix pin rejects a wrong prefix and a whole
  line. The gate itself was seen red (a wrong size, a wrong tab, a wrong -1 range, a wrong Israel row date, a swapped line: 5
  sabotages, 6 failing tests), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified, by capture 652 -> 655 (catalogue 1075 of 1075, by capture
  685 -> 688), verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 12 more index
  entries (676 -> 688): the six lines captured (Purim, Rosh Hashanah's Nehemiah haftarah, Vayeilech's Most Ashkenazim haftarah,
  Va'etchanan's Shabbat afternoon (Eikev), B'har's Triennial year 2 and year 1), Eikev's Weekday, Ha'azinu's Most Ashkenazim
  haftarah, B'har's Triennial year 3 (both verse sets) and the other year 1 entry, and B'har+B'chukotai's Triennial year 1. Verify
  plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-14): readings Verified in Common Melody 564 -> 576 of 846 (+12,
  the request's gain; the request's base, 565, was one above clean origin/main's 564; measured on a clean origin/main before and on
  this branch after). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged speech cells. Floor pins
  (mobile-validation.test.ts, red on main's index, green on this one). last-fix.json unchanged (no rule).

## 2026-12-14 reference batch 141: verify plan phase 2, five readings whole in Common Melody (speech; shots/b141, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53105. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b141-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each. Items 1-4 opened from the row and line b141-N-picker.png shows (the
Details pane = our tabs; b141-N-top.png = the tab row) on capture day 2026-12-14 (pinned, not the clock): the default range
24-Nov.-2025..3-Jan.-2028, item 3 at -4 years (11-Dec.-2021..20-Jan.-2024, range3.png). Items 2-3 In Israel (set right after the
picker opened), the row selected first, then the cycle; items 1 and 4 Diaspora. Item 5 as b64: Custom reading, type Torah, only the
Rishon field set (b141-5-dialog.png), unnamed, not saved. Goldens tests/fixtures/golden/b141-*.txt; gate tests/corpus/speak-b141.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Yom Kippur 21-Sep-2026 > "Shacharit Reform  Alt.-Standard Melody" (double space as listed; Deut 29:9-30:20 in six) | 6 | 0..1847 | 70,929 | byte for byte |
| 2 | In Israel: Balak 27-Jun-2026 (Triennial year 2) > "Shabbat Triennial year 2" (Num 22:39-23:26 in seven, Maftir 23:19-26) | 8 | 0..1752 | 68,050 | byte for byte |
| 3 | In Israel, -4 years: Masei 30-Jul-2022 (Triennial year 1) > "Shabbat Triennial year 1" (Num 33:1-49 in seven, Maftir 33:47-49) | 8 | 0..1709 | 66,019 | byte for byte |
| 4 | Sukkot 26-Sep-2026 > 1-Oct-2026 > "Diaspora - Shabbat Day 1" (Lev 22:26-23:44 in seven, Maftir Num 29:12-16) | 8 | 0..3151 | 122,657 | byte for byte |
| 5 | Custom, type Torah, Rishon = LEV22:33-23:1 | 1 | 0..52 | 2,199 | byte for byte |
- All five byte for byte at the first run, each the size the request predicted. No rule.
- Picker: the two ranges on 2026-12-14 are ours exactly (the -4 years one In Israel too); each row's groups exactly as shown (Yom
  Kippur 2026: its Torah list from the top to the last line the shot shows, "Shacharit Reform  Alt.-Standard Melody" with its double
  space next to "Shacharit Reform Alt.-Holiday Melody" with one; Balak 2026 In Israel on year 2: Shabbat Triennial year 2, Shabbat
  afternoon (Pinchas), Weekday, Haftarah; Masei 2022 In Israel on year 1: Shabbat Triennial year 1, Shabbat afternoon (D'varim),
  Weekday, Weekday (Chabad), Most Ashkenazim, Sephardim and Chabad; Sukkot 2026, a Shabbat first day: Diaspora - Shabbat Day 1 and
  no plain Day 1, seven more Torah lines and three haftarot). The left list's visible rows around each are ours exactly: In Israel
  Balak 27-Jun-2026 and Masei 30-Jul-2022 stand alone where Diaspora reads Chukkat+Balak and Mattot+Masei (pinned both ways).
  Item 2's line exists only with the cycle on year 2, item 3's only on year 1 (pinned).
- Reds (speak-b141): each golden against Spiro and Binder and against a neighbour line of the same row (Shacharit-Standard Melody
  for 1, Shabbat afternoon (Pinchas) for 2, Shabbat afternoon (D'varim) for 3, Diaspora - Day 2 for 4) or, for 5, the range one
  verse longer (LEV22:33-23:2); a one-byte change; Masei 30-Jul-2022 not in the default range; the day before shows another default
  range; the single-spaced name of item 1's line is no line of the row. The gate itself was seen red (a wrong size, a wrong tab, a
  wrong -4 range, a wrong Israel row date, the two Reform lines' spaces swapped, a neighbour equal to the line: 6 sabotages, 5
  failing tests), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified, by capture 655 -> 660 (catalogue 1075 of 1075, by capture
  688 -> 693), verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 17 more index
  entries (688 -> 705): the four lines captured (Balak's year 2 on both its cycle rows, Masei's year 1 with its date-specific
  Maftir entry), Yom Kippur's Shabbat Shacharit Reform-Standard Melody, Masei's Triennial year 2 (and its Maftir entry), and
  Sukkot's Diaspora Day 1 and Day 2 (each with its Some Sephardim line), Diaspora - Shabbat Day 2 and Israel's Shabbat Day 1, Day 1
  and Day 1 - Some Sephardim (the custom LEV22:33-23:1 sings the join of Lev 22:33 and 23:1 those Rishon tabs read). The custom
  range is in the index's Common Melody range list (Verified 2 of 2 by capture). Verify plan phase 2 (scripts/verify-plan.ts
  --no-pending, today 2026-12-14): readings Verified in Common Melody 576 -> 591 of 846 (+15, the request's gain; measured on a clean origin/main before
  and on this branch after). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged speech cells. Floor pins
  (mobile-validation.test.ts, red on main's index, green on this one). last-fix.json unchanged (no rule).

## 2026-12-14 reference batch 142: verify plan phase 2, six readings whole in Common Melody (speech; shots/b142, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53121. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b142-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, Diaspora. Items 1, 4, 5 opened from the row and line
b142-N-picker.png shows (the Details pane = our tabs; b142-N-top.png = the tab row) on capture day 2026-12-14 (pinned, not the
clock): item 5 in the default range 24-Nov.-2025..3-Jan.-2028, item 4 at +1 year (19-Dec.-2026..27-Jan.-2029), item 1 at +2 years
(4-Dec.-2027..12-Jan.-2030; range1.png, range4.png). Items 4-5 the row selected first, then the cycle. Items 2, 3, 6 as b64: Custom
reading, type Torah, only the Rishon field set (b142-N-dialog.png), unnamed, not saved. Goldens tests/fixtures/golden/b142-*.txt;
gate tests/corpus/speak-b142.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Pesach 31-Mar-2029 > 7-Apr-2029 (+2 years) > "Diaspora - Day 1 (Shabbat)" (Exo 12:21-51 in seven, Maftir Num 28:16-25) | 8 | 0..2188 | 84,981 | byte for byte |
| 2 | Custom, type Torah, Rishon = EXO12:47-12:48 | 1 | 0..105 | 4,060 | byte for byte |
| 3 | Custom, type Torah, Rishon = EXO12:32-12:33 | 1 | 0..82 | 3,321 | byte for byte |
| 4 | Tazria+M'tzora 29-Apr-2028 (+1 year, Triennial year 3) > "Shabbat Triennial year 3" (Lev 14:33-15:33 in seven, Maftir 15:31-33) | 8 | 0..3262 | 127,254 | byte for byte |
| 5 | Tazria 10-Apr-2027 (Triennial year 2) > "Shabbat Triennial year 2" (Lev 13:29-59 in seven, Maftir 13:57-59) | 8 | 0..2094 | 80,255 | byte for byte |
| 6 | Custom, type Torah, Rishon = LEV13:54-13:55 | 1 | 0..146 | 5,572 | byte for byte |
- All six byte for byte at the first run, each the size the request predicted. No rule.
- Picker: the three ranges on 2026-12-14 are ours exactly (default, +1y, +2y); the neighbouring years (+1y against 0 and +2, +2y
  against +1 and +3) are other ranges, Pesach 2029 is not in the +1y range and Tazria+M'tzora 2028 not in the default one. The +1y
  range is the same on 2026-12-13 (only the default range was pinned to change the day before, b140); at each offset some day
  within five weeks shows another range. Each row's groups exactly as shown (Pesach 2029: the Torah list from Diaspora - Day 1
  (Shabbat) through Shabbat afternoon (Sh'mini), then the Haftarah lines to Pesach Day 8 at the shot's edge; Tazria+M'tzora 2028 on
  year 3: Shabbat Triennial year 3, Shabbat afternoon (Acharei), Weekday, Haftarah; Tazria 2027 on year 2: Shabbat Triennial year 2,
  Shabbat afternoon (M'tzora), Weekday, Haftarah). The left list's visible rows around each are ours exactly. Item 4's line exists
  only with the cycle on year 3, item 5's only on year 2 (pinned).
- Reds (speak-b142): each golden against Spiro and Binder and against a neighbour line of the same row (Diaspora - Day 2 for 1,
  Weekday for 4, Shabbat afternoon (M'tzora) for 5) or, for the customs, the range one verse longer (EXO12:47-12:49, EXO12:32-12:34,
  LEV13:54-13:56); a one-byte change. The gate itself was seen red (a wrong size, a wrong tab, a wrong +1y range, a wrong row date,
  a swapped line: 5 sabotages, 5 failing tests), then restored.
- Validation index regenerated: 1037 of 1037 offered readings verified, by capture 660 -> 662 (catalogue 1075 of 1075, by capture
  693 -> 695), verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 20 more index
  entries (705 -> 725): the three lines captured (Pesach's Diaspora - Day 1 (Shabbat), Tazria+M'tzora's Triennial year 3 with its
  Maftir entry, Tazria's Triennial year 2 on both its cycle rows with their Maftir entries), Pesach's Diaspora - Day 1 (Weekday),
  Israel - Day 1 (Weekday and Shabbat) and Diaspora - Day 2, Bo's Triennial year 3 (EXO12:47-12:48), M'tzora's Triennial year 3
  (both rows, with Maftir entries) and Tazria's Triennial year 3 (both rows, with Maftir entries). The three custom ranges are in
  the index's Common Melody range list (each Verified 2 of 2 by capture). Verify plan phase 2 (scripts/verify-plan.ts --no-pending,
  today 2026-12-14): readings Verified in Common Melody 591 -> 604 of 846 (+13, the request's gain; measured on a clean origin/main before and on this
  branch after). Matrix: no speech cell gained (the request listed none). Floor pins (mobile-validation.test.ts, red on main's index, green on this one). last-fix.json
  unchanged (no rule).

## 2026-12-14 reference batch 143: verify plan phase 2, seven readings in Common Melody; item 7 the original's malformed Sheini range (speech; shots/b143, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53128. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b143-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, Diaspora. Items 1, 5, 7 opened from the row and line b143-N-picker.png
shows (the Details pane = our tabs; b143-N-top.png = the tab row) on capture day 2026-12-14 (pinned, not the clock): the default
range 24-Nov.-2025..3-Jan.-2028; item 5 the row selected first, then the cycle (Triennial reading - year 1). Items 2, 3, 4, 6 as
b64: Custom reading, type Torah, only the Rishon field set (b143-N-dialog.png), unnamed, not saved. Goldens
tests/fixtures/golden/b143-*.txt; gate tests/corpus/speak-b143.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Tazria 10-Apr-2027 > "Shabbat" (Lev 12:1-13:59 in seven, Maftir 13:57-59) | 8 | 0..4265 | 164,689 | byte for byte |
| 2 | Custom, type Torah, Rishon = LEV13:8-13:8 | 1 | 0..45 | 1,845 | byte for byte |
| 3 | Custom, type Torah, Rishon = LEV13:23-13:24 | 1 | 0..110 | 4,254 | byte for byte |
| 4 | Custom, type Torah, Rishon = LEV13:28-13:29 | 1 | 0..99 | 3,847 | byte for byte |
| 5 | B'chukotai 29-May-2027 (Triennial year 1) > "Shabbat Triennial year 1" (Lev 26:3-27:15 in seven, Maftir 27:12-15) | 8 | 0..3417 | 133,352 | byte for byte |
| 6 | Custom, type Torah, Rishon = LEV25:50-25:51 | 1 | 0..107 | 4,137 | byte for byte |
| 7 | Yom Kippur 21-Sep-2026 > "Minchah-Standard Melody (Alt. Mishk. Hanefesh)" (Gen 50:14-26 in three) | 3 | 0..1059 (ours 0..756) | 40,569 (ours 28,865) | KNOWN DIFF, deliberate (below); byte for byte as the original reads its data |
- Items 1-6 byte for byte at the first run, each the size the request predicted. No rule.
- **Item 7: the original's data is malformed, and ours reads it as written (a deliberate improvement; standing decision
  tt-w8ej, the third malformed range after b111 1 and b116a).** sedrot.xml line 1195 writes this line's Sheini as
  `LEVI="GEN50:18-GEN50:21"`: the only range end in sedrot.xml (3,800+ ranges, all scanned, pinned) that carries a book code. The
  original shows it unconverted (tab "Gen. 50:18-GEN50:21", Details "Levi: GEN50:18-GEN50:21") and plays it to the end of
  Genesis: its one call sings GEN50:14-50:26 once (marks 0..755: Rishon 4 sentences, then 9; Sheini ending as an aliyah at 50:26),
  a tab-break JH at mark 756, then Shlishi's GEN50:22-26 AGAIN (757..1058, the same text as 454..755 once the marks are removed),
  the final JH at 1059 (repeat capture byte-identical). So its Sheini, labelled 50:18-21, overlaps Shlishi; nothing in the data
  or in the line's name asks for 50:22-26 twice.
- The proof that this is the data and nothing else: our engine on the line as the original reads it (LEVI rewritten to
  GEN50:18-50:26, every other attribute as written) is the golden BYTE FOR BYTE (40,569 B; the byte gate). Our own call (the
  repeated book read as the plain range, core/catalog/range.ts parseRange, as GEN50:18-50:21 reads) is one pass of Gen 50:14-26,
  0..756 and 28,865 B, 13 verse ends: the three tabs continue each other, so no tab break between them (as Tazria's tabs 1-7; the
  break comes only before a tab that does not continue, Tazria's Maftir). It has the golden's header and marks 0..755 except
  446, 447, 449-452: 50:21's last words, which ours closes as the end of Sheini (an aliyah end) and the original sings mid-tab.
  Our mark 756 is the closing JH and [JH]. Sheini alone plays 50:18-21 (4 verses), Shlishi alone 50:22-26 (5) (pinned).
  Text: our tab reads "Gen. 50:18-50:21" where the original prints "Gen. 50:18-GEN50:21" (pinned); the Details pane is the raw
  string in both. To copy the original instead: read a range end with a book code to the end of its chapter (50:26 is also the
  end of the book: the capture cannot tell which), a rule that exists only to reproduce the typo. jes can reverse this.
- Picker: the range on 2026-12-14 is ours exactly; each row's groups exactly as shown (Tazria 2027: Shabbat, Shabbat afternoon
  (M'tzora), Weekday, Haftarah; B'chukotai 2027 on year 1: Shabbat Triennial year 1, Shabbat afternoon (B'midbar), Weekday,
  Haftarah; Yom Kippur 2026: its Torah list from the top to the last line shown) with the Details panes; the left list's visible
  rows around each are ours exactly (5787 a leap year: Tazria, M'tzora, Acharei, K'doshim, B'har and B'chukotai apart; the joined
  rows absent, pinned). Item 5's line exists only with the cycle on year 1 (pinned). The tab rows of items 1 and 5 as shown.
- Reds (speak-b143): each golden against Spiro and Binder and against a neighbour line of the same row (Shabbat afternoon
  (M'tzora) for 1, Shabbat afternoon (B'midbar) for 5) or the range one verse longer (LEV13:8-13:9, LEV13:23-13:25,
  LEV13:28-13:30, LEV25:50-25:52); a one-byte change; the day before shows another default range. Item 7: the golden against our
  own call, against the corrected range (which is ours), against Minchah-Standard Melody (Mishk. Hanefesh), against Spiro and
  Binder, a one-byte change. The gate itself was seen red (Binder for Common Melody, a wrong default range, a wrong row position, the
  line required absent on year 1, item 7's original read as 50:18-50:25, a byte of golden 2 changed: 6 sabotages, 13 failing tests), then restored.
- Validation index regenerated (on main after b142): 1037 of 1037 offered readings verified, by capture 662 (catalogue 1075 of
  1075, by capture 695), unchanged: Tazria's Shabbat and B'chukotai's year 1 were already verified by a capture of themselves in Idelsohn; verses 10914
  unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 22 more index entries (725 -> 747):
  Tazria's two Shabbat options and its triennial lines with their date-specific Maftir entries, Tazria+M'tzora's year 1, B'chukotai's
  triennial lines and B'har+B'chukotai's year 2 line. Yom Kippur's Alt. Mishk. Hanefesh line: 12 of 13 in Common Melody (5
  before), all but Gen 50:21 (the original never sang it as the end of Sheini; pinned). The four custom ranges are in the index's
  Common Melody range list (Verified by capture). Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-14):
  readings Verified in Common Melody 604 -> 617 of 846 (+13; before: b142's measure on its branch, now main; after: this
  branch merged with main; the request's 604 -> 618 counted item 7 byte-exact, the one reading short). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged.
  Floor pins (mobile-validation.test.ts, red on main's index, green on this one). last-fix.json unchanged (no rule).

## 2026-12-14 reference batch 144: verify plan phase 2, seven readings whole in Common Melody (speech; shots/b144, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53139. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b144-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, Diaspora. Each item opened from the row and line b144-N-picker.png
shows (the Details pane = our tabs; b144-N-top.png = the tab row) on capture day 2026-12-14 (pinned, not the clock): items 1, 2, 4,
6, 7 in the default range 24-Nov.-2025..3-Jan.-2028, item 3 at +1 year (19-Dec.-2026..27-Jan.-2029), item 5 at +8 years
(26-Nov.-2033..5-Jan.-2036; range3.png, range5.png). Item 5 the row selected first, then the cycle. Goldens
tests/fixtures/golden/b144-*.txt; gate tests/corpus/speak-b144.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Vayishlach 6-Dec-2025 > "Haftarah: (Hosea 11:7-12:12-some Ashkenazim)" (HOS11:7-12:12) | 1 | 0..724 | 28,208 | byte for byte |
| 2 | Yitro 7-Feb-2026 > "Haftarah: Sephardim and Chabad" (ISA6:1-6:13) | 1 | 0..738 | 28,255 | byte for byte |
| 3 | B'reisheet 14-Oct-2028 (+1 year) > "Haftarah: Sephardim, Chabad and Frankfurt a.M." (ISA42:5-42:21) | 1 | 0..740 | 28,708 | byte for byte |
| 4 | Vaychi 3-Jan-2026 > "Haftarah" (1KI2:1-2:12) | 1 | 0..836 | 32,219 | byte for byte |
| 5 | Vayakhel 3-Mar-2035 (+8 years, Triennial year 3) > "Shabbat Triennial year 3" (Exo 36:20-38:20 in seven, Maftir 38:18-20) | 8 | 0..3825 | 148,688 | byte for byte |
| 6 | Bo 24-Jan-2026 > "Haftarah" (JER46:13-46:28) | 1 | 0..909 | 35,002 | byte for byte |
| 7 | Vayeishev 13-Dec-2025 > "Haftarah" (AMO2:6-3:8) | 1 | 0..910 | 35,316 | byte for byte |
- All seven byte for byte at the first run, each the size the request predicted. No rule.
- Picker: the three ranges on 2026-12-14 are ours exactly (default, +1y, +8y); the neighbouring offsets (+1y against 0 and +2,
  +8y against +7 and +9) are other ranges, B'reisheet 2028 is not in the default range and Vayakhel 2035 not in the +7y one; at each
  offset some day within five weeks shows another range. Each row's groups exactly as shown (Vayakhel 2035 on year 3 lists the
  original's own spelling "Haftarah: Most Ashkenzim", as b127 already pinned; ours is the catalogue's text). The left list's
  visible rows around each are ours exactly. Item 5's line exists only with the cycle on year 3 (pinned).
- Reds (speak-b144): each golden against Spiro and Binder and against a neighbour line: the row's other haftarah line (Obadiah for
  1, Most Ashkenazim for 2 and 3), Shabbat afternoon (P'kudei) for 5, and for the one-haftarah rows the next row's haftarah
  (Vayigash for 4, Va'eira for 6, Vayishlach's Obadiah for 7); a one-byte change. The gate itself was seen red (a wrong size, a
  wrong tab, a wrong +8y range, a wrong row date, a swapped line: 5 sabotages, 6 failing tests), then restored (25 of 25 green).
- Validation index regenerated: 1037 of 1037 offered readings verified, by capture 662 -> 665 (catalogue 1075 of 1075, by capture
  695 -> 698: the other lines were Verified by a capture already, in another melody), verses 10914
  unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 15 more index entries (747 -> 762): the six
  haftarah lines captured, and Vayakhel's Shabbat Triennial year 3 (both cycle rows) and year 2, each with its two Maftir entries.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-14): readings Verified in Common Melody 617 -> 626 of
  846 (+9, the request's gain; it predicted 618 -> 627, but b143 landed at 617, its item 7 a known diff; measured on a clean
  origin/main with b143 before and on this branch, rebased onto it, after). Matrix: no speech cell gained (the request listed none). Floor pins
  (mobile-validation.test.ts, red on main's index, green on this one). last-fix.json unchanged (no rule).

## 2026-12-14 reference batch 145: verify plan phase 2, six readings whole in Common Melody (speech; shots/b145, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53157. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b145-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, Diaspora. All six opened from the row and line b145-N-picker.png
shows (the Details pane = our tabs; b145-N-top.png = the tab row) on capture day 2026-12-14 (pinned, not the clock): the default
range 24-Nov.-2025..3-Jan.-2028; item 6 the row selected first, then the cycle (Triennial reading - year 2). Goldens
tests/fixtures/golden/b145-*.txt (SHA256SUMS: 43 lines, all OK); gate tests/corpus/speak-b145.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Sh'mini Atzeret 3-Oct-2026 > "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad" (1Ki 8:54-66) | 1 | 0..951 | 36,727 | byte for byte |
| 2 | Ki Tissa 27-Feb-2027 > "Haftarah: Most Ashkenazim" (1Ki 18:1-39) | 1 | 0..2521 | 98,530 | byte for byte |
| 3 | Sh'mini Atzeret 3-Oct-2026 > "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim" (1Ki 8:54-9:1) | 1 | 0..1002 | 38,776 | byte for byte |
| 4 | Vayishlach 6-Dec-2025 > "Haftarah: (Obadiah 1:1-1:21)" (Obad 1:1-21) | 1 | 0..1085 | 41,841 | byte for byte |
| 5 | B'har 22-May-2027 > "Haftarah: Chabad" (Jer 32:6-22) | 1 | 0..1095 | 42,273 | byte for byte |
| 6 | Yitro 7-Feb-2026 (Triennial year 2) > "Shabbat Triennial year 2" (Exo 19:1-20:23 in seven, Maftir 20:21-23) | 8 | 0..2940 | 114,400 | byte for byte |
- All six byte for byte at the first run, each the size the request predicted. No rule.
- Picker: the range on 2026-12-14 is ours exactly; each row's groups exactly as shown (Sh'mini Atzeret 2026: Shabbat - Diaspora,
  Shabbat afternoon - Diaspora (V'zot Hab'rachah), the two Haftarat Sh'mini Atzeret-Diaspora lines; Ki Tissa 2027: Shabbat, Shabbat
  afternoon (Vayakhel), Weekday, Haftarah: Most Ashkenazim, Haftarah: Sephardim and Chabad; Vayishlach 2025: Shabbat, Shabbat
  afternoon (Vayeishev), Weekday, Haftarah: (Obadiah 1:1-1:21), Haftarah: (Hosea 11:7-12:12-some Ashkenazim); B'har 2027: Shabbat,
  Shabbat afternoon (B'chukotai), Weekday, Haftarah: Most Ashkenazim and Sephardim, Haftarah: Chabad; Yitro 2026 on year 2:
  Shabbat Triennial year 2, Shabbat afternoon (Mishpatim), Weekday and its two haftarah lines), with each Details pane (a haftarah
  line on Sh'mini Atzeret prints no row-name prefix, since the line already names it) and tab row ("1Ki. 8:54-8:66",
  "1Ki. 18:1-18:39", "1Ki. 8:54-9:1", "Oba. 1:1-1:21", "Jer. 32:6-32:22"; Yitro's eight Exo. tabs). The left list's visible
  rows around each are ours exactly (book headers aside; Vayishlach 2025 the range's second row; 5786 not a leap year:
  Vayakhel+P'kudei 14-Mar-2026 joined; 5787 a leap year: Adar I and II, Vayakhel and P'kudei apart; pinned). Item 6's line exists
  only with the cycle on year 2. Year 3's line reads the same tabs (sedrot.xml writes years 2 and 3 alike, EXO19:1-20:23) and sings
  the golden byte for byte (pinned; the request's "unlocks Yitro / Shabbat Triennial year 3"); Annual Shabbat and year 1 are red.
- Reds (speak-b145): each golden against Spiro and Binder and against a neighbour line of the same row (the other Sh'mini Atzeret
  haftarah for 1 and 3, Sephardim and Chabad for 2, Hosea for 4, Most Ashkenazim and Sephardim for 5, Shabbat afternoon
  (Mishpatim) for 6); a one-byte change; the day before shows another default range. The gate itself was seen red (a wrong size,
  a wrong tab, a wrong default range, a wrong row date, two lines swapped, Binder for Common Melody, year 1 for year 3: 7
  sabotages, 12 failing tests; the row date alone, masked there by the range, seen red on its own), then restored.
- Validation index regenerated (on main after b144): 1037 of 1037 offered readings verified, by capture 665 (catalogue 1075 of
  1075, by capture 698), unchanged: each of the six lines was already verified by a capture of itself in another melody; verses
  10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 8 more index entries (762 -> 770):
  the six lines captured (by capture), Yitro's Triennial year 3 (by capture: our call for it is item 6's) and Ki Tissa's
  "Haftarah: Sephardim and Chabad" (1Ki 18:20-39, inside item 2; by the verses). b92's red "a capture credits its own melody
  only" pinned Vayishlach's Obadiah haftarah as not verified in Common Melody; item 4 captured exactly that, so the red now
  names Spiro (uncaptured). Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-14): readings Verified in
  Common Melody before 626 of 846 (a clean checkout of origin/main 888a71f, after b144; the request's 627 assumed b143 at 618,
  b143 landed at 617) -> 634 of 846 after (+8, the request's gain; measured on this branch merged with b144, 17d69da). Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged (the request
  listed no speech cell). Floor pins (mobile-validation.test.ts, red on main's index: 4 tests; green on this one). last-fix.json
  unchanged (no rule).

## 2026-12-14 reference batch 146: verify plan phase 2, seven readings whole in Common Melody (speech; shots/b146, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53163. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b146-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, Diaspora. Each item opened from the row and line b146-N-picker.png
shows (the Details pane = our tabs; b146-N-top.png = the tab row) on capture day 2026-12-14 (pinned, not the clock), all seven in
the default range 24-Nov.-2025..3-Jan.-2028. Item 2: the Pesach option list scrolled down to reach "Pesach Day 8". Item 5: the row
selected first, then the cycle. Goldens tests/fixtures/golden/b146-*.txt; gate tests/corpus/speak-b146.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Tisha B'Av 23-Jul-2026 > "Tisha B'Av - Shacharit" (Deu 4:25-40 in three) | 3 | 0..1264 | 48,176 | byte for byte |
| 2 | Pesach 2-Apr-2026 > "Haftarah: Pesach Day 8" (ISA10:32-12:6) | 1 | 0..1169 | 45,563 | byte for byte |
| 3 | Pesach 2-Apr-2026 > "Haftarah: Pesach Day 2" (2KI23:1-23:9, 2KI23:21-23:25) | 2 | 0..1245 | 48,414 | byte for byte |
| 4 | Sh'mini 11-Apr-2026 > "Haftarah: Chabad and Sephardim" (2SA6:1-6:19) | 1 | 0..1209 | 46,739 | byte for byte |
| 5 | Vaychi 3-Jan-2026 (Triennial year 2) > "Shabbat Triennial year 2" (Gen 49:1-26 in seven, Sh'vi'i and Maftir both 49:22-26) | 8 | 0..1266 | 48,758 | byte for byte |
| 6 | Shoftim 15-Aug-2026 > "Haftarah" (ISA51:12-52:12) | 1 | 0..1246 | 48,181 | byte for byte |
| 7 | Pesach 2-Apr-2026 > "Haftarah: Pesach Day 1" (JOS3:5-3:7, JOS5:2-5:15, JOS6:1-6:1, JOS6:27-6:27) | 4 | 0..1253 | 48,475 | byte for byte |
- All seven byte for byte at the first run, each the size the request predicted. No rule.
- Picker: the range on 2026-12-14 is ours exactly; each row's groups exactly as shown: Tisha B'Av (Shacharit, Minchah; the four
  Haftarat Tisha B'Av lines; Eichah/Lamentations), Pesach whole (b146-3-/-7-picker.png show the head, b146-2-picker.png the foot
  scrolled: nine Torah lines, eight haftarah lines, Shir HaShirim; the three "(Some - EZE...)" lines end in a space in the
  catalogue's own text, invisible in the shot, kept as is), Sh'mini (Shabbat, Shabbat afternoon (Tazria), Weekday, Most
  Ashkenazim, Chabad and Sephardim), Vaychi on year 2 and Shoftim. Each Details pane and tab row (Rishon/Sheini/Shlishi for 1,
  Section 1-4 for 7, eight Gen. tabs for 5) is ours. The left list's visible rows around each are ours exactly (book headers
  aside; Shoftim one scroll further, to Sukkot). Item 5's line exists only with the cycle on year 2 (pinned).
- Reds (speak-b146): each golden against Spiro and Binder and against a neighbour line: Tisha B'Av - Minchah for 1, Pesach Day 7 -
  Diaspora for 2, Day 1 for 3, Day 2 for 7, Most Ashkenazim for 4, Vaychi's Shabbat Triennial year 1 (the cycle dropdown on year
  1) for 5, R'eh's haftarah for 6; a one-byte change; the day before and the neighbouring offsets show other ranges. The gate itself
  was seen red (a flipped golden byte, a wrong range, Vaychi on year 1, a dropped tab, a wrong row date: 5 sabotages, 7 failing
  tests), then restored (25 of 25 green).
- Validation index regenerated (on main after b145): 1037 of 1037 offered readings verified, by capture 665 -> 666 (catalogue 1075
  of 1075, by capture 698 -> 699: Tisha B'Av Shacharit; the other six lines were Verified by a capture already, in another
  melody), verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 7 more index entries
  (770 -> 777): Tisha B'Av, Pesach~28, ~29, ~36, Sh'mini~11, Shoftim~10, Vaychi~4 (and partial gains in Va'etchanan, Vaychi and
  Sh'mini~10). The b96 and b98 reds "a capture credits its own melody only" pinned Pesach Day 8's, Pesach Day 1's and Shoftim's
  haftarot as not verified in Common Melody; b146 captured exactly those, so the reds now name Binder (uncaptured).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-14): readings Verified in Common Melody before 634 of 846
  (a clean checkout of origin/main a124e3c, after b144 and b145) -> 641 of 846 after (+7, the request's 634 -> 641; on this branch merged with b145).
  Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged (the request listed no speech cell). Floor pins (mobile-validation.test.ts, red on main's index: 4 tests;
  green on this one). last-fix.json unchanged (no rule).

## 2026-12-14/15 reference batch 147: verify plan phase 2, four readings whole in Common Melody (speech; shots/b147, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53169. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b147-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, Diaspora, All Readings, Annual. All four opened from the row and line
b147-N-picker.png shows (the Details pane = our tabs; b147-N-top.png = the tab row). Goldens tests/fixtures/golden/b147-*.txt
(SHA256SUMS: 31 lines, all OK); gate tests/corpus/speak-b147.test.ts.
CAPTURE DAYS: the reference's clock passed midnight during the run. Items 1-3 were captured on 2026-12-14, item 4 on 2026-12-15, and
each is pinned against its own day (not the clock): item 1 in "- year" once from 2026-12-14 (range1.png, 7-Dec.-2024..16-Jan.-2027),
item 2 in "+ year" once (range2.png, 19-Dec.-2026..27-Jan.-2029), item 3 in the default range of 2026-12-14
(24-Nov.-2025..3-Jan.-2028), item 4 in the default range of 2026-12-15 (25-Nov.-2025..4-Jan.-2028). Ours gives each exactly; the
default range moves by one day at both ends from the 14th to the 15th, as the original's did (a free check that the range follows
today's date).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Mishpatim 22-Feb-2025 (-1y) > "Haftarah" (JER34:8-34:22, JER33:25-33:26) | 2 | 0..1286 | 49,779 | byte for byte |
| 2 | Chukkat 1-Jul-2028 (+1y) > "Shabbat" (NUM19:1-22:1 in seven, Maftir NUM21:34-22:1) | 8 | 0..5218 | 203,681 | byte for byte |
| 3 | Vayeira 31-Oct-2026 > "Haftarah: Sephardim and Frankfurt a.M." (2KI4:1-4:23) | 1 | 0..1242 | 48,105 | byte for byte |
| 4 | Yitro 7-Feb-2026 > "Haftarah: Most Ashkenazim" (ISA6:1-7:6, ISA9:5-9:6) | 2 | 0..1320 | 50,745 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- Picker: each row's groups exactly as shown (Mishpatim 2025: Shabbat, Shabbat afternoon (T'rumah), Weekday, Haftarah; Chukkat
  2028: Shabbat, Shabbat afternoon (Balak), Weekday, Haftarah; Vayeira 2026: Shabbat, Shabbat afternoon (Chayei Sarah), Weekday,
  Haftarah: Most Ashkenazim, Haftarah: Sephardim and Frankfurt a.M.; Yitro 2026: Shabbat, Shabbat afternoon (Mishpatim), Weekday,
  Haftarah: Most Ashkenazim, Haftarah: Sephardim and Chabad), with each Details pane and tab row ("Jer. 34:8-34:22",
  "Jer. 33:25-33:26"; eight Num. tabs; "2Ki. 4:1-4:23"; "Isa. 6:1-7:6", "Isa. 9:5-9:6"). The left list's visible rows around each
  are ours exactly (book headers aside): Bo to Rosh Chodesh Nisan 2025, Korach to R'eh 2028, V'zot Hab'rachah to Tol'dot 2026,
  Sh'mot to Vayakhel+P'kudei 2026.
- Reds (speak-b147): each golden against Spiro and Binder and against a neighbour line of the same row (Shabbat afternoon (T'rumah)
  for 1, Shabbat afternoon (Balak) for 2, Most Ashkenazim for 3, Sephardim and Chabad for 4); a one-byte change; the day before
  each capture day shows another default range; Mishpatim 2025 and Chukkat 2028 are not in the default range. The gate itself was
  seen red (a flipped golden byte, item 4 pinned on the 14th, a wrong row date, a wrong Details line: 4 sabotages, 4 failing
  tests; item 4's capture day alone also red on its own), then restored (15 of 15 green).
- Validation index regenerated (on main after b146, ccb8501): 1037 of 1037 offered readings verified, by capture 666 (catalogue 1075
  of 1075, by capture 699), unchanged: each of the four lines was already verified by a capture of itself in another melody; verses
  10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 8 more index entries (777 -> 785):
  the four lines captured (Mishpatim~14, Chukkat~3, Vayeira~11, Yitro~10, by capture), Chukkat~3's Maftir row, and the Shabbat
  Triennial year 1 lines of Chukkat (~14, with its Maftir row) and Chukkat+Balak (~2), which read NUM19:1-21:20 inside item 2
  (partial gains in Vayeira~10, Chukkat+Balak, Chukkat+Balak~4 and Korach). The b96 red "a capture credits its own melody only"
  pinned Mishpatim's haftarah as not verified in Common Melody; item 1 captured exactly that, so the red now names Binder
  (uncaptured). Floor pins (mobile-validation.test.ts, red on main's index: 4 tests; green on this one).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, --today 2026-12-14, the batch's request day and capture day of items
  1-3): readings Verified in Common Melody before 641 of 846 (a clean checkout of origin/main ccb8501, after b146; the request's
  641 assumed b146 at +7, and it landed at +7) -> 647 of 846 after (+6, the request's gain: the four lines and the
  Triennial year 1 lines of Chukkat and Chukkat+Balak; measured on c473e98, this gate on main). Matrix: EX 349, IG 25, NC 26 of 400 (speech
  EX 100), unchanged (the request listed no speech cell). last-fix.json unchanged (no rule).

## 2026-12-15 reference batch 148: verify plan phase 2, six readings whole in Common Melody (speech; shots/b148, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53172. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b148-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, Diaspora. Items 1-5 opened from the row and line b148-N-picker.png
shows (the Details pane = our tabs; b148-N-top.png = the tab row) on capture day 2026-12-15 (pinned, not the clock), all in the
default range 25-Nov.-2025..4-Jan.-2028. Items 3 and 5: the row selected first, then the cycle. Item 6: the Custom reading dialog,
type Torah, only the Rishon field set (via Edit), unnamed, not saved (b148-6-dialog0.png / -dialog.png), opened (b148-6-opened.png).
Goldens tests/fixtures/golden/b148-*.txt; gate tests/corpus/speak-b148.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | B'har 22-May-2027 > "Haftarah: Most Ashkenazim and Sephardim" (JER32:6-32:27) | 1 | 0..1409 | 54,498 | byte for byte |
| 2 | Nasso 30-May-2026 > "Haftarah" (JUD13:2-13:25) | 1 | 0..1388 | 54,135 | byte for byte |
| 3 | Vayigash 27-Dec-2025 (Triennial year 2) > "Shabbat Triennial year 2" (Gen 45:28-46:27 in seven, Sh'vi'i and Maftir both 46:23-27) | 8 | 0..1505 | 58,294 | byte for byte |
| 4 | Vayikra 21-Mar-2026 > "Haftarah" (ISA43:21-44:23) | 1 | 0..1487 | 57,902 | byte for byte |
| 5 | T'rumah 21-Feb-2026 (Triennial year 3) > "Shabbat Triennial year 3" (Exo 26:31-27:19 in seven, Sh'vi'i and Maftir both 27:17-19) | 8 | 0..1636 | 62,984 | byte for byte |
| 6 | Custom reading, type Torah, Rishon = EXO27:16-27:17 only | 1 | 0..126 | 4,906 | byte for byte |
- All six byte for byte at the first run, each the size the request predicted. No rule.
- Picker: the range on 2026-12-15 is ours exactly (the day before, b146's 24-Nov.-2025..3-Jan.-2028, pinned as the red); each
  row's groups exactly as shown: B'har 2027 (Shabbat, Shabbat afternoon (B'chukotai), Weekday; Most Ashkenazim and Sephardim,
  Chabad), Nasso 2026 (Shabbat, Shabbat afternoon (B'ha'alotcha), the two Weekday lines; Haftarah), Vayigash on year 2, Vayikra
  2026 and T'rumah on year 3 (its afternoon line is the catalogue's own "Shabbat afternoon (T'tazaveh)", as the shot shows). Each
  Details pane and tab row (Section 1 with Jer./Jud./Isa. for 1, 2, 4; eight Gen. and Exo. tabs for 3 and 5; "Rishon Exo.
  27:16-27:17" for 6) is ours. The left list's visible rows around each are ours exactly (book headers aside). Item 3's line
  exists only with the cycle on year 2, item 5's only on year 3 (pinned).
- Reds (speak-b148): each golden against Spiro and Binder and against a neighbour: Chabad's haftarah for 1, B'ha'alotcha's
  haftarah for 2, Tzav's (Shabbat HaGadol, its one haftarah line in 2026) for 4, Vayigash's Triennial year 1 for 3, T'rumah's
  Triennial year 2 for 5, EXO27:16-27:18 (one verse longer) for 6; a one-byte change; the neighbouring offsets and the day before
  show other ranges. The gate itself was seen red (a flipped golden byte, a wrong range, T'rumah on year 2, a wrong first tab, the
  neighbour line made the line itself, the longer range made the range itself: 6 sabotages, 8 failing tests), then restored (23 of
  23 green).
- Validation index regenerated on main after b147 (c473e98): 1037 of 1037 offered readings verified, by capture 666 -> 668
  (catalogue 1075 of 1075, by capture 699 -> 701: Vayigash's Triennial year 2 and T'rumah's Triennial year 3; the three
  haftarot were Verified by a capture of themselves already, in other melodies), verses 10914 unchanged; no index entry lost
  a verse in any style. Readings whole in Common Melody: 12 more index entries (785 -> 797): B'har~14, Nasso~11, Vayikra~14,
  Vayigash~4, T'rumah~11 and ~12 (year 3 with Rosh Chodesh, Num 28:9-15 already whole) with their Maftir rows ~m17, ~m21, ~m24
  (and partial gains in T'rumah's Shabbat lines and Vayigash). EXO27:16-27:17 joins the Common Melody custom-range list. The
  b88, b93, b103 and b123 reds "a capture credits its own melody only" pinned B'har's Jer 32:6-27, Nasso's and Vayikra's
  haftarot as not verified in Common Melody; b148 captured exactly those, so the reds now name Binder (uncaptured).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody before 647 of 846
  (a clean checkout of origin/main c473e98, after b146 and b147) -> 653 of 846 after (+6, the request's 647 -> 653; on this branch).
  Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100), unchanged (the request listed no speech cell). Floor pins
  (mobile-validation.test.ts, red on main's index: 5 tests; green on this one). last-fix.json unchanged (no rule).

## 2026-12-15 reference batch 149: verify plan phase 2, four readings whole in Common Melody (speech; shots/b149, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53178. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b149-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Annual. Items 1-2 opened from the row and line
b149-N-picker.png shows (the Details pane = our tabs; b149-N-top.png = the tab row); items 3-4 as b64: Custom readings, type Torah,
Rishon only, set via Edit (b149-N-dialog.png), unnamed, not saved, opened ("Customized reading", one tab). Goldens
tests/fixtures/golden/b149-*.txt (SHA256SUMS: 37 lines, all OK); gate tests/corpus/speak-b149.test.ts. Capture day 2026-12-15
(pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | In Israel, -4y (11-Dec.-2021..20-Jan.-2024): Mattot 23-Jul-2022 > "Shabbat" (NUM30:2-32:42 in seven, Maftir NUM32:40-32:42) | 8 | 0..6204 | 242,718 | byte for byte |
| 2 | Diaspora, -1y (7-Dec.-2024..16-Jan.-2027): Pesach 13-Apr-2025 > 20-Apr-2025 > "Diaspora - Day 7 (Shabbat)" (EXO13:17-15:26 in seven, Maftir NUM28:19-28:25) | 8 | 0..3957 | 153,887 | byte for byte |
| 3 | Custom Torah, Rishon = EXO14:4-14:5 | 1 | 0..144 | 5,633 | byte for byte |
| 4 | Custom Torah, Rishon = EXO14:20-14:20 | 1 | 0..84 | 3,262 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- RANGE ROLLOVER (the reference's observation): on 2026-12-15 the -1y and -4y range headers (range1.png, range2.png) were pixel-equal to
  shots of the same ranges taken on 2026-12-14, though the default range moved at midnight (24-Nov.-2025..3-Jan.-2028 ->
  25-Nov.-2025..4-Jan.-2028). Ours AGREES, no change: pickerRange centres a "- year"/"+ year" range on the row the step lands on, not
  on today, so -4y is 11-Dec.-2021..20-Jan.-2024 and -1y 7-Dec.-2024..16-Jan.-2027 on both days, In Israel and Diaspora alike
  (b142's gate found the same for +1y, 13-Dec vs 14-Dec), while the default range is one day later at both ends. Pinned in
  speak-b149 ("the reference's rollover"); seen red with a sabotage that made a shifted range follow today's date (2 tests), then green.
- Picker: Mattot 2022's groups exactly as shown (Shabbat, Shabbat afternoon (Masei), Weekday; Haftarah), Pesach 2025's list from
  its top to the last line shown (Diaspora - Day 1 (Weekday) ... Diaspora - Day 8 (Weekday), Shabbat afternoon (Sh'mini); Haftarah:
  Pesach Day 1, Day 2, Day 7 - Diaspora, Day 8), each Details pane and tab row (eight Num. tabs; seven Exo. tabs and "Num.
  28:19-28:25"), and the left list's visible rows around each (Sh'lach to Va'etchanan 2022 In Israel, Mattot and Masei apart;
  Rosh Chodesh Nisan to B'midbar 2025). Custom dialog: type Torah, slots Rishon..Shvii, Maftir, only Rishon set; tabs "Exo.
  14:4-14:5" and "Exo. 14:20-14:20".
- Reds (speak-b149): each golden against Spiro and Binder, against a neighbour line (Shabbat afternoon (Masei) for 1, Diaspora - Day
  8 (Weekday) for 2) or the range one verse longer (EXO14:4-14:6, EXO14:20-14:21); a one-byte change; both rows outside the default
  range; In Diaspora 2022 has no Mattot 23-Jul-2022 row (Mattot+Masei 30-Jul-2022), In Israel Pesach lists no Diaspora line. Pinned,
  not a red: Pesach "Israel - Day 7 (Shabbat)" has the same eight ranges and sings item 2 byte for byte. The gate itself was seen
  red (each golden's byte flipped: 9 failing tests; the rollover sabotage above: 2), then restored (17 of 17 green).
- Validation index regenerated on main after b148 (fd22720): 1037 of 1037 offered readings verified, by capture 668 -> 670
  (catalogue 1075 of 1075, by capture 701 -> 703: Mattot~1 and Pesach~12 were Verified already, whole in Moroccan (Idelsohn) verse
  by verse, but not by a capture of themselves); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole
  in Common Melody: 9 more index entries (797 -> 806): the two lines captured (Mattot~1, Pesach~12), Pesach's Israel Day 7
  (Shabbat) (~27), both Day 7 (Weekday) lines (~11, ~26, with item 3), B'shalach's Triennial year 1 (~2, with item 4), and the
  Triennial year 1 lines of Mattot (~3) and Mattot+Masei (~8 and its Rosh Chodesh Maftir row ~8~m16). EXO14:4-14:5 and
  EXO14:20-14:20 join the pinned Common Melody custom-range list. Floor pins (mobile-validation.test.ts, red on main's index: 5
  tests; green on this one). No older test relied on these readings being unverified in Common Melody.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody before 653 of 846
  (a clean checkout of origin/main fd22720, after b148: the request's 653 assumed b148 at +6, and it landed at +6) -> 661 of 846
  after (+8, the request's gain; measured on 475d1f1, this gate on main). Matrix: EX 349,
  IG 25, NC 26 of 400 (speech EX 100), unchanged (the request listed no speech cell). last-fix.json unchanged (no rule).

## 2026-12-15 reference batch 150: verify plan phase 2, six readings whole in Common Melody (speech; shots/b150, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53181. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b150-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings. Items 1, 2, 4, 5, 6 opened from the row and line
b150-N-picker.png shows (the Details pane = our tabs; b150-N-top.png = the tab row); Triennial items: the row selected first, then
the cycle dropdown "Triennial reading - year 3". Item 3 as b64: Custom readings, type Torah, Rishon only, set via Edit
(b150-3-dialog0.png / -dialog.png), unnamed, not saved, opened ("Customized reading", one tab "Num. 29:34-29:35"). Goldens
tests/fixtures/golden/b150-*.txt (SHA256SUMS: 47 lines, all OK); gate tests/corpus/speak-b150.test.ts. Capture day 2026-12-15
(pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Noach 17-Oct-2026 (Triennial year 3) > "Shabbat Triennial year 3" (GEN11:1-11:32 in seven, Maftir GEN11:29-11:32) | 8 | 0..1676 | 65,249 | byte for byte |
| 2 | Rosh Hashanah 12-Sep-2026/13-Sep-2026 > "Rosh Hashanah Day 2-Standard Melody" (GEN22:1-22:24 in five, Sheini GEN22:4-22:8; Maftir NUM29:1-29:6) | 6 | 0..1757 | 68,171 | byte for byte |
| 3 | Custom Torah, Rishon = NUM29:34-29:35 | 1 | 0..67 | 2,706 | byte for byte |
| 4 | Rosh Hashanah 12-Sep-2026/13-Sep-2026 > "Rosh Hashanah Day 2-Sephardim (Standard Melody)" (Sheini GEN22:4-22:6, Shlishi GEN22:7-22:14) | 6 | 0..1757 | 68,171 | byte for byte |
| 5 | Chayei Sarah 7-Nov-2026 (Triennial year 3) > "Shabbat Triennial year 3" (GEN24:53-25:18, Shvii = Maftir GEN25:16-25:18) | 8 | 0..1773 | 68,604 | byte for byte |
| 6 | In Israel, -4y (11-Dec.-2021..20-Jan.-2024): Mattot 23-Jul-2022 (Triennial year 3) > "Shabbat Triennial year 3" (NUM30:2-31:12, Shvii = Maftir NUM31:9-31:12) | 8 | 0..1839 | 71,511 | byte for byte |
- All six byte for byte at the first run, each the size the request predicted. No rule.
- Items 2 and 4 (the reference's note): the same marks and length, not the same bytes; the first difference is at byte 16,326, where
  their tab splits differ (Sheini 22:4-8 vs 22:4-6). Ours agrees: each call is red against the other golden, first apart at byte
  16,326 both ways (pinned).
- Picker: Noach's and Chayei Sarah's groups exactly as shown on cycle year 3; Rosh Hashanah's list scrolled, the run shown pinned
  (Shabbat Rosh Hashanah Day 1-Holiday Melody ... Rosh Hashanah Day 2-Sephardim (Standard Melody); Haftarah Rosh Hashanah Day 1,
  Day 1 (Alt: Nehemiah 7:72), Day 2, "Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)", the data's own spelling); Mattot
  2022 In Israel on year 3. Each Details pane (Rosh Hashanah's heads with the line alone, no "Rosh Hashanah: ", and lists six
  sections, no Shishi or Shvii) and tab row; the left list's visible rows around each (V'zot Hab'rachah to Tol'dot 2026;
  Va'etchanan to Sukkot 2026; Sh'lach to Va'etchanan 2022 In Israel); the default range 25-Nov.-2025..4-Jan.-2028 and range6.png
  11-Dec.-2021..20-Jan.-2024; the Triennial items' line only on cycle year 3. Custom dialog: type Torah, slots Rishon..Shvii,
  Maftir, only Rishon set.
- Reds (speak-b150): each golden against Spiro and Binder; against neighbour lines (1: year 2, and Lech L'cha year 3; 2 and 4: each
  other and Day 2-Holiday Melody; 5: year 2, and Vayeira year 3; 6: year 2, and Diaspora's Mattot+Masei 30-Jul-2022 year 3, the
  In Israel row having no Diaspora counterpart that day) or the range one verse longer (NUM29:34-29:36); a one-byte change of every
  call. The gate itself was seen red (item 3's golden byte flipped and item 2's neighbour set to itself: 3 failing tests), then
  restored (23 of 23 green).
- Validation index regenerated on main after b149 (475d1f1): 1037 of 1037 offered readings verified, by capture 670 -> 672
  (catalogue 1075 of 1075, by capture 703 -> 705); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole
  in Common Melody: 7 more index entries (806 -> 813): the five lines captured (Noach~6, Rosh Hashanah~9, ~10, Chayei Sarah~6,
  Mattot~7, each Verified by capture), Noach~6~m13 (its Rosh Chodesh Maftir row) and Pinchas~6 (Triennial year 3, its last tab
  NUM29:29-30:1 completed by item 3). NUM29:34-29:35 joins the pinned Common Melody custom-range list. Floor pins
  (mobile-validation.test.ts, red on main's index: 5 tests; green on this one). No older test relied on these readings being
  unverified in Common Melody.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody 661 of 846 before
  (a clean checkout of origin/main 475d1f1, after b149: the request's 661 assumed b149 at +8, and it landed at +8) -> 667 of 846
  after (+6, the request's 661 -> 667; on this branch).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-15 reference batch 151: verify plan phase 2, four Triennial readings whole in Common Melody (speech; shots/b151, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53208. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b151-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 25-Nov.-2025..4-Jan.-2028.
Each opened from the row and line b151-N-picker.png shows (the Details pane = our tabs; b151-N-top.png = the tab row); the row
selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b151-*.txt (SHA256SUMS: 29 lines, all OK); gate
tests/corpus/speak-b151.test.ts. Capture day 2026-12-15 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | B'reisheet 10-Oct-2026 (Triennial year 2) > "Shabbat Triennial year 2" (GEN2:4-4:26 in seven, Maftir GEN4:23-4:26) | 8 | 0..4131 | 160,781 | byte for byte |
| 2 | Tzav 28-Mar-2026 (Triennial year 2) > "Shabbat Triennial year 2" (LEV7:11-7:38, Shvii = Maftir LEV7:35-7:38) | 8 | 0..1848 | 71,237 | byte for byte |
| 3 | Yitro 7-Feb-2026 (Triennial year 1) > "Shabbat Triennial year 1" (EXO18:1-18:27, Shvii = Maftir EXO18:24-18:27) | 8 | 0..1837 | 70,885 | byte for byte |
| 4 | T'tzaveh 20-Feb-2027 (Triennial year 2) > "Shabbat Triennial year 2" (EXO28:31-29:18, Shvii = Maftir EXO29:15-29:18) | 8 | 0..1865 | 72,531 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- Picker: each row's groups exactly as shown on its cycle year (haftarah lines: B'reisheet "Haftarah: Shabbat Erev Rosh Chodesh",
  Tzav "Haftarah: Shabbat HaGadol", Yitro Most Ashkenazim / Sephardim and Chabad, T'tzaveh "Haftarah"); each Details pane and tab
  row; the left list's visible rows around each (V'zot Hab'rachah to Tol'dot 2026; Ki Tissa to B'har+B'chukotai 2026; Sh'mot to
  Vayakhel+P'kudei 2026; B'shalach to Purim 2027); the default range; each item's Triennial line only on its own cycle year.
- Reds (speak-b151): each golden against Spiro and Binder; against the row's other two cycle years and Annual "Shabbat", and the
  same year's line of the row before (B'reisheet: Noach after; Tzav: Vayikra; Yitro: B'shalach; T'tzaveh: T'rumah). No other
  cycle year sings any of the four strings, so nothing is pinned equal. A one-byte change of every call. The gate itself was seen
  red (item 3's golden byte flipped: 3 failing tests), then restored (16 of 16 green).
- Validation index regenerated on main after b150 (4eb1aa3): 1037 of 1037 offered readings verified, by capture 672 -> 675
  (catalogue 1075 of 1075, by capture 705 -> 708); verses 10914 unchanged; no index entry lost a verse in any style; custom ranges
  unchanged. Readings whole in Common Melody: 8 more index entries (813 -> 821): the four lines captured (B'reisheet~3, Tzav~4,
  Yitro~2, T'tzaveh~4, each Verified by capture), their date-specific Maftir rows T'tzaveh~4~m11 (Zachor), Tzav~4~m12 and ~m15,
  and B'reisheet~1 "Shabbat - Shishi at v5:1" (the request's example). Floor pins (mobile-validation.test.ts, red on main's index:
  4 tests; green on this one). One older pin was an equality on a count these captures raise: b104-2's T'tzaveh~0~m11 Common Melody
  verses (15, Zachor's Maftir; now 41 with Exo 28:31-29:18), made a floor (>= 15).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody 667 of 846 before
  (a clean checkout of origin/main 4eb1aa3, after b150: the request's 667 assumed b150 at +6, and it landed at +6) -> 672 of 846
  after (+5, the request's 667 -> 672; on this branch).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-15 reference batch 152: verify plan phase 2, four readings whole in Common Melody; R-MAFTIR-SPECIAL-DAY (speech; shots/b152, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53211. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b152-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 25-Nov.-2025..4-Jan.-2028
(item 4: "+ year" 8 times from a fresh picker, 26-Nov.-2033..5-Jan.-2036; range4.png pixel-equal to range8-ref.png). Each opened
from the row and line b152-N-picker.png shows (the Details pane = our tabs; b152-N-top.png = the tab row); Triennial items: the
row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b152-*.txt (SHA256SUMS: 39 lines, all OK, every file
listed); gate tests/corpus/speak-b152.test.ts. Capture day 2026-12-15 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Rosh Hashanah 12-Sep-2026 > "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)" (GEN1:1-2:3 in five, Maftir NUM29:1-29:6) | 6 | 0..2132 | 83,025 | DIFFERED (ours 0..1827, 71,162: no Maftir); byte for byte with R-MAFTIR-SPECIAL-DAY |
| 2 | Tol'dot 14-Nov-2026 (Triennial year 3) > "Shabbat Triennial year 3" (GEN27:28-28:9, Maftir GEN28:7-28:9) | 8 | 0..1881 | 72,742 | byte for byte |
| 3 | Vaychi 3-Jan-2026 (Triennial year 1) > "Shabbat Triennial year 1" (GEN47:28-48:22, Shvii = Maftir GEN48:20-48:22) | 8 | 0..1912 | 74,193 | byte for byte |
| 4 | Vayakhel 3-Mar-2035 (+8y) > "Shabbat" (EXO35:1-38:20, Maftir EXO38:18-38:20) | 8 | 0..6965 | 271,594 | byte for byte |
- **1 R-MAFTIR-SPECIAL-DAY** (sedrot.ts attachMaftirs; tt-w0e0). The original opens six tabs (b152-1-top.png: Rishon Gen. 1:1-1:8
  .. Chamishi Gen. 1:26-2:3, Maftir Num. 29:1-29:6) and its Details end "Maftir: NUM29:1-29:6" (b152-1-picker.png); ours opened
  five. Its first 1828 marks (0..1827, the five GEN tabs) are 71,156 characters, and our call was exactly those plus the ending
  "  [JH]": the first differing mark is 1828, where the Maftir begins. The repeat capture b152-1r is byte-identical. Cause: the
  data line has no MAFTIR of its own (sedrot.xml: KOHEN..CHAMISHI, SPECIAL="Day 1"); the reading's CYCLE 0 "Standard" Maftir
  NUM29:1-29:6 comes after it, and R-MAFTIR-CYCLE4's clause (reference b65 6: no Maftir when the option right after is CYCLE 4)
  stopped it, the next two options being the CYCLE 4 "Mincha on Shabbat" lines. That clause had been flagged UNVERIFIED for this
  line. Our bug, not the original's data. Rule: an option tied to a day of its holiday (a SPECIAL attribute) is not stopped by
  the CYCLE 4 clause; it takes the first Maftir after it as any other. Over the whole data it changes this one option (the
  clause took three: this one and the two Sh'mini Atzeret options it was written for, "Shabbat - Diaspora" and "Israel
  (Simchat Torah)", b60/b65-6a/6b, which have no SPECIAL and keep no Maftir). A test on the CYCLE 4 option's name ("Mincha on
  Shabbat" against "Shabbat afternoon") splits the data the same way; nothing in the data tells the two apart. Red/green in
  speak-b152 (off: five tabs, Details without the Maftir, 0..1827, 71,162 B = the golden's first 71,156 characters + "  [JH]";
  on: six tabs, Details with it, byte for byte); catalog.test.ts (Torah options with a Maftir tab 308 -> 309, CYCLE 5 ones
  10 -> 11) and picker-b65.test.ts (the CYCLE 5 options with none: three -> the two Sh'mini Atzeret ones) updated. No golden
  we hold plays this line in any other melody; its Holiday Melody twin (b89 6) had the Maftir before and keeps it.
- **Picker: "+ year" after a row was selected** (plus8-after-row-selected.png: 27-Aug.-2033..6-Oct.-2035, Ha'azinu 16-Sep-2034
  selected, its Details "Ha'azinu: Shabbat" .. Maftir DEU32:48-32:52). Ours reproduces it: the year step follows the selected row
  (picker.ts stepYear, R-YEAR-AWE-AFTER-YK / R-YEAR-AWE-PLUS for a Ten-Days row), and 8 presses with item 1's row Rosh Hashanah
  12-Sep-2026 selected give exactly that range, that row, the rows around it (Ki Teitzei 26-Aug-2034 .. B'reisheet 7-Oct-2034),
  its lines (the four "Between Rosh Hashanah and Yom Kippur" haftarot) and Details. From a fresh picker the same 8 presses give
  26-Nov.-2033..5-Jan.-2036 (item 4). Of the default range's rows, Rosh Hashanah, Fast of Gedalia, Ha'azinu, Yom Kippur, V'zot
  Hab'rachah 2026 and the Rosh Chodesh rows (each to 1 Tishrei a year on) among others land there; the shot cannot tell which was
  selected, and item 1's row is the natural one. Pinned in speak-b152 (red: from the fresh picker's row and from Tol'dot
  14-Nov-2026 the range differs). Not a difference: no bead.
- Picker: each row's groups as shown on its cycle year (the Rosh Hashanah list scrolled: the run from "Shabbat Rosh Hashanah Day
  1-Holiday Melody" to "Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)"; Vayakhel 2035's haftarot "Haftarah: Most
  Ashkenzim" as the data spells it); each Details pane and tab row; the left list's rows around each (Va'etchanan to Sukkot 2026;
  B'reisheet to Mikeitz 2026; Vayeitzei 2025 to B'shalach 2026; T'rumah to Rosh Chodesh Nisan 2035); the default and +8 ranges
  (+7 and +9 differ); each Triennial line only on its own cycle year.
- Reds (speak-b152): each golden against Spiro and Binder; item 1 against the Holiday Melody Reform Svc 2 line, Shabbat Rosh
  Hashanah Day 1-Standard and Day 2-Standard; items 2 and 3 against the row's other cycle years and Annual and the same year of
  a neighbouring row (Chayei Sarah and Vayeitzei; Vayigash); item 4 against "Shabbat afternoon (P'kudei)", P'kudei 10-Mar-2035
  "Shabbat Shekalim" and Ki Tissa 24-Feb-2035 "Shabbat". A one-byte change of every call. The gate itself was seen red on a
  sabotage (item 3's golden, one byte flipped: 3 failing tests), then restored (19 of 19 green).
- Validation index regenerated on main after b151 (8453b81): 1037 of 1037 offered readings verified, by capture 675 -> 676
  (catalogue 1075 of 1075, by capture 708 -> 709); verses 10914 unchanged; no index entry lost a verse in any style. Rosh
  Hashanah~5 (the item 1 line) now counts 40 verses (34 before: no Maftir), all 40 in Common Melody. Readings whole in Common
  Melody: 12 more index entries (821 -> 833): the four lines captured (Rosh Hashanah~5, Tol'dot~6, Vaychi~2, Vayakhel), Vayakhel's
  date-specific Maftir rows ~0~m25 and ~0~m28, Vayakhel~6 (Triennial year 1) with ~6~m25 and ~6~m28, and Vayakhel+P'kudei~2
  (Triennial year 1) with ~2~m11 and ~2~m14 (the request's examples). Floor pins (mobile-validation.test.ts, red on main's
  index: 5 tests; green on this one). No older test relied on these readings being unverified in Common Melody.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody 672 of 846 before
  (a clean checkout of origin/main 8453b81, after b151) -> 678 of 846 after (+6, the request's 672 -> 678; on this branch).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json -> b152, R-MAFTIR-SPECIAL-DAY.

## 2026-12-15 reference batch 153: verify plan phase 2, five readings whole in Common Melody (speech; shots/b153, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53217. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b153-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 25-Nov.-2025..4-Jan.-2028
(item 2: In Israel, "- year" 4 times from a fresh picker, 11-Dec.-2021..20-Jan.-2024; range2.png pixel-equal to range4-ref.png).
Each opened from the row and line b153-N-picker.png shows (the Details pane = our tabs; b153-N-top.png = the tab row); Triennial
items: the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b153-*.txt (SHA256SUMS: 38 lines, all OK,
every file listed); gate tests/corpus/speak-b153.test.ts. Capture day 2026-12-15 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Tzav 28-Mar-2026 (Triennial year 1) > "Shabbat Triennial year 1" (LEV6:1-7:10, Shvii = Maftir LEV7:7-7:10) | 8 | 0..1913 | 74,284 | byte for byte |
| 2 | In Israel, -4y: Masei 30-Jul-2022 > "Weekday (Chabad)" (NUM33:1-33:3, NUM33:4-33:49, NUM33:50-33:53) | 3 | 0..1801 | 69,791 | byte for byte |
| 3 | Ki Teitzei 22-Aug-2026 (Triennial year 2) > "Shabbat Triennial year 2" (DEU23:8-24:13, Shvii = Maftir DEU24:10-24:13) | 8 | 0..1942 | 75,126 | byte for byte |
| 4 | Chayei Sarah 7-Nov-2026 > "Haftarah" (1KI1:1-1:31) | 1 | 0..1837 | 71,242 | byte for byte |
| 5 | D'varim 18-Jul-2026 (Triennial year 2) > "Shabbat Triennial year 2" (DEU2:2-2:30, Maftir DEU2:28-2:30) | 8 | 0..1969 | 75,870 | byte for byte |
- All five byte for byte at the first run, each the size the request predicted. No rule.
- Picker: each row's groups exactly as shown on its cycle year (Masei 2022 In Israel, Annual: "Shabbat", "Shabbat afternoon
  (D'varim)", "Weekday", "Weekday (Chabad)", haftarot Most Ashkenazim / Sephardim and Chabad; Ki Teitzei's two haftarot incl. "for
  14th of Elul"; D'varim's "Eichah Melody" / "Standard melody"); each Details pane (Chayei Sarah: "Reading section 1: 1KI1:1-1:31")
  and tab row; the left list's rows around each (Ki Tissa to B'har+B'chukotai 2026; Sh'lach to Va'etchanan 2022 In Israel, Mattot
  and Masei apart; Va'etchanan to Sukkot 2026; V'zot Hab'rachah to Tol'dot 2026; D'varim to Ha'azinu 2026); the default and -4 In
  Israel ranges (-3 and -5 differ; Masei 30-Jul-2022 is not in the default range, and Diaspora -4 shows Mattot+Masei there); each
  Triennial line only on its own cycle year.
- Pinned equal (not reds): items 2 and 4 are on every cycle year's list (Masei's "Weekday (Chabad)", Chayei Sarah's "Haftarah") and
  sing the same string there. Tzav's year 2 line, item 1's neighbour, sings b151-2's golden byte for byte.
- Reds (speak-b153): each golden against Spiro and Binder; items 1, 3 and 5 against the row's other two cycle years and Annual
  "Shabbat", and the same year's line of a neighbouring row (Tzav: Vayikra; Ki Teitzei: Shoftim and Ki Tavo; D'varim:
  Va'etchanan); item 2 against Masei's "Weekday" and "Shabbat afternoon (D'varim)" and Mattot 23-Jul-2022 "Weekday"; item 4 against
  the haftarot of Lech L'cha and Tol'dot. A one-byte change of every call. The gate itself was seen red on a sabotage (item 3's
  golden, one byte flipped: 3 failing tests), then restored (20 of 20 green).
- Validation index regenerated on main after b152 (f756f6d): 1037 of 1037 offered readings verified, by capture 676 -> 678
  (catalogue 1075 of 1075, by capture 709 -> 711); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole
  in Common Melody: 7 more index entries (833 -> 840): the five lines captured (Tzav~2, Masei~10, Ki Teitzei~4, Chayei Sarah~10,
  D'varim~5, each Verified by capture) and Tzav year 1's date-specific Maftir rows Tzav~2~m12 and ~m15. Floor pins
  (mobile-validation.test.ts, red on main's index: 4 tests; green on this one). Older tests that relied on these readings being
  unverified in Common Melody, moved to a still-unverified style: b98's red on Ki Teitzei "Shabbat Triennial year 2" (now in
  Binder) and b104's red on the Chayei Sarah haftarah (now in Spiro); b104-2's equality pin on the annual Ki Teitzei line's Common
  Melody verses (32, now 60 with Deu 23:8-24:13) made a floor (>= 32).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody 678 of 846 before
  (a clean checkout of origin/main f756f6d, after b152) -> 683 of 846 after (+5, the request's 678 -> 683; on this branch).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-15 reference batch 154: verify plan phase 2, five readings whole in Common Melody (speech; shots/b154, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53220. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b154-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 25-Nov.-2025..4-Jan.-2028.
Items 1, 2, 3, 5 opened from the row and line b154-N-picker.png shows (the Details pane = our tabs; b154-N-top.png = the tab row);
Triennial items: the row selected first, then the cycle dropdown. Item 4 as b64: Custom readings, type Torah, Rishon only
(b154-4-dialog0.png / -dialog.png), opened as "Customized reading" with one tab "Exo. 26:25-26:26" (b154-4-opened.png). Goldens
tests/fixtures/golden/b154-*.txt (SHA256SUMS: 39 lines, all OK, every file listed); gate tests/corpus/speak-b154.test.ts. Capture
day 2026-12-15 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Chayei Sarah 7-Nov-2026 (Triennial year 1) > "Shabbat Triennial year 1" (GEN23:1-24:9, Shvii = Maftir GEN24:5-24:9) | 8 | 0..2003 | 77,400 | byte for byte |
| 2 | Shoftim 15-Aug-2026 (Triennial year 2) > "Shabbat Triennial year 2" (DEU18:6-19:13, Shvii = Maftir DEU19:11-19:13) | 8 | 0..1984 | 76,778 | byte for byte |
| 3 | T'rumah 21-Feb-2026 (Triennial year 2) > "Shabbat Triennial year 2" (EXO26:1-26:30, Shvii = Maftir EXO26:26-26:30) | 8 | 0..1953 | 75,373 | byte for byte |
| 4 | Custom Torah, Rishon = EXO26:25-26:26 | 1 | 0..117 | 4,529 | byte for byte |
| 5 | B'reisheet 10-Oct-2026 (Triennial year 1) > "Shabbat Triennial year 1" (GEN1:1-2:3, Shvii = Maftir GEN2:1-2:3) | 8 | 0..1965 | 76,613 | byte for byte |
- All five byte for byte at the first run, each the size the request predicted. No rule.
- Picker: each row's groups exactly as shown on its cycle year (T'rumah: "Shabbat afternoon (T'tazaveh)", the original's spelling;
  B'reisheet's one haftarah "Haftarah: Shabbat Erev Rosh Chodesh"); each Details pane and tab row; the left list's rows around each
  (V'zot Hab'rachah to Tol'dot 2026; Va'etchanan to Sukkot 2026; Sh'mot to Vayakhel+P'kudei 2026); the default range; each
  Triennial line only on its own cycle year. Item 4: the custom dialog's types and slots, Rishon only, "Customized reading".
- Pinned equal (not reds): four neighbour lines are reference goldens and ours sings each byte for byte: Chayei Sarah year 3 (b150-5),
  Ki Teitzei 22-Aug-2026 year 2 (b153-3, item 2's next row), T'rumah year 3 (b148-5), B'reisheet year 2 (b151-1).
- Reds (speak-b154): each golden against Spiro and Binder; items 1, 2, 3, 5 against the row's other two cycle years and its Annual
  line (T'rumah: "Shabbat: Shlishi at Exodus 26:1"), and the same year's line of a neighbouring row (Chayei Sarah: Vayeira;
  Shoftim: R'eh and Ki Teitzei; T'rumah: Mishpatim "Shabbat Triennial year 2: Shabbat Shekalim" and T'tzaveh "...: Shabbat
  Zachor"; B'reisheet: Noach); item 4 against EXO26:25-26:27, EXO26:24-26:26 and EXO26:25-26:25. A one-byte change of every
  call. The gate itself was seen red on a sabotage (item 2's golden, one byte flipped: 3 failing tests), then restored (22 of 22
  green).
- Validation index regenerated on main after b153 (09004e0): 1037 of 1037 offered readings verified, by capture 678 -> 680
  (catalogue 1075 of 1075, by capture 711 -> 713); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole
  in Common Melody: 11 more index entries (840 -> 851): the four lines captured (Chayei Sarah~2, Shoftim~4, T'rumah~8, B'reisheet~2,
  each Verified by capture), T'rumah year 2's date-specific Maftir rows T'rumah~8~m17, ~m21, ~m24, and T'rumah~9 (year 2 on
  Shabbat Rosh Chodesh: Shishi EXO26:22-26:30, Maftir NUM28:9-28:15) with its ~m17, ~m21, ~m24. The custom range EXO26:25-26:26
  is Verified by its own capture (2 of 2). Floor pins and the custom-range list (mobile-validation.test.ts, red on main's index: 6
  tests; green on this one). No older test relied on these readings being unverified in Common Melody.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody 683 of 846 before
  (a clean checkout of origin/main 09004e0, after b153) -> 688 of 846 after (+5, the request's 683 -> 688; on this branch).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-15 reference batch 155: verify plan phase 2, four readings whole in Common Melody (speech; shots/b155, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53230. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b155-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 25-Nov.-2025..4-Jan.-2028
(item 3: "+ year" 8 times from a fresh picker before any row was selected, 26-Nov.-2033..5-Jan.-2036: range3.png, pixel-equal to
b152's range8-ref.png). Items 1, 3, 4 opened from the row and line b155-N-picker.png shows (the Details pane = our tabs;
b155-N-top.png = the tab row); Triennial items: the row selected first, then the cycle dropdown. Item 2 as b64: Custom readings,
type Torah, Rishon only (b155-2-dialog0.png / -dialog.png), opened as "Customized reading" with one tab "Lev. 2:13-2:14"
(b155-2-opened.png). Goldens tests/fixtures/golden/b155-*.txt (SHA256SUMS: 34 lines, all OK); gate tests/corpus/speak-b155.test.ts.
Capture day 2026-12-15 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Vayikra 21-Mar-2026 (Triennial year 1) > "Shabbat Triennial year 1" (LEV1:1-2:16, Shvii = Maftir LEV2:14-2:16) | 8 | 0..1990 | 77,444 | byte for byte |
| 2 | Custom Torah, Rishon = LEV2:13-2:14 | 1 | 0..132 | 5,171 | byte for byte |
| 3 | Vayakhel 3-Mar-2035 (+ year x8, Triennial year 2) > "Shabbat Triennial year 2" (EXO37:17-38:20, Maftir EXO38:18-38:20) | 8 | 0..2042 | 78,655 | byte for byte |
| 4 | Yitro 7-Feb-2026 > "Shabbat" (EXO18:1-20:23, Maftir EXO20:19-20:23) | 8 | 0..4692 | 182,805 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- Picker: each row's groups exactly as shown on its cycle year (Vayakhel 2035: the data's "Haftarah: Most Ashkenzim" as written);
  each Details pane and tab row; the left list's rows around each (Ki Tissa to B'har+B'chukotai 2026; T'rumah to Rosh Chodesh Nisan
  2035; Sh'mot to Vayakhel+P'kudei 2026); the default range and the fresh-picker +8 range; each Triennial line only on its own
  cycle year, Yitro's Annual "Shabbat" only on Annual. Item 2: the custom dialog's types and slots, Rishon only, "Customized reading".
- Pinned equal (not reds): six neighbour lines are reference goldens and ours sings each byte for byte: Tzav 28-Mar-2026 year 1 (b153-1,
  item 1's next row), Vayakhel 2035 year 3 (b144-5) and Annual (b152-4), Yitro year 1 (b151-3), year 2 and year 3 (both b145-6).
- Reds (speak-b155): each golden against Spiro and Binder; items 1, 3, 4 against the row's other cycle years and its Annual line (or,
  for Yitro, the three Triennial years), and a neighbouring row's line (Vayikra: Tzav; Vayakhel: Ki Tissa year 2 and P'kudei
  "Shabbat Triennial year 2: Shabbat Shekalim"; Yitro: B'shalach "Shabbat" and Mishpatim "Shabbat Shekalim"); item 2 against
  LEV2:13-2:15, LEV2:12-2:14 and LEV2:13-2:13. A one-byte change of every call. The gate itself was seen red on a sabotage (item 4's
  golden, one byte flipped: 3 failing tests), then restored (19 of 19 green).
- Validation index regenerated on main after b154 (a4f785a): 1037 of 1037 offered readings verified, by capture 680 -> 682
  (catalogue 1075 of 1075, by capture 713 -> 715); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole
  in Common Melody: 9 more index entries (851 -> 860): the three lines captured (Vayikra~3, Vayakhel~8, Yitro, each Verified by
  capture) with their date-specific Maftir rows (Vayikra~3~m15, Vayakhel~8~m25, ~m28), Vayikra~4 (year 1 on Shabbat Rosh Chodesh:
  Shishi LEV2:7-2:16, Maftir NUM28:9-28:15) with Vayikra~4~m15, and Shavuot Day 1 (Exo 19:1-20:23 sung as in Yitro, by verses).
  The custom range LEV2:13-2:14 is Verified by its own capture (2 of 2). Floor pins and the custom-range list (mobile-validation.test.ts,
  red on main's index: 7 tests; green on this one). No older test relied on these readings being unverified in Common Melody.
- Which reading item 2 made whole that item 1 alone did not (an index built without item 2's manifest entry, then with it): only
  Vayikra~4 and its Maftir row Vayikra~4~m15 (39 of 40 and 42 of 43 verses in Common Melody without item 2). There Lev 2:13 is inside
  Shishi (LEV2:7-2:16), followed by 2:14, so it is sung as in the custom range, not as the last verse of item 1's Shishi
  (LEV2:7-2:13). The same shape as b154's EXO26:25-26:26 and T'rumah~9. Without item 2 the floor pins go red on Vayikra~4 (4 tests).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody 688 of 846 before
  (a clean checkout of origin/main a4f785a, after b154) -> 693 of 846 after (+5, the request's 688 -> 693; on this branch).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-15 reference batch 156: verify plan phase 2, five readings whole in Common Melody (speech; shots/b156, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53248. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b156-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 25-Nov.-2025..4-Jan.-2028.
Items 1, 2, 3, 5 opened from the row and line b156-N-picker.png shows (the Details pane = our tabs; b156-N-top.png = the tab row);
Triennial items: the row selected first, then the cycle dropdown. Item 4 as b64: Custom readings, type Torah, Rishon only
(b156-4-dialog0.png / -dialog.png), opened as "Customized reading" with one tab "Exo. 25:33-25:34" (b156-4-opened.png). Goldens
tests/fixtures/golden/b156-*.txt (SHA256SUMS: 39 lines, all OK, every file listed); gate tests/corpus/speak-b156.test.ts. Capture
day 2026-12-15 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Rosh Hashanah 12-Sep-2026 > "Shabbat Rosh Hashanah Day 1-Standard Melody" (GEN21:1-21:34 in seven, Maftir NUM29:1-29:6) | 8 | 0..2020 | 78,399 | byte for byte |
| 2 | Vayeira 31-Oct-2026 (Triennial year 3) > "Shabbat Triennial year 3" (GEN21:1-22:24, Shvii = Maftir GEN22:20-22:24) | 8 | 0..3385 | 132,415 | byte for byte |
| 3 | T'rumah 21-Feb-2026 (Triennial year 1) > "Shabbat Triennial year 1" (EXO25:1-25:40, Maftir EXO25:37-25:40) | 8 | 0..2034 | 78,272 | byte for byte |
| 4 | Custom Torah, Rishon = EXO25:33-25:34 | 1 | 0..141 | 5,395 | byte for byte |
| 5 | Va'eira 17-Jan-2026 (Triennial year 1) > "Shabbat Triennial year 1" (EXO6:2-7:7, Maftir EXO7:5-7:7) | 8 | 0..2084 | 81,163 | byte for byte |
- All five byte for byte at the first run, each the size the request predicted. No rule.
- Item 1 and R-MAFTIR-SPECIAL-DAY (b152 item 1): this line has its own Maftir in the data; with the rule off it opens the same eight
  tabs and Details and sings the same string (pinned), while the Reform Svc 2 Standard line still loses its Maftir off (the rule's
  one change, unchanged).
- Picker: each row's groups exactly as shown on its cycle year (Rosh Hashanah's list scrolled as b152-1 showed it; Vayeira's two
  haftarot "Haftarah: Most Ashkenazim" and "Haftarah: Sephardim and Frankfurt a.M."; T'rumah: "Shabbat afternoon (T'tazaveh)", the
  original's spelling); each Details pane (Rosh Hashanah's headed by the line alone) and tab row; the left list's rows around each
  (Va'etchanan to Sukkot 2026; V'zot Hab'rachah to Tol'dot 2026; Sh'mot to Vayakhel+P'kudei 2026, for items 3 and 5); the default
  range; each Triennial line only on its own cycle year. Item 4: the custom dialog's types and slots, Rishon only, "Customized
  reading"; EXO25:33-25:34 straddles item 3's Shishi (EXO25:31-25:33) and Sh'vi'i (EXO25:34-25:40).
- Pinned equal (not reds): four neighbour lines are reference goldens and ours sings each byte for byte: Rosh Hashanah "Rosh
  Hashanah-Standard Melody (Reform Svc 2-B'reisheet)" (b152-1) and "Rosh Hashanah Day 2-Standard Melody" (b150-2), T'rumah year 2
  (b154-3) and year 3 (b148-5).
- Reds (speak-b156): each golden against Spiro and Binder; item 1 against the Day 1 Holiday Melody line, the Reform Svc 2 Standard
  line, Day 2 Standard and Vayeira year 3 (item 2, the same Gen 21 opening); items 2, 3, 5 against the row's other two cycle years
  and its Annual line (T'rumah: "Shabbat: Shlishi at Exodus 26:1"), and the same year's line of a neighbouring row (Vayeira: Lech
  L'cha and Chayei Sarah; T'rumah: Mishpatim "Shabbat Triennial year 1: Shabbat Shekalim" and T'tzaveh "...: Shabbat Zachor";
  Va'eira: Sh'mot and Bo); item 4 against EXO25:33-25:35, EXO25:32-25:34 and EXO25:33-25:33. A one-byte change of every call. The
  gate itself was seen red on a sabotage (item 2's golden, one byte flipped: 3 failing tests), then restored (23 of 23 green).
- Validation index regenerated on main after b155 (45c96d6): 1037 of 1037 offered readings verified, by capture 682 -> 683
  (catalogue 1075 of 1075, by capture 715 -> 716); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole
  in Common Melody: 13 more index entries (860 -> 873): the four lines captured (Rosh Hashanah~3, Vayeira~6, T'rumah~5, Va'eira~2,
  each Verified by capture) with their date-specific Maftir rows (T'rumah~5~m17, ~m21, ~m24, Va'eira~2~m12), Rosh Hashanah~1 (Day
  1-Standard Melody on a weekday: Gen 21:1-34 in five, Maftir Num 29:1-6), and T'rumah~6 (year 1 on Shabbat Rosh Chodesh: Shishi
  EXO25:31-25:40, Maftir NUM28:9-28:15) with its ~m17, ~m21, ~m24, where Exo 25:33 is inside Shishi, sung as in the custom range
  (item 4). The custom range EXO25:33-25:34 is Verified by its own capture (2 of 2). Floor pins and the custom-range list
  (mobile-validation.test.ts, red on main's index: 7 tests; green on this one). No older test relied on these readings being
  unverified in Common Melody.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody 693 of 846 before
  (a clean checkout of origin/main 45c96d6, after b155) -> 699 of 846 after (+6, the request's 693 -> 699; on this branch).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-15 reference batch 157: verify plan phase 2, three readings whole in Common Melody (speech; shots/b157, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53267. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b157-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 25-Nov.-2025..4-Jan.-2028.
Each item opened from the row and line b157-N-picker.png shows (the Details pane = our tabs; b157-N-top.png = the tab row); item 3:
the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b157-*.txt (SHA256SUMS: 22 lines, all OK); gate
tests/corpus/speak-b157.test.ts. Capture day 2026-12-15 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Tisha B'Av 23-Jul-2026 > "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody" (JER8:13-9:23), Melody = Common Melody, Eichah Melody = Spiro (default) | 1 | 0..2101 | 80,183 | byte for byte |
| 2 | B'har+B'chukotai 9-May-2026 > "Shabbat" (LEV25:1-27:34, Maftir LEV27:32-27:34) | 8 | 0..7467 | 291,366 | byte for byte |
| 3 | Sh'lach 13-Jun-2026 (Triennial year 3) > "Shabbat Triennial year 3" (NUM15:8-15:41, Shvii = Maftir NUM15:37-15:41) | 8 | 0..2092 | 81,089 | byte for byte |
- All three byte for byte at the first run, each the size the request predicted. No rule.
- Item 1, What you hear (b157-1-style.png): TWO melody boxes, "Melody:" (set to Common Melody) and "Eichah" over "Melody:" (left on
  its default, Ashkenazic - Spiro). The desktop HearPanel shows the same two boxes with the same names and defaults (melodyRowTypes
  Haftarah + Eichah, auxLabel "Eichah Melody:", the Eichah TYPE's default Spiro): pinned in speak-b157. Items 2 and 3 show one box,
  as ours does. The mobile reader has ONE melody chip and sings the aux runs in the Eichah default (Spiro) with no way to change it:
  a picker/UI gap, not a sung one, filed as tt-l860 (not cheap: a second list, a profile field and its share-link encoding).
- Item 1, which verses the "Eichah Melody" box governs in this capture: Jer 8:13-9:21 (32 verses) in Spiro; the last two, Jer
  9:22-23, in the "Melody" box's Common Melody (STANDARD_ENDS 'JER8:13-9:23', b110 1's split). Those two keep Common Melody's notes
  and lengths but are sung at the AUX-PITCH T (events.ts, R-EICHAH-T), a fifth above the all-Common-Melody call (Jer 9:22 starts at
  329 Hz where that call has 220); b110 1 (Weisberg) compared equal with the pitch in. Red: without the aux melody, and with the
  Eichah box on Rosen/JTS (only 8:13-9:21 change). The golden equals b25-3c (the same line, default Haftarah melody = Common Melody,
  an aliyah-mode Play) up to the last verse end; the toolbar Play adds its closing mark "[:index mark 2101][JH<978,>-]".
- Picker: each row's groups exactly as shown; each Details pane and tab row ("Section 1 / Jer. 8:13-9:23"; Lev. and Num. tabs); the
  left list's rows around each (D'varim to Ha'azinu 2026; Pesach to Sh'lach 2026; B'har+B'chukotai to Mattot+Masei 2026); the default
  range on the capture day; Sh'lach's year-3 line only on year 3, B'har+B'chukotai's Annual "Shabbat" only on Annual.
- Pinned equal (not a red): B'har+B'chukotai year 3 is a reference golden (b137-9) and ours sings it byte for byte.
- Reds (speak-b157): each golden against Spiro and Binder; item 1 against the Shacharit "Standard Melody" line, the Minchah
  Ashkenazim haftarah and D'varim's "Haftarah - Eichah Melody"; item 2 against its Triennial years 1/2/3 and Emor's and B'midbar's
  "Shabbat"; item 3 against years 1/2 and Annual and B'ha'alotcha's and Korach's year 3. A one-byte change of every call. The gate
  itself was seen red on a sabotage (STANDARD_ENDS Jer last 2 -> 1, and item 3's golden one byte flipped: 5 failing tests), then
  restored (17 of 17 green).
- Validation index regenerated on main after b156 (d6b5f38, merged into this branch): 1037 of 1037 offered readings verified, by
  capture 683 -> 685 (catalogue 1075 of 1075, by capture 716 -> 718); verses 10914 unchanged; no index entry lost a verse in any style.
  Readings whole in Common Melody: 5 more index entries (873 -> 878): the three lines captured (Tisha B'Av~3, 33 -> 34 of 34;
  B'har+B'chukotai; Sh'lach~6), and B'har and B'chukotai "Shabbat" in the years they are read apart. Floor pins (mobile-validation.test.ts):
  red on main's index (6 tests), green on this one. One older red relied on the Eichah-melody line being unverified in Common Melody
  (the b110 block): moved to Spiro.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody 699 of 846 before
  (a clean checkout of origin/main d6b5f38, after b156) -> 704 of 846 after (+5, the request's 699 -> 704; on this branch).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-15 reference batch 158: verify plan phase 2, four Triennial readings whole in Common Melody (speech; shots/b158, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53313. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b158-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. Each item opened from the row and line
b158-N-picker.png shows (the Details pane = our tabs; b158-N-top.png = the tab row); the row selected first, then the cycle dropdown.
Goldens tests/fixtures/golden/b158-*.txt (SHA256SUMS: 29 lines, all OK, every file listed); gate tests/corpus/speak-b158.test.ts.
CAPTURE DAY: the run crossed midnight into 2026-12-16 (README: "Captured 15/16-Dec-2026"), but every picker shot shows the default
range 25-Nov.-2025..4-Jan.-2028, which is 2026-12-15's (2026-12-16's is 26-Nov.-2025..5-Jan.-2028, a day later at both ends): each
shot is pinned against the range it shows, on 2026-12-15 (pinned, not the clock), and 2026-12-16's range is pinned as a red.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Sh'lach 13-Jun-2026 (Triennial year 1) > "Shabbat Triennial year 1" (NUM13:1-14:7, Maftir NUM14:5-14:7) | 8 | 0..2055 | 79,846 | byte for byte |
| 2 | Mattot+Masei 11-Jul-2026 (Triennial year 3) > "Shabbat Triennial year 3" (NUM33:50-36:13, Maftir NUM36:10-36:13) | 8 | 0..4809 | 187,266 | byte for byte |
| 3 | D'varim 18-Jul-2026 (Triennial year 3) > "Shabbat Triennial year 3" (DEU2:31-3:22, Maftir DEU3:20-3:22) | 8 | 0..2148 | 82,854 | byte for byte |
| 4 | T'tzaveh 20-Feb-2027 (Triennial year 1) > "Shabbat Triennial year 1" (EXO27:20-28:30, Maftir EXO28:28-28:30) | 8 | 0..2201 | 84,860 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted (the reference's size match confirmed byte for byte). No rule.
- Picker: each row's groups exactly as shown on its cycle year (Mattot+Masei's haftarot "Haftarah: Most Ashkenazim" and "Haftarah:
  Sephardim"; D'varim's "Haftarah - Eichah Melody" and "Haftarah - Standard melody"); each Details pane and tab row; the left list's
  rows around each (B'har+B'chukotai to Mattot+Masei 2026; B'ha'alotcha to Eikev 2026; D'varim to Ha'azinu 2026, D'varim the first
  row under its book header; B'shalach to Purim 2027); the default range; each Triennial line only on its own cycle year.
- Pinned equal (not reds): three neighbour lines are reference goldens and ours sings each byte for byte: Sh'lach year 3 (b157-3),
  D'varim year 2 (b153-5), T'tzaveh 2027 year 2 (b151-4).
- Reds (speak-b158): each golden against Spiro and Binder; against the row's other two cycle years and its Annual "Shabbat"; and the
  same year's line of the row before and after (Sh'lach: B'ha'alotcha and Korach; Mattot+Masei: Pinchas and D'varim; D'varim:
  Mattot+Masei and Va'etchanan; T'tzaveh: T'rumah 2027 and Ki Tissa 2027). A one-byte change of every call. The gate itself was
  seen red on a sabotage (item 2's golden, one byte flipped: 3 failing tests), then restored (17 of 17 green).
- Validation index regenerated on the merge of main after b160 (ef4f46f; b157, b159 and b160 landed while this gate ran):
  1037 of 1037 offered readings verified, by capture 688 -> 691 (catalogue 1075 of 1075, by capture 721 -> 724); verses 10914
  unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 8 more index entries (887 -> 895): the four
  lines captured (Sh'lach~2, Mattot+Masei~12, D'varim~7, T'tzaveh~2, each Verified by capture) with their date-specific Maftir rows
  (Mattot+Masei~12~m16, T'tzaveh~2~m11), and Masei~6 (year 3 in the years Masei is read apart: the same tabs, sung as in item 2)
  with its ~m13. Sh'lach's Annual "Shabbat" is still not whole (years 1 and 3 leave Num 14:8-15:7; pinned). Floor pins
  (mobile-validation.test.ts): red on main's index (5 tests), green on this one. No older test relied on these readings being
  unverified in Common Melody.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-15): readings Verified in Common Melody 704 of 846 measured
  before b159 (a clean checkout of origin/main 0d758d0, after b157; 709 on this branch before the b159 merge, +5, the request's
  704 -> 709); 708 of 846 before on main after b159 (a clean checkout of origin/main 1a44d7f) -> 713 of 846 on the merge with b159
  (+5). b160 (ef4f46f) landed after these measurements; not re-measured on the merge with it.
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-16 reference batch 159: verify plan phase 2, four readings whole in Common Melody (speech; shots/b159, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53391. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b159-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora unless stated, the default range
26-Nov.-2025..5-Jan.-2028 (range-default.png); item 1 "+ year" once from a fresh picker before any row, 19-Dec.-2026..27-Jan.-2029
(range1.png, pixel-equal to the 14-Dec reference). Each item opened from the row and line b159-N-picker.png shows (the Details pane =
our tabs; b159-N-top.png = the tab row); Triennial items: the row selected first, then the cycle dropdown. Goldens
tests/fixtures/golden/b159-*.txt (SHA256SUMS: 32 lines, all OK); gate tests/corpus/speak-b159.test.ts. Capture day 2026-12-16
(pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Chukkat 1-Jul-2028 (+1y) > "Haftarah" (JUD11:1-11:33) | 1 | 0..2009 | 78,723 | byte for byte |
| 2 | In Israel, Balak 27-Jun-2026 (Triennial year 3) > "Shabbat Triennial year 3" (NUM23:27-25:9, Shvii = Maftir NUM25:7-25:9) | 8 | 0..2077 | 80,584 | byte for byte |
| 3 | B'reisheet 10-Oct-2026 (Triennial year 3) > "Shabbat Triennial year 3" (GEN5:1-6:8, Maftir GEN6:5-6:8) | 8 | 0..2072 | 79,959 | byte for byte |
| 4 | Lech L'cha 24-Oct-2026 (Triennial year 1) > "Shabbat Triennial year 1" (GEN12:1-13:18, Maftir GEN13:16-13:18) | 8 | 0..2148 | 83,529 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- Picker: each row's groups exactly as shown (B'reisheet's haftarah line "Haftarah: Shabbat Erev Rosh Chodesh"); each Details pane
  and tab row ("Section 1 / Jud. 11:1-11:33"; Num. and Gen. tabs); the left list's rows around each (Korach to R'eh 2028; In Israel
  Rosh Chodesh Sivan to Rosh Chodesh Av 2026, Chukkat and Balak apart, while Diaspora reads Chukkat+Balak on 27-Jun-2026; V'zot
  Hab'rachah to Tol'dot 2026); each Triennial line only on its own year; Chukkat's Annual "Shabbat" only on Annual.
- Ranges: the default range on 2026-12-16 is 26-Nov.-2025..5-Jan.-2028 (it moved a day from 2026-12-15); the +1 year range is
  19-Dec.-2026..27-Jan.-2029 in ours on 2026-12-14, on b149's day 2026-12-15 and on 2026-12-16, as the reference saw (shifted ranges do
  not move daily, b149's finding). Red: offsets -1, 0, 2 give other ranges; Chukkat 1-Jul-2028 is not in the default range.
- Pinned equal (not reds): Balak year 1 and year 2 (In Israel 2026) are reference goldens b129-6 and b141-2; B'reisheet years 1 and 2 are
  b154-5 and b151-1; Noach year 3 is b150-1; Vayeira year 1 is b111-2: ours sings each byte for byte. Item 1's "Haftarah" line sings
  the same string on Chukkat 23-Jun-2029 (Diaspora) and In Israel 20-Jun-2026 and 1-Jul-2028.
- Reds (speak-b159): each golden against Spiro and Binder; item 1 against Korach 2028's "Haftarah: Shabbat Rosh Chodesh", Balak
  2028's "Haftarah" and Chukkat+Balak 2026's "Haftarah"; items 2-4 against their other cycle years and Annual and the Triennial line
  of the row before and/or after. A one-byte change of every call. The gate itself was seen red on two sabotages (item 3's golden one
  byte flipped: 3 failing tests; item 4's Annual neighbour replaced by its own line: 1 failing test), then restored (23 of 23 green).
- Validation index regenerated on main after b157 (0d758d0; b158 had not landed): 1037 of 1037 offered readings verified, by
  capture 685 -> 687 (catalogue 1075 of 1075, by capture 718 -> 720); verses 10914 unchanged; no index entry lost a verse in any
  style. Readings whole in Common Melody: 4 more index entries (878 -> 882): the four lines captured (Chukkat haftarah 0 -> 33 of 33,
  Balak~25 35 -> 38, B'reisheet~4 35 -> 40, Lech L'cha~2 13 -> 38). Floor pins (mobile-validation.test.ts): red on main's index
  (4 tests), green on this one. No older test relied on these being unverified in Common Melody.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 704 of 846 before
  (a clean checkout of origin/main 0d758d0, after b157, before b158) -> 708 of 846 after (+4, the request's gain; it predicted
  709 -> 713 assuming b158 had landed).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-16 reference batch 160: verify plan phase 2, four readings whole in Common Melody (speech; shots/b160, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53399. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b160-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 26-Nov.-2025..5-Jan.-2028.
Each item opened from the row and line b160-N-picker.png shows (the Details pane = our tabs; b160-N-top.png = the tab row);
Triennial items: the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b160-*.txt (SHA256SUMS: 29 lines,
all OK, every file listed); gate tests/corpus/speak-b160.test.ts. Capture day 2026-12-16 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Rosh Hashanah 12-Sep-2026 > "Haftarah Rosh Hashanah Day 1" (1SA1:1-2:10) | 1 | 0..2045 | 79,596 | byte for byte |
| 2 | Nitzavim+Vayeilech 5-Sep-2026 (Triennial year 3) > "Shabbat Triennial year 3" (DEU31:7-31:30, R'vi'i and Chamishi share 31:22, Shvii = Maftir DEU31:28-31:30) | 8 | 0..2246 | 86,609 | byte for byte |
| 3 | Shoftim 15-Aug-2026 (Triennial year 1) > "Shabbat Triennial year 1" (DEU16:18-18:5, Maftir DEU18:3-18:5) | 8 | 0..2264 | 87,213 | byte for byte |
| 4 | Sh'mini 11-Apr-2026 (Triennial year 1) > "Shabbat Triennial year 1" (LEV9:1-10:11, Shvii = Maftir LEV10:8-10:11) | 8 | 0..2197 | 85,534 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b160-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: item 1's list scrolled to its haftarah lines (the run from "Shabbat Rosh Hashanah Day 1-Holiday Melody" to the list's last
  line, "Haftarah: Haftarh Rosh Hashanah Day 2 (Alt: Isaiah 55:6)"), the same on every cycle; items 2-4 each row's groups exactly as
  shown; each Details pane and tab row ("Section 1 / 1Sa. 1:1-2:10"; Deu. and Lev. tabs); the left list's rows around each
  (Va'etchanan to Sukkot 2026; Pesach to Sh'lach 2026); the default range on the capture day; each Triennial line only on its own
  cycle year.
- Pinned equal (not reds): the Day 1 haftarah's Nehemiah alternative (b140-2) and Shoftim year 2 (b154-2) are reference goldens and ours
  sings each byte for byte.
- Reds (speak-b160): each golden against Spiro and Binder; item 1 against the Nehemiah alternative, the Day 2 haftarah and
  Nitzavim+Vayeilech's haftarah; item 2 against years 1/2 and Annual and Ki Tavo's and Ha'azinu's year 3; item 3 against years 2/3
  and Annual and R'eh's and Ki Teitzei's year 1; item 4 against years 2/3 and Annual, Tzav's year 1 and Tazria+M'tzora's year 1
  (Shabbat Rosh Chodesh). No other cycle year sings the same string as a golden. A one-byte change of every call. The gate itself
  was seen red on a sabotage (item 3's golden one byte flipped: 3 failing tests), then restored (17 of 17 green).
- Validation index regenerated on main after b159 (1a44d7f, merged into this branch): 1037 of 1037 offered readings verified, by
  capture 687 -> 688 (catalogue 1075 of 1075, by capture 720 -> 721; the other three lines were already verified by a capture of the reading in another melody);
  verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 5 more index entries (882 -> 887):
  the four lines captured (Rosh Hashanah~12 0 -> 38 of 38, Nitzavim+Vayeilech~6 22 -> 24, Shoftim~2 17 -> 30, Sh'mini~2 16 -> 35) and
  Sh'mini year 1 with its date-specific Maftir row (~m12, 38 -> 57). Floor pins (mobile-validation.test.ts): red on main's index
  (5 tests), green on this one. One older red relied on the Day 1 haftarah being unverified in Common Melody (the b111 block): moved
  to Spiro.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 708 of 846 before
  (a clean checkout of origin/main 1a44d7f, after b159; b158 not yet landed) -> 712 of 846 after (+4, the request's gain; it predicted
  713 -> 717 assuming b158 and b159 had landed). (On 0d758d0, before b159, the same count was 704.)
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-16 reference batch 161: verify plan phase 2, four readings whole in Common Melody (speech; shots/b161, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53401. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b161-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 26-Nov.-2025..5-Jan.-2028.
Each item opened from the row and line b161-N-picker.png shows (the Details pane = our tabs; b161-N-top.png = the tab row);
Triennial items: the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b161-*.txt (SHA256SUMS: 29 lines,
all OK); gate tests/corpus/speak-b161.test.ts. Capture day 2026-12-16 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Vaychi 3-Jan-2026 (Triennial year 3) > "Shabbat Triennial year 3" (GEN49:27-50:26, Maftir GEN50:23-50:26) | 8 | 0..2224 | 86,110 | byte for byte |
| 2 | Vayeira 31-Oct-2026 > "Haftarah: Most Ashkenazim" (2KI4:1-4:37) | 1 | 0..2055 | 80,663 | byte for byte |
| 3 | Nasso 30-May-2026 (Triennial year 1) > "Shabbat Triennial year 1" (NUM4:21-5:10, Maftir NUM5:8-5:10) | 8 | 0..2253 | 87,256 | byte for byte |
| 4 | Emor 2-May-2026 (Triennial year 1) > "Shabbat Triennial year 1" (LEV21:1-22:16, Shvii = Maftir LEV22:13-22:16) | 8 | 0..2229 | 86,448 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b161-N-style.png): one melody box, set to Common Melody, for every item (no aux melody).
- Picker: each row's groups exactly as shown (Vayeira's two haftarah lines "Haftarah: Most Ashkenazim" and "Haftarah: Sephardim and
  Frankfurt a.M."; Nasso's two Weekday lines "Weekday (Num 4:21-4:33)" and "Weekday (Num 4:21-4:37)"); each Details pane and tab
  row ("Section 1 / 2Ki. 4:1-4:37"; Gen., Num. and Lev. tabs); the left list's rows around each (Vayeitzei 2025 to B'shalach 2026;
  V'zot Hab'rachah to Tol'dot 2026; B'har+B'chukotai to Mattot+Masei 2026; Pesach to Sh'lach 2026); the default range on the
  capture day; each Triennial line only on its own cycle year; Vayeira's Annual "Shabbat" only on Annual. Red: In Israel there is
  no Nasso row on 30-May-2026.
- Pinned equal (not reds): Vaychi year 1 and year 2 are reference goldens b152-3 and b146-5; Vayeira's Sephardim haftarah is b147-3;
  Chayei Sarah 2026's haftarah (the row after) is b153-4: ours sings each byte for byte.
- Reds (speak-b161): each golden against Spiro and Binder; item 1 against years 1/2 and Annual and Vayigash's and Sh'mot's year 3;
  item 2 against the Sephardim line and Lech L'cha's and Chayei Sarah's haftarah; item 3 against years 2/3 and Annual and B'midbar's
  and B'ha'alotcha's year 1; item 4 against years 2/3 and Annual and Acharei+K'doshim's and B'har+B'chukotai's year 1. No other
  cycle year sings the same string as a golden. A one-byte change of every call. The gate itself was seen red on two sabotages in
  one run (item 2's golden one byte flipped: 2 failing tests; item 4's Annual neighbour replaced by its own line: 1 failing test),
  then restored (20 of 20 green).
- Validation index regenerated on main after b158 and b160 (68ab9ab, this branch's base): 1037 of 1037 offered readings verified, by
  capture 691 -> 692 (catalogue 1075 of 1075, by capture 724 -> 725; the other three lines were already verified by a capture of the
  reading in another melody); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 4
  more index entries (895 -> 899): the four lines captured (Vaychi~6 10 -> 33 of 33, Vayeira~10 22 -> 37, Nasso~2 17 -> 39, Emor~2
  37 -> 40); also Vaychi "Shabbat" 54 -> 72 of 85 and Nasso "Shabbat" 96 -> 117 of 176 in Common Melody. Floor pins
  (mobile-validation.test.ts): red on main's index (5 tests: four b161 pins and the Nasso "Shabbat" pin), green on this one. Older tests that relied on these
  readings' state: the b94 and b111 blocks' reds on Vayeira~10 being unverified / not whole in Common Melody moved to Spiro; the
  exact pin on Nasso "Shabbat" (Partly verified, 96 verses) updated to 117 (b161 3 adds 21 verses of Num 4:21-5:10).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 717 of 846 before
  (a clean checkout of origin/main 68ab9ab, after b158, b159 and b160) -> 721 of 846 after (+4, exactly the request's 717 -> 721).
  (Measured on the way, as earlier bases landed: 708 on 1a44d7f, 712 on ef4f46f before b158, and 716 on this branch then.)
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-17 reference batch 177: verify plan phase 2, four readings whole in Common Melody (speech; shots/b177, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53516. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b177-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings. The run crossed midnight UTC: items 1-3 (Diaspora) were
captured on 2026-12-17, default range 27-Nov.-2025..6-Jan.-2028; item 4 (In Israel) just after midnight, so its picker shows the
2026-12-18 default range 28-Nov.-2025..7-Jan.-2028; each shot is pinned to its own day. Items 2-4 opened from the row and line
b177-N-picker.png shows (the Details pane = our tabs; b177-N-top.png = the tab row); Triennial items: the row selected first, then
the cycle dropdown. Item 1 as b171-3: Readings > Custom readings, type Torah, Rishon = DEU1:28-1:28 and nothing else
(b177-1-dialog0.png / -dialog.png), unnamed, not saved, opened as "Customized reading" (b177-1-opened.png: one tab Deu. 1:28-1:28).
Goldens tests/fixtures/golden/b177-*.txt (SHA256SUMS: 32 lines, all OK); gate tests/corpus/speak-b177.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Custom Torah, Rishon = DEU1:28-1:28 | 1 | 0..93 | 3,551 | byte for byte |
| 2 | Noach 17-Oct-2026 (Triennial year 1) > "Shabbat Triennial year 1" (GEN6:9-8:14, Maftir GEN8:12-8:14) | 8 | 0..3103 | 119,878 | byte for byte |
| 3 | Va'eira 17-Jan-2026 (Triennial year 3) > "Shabbat Triennial year 3" (EXO8:16-9:35, Maftir EXO9:33-9:35) | 8 | 0..3184 | 123,543 | byte for byte |
| 4 | In Israel: Pesach 2-Apr-2026 > 8-Apr-2026 > "Israel - Intermed. Day 1" (LEV22:26-23:8, LEV23:9-23:14, LEV23:15-23:44, NUM28:19-28:25) | 4 | 0..3163 | 123,015 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b177-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown (Noach's two haftarah lines "Most Ashkenazim" and "Sephardim and Chabad"; Va'eira's
  one; Pesach In Israel: the eight Torah lines "Israel - Day 1 (Weekday)" .. "Shabbat afternoon (Sh'mini)" and the first five
  haftarah lines, the list scrolling past them); each Details pane and tab row (Gen., Exo., and Lev./Num. tabs: item 4 has four,
  Rishon, Sheini, Shlishi, Maftir); the left list's rows around each (Fast of Gedalia to Vayeira 2026; Sh'mot to Vayakhel+P'kudei
  2026; In Israel, Mishpatim to Sh'mini 2026, with the Pesach row "2-Apr-2026 > 8-Apr-2026"; book headers left out); the default
  range on each capture day (red: the other day, the day before, offsets -1 and +1; the Diaspora list's Pesach row ends 9-Apr and
  has no Israel line); each Triennial line only on its own cycle year (year 1 / year 3), item 4's holiday line on every cycle.
- Item 1's dialog: type Torah, the eight slots, Rishon set and nothing else, opened as "Customized reading".
- Pinned equal (not reds): nine neighbour lines are reference goldens and ours sings each byte for byte: Noach year 3 (b150-1),
  B'reisheet and Lech L'cha 2026 year 1 (b154-5, b159-4), Noach "Shabbat" in Idelsohn (b107-3); Va'eira years 1 and 2 (b156-5,
  b168-2), Sh'mot 2026 year 3 (b165-1), Va'eira "Shabbat" in Idelsohn (b105-3); Pesach 2026 "Diaspora - Intermed. Day 4" (b84-3).
- Reds (speak-b177): each golden against Spiro and Binder; items 2-3 against the other two cycle years, Annual and the rows before
  and after on their own year (B'reisheet / Lech L'cha 2026; Sh'mot / Bo 2026); item 4 against Israel Day 1, Intermed. Days 2 and
  3, and the Diaspora Day 2 (the same verses in five), Intermed. Days 1, 2 and 4 (no line of the Pesach row, in either location
  or any cycle, sings item 4's string but its own); item 1 against custom ranges a verse longer or shorter (DEU1:28-1:29,
  DEU1:27-1:28, DEU1:27-1:27, DEU1:29-1:29). A one-byte change of every call. The gate itself was seen red on a sabotage (item 3's
  golden one byte flipped: 3 failing tests), then restored (18 of 18 green).
- syllables-shewa-psalms (the AX-coda scan): none of the four goldens adds an entry. speak-b84, b105, b107, b150, b154, b156,
  b159, b165, b168, b174, b175, b176, syllables-golden, syllables-qamats-psalms, verify-plan-captured, the golden-scanning corpus
  tests (instr-b63, prayers-speak, speak-b40/b57/b58/b59/b62/b65, speak-tutor), last-fix, mobile-info, mobile-info-play,
  mobile-info-stats, mobile-validation and mobile-validation-index green on the new index (32 files, 1402 passed).
- Validation index regenerated on main after b176 (5151302, merged into this branch): 1037 of 1037 offered readings verified, by
  capture 725 -> 727 (catalogue 1075 of 1075, by capture 758 -> 760: Noach year 1 was already whole by capture in Idelsohn,
  b107-3); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 6 more index entries
  (983 -> 989): the three lines captured (Noach~2 14 -> 52 of 52, Va'eira~6 0 -> 48, Pesach~17 57 -> 59), Noach year 1's and
  Va'eira year 3's date-specific Maftir rows (Noach~2~m13 21 -> 59, Va'eira~6~m12 7 -> 55), and D'varim~3 ("Shabbat Triennial year
  1", the line the plan named) 46 -> 47 of 47: its Chamishi DEU1:22-1:28 ends on item 1's verse (credited by verses: our call sings
  1:28 there as the custom range does). Also Noach "Shabbat" 38 -> 74 of 153 and Va'eira "Shabbat" 63 -> 105 of 121 in Common
  Melody (still partial). DEU1:28-1:28 added to the pinned custom-range list (Verified by capture, 1 of 1). Floor pins
  (mobile-validation.test.ts): red on main's index (8 tests: the custom-range list and 7 of the b177 block), green on this one. No older test needed moving (the CM pins on these
  readings were all "not verified" on other lines; the Idelsohn pins on Noach~2 and Va'eira~6 are unchanged).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 781 of 846 before
  (a clean checkout of origin/main 5151302, after b174, b175 and b176) -> 785 of 846 after (+4, exactly the request's 781 -> 785).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-17 reference batch 176: verify plan phase 2, three readings whole in Common Melody (speech; shots/b176, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53511. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b176-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. Capture day 2026-12-17, the default range
27-Nov.-2025..6-Jan.-2028. Each opened from the row and line b176-N-picker.png shows (the Details pane = our tabs; b176-N-top.png =
the tab row); Triennial items: the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b176-*.txt
(SHA256SUMS: 22 lines, all OK); gate tests/corpus/speak-b176.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | R'eh 8-Aug-2026 (Triennial year 3) > "Shabbat Triennial year 3" (DEU15:1-16:17, Shvii and Maftir both DEU16:13-16:17) | 8 | 0..3104 | 119,545 | byte for byte |
| 2 | Pinchas 4-Jul-2026 (Triennial year 1) > "Shabbat Triennial year 1" (NUM25:10-26:51, Maftir NUM26:48-26:51) | 8 | 0..3067 | 118,937 | byte for byte |
| 3 | D'varim 18-Jul-2026 (Annual) > "Shabbat - Sheni at v1:11" (DEU1:1-3:22, Kohen DEU1:1-1:10, Levi DEU1:11-1:21) | 8 | 0..6768 | 263,522 | byte for byte |
- All three byte for byte at the first run, each the size the request predicted. No rule.
- Item 1's request listed DEU16:13-16:17 twice: b176-1-picker.png's Details (Shvii and Maftir) and b176-1-top.png (Sh'vi'i and
  Maftir, Deu. 16:13-16:17) both show it, and ours opens the same eight tabs.
- What you hear (b176-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown (R'eh: "Shabbat afternoon (Shoftim)"; Pinchas: "Haftarah: After 17th of Tammuz";
  D'varim: "Shabbat", "Shabbat - Sheni at v1:11", the two haftarah melodies); each Details pane and tab row (Deu. and Num. tabs);
  the left list's rows around each (Va'etchanan to Sukkot 2026; Pinchas to Nitzavim+Vayeilech 2026, D'varim's book header left
  out); the range on 2026-12-17 (red: the day before; offsets -1, +1, -2, +2); items 1-2's lines only on their own cycle year,
  item 3's only on Annual.
- Pinned equal (not reds): seven neighbour lines are reference goldens and ours sings each byte for byte: R'eh 2026 year 1 (b172-1),
  Eikev 2026 year 3 (b169-4), Shoftim 2026 year 3 (b165-3); Pinchas "Shabbat" in Idelsohn (b116-1); D'varim "Shabbat" in
  Idelsohn (b92-5), D'varim 2026 years 2 and 3 (b153-5, b158-3).
- Reds (speak-b176): each golden against Spiro and Binder; items 1-2 against the other two cycle years, Annual, and the rows before
  and after on the same year (Eikev / Shoftim 2026; Chukkat+Balak / Mattot+Masei 2026); item 3 against D'varim "Shabbat" (the same
  verses, other aliyah breaks: not the same string), years 2 and 3, and Mattot+Masei / Va'etchanan 2026 "Shabbat". A one-byte
  change of every call. The gate itself was seen red on a sabotage (item 2's golden one byte flipped, in a copy read through
  TT_EVIDENCE_DIR: the positive control, the BYTE GATE and the one-byte red check failed, 3 of 14) and green on the committed
  goldens (14 passed).
- syllables-shewa-psalms (the AX-coda scan): none of the three goldens adds an entry.
- Validation index regenerated on main after b175 (40a6403, merged into this branch): 1037 of 1037 offered readings verified, by
  capture 724 -> 725 (catalogue 1075 of 1075, by capture 757 -> 758); verses 10914 unchanged; no index entry lost a verse in any
  style. Readings whole in Common Melody: 5 more index entries (978 -> 983): the three lines captured (R'eh~6 37 -> 40 of 40,
  Pinchas~2 13 -> 60, D'varim~1 54 -> 105), R'eh~6~m10 (year 3's date-specific Maftir row, 44 -> 47) and D'varim "Shabbat"
  (56 -> 105 of 105: the same verses as item 3, sung the same way); also D'varim~3 9 -> 46 of 47, Pinchas "Shabbat" 77 -> 121 of
  168 and R'eh "Shabbat" 74 -> 75 of 126 in Common Melody, still partial. Floor pins (mobile-validation.test.ts): red on main's
  index (5 tests; the sixth, "neighbours not captured stay partial", holds on both), green on this one. No older test needed moving. syllables-golden, syllables-qamats-psalms,
  syllables-shewa-psalms, instr-b63, prayers-speak, speak-b40/57/58/59/62/65, speak-tutor, speak-b172..b175,
  verify-plan-captured, last-fix, mobile-info and mobile-validation-index green on the new index.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 777 of 846
  before (a clean checkout of origin/main 40a6403, after b175) -> 781 of 846 after (+4, exactly the request's 777 -> 781).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-17 reference batch 175: verify plan phase 2, three readings whole in Common Melody (speech; shots/b175, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53504. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b175-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. Capture day 2026-12-17, the default range
27-Nov.-2025..6-Jan.-2028. Each opened from the row and line b175-N-picker.png shows (the Details pane = our tabs; b175-N-top.png =
the tab row); Triennial items: the row selected first, then the cycle dropdown; item 3's option list scrolled down to its haftarah
lines. Goldens tests/fixtures/golden/b175-*.txt (SHA256SUMS: 22 lines, all OK); gate tests/corpus/speak-b175.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Eikev 1-Aug-2026 (Triennial year 2) > "Shabbat Triennial year 2" (DEU9:4-10:11, Shvii and Maftir DEU10:9-10:11) | 8 | 0..2964 | 115,026 | byte for byte |
| 2 | Vayishlach 6-Dec-2025 (Triennial year 1) > "Shabbat Triennial year 1" (GEN32:4-33:20, Maftir GEN33:18-33:20) | 8 | 0..2960 | 114,509 | byte for byte |
| 3 | Yom Kippur 21-Sep-2026 > "Haftarah: Minchah (Jonah)" (JON1:1-4:11 + MIC7:18-7:20) | 2 | 0..2812 | 109,662 | byte for byte |
- All three byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b175-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux; item 3 Haftarah).
- Picker: items 1-2's groups exactly as shown (Vayishlach's haftarah lines "Haftarah: (Obadiah 1:1-1:21)" and "Haftarah: (Hosea
  11:7-12:12-some Ashkenazim)"); item 3's list from its first visible line (Minchah-Standard Melody (Many Congregations)) to its
  end (Haftarah: Minchah (Jonah)); each Details pane (item 3: "Reading section 1: JON1:1-4:11", "Reading section 2: MIC7:18-7:20")
  and tab row (Deu., Gen., and Jon. / Mic. tabs); the left list's rows around each (Va'etchanan to Sukkot 2026; Vayeitzei 2025 to
  B'shalach 2026; book headers left out); the default range on 2026-12-17 (red: the day before, offsets -1 and +1); items 1-2's
  lines only on their own cycle year.
- Pinned equal (not reds): six neighbour lines are reference goldens and ours sings each byte for byte: Eikev 2026 years 1 and 3
  (b173-2, b169-4), Eikev "Shabbat afternoon (R'eh)" (b138-1); Vayishlach 2025 years 2 and 3 (b174-1, b173-3); Yom Kippur "Haftarah: Shacharit"
  (b138-3). And item 3's own line in Binder is the reference's b113-2 byte for byte (a second melody of the same reading).
- Reds (speak-b175): each golden against Spiro and Binder; items 1-2 against the other two cycle years, Annual, the row's afternoon
  line and the rows before and after on the same year (Va'etchanan / R'eh 2026; Vayeitzei / Vayeishev 2025); item 3 against
  "Haftarah: Shacharit", "Haftarah: Shacharit - Alternate" and "Minchah-Standard Melody (Many Congregations)". A one-byte change of
  every call. The gate itself was seen red on a sabotage (item 2's golden one byte flipped at byte 3000, in a copy read through TT_EVIDENCE_DIR: 3 failing tests, its
  positive control, its BYTE GATE and the one-byte red check), and green on the committed goldens (15 passed).
- syllables-shewa-psalms (the AX-coda scan): none of the three goldens adds an entry.
- Validation index regenerated on main after b174 (b711fe1, merged into this branch): 1037 of 1037 offered readings verified, by
  capture 723 -> 724 (catalogue 1075 of 1075, by capture 756 -> 757; Vayishlach~2 was already whole by capture in Idelsohn and Yom
  Kippur~21 in Binder, b113-2); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody:
  3 more index entries (975 -> 978), exactly the three lines captured (Eikev~4 0 -> 37 of 37, Vayishlach~2 25 -> 50, Yom Kippur~21
  3 -> 51); also Eikev "Shabbat" 67 -> 99 of 111 and Vayishlach "Shabbat" 126 -> 150 of 153 in Common Melody. Floor pins
  (mobile-validation.test.ts): red on main's index (5 tests), green on this one. One older test relied on the Jonah haftarah
  being unverified in Common Melody (mobile-validation, the b113 red "a capture credits its own melody only"): moved to Spiro,
  still unverified there. syllables-golden, syllables-qamats-psalms, syllables-shewa-psalms, verify-plan-captured, speak-b113,
  speak-b138, speak-b169, speak-b173, speak-b174, last-fix, mobile-info, mobile-info-play, mobile-info-stats and mobile-validation-index green
  on the new index.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 774 of 846 before
  (a clean checkout of origin/main b711fe1, after b173 and b174) -> 777 of 846 after (+3, exactly the request's 774 -> 777).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK. last-fix.json unchanged (no rule).
## 2026-12-17 reference batch 174: verify plan phase 2, three Triennial year 2 readings whole in Common Melody (speech; shots/b174, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53496. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b174-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. Capture day 2026-12-17, the default range
27-Nov.-2025..6-Jan.-2028. Each item opened from the row and line b174-N-picker.png shows (the Details pane = our tabs;
b174-N-top.png = the tab row); the row selected first, then the cycle dropdown "Triennial reading - year 2". Goldens
tests/fixtures/golden/b174-*.txt (SHA256SUMS: 22 lines, all OK); gate tests/corpus/speak-b174.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Vayishlach 6-Dec-2025 (Triennial year 2) > "Shabbat Triennial year 2" (GEN34:1-35:15, Shvii and Maftir GEN35:12-35:15) | 8 | 0..2766 | 107,549 | byte for byte |
| 2 | Nasso 30-May-2026 (Triennial year 2) > "Shabbat Triennial year 2" (NUM5:11-6:27, Shvii and Maftir NUM6:22-6:27) | 8 | 0..2882 | 112,341 | byte for byte |
| 3 | Sh'mot 10-Jan-2026 (Triennial year 2) > "Shabbat Triennial year 2" (EXO3:1-4:17, Maftir EXO4:14-4:17) | 8 | 0..2968 | 114,903 | byte for byte |
- All three byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b174-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown (Vayishlach's two haftarah lines "(Obadiah 1:1-1:21)" and "(Hosea 11:7-12:12-some
  Ashkenazim)"; Nasso's two weekday lines "(Num 4:21-4:33)" and "(Num 4:21-4:37)"; Sh'mot's "Ashkenazim" and "Sephardim"
  haftarot); each Details pane and tab row (Gen., Num. and Exo. tabs); the left list's rows around each (Vayeitzei 2025 to
  B'shalach 2026, Vayeitzei the range's first row; B'har+B'chukotai to Mattot+Masei 2026; Sh'mot to Vayakhel+P'kudei 2026; book
  headers left out); the default range on 2026-12-17 (red: the day before, and offsets -1 and +1); each line only on cycle year 2.
- Pinned equal (not reds): twelve neighbour lines are reference goldens and ours sings each byte for byte: Vayeitzei 2025 year 2
  (b115-2), Vayishlach year 3 (b173-3), Vayishlach "Shabbat" in Idelsohn (b110-2); Nasso year 1 (b161-3), B'midbar and B'ha'alotcha 2026 year 2 (b164-2,
  b163-3), Nasso "Shabbat" in Idelsohn (b112-1); Sh'mot years 1 and 3 (b169-1, b165-1), Vaychi and Va'eira 2026 year 2 (b146-5,
  b168-2), Sh'mot "Shabbat" in Idelsohn (b106-4).
- Reds (speak-b174): each golden against Spiro and Binder; each against the other two cycle years, Annual and the rows before and
  after on year 2 (Vayeitzei / Vayeishev 2025; B'midbar / B'ha'alotcha 2026; Vaychi / Va'eira 2026). A one-byte change of every
  call. The gate itself was seen red on a sabotage (item 2's golden one byte flipped, in a copy read through TT_EVIDENCE_DIR: 3
  failing tests), and green on the committed goldens (14 passed).
- syllables-shewa-psalms (the AX-coda scan): none of the three goldens adds an entry.
- Validation index regenerated on main after b173 (c877f3d, merged into this branch): 1037 of 1037 offered readings verified, by
  capture 720 -> 723 (catalogue 1075 of 1075, by capture 753 -> 756); verses 10914 unchanged; no index entry lost a verse in any
  style. Readings whole in Common Melody: 3 more index entries (972 -> 975): the three lines captured (Vayishlach~4 40 -> 46 of 46,
  Nasso~4 0 -> 48, Sh'mot~4 0 -> 39); also Nasso "Shabbat" 117 -> 159 of 176 and Sh'mot "Shabbat" 76 -> 110 of 124 in Common
  Melody (still partial). Floor pins (mobile-validation.test.ts): red on main's index (7 tests: the Nasso "Shabbat" count and 6 of
  the b174 block), green on this one. No older test needed moving (the Nasso and Sh'mot "Shabbat" Common Melody reds stay partial).
  speak-b173, syllables-golden, syllables-qamats-psalms, syllables-shewa-psalms, verify-plan-captured, last-fix, mobile-info,
  mobile-info-play, mobile-info-stats and mobile-validation-index green on the new index.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 771 of 846 before
  (a clean checkout of origin/main c877f3d, after b173) -> 774 of 846 after (+3, exactly the request's 771 -> 774).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-17 reference batch 173: verify plan phase 2, three readings whole in Common Melody (speech; shots/b173, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53487. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b173-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. Capture day 2026-12-17. Item 1: "+ year"
once from a fresh picker, 19-Dec.-2026..27-Jan.-2029 (range1.png, the range header before any row was touched, AE 0 against
range-ref-plus1y.png, itself AE 0 against b159's +1y crop and AE 456 against the -2y crop); items 2-3 in the default range
27-Nov.-2025..6-Jan.-2028. Each opened from the row and line b173-N-picker.png shows (the Details pane = our tabs; b173-N-top.png =
the tab row); Triennial items: the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b173-*.txt
(SHA256SUMS: 24 lines, all OK); gate tests/corpus/speak-b173.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Balak 8-Jul-2028 (Annual, +1 year) > "Shabbat" (NUM22:2-25:9, Maftir NUM25:7-25:9) | 8 | 0..5891 | 230,024 | byte for byte |
| 2 | Eikev 1-Aug-2026 (Triennial year 1) > "Shabbat Triennial year 1" (DEU7:12-9:3, Maftir DEU9:1-9:3) | 8 | 0..2779 | 107,617 | byte for byte |
| 3 | Vayishlach 6-Dec-2025 (Triennial year 3) > "Shabbat Triennial year 3" (GEN35:16-36:43, Shvii and Maftir GEN36:40-36:43) | 8 | 0..2695 | 104,545 | byte for byte |
- All three byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b173-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown; each Details pane and tab row (Num., Deu. and Gen. tabs); the left list's rows around
  each (Korach to R'eh 2028 at +1 year; Va'etchanan to Sukkot 2026; Vayeitzei 2025 to B'shalach 2026; book headers left out); the
  ranges on 2026-12-17 (red: the day before; offsets -1 / +1 for the default, 0 / +2 / -2 for +1 year; Balak 8-Jul-2028 is not in
  the default range); item 1's "Shabbat" only on Annual, items 2-3's lines only on their own cycle year.
- Pinned equal (not reds): seven neighbour lines are reference goldens and ours sings each byte for byte: Balak 2028 year 1 (b129-6),
  Chukkat 1-Jul-2028 "Shabbat" (b147-2), Pinchas "Shabbat" in Idelsohn (b116-1); Eikev 2026 year 3 (b169-4), R'eh 8-Aug-2026 year 1
  (b172-1), Eikev "Shabbat" in Idelsohn (b109-2); Vayishlach "Shabbat" in Idelsohn (b110-2), Vayeitzei 29-Nov-2025 year 3 (b166-1).
  Not pinned: b141-2 and b159-2 (Balak years 2 and 3 In Israel) read other verses than the Diaspora 2028 lines (first differing
  marks 1 and 0), so they are not neighbours of item 1.
- Reds (speak-b173): each golden against Spiro and Binder; item 1 against the three cycle years and Chukkat / Pinchas 2028
  "Shabbat"; items 2-3 against the other two cycle years, Annual, and the rows before and after on the same year (Va'etchanan /
  R'eh 2026; Vayeitzei / Vayeishev 2025). A one-byte change of every call. The gate itself was seen red on a sabotage (item 2's
  golden one byte flipped, in a copy read through TT_EVIDENCE_DIR: the positive control, the BYTE GATE and the one-byte red check failed; a fourth, the pinned-equal test, failed only because that copy predated b172-1), and green on the committed goldens (14 passed).
- syllables-shewa-psalms (the AX-coda scan): none of the three goldens adds an entry.
- Validation index regenerated on main after b172 (1156c06, merged into this branch): 1037 of 1037 offered readings verified, by
  capture 718 -> 720 (catalogue 1075 of 1075, by capture 751 -> 753; Balak~1 and Vayishlach~6 were already whole by capture in
  Idelsohn); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 4 more index entries
  (968 -> 972): the three lines captured (Balak~1 98 -> 104 of 104, Eikev~2 23 -> 38, Vayishlach~6 52 -> 57) and Chukkat+Balak~4
  (year 3, 51 -> 53: its Balak verses as item 1 sings them); also Chukkat+Balak "Shabbat" 180 -> 186 of 191 and Eikev "Shabbat"
  55 -> 67 of 111 in Common Melody. Floor pins (mobile-validation.test.ts): red on main's index (5 tests), green on this one. One
  older test relied on Balak "Shabbat" being unverified in Common Melody (mobile-validation, the b159 block's "neighbours not
  captured stay as they were"): moved to Spiro, still unverified there. syllables-golden, syllables-qamats-psalms,
  syllables-shewa-psalms, instr-b63, prayers-speak, speak-b40/57/58/59/62/65, speak-tutor, speak-b159, speak-b172,
  verify-plan-captured, last-fix, mobile-info and mobile-validation-index green on the new index.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 767 of 846 before
  (a clean checkout of origin/main 1156c06, after b172) -> 771 of 846 after (+4, exactly the request's 767 -> 771). On e63dc8d, before b172 landed, "before" measured 764.
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK. last-fix.json unchanged (no rule).

## 2026-12-17 reference batch 172: verify plan phase 2, three Triennial readings whole in Common Melody (speech; shots/b172, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53481. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b172-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. Capture day 2026-12-17, the default range
27-Nov.-2025..6-Jan.-2028. Each item opened from the row and line b172-N-picker.png shows (the Details pane = our tabs;
b172-N-top.png = the tab row); the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b172-*.txt
(SHA256SUMS: 22 lines, all OK); gate tests/corpus/speak-b172.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | R'eh 8-Aug-2026 (Triennial year 1) > "Shabbat Triennial year 1" (DEU11:26-12:28, Shvii and Maftir DEU12:26-12:28) | 8 | 0..2733 | 106,093 | byte for byte |
| 2 | B'midbar 16-May-2026 (Triennial year 1) > "Shabbat Triennial year 1" (NUM1:1-1:54, Maftir NUM1:52-1:54) | 8 | 0..2706 | 105,547 | byte for byte |
| 3 | Sh'lach 13-Jun-2026 (Triennial year 2) > "Shabbat Triennial year 2" (NUM14:8-15:7, Shvii and Maftir NUM15:4-15:7) | 8 | 0..2664 | 103,367 | byte for byte |
- All three byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b172-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown (B'midbar's two afternoon lines "Shabbat afternoon (Nasso: Num 4:21-4:33)" and
  "(Nasso: Num 4:21-4:37)", its haftarah line "Haftarah: Shabbat Erev Rosh Chodesh"); each Details pane and tab row (Deu. and Num.
  tabs); the left list's rows around each (Va'etchanan to Sukkot 2026; B'har+B'chukotai to Mattot+Masei 2026; book headers left
  out); the default range on 2026-12-17 (red: the day before, and offsets -1 and +1); each Triennial line only on its own cycle year.
- Pinned equal (not reds): ten neighbour lines are reference goldens and ours sings each byte for byte: R'eh "Shabbat afternoon
  (Shoftim)" (b138-2), Shoftim 2026 year 1 (b160-3); B'midbar year 2 (b164-2), its two afternoon lines (b130-6, b132-1), Nasso 2026
  year 1 (b161-3); Sh'lach years 1 and 3 (b158-1, b157-3), its afternoon line (b134-3), Korach 2026 year 2 (b169-2).
- Reds (speak-b172): each golden against Spiro and Binder; each against the other two cycle years, Annual, the row's afternoon
  line(s) and the rows before and after on its own year (Eikev / Shoftim 2026; B'har+B'chukotai / Nasso 2026; B'ha'alotcha /
  Korach 2026). A one-byte change of every call. The gate itself was seen red on a sabotage (item 2's golden one byte flipped, in a
  copy read through TT_EVIDENCE_DIR: 3 failing tests), and green on the committed goldens (14 passed).
- Validation index regenerated on main after b171 (e63dc8d, merged into this branch): 1037 of 1037 offered readings verified, by
  capture 717 -> 718 (catalogue 1075 of 1075, by capture 750 -> 751; R'eh~2, B'midbar~2 and Sh'lach~4 were already whole by a capture in
  other styles, Binder and Idelsohn); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common
  Melody: 4 more index entries (964 -> 968): the three lines captured (R'eh~2 17 -> 35 of 35, B'midbar~2 19 -> 54, Sh'lach~4
  0 -> 45) and R'eh~2~m10 (24 -> 42); also R'eh "Shabbat" 59 -> 74 of 126, R'eh~0~m10 66 -> 81 of 133, B'midbar "Shabbat"
  59 -> 91 of 159 and Sh'lach "Shabbat" 65 -> 105 of 119 in Common Melody. Floor pins (mobile-validation.test.ts): red on main's
  index (5 tests), green on this one. One older test relied on R'eh year 1 being unverified in Common Melody (mobile-validation,
  the b108 red "a capture credits its own melody only"): moved to Spiro, still unverified there. speak-b130, b132, b134, b138,
  b157, b158, b160, b161, b164, b169, b170, b171, syllables-golden, syllables-qamats-psalms, syllables-shewa-psalms,
  verify-plan-captured, last-fix, mobile-info, mobile-info-play, mobile-info-stats and mobile-validation-index green on the new index.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 764 of 846 before
  (a clean checkout of origin/main e63dc8d, after b171) -> 767 of 846 after (+3, exactly the request's 764 -> 767). On bde6cda, before b171 landed, the
  same three captures measured 759 -> 762.
## 2026-12-17 reference batch 171: verify plan phase 2, four readings whole in Common Melody (speech; shots/b171, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53478. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b171-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. Capture day 2026-12-17, the default range
27-Nov.-2025..6-Jan.-2028. Items 1, 2, 4 opened from the row and line b171-N-picker.png shows (the Details pane = our tabs;
b171-N-top.png = the tab row); Triennial items: the row selected first, then the cycle dropdown. Item 3 as b64: Custom readings,
type Torah, Rishon only = LEV4:21-4:22 (b171-3-dialog0.png / -dialog.png), opened as "Customized reading" (b171-3-opened.png, one
tab Lev. 4:21-4:22). Goldens tests/fixtures/golden/b171-*.txt (SHA256SUMS: 32 lines, all OK); gate tests/corpus/speak-b171.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Chayei Sarah 7-Nov-2026 (Triennial year 2) > "Shabbat Triennial year 2" (GEN24:10-24:52, Shvii and Maftir GEN24:50-24:52) | 8 | 0..2654 | 102,755 | byte for byte |
| 2 | Vayikra 21-Mar-2026 (Triennial year 2) > "Shabbat Triennial year 2" (LEV3:1-4:26, Maftir LEV4:24-4:26) | 8 | 0..2707 | 105,646 | byte for byte |
| 3 | Custom Torah, Rishon = LEV4:21-4:22 (across item 2's Shishi/Sh'vi'i boundary) | 1 | 0..131 | 5,038 | byte for byte |
| 4 | Korach 20-Jun-2026 (Annual) > "Shabbat" (NUM16:1-18:32, Maftir NUM18:30-18:32) | 8 | 0..6025 | 234,841 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b171-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown; each Details pane and tab row (Gen., Lev. and Num. tabs); the left list's rows
  around each (V'zot Hab'rachah to Tol'dot 2026; Ki Tissa to B'har+B'chukotai 2026; B'har+B'chukotai to Mattot+Masei 2026; book
  headers left out); the default range on 2026-12-17 (red: the day before, and -1 / +1 year); items 1-2's line only on cycle year 2,
  item 4's "Shabbat" only on Annual. The custom dialog: type Torah, the eight slots, only Rishon set; "Customized reading".
- Pinned equal (not reds): eleven neighbour lines are reference goldens and ours sings each byte for byte: Chayei Sarah years 1 and 3
  (b154-1, b150-5), Tol'dot 2026 year 2 (b162-2), Chayei Sarah "Shabbat" in Idelsohn (b94-4); Vayikra years 1 and 3 (b155-1,
  b166-3), Tzav 2026 year 2 (b151-2); Korach years 2 and 3 (b169-2, b167-5), Korach "Shabbat" and Sh'lach "Shabbat" in Idelsohn
  (b95-2, b100-1; item 4's own line in another melody, not its golden).
- Reds (speak-b171): each golden against Spiro and Binder; items 1-2 against the other two cycle years, Annual and the rows before
  and after on year 2 (Vayeira / Tol'dot 2026; Vayikra's row before, Vayakhel+P'kudei, is Shabbat HaChodesh with no plain year-2
  line, so Tzav only); item 4 against the three cycle years and Sh'lach / Chukkat+Balak "Shabbat"; item 3 against LEV4:21-4:23,
  LEV4:20-4:22, LEV4:21-4:21 and LEV4:22-4:22. A one-byte change of every call. The gate itself was seen red on a sabotage
  (item 2's golden one byte flipped, in a copy read through TT_EVIDENCE_DIR: 3 failing tests), and green on the committed
  goldens (19 passed).
- syllables-shewa-psalms (the AX-coda scan): none of the four goldens adds an entry.
- Validation index regenerated on main after b170 (e11305b, this branch's base): 1037 of 1037 offered readings verified, by capture
  715 -> 717 (catalogue 1075 of 1075, by capture 748 -> 750; Korach "Shabbat" was already whole by capture in Idelsohn, b95-2);
  verses 10914 unchanged; no index entry lost a verse in any style. LEV4:21-4:22 added to the captured custom ranges. Readings whole
  in Common Melody: 9 more index entries (955 -> 964): Chayei Sarah~4 0 -> 43 of 43, Vayikra~6 0 -> 43 (and ~m15), Korach 78 -> 95
  (and ~0~m11), Korach~2 (year 1, inside item 4) 42 -> 50 (and ~m11), and Vayikra~7 (year 2 on Shabbat Rosh Chodesh, Shishi
  LEV4:13-4:26) 7 -> 50 of 50 (and ~m15): Lev 4:21-22 sit inside its Shishi, sung so by item 3, not by item 2 (where 4:21 closes
  Shishi). Also Chayei Sarah "Shabbat" 56 -> 94 of 105 and Vayikra "Shabbat" 61 -> 100 of 111 in Common Melody. Floor pins
  (mobile-validation.test.ts): red on main's index (8 tests: the custom-range list and 7 of the b171 block), green on this one. One older test relied on Korach "Shabbat" being
  unverified in Common Melody (the b95 block's "a capture credits its own melody only"): its red moved to Schubert, still uncaptured.
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 759 of 846 before
  (a clean checkout of origin/main e11305b, after b170) -> 764 of 846 after (+5, exactly the request's 759 -> 764).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).

## 2026-12-17 reference batch 170: verify plan phase 2, four readings whole in Common Melody (speech; shots/b170, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53475. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b170-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. Capture day 2026-12-17; items 1-3 in the
default range 27-Nov.-2025..6-Jan.-2028, item 4 after "- year" twice from a fresh picker, 16-Dec.-2023..24-Jan.-2026 (range4.png,
pixel-equal to range-ref-minus2y.png). Each item opened from the row and line b170-N-picker.png shows (the Details pane = our tabs;
b170-N-top.png = the tab row); Triennial items: the row selected first, then the cycle dropdown. Goldens
tests/fixtures/golden/b170-*.txt (SHA256SUMS: 30 lines, all OK); gate tests/corpus/speak-b170.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Sh'mini 11-Apr-2026 > "Haftarah: Most Ashkenazim" (2SA6:1-7:17) | 1 | 0..2429 | 94,993 | byte for byte |
| 2 | Lech L'cha 24-Oct-2026 (Triennial year 2) > "Shabbat Triennial year 2" (GEN14:1-15:21, Shvii and Maftir GEN15:17-15:21) | 8 | 0..2588 | 100,794 | byte for byte |
| 3 | Vayigash 27-Dec-2025 (Triennial year 1) > "Shabbat Triennial year 1" (GEN44:18-45:27, Maftir GEN45:25-45:27) | 8 | 0..2597 | 100,514 | byte for byte |
| 4 | K'doshim 11-May-2024 (Triennial year 3, -2 years) > "Shabbat Triennial year 3" (LEV19:23-20:27, Maftir LEV20:25-20:27) | 8 | 0..2644 | 102,500 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b170-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux; item 1 Haftarah).
- Picker: each row's groups exactly as shown (Sh'mini's two haftarah lines; K'doshim 2024's four, among them the unprefixed
  "Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)"); each Details pane and tab row (2Sa., Gen. and Lev. tabs); the
  left list's rows around each (Pesach to Sh'lach 2026; V'zot Hab'rachah to Tol'dot 2026; Vayeitzei 2025 to B'shalach 2026;
  M'tzora to B'ha'alotcha 2024; book headers left out); the default range on 2026-12-17 (red: the day before) and the -2 range (red:
  -1 and -3; K'doshim 2024 not in the default range); each Triennial line only on its own cycle year.
- Pinned equal (not reds): item 1 is on every cycle year's list and sings the same string there. Seven neighbour lines are reference
  goldens and ours sings each byte for byte: Sh'mini "Haftarah: Chabad and Sephardim" (b146-4); Lech L'cha years 1 and 3 (b159-4,
  b169-3); Vayigash years 2 and 3 (b148-3, b164-3), Vaychi 2026 year 1 (b152-3); K'doshim 2024 Annual "Shabbat" (b134-6).
- Reds (speak-b170): each golden against Spiro and Binder; item 1 against Sh'mini's other haftarah line, Pesach's "Haftarah: Pesach
  Day 8" and Tazria+M'tzora's "Haftarah: Shabbat Rosh Chodesh"; items 2-4 against the other two cycle years, Annual and the rows
  before and after on their own year (Noach / Vayeira 2026; Vayeishev 2025 / Vaychi 2026, Mikeitz 2025 being Shabbat Chanukah with
  no plain year-1 line; Acharei / Emor 2024). A one-byte change of every call. The gate itself was seen red on a sabotage (item 3's
  golden one byte flipped, in a copy read through TT_EVIDENCE_DIR: 3 failing tests), and green on the committed goldens (18 passed).
- Validation index regenerated on main after b169 (174a897, this branch's base): 1037 of 1037 offered readings verified, by capture
  714 -> 715 (catalogue 1075 of 1075, by capture 747 -> 748; Sh'mini~10, Vayigash~2 and K'doshim~10 were already whole by a capture
  in other styles, Rosowsky and Idelsohn); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in
  Common Melody: 5 more index entries (950 -> 955): the four lines captured (Sh'mini~10 18 -> 40 of 40, Lech L'cha~4 0 -> 45,
  Vayigash~2 13 -> 44, K'doshim~10 40 -> 42) and K'doshim~10~m20 (47 -> 49); also Lech L'cha "Shabbat" 72 -> 112 of 126 and
  Vayigash "Shabbat" 62 -> 92 of 106 in Common Melody. Floor pins (mobile-validation.test.ts): red on main's index (5 tests), green
  on this one. No older test relied on these readings being unverified in Common Melody (mobile-validation, mobile-validation-index,
  mobile-info, mobile-info-play, mobile-info-stats, last-fix, speak-b148, speak-b164, speak-b169 and speak-b170 green on the new
  index).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 755 of 846 before
  (a clean checkout of origin/main 174a897, after b169) -> 759 of 846 after (+4, exactly the request's 755 -> 759).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).
## 2026-12-17 reference batch 169: verify plan phase 2, four Triennial readings whole in Common Melody (speech; shots/b169, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53472. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b169-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. Capture day 2026-12-17, the default range
27-Nov.-2025..6-Jan.-2028. Each item opened from the row and line b169-N-picker.png shows (the Details pane = our tabs;
b169-N-top.png = the tab row); the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b169-*.txt
(SHA256SUMS: 29 lines, all OK); gate tests/corpus/speak-b169.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Sh'mot 10-Jan-2026 (Triennial year 1) > "Shabbat Triennial year 1" (EXO1:1-2:25, Maftir EXO2:23-2:25) | 8 | 0..2505 | 97,779 | byte for byte |
| 2 | Korach 20-Jun-2026 (Triennial year 2) > "Shabbat Triennial year 2" (NUM16:20-17:24, Shvii and Maftir NUM17:21-17:24) | 8 | 0..2555 | 99,161 | byte for byte |
| 3 | Lech L'cha 24-Oct-2026 (Triennial year 3) > "Shabbat Triennial year 3" (GEN16:1-17:27, Shvii and Maftir GEN17:24-17:27) | 8 | 0..2554 | 98,854 | byte for byte |
| 4 | Eikev 1-Aug-2026 (Triennial year 3) > "Shabbat Triennial year 3" (DEU10:12-11:25, Shvii and Maftir DEU11:22-11:25) | 8 | 0..2624 | 102,151 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b169-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown (Sh'mot's "Haftarah: Ashkenazim" and "Haftarah: Sephardim"; one "Haftarah" line for
  the other three); each Details pane and tab row (Exo., Num., Gen. and Deu. tabs); the left list's rows around each (Sh'mot to
  Vayakhel+P'kudei 2026; B'har+B'chukotai to Mattot+Masei 2026; V'zot Hab'rachah to Tol'dot 2026; Va'etchanan to Sukkot 2026; book
  headers left out); the default range on 2026-12-17 (red: the day before); each Triennial line only on its own cycle year.
- Pinned equal (not reds): seven neighbour lines are reference goldens and ours sings each byte for byte: Sh'mot year 3 (b165-1), Vaychi
  and Va'eira 2026 year 1 (b152-3, b156-5); Korach year 3 (b167-5); Lech L'cha year 1 (b159-4), Noach and Vayeira 2026 year 3
  (b150-1, b156-2).
- Reds (speak-b169): each golden against Spiro and Binder; against the other two cycle years, Annual and the rows before and after
  on their own year (Vaychi / Va'eira; Sh'lach / Chukkat+Balak; Noach / Vayeira; Va'etchanan / R'eh). No other cycle year sings
  the same string as a golden. A one-byte change of every call. The gate itself was seen red on a sabotage (item 2's golden one
  byte flipped, in a copy read through TT_EVIDENCE_DIR: 3 failing tests), and green on the committed goldens (17 passed).
- Validation index regenerated on main after b168 (72aae6b, this branch's base): 1037 of 1037 offered readings verified, by capture
  711 -> 714 (catalogue 1075 of 1075, by capture 744 -> 747; Sh'mot~2 was already verified by a capture of the reading, in
  Avery/Binder, Jacobson, Spiro and Weisberg); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in
  Common Melody: 5 more index entries (945 -> 950): the four lines captured (Sh'mot~2 17 -> 47 of 47, Korach~4 1 -> 40, Lech
  L'cha~6 0 -> 43, Eikev~6 0 -> 36) and Korach~4~m11 (8 -> 47); also Sh'mot "Shabbat" 48 -> 76 of 124, Korach "Shabbat" 43 -> 78
  of 95 (with ~0~m11 50 -> 85), Korach~2 14 -> 42 of 50 (~m11 21 -> 49), Lech L'cha "Shabbat" 34 -> 72 of 126, Eikev "Shabbat"
  23 -> 55 of 111 in Common Melody. Floor pins (mobile-validation.test.ts): red on main's index (5 tests), green on this one.
  No older test relied on these readings being unverified in Common Melody (mobile-validation, mobile-validation-index,
  mobile-info, mobile-info-play, mobile-info-stats, last-fix, speak-b168 and speak-b169 green on the new index: 664 passed,
  1 skipped).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 751 of 846 before
  (a clean checkout of origin/main 72aae6b, after b168) -> 755 of 846 after (+4, exactly the request's 751 -> 755).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).
## 2026-12-17 reference batch 168: verify plan phase 2, four Triennial readings whole in Common Melody (speech; shots/b168, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53470. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b168-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. Capture day 2026-12-17, the default range
27-Nov.-2025..6-Jan.-2028. Each item opened from the row and line b168-N-picker.png shows (the Details pane = our tabs;
b168-N-top.png = the tab row); the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b168-*.txt
(SHA256SUMS: 29 lines, all OK); gate tests/corpus/speak-b168.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Sh'mini 11-Apr-2026 (Triennial year 3) > "Shabbat Triennial year 3" (LEV11:1-11:47, Maftir LEV11:45-11:47) | 8 | 0..2454 | 96,091 | byte for byte |
| 2 | Va'eira 17-Jan-2026 (Triennial year 2) > "Shabbat Triennial year 2" (EXO7:8-8:15, Shvii and Maftir EXO8:12-8:15) | 8 | 0..2509 | 97,849 | byte for byte |
| 3 | Emor 2-May-2026 (Triennial year 3) > "Shabbat Triennial year 3" (LEV23:23-24:23, Maftir LEV24:21-24:23) | 8 | 0..2488 | 96,657 | byte for byte |
| 4 | B'ha'alotcha 6-Jun-2026 (Triennial year 1) > "Shabbat Triennial year 1" (NUM8:1-9:14, Maftir NUM9:12-9:14) | 8 | 0..2537 | 99,025 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b168-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown (Sh'mini with its two haftarah lines, Most Ashkenazim and Chabad and Sephardim); each
  Details pane and tab row (Lev., Exo. and Num. tabs); the left list's rows around each (Pesach to Sh'lach 2026 for items 1 and 3;
  Sh'mot to Vayakhel+P'kudei 2026; B'har+B'chukotai to Mattot+Masei 2026; book headers left out); the default range on 2026-12-17
  (reds: offsets -1/+1, the day before); each Triennial line only on its own cycle year.
- Pinned equal (not reds): eleven neighbour lines are reference goldens and ours sings each byte for byte: Sh'mini years 1 and 2 (b160-4,
  b164-1) and Tzav 2026 year 3 (b166-5); Va'eira year 1 (b156-5) and Bo 2026 year 2 (b167-4); Emor years 1 and 2 (b161-4, b165-2)
  and B'har+B'chukotai 2026 year 3 (b137-9); B'ha'alotcha year 2 (b163-3), Nasso and Sh'lach 2026 year 1 (b161-3, b158-1).
- Reds (speak-b168): each golden against Spiro, Binder and Avery/Binder; against the other two cycle years, Annual and the rows
  before and after on their own year (Tzav / Tazria+M'tzora "Shabbat Triennial year 3: Shabbat Rosh Chodesh"; Sh'mot / Bo;
  Acharei+K'doshim / B'har+B'chukotai; Nasso / Sh'lach). No other cycle year sings the same string as a golden. A one-byte change
  of every call. The gate itself was seen red on a sabotage (item 4's golden one byte flipped, in a copy read through
  TT_EVIDENCE_DIR: 3 failing tests), and green on the committed goldens (17 passed).
- Validation index regenerated on main after b167 (5ce0424, this branch's base): 1037 of 1037 offered readings verified, by capture
  708 -> 711 (catalogue 1075 of 1075, by capture 741 -> 744; B'ha'alotcha~2 was already verified by a capture of the reading, in
  Idelsohn); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 6 more index entries
  (939 -> 945): the four lines captured (Sh'mini~6 32 -> 47 of 47, Va'eira~4 0 -> 37, Emor~6 41 -> 45, B'ha'alotcha~2 27 -> 40) and
  Sh'mini~6~m12, Va'eira~4~m12; also Sh'mini "Shabbat" 68 -> 82 of 91, Va'eira "Shabbat" 32 -> 63 of 121, B'ha'alotcha "Shabbat"
  115 -> 127 of 136, and their date-specific Maftir rows. Floor pins (mobile-validation.test.ts): red on main's index (5 tests), green on this one.
  No older test relied on these readings being partly verified in Common Melody (mobile-validation, mobile-validation-index,
  mobile-info, mobile-info-play, mobile-info-stats, last-fix, speak-b167 and speak-b168 green on the new index: 663 passed,
  1 skipped).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 747 of 846 before
  (a clean checkout of origin/main 5ce0424, after b167) -> 751 of 846 after (+4, exactly the request's 747 -> 751).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).
## 2026-12-17 reference batch 167: verify plan phase 2, five readings whole in Common Melody (speech; shots/b167, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53466. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b167-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings. Capture day 2026-12-17: items 3-5 in the default range
27-Nov.-2025..6-Jan.-2028, Diaspora; item 1 In Israel, -year pressed 4 times from a fresh picker (range1.png:
11-Dec.-2021..20-Jan.-2024, AE 0 against range-ref-minus4y-israel.png). Items 1, 3, 4, 5 opened from the row and line
b167-N-picker.png shows (the Details pane = our tabs; b167-N-top.png = the tab row); Triennial items: the row selected first, then
the cycle dropdown. Item 2 as b64: Custom readings, type Torah, Rishon only = NUM33:3-33:4 (b167-2-dialog0.png / -dialog.png), opened
as "Customized reading" (one tab Num. 33:3-33:4, b167-2-opened.png). Goldens tests/fixtures/golden/b167-*.txt (SHA256SUMS: 41 lines,
all OK, every file listed); gate tests/corpus/speak-b167.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | In Israel: Mattot 23-Jul-2022 (Triennial year 2) > "Shabbat Triennial year 2" (NUM32:1-32:42, Maftir NUM32:39-32:42) | 8 | 0..2475 | 96,275 | byte for byte |
| 2 | Custom Torah, Rishon = NUM33:3-33:4 | 1 | 0..154 | 5,906 | byte for byte |
| 3 | Ki Tavo 29-Aug-2026 (Triennial year 2) > "Shabbat Triennial year 2" (DEU26:12-28:6, Maftir DEU28:4-28:6) | 8 | 0..2513 | 97,120 | byte for byte |
| 4 | Bo 24-Jan-2026 (Triennial year 2) > "Shabbat Triennial year 2" (EXO11:4-12:28, Maftir EXO12:25-12:28) | 8 | 0..2511 | 97,729 | byte for byte |
| 5 | Korach 20-Jun-2026 (Triennial year 3) > "Shabbat Triennial year 3" (NUM17:25-18:32, Maftir NUM18:30-18:32) | 8 | 0..2548 | 98,930 | byte for byte |
- All five byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b167-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown; each Details pane and tab row (Num., Deu. and Exo. tabs); the left list's rows around
  each (In Israel 2022: Sh'lach to Va'etchanan, Mattot and Masei apart; Va'etchanan to Sukkot 2026; Sh'mot to Vayakhel+P'kudei 2026;
  B'har+B'chukotai to Mattot+Masei 2026; book headers left out); the -4y In Israel range and the default range on 2026-12-17 (reds:
  offsets -3/-5 and -1/+1, the day before; Mattot 23-Jul-2022 is no row in the default range nor in the Diaspora at -4y); each
  Triennial line only on its own cycle year. Item 2: the custom dialog's types and slots, "Customized reading".
- Item 2 sits mid-aliyah in Mattot+Masei year 2 (Chamishi NUM33:1-33:10) and makes Mattot+Masei~10 whole in Common Melody (88 -> 91
  of 91, with ~10~m16). NUM33:3-33:4 added to the pinned custom-range list.
- Pinned equal (not reds): eight neighbour lines are reference goldens and ours sings each byte for byte: Mattot 2022 In Israel year 3
  (b150-6) and Annual "Shabbat" (b149-1), Ki Tavo year 1 (b162-3), Ki Teitzei 2026 year 2 (b153-3), Ki Tavo year 2 in Avery/Binder
  (b106a-2: item 3's own line in another melody), Bo year 1 (b164-4), Sh'lach and Chukkat+Balak 2026 year 3 (b157-3, b139-3).
- Reds (speak-b167): each golden against Spiro and Binder (item 3 also against its own line in Avery/Binder); items 1, 3, 4, 5
  against the other two cycle years, Annual and the rows before and after on their own year (Pinchas/Masei 2022 In Israel, Ki
  Teitzei/Nitzavim+Vayeilech 2026, Va'eira/B'shalach 2026, Sh'lach/Chukkat+Balak 2026); item 2 against NUM33:3-33:5, NUM33:2-33:4,
  NUM33:3-33:3 and NUM33:4-33:4. No other cycle year sings the same string as a golden. A one-byte change of every call. The gate
  itself was seen red on a sabotage (item 4's golden one byte flipped: 3 failing tests), then restored (green, 21 passed).
- Validation index regenerated on main after b166 (a74c083, this branch's base): 1037 of 1037 offered readings verified, by capture
  705 -> 708 (catalogue 1075 of 1075, by capture 738 -> 741; Ki Tavo~4 was already verified by a capture of the reading, in
  Avery/Binder and Binder Mod 2); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody:
  7 more index entries (932 -> 939): the four lines captured (Mattot~5 37 -> 42 of 42, Ki Tavo~4 14 -> 40, Bo~4 8 -> 35, Korach~6
  0 -> 36), Korach~6~m11, and Mattot+Masei~10 with ~10~m16 (item 2); also Bo "Shabbat" 70 -> 93 of 106, Ki Tavo "Shabbat" 26 -> 49
  of 122, Korach "Shabbat" 12 -> 43 of 95, and date-specific Maftir rows of P'kudei,
  Vayakhel, Vayakhel+P'kudei, Vayikra, Sh'mini and Tazria (0 -> most of their verses). Floor pins (mobile-validation.test.ts): red on main's index (7 tests),
  green on this one. One older red relied on a b167 reading being partly verified in Common Melody: b149's "Mattot's Triennial year 2 is not
  whole" (Mattot~5, made whole by item 1) moved to Mattot+Masei~6 (the combined Shabbat, 236 of 244). Then (mobile-validation,
  mobile-validation-index, mobile-info, mobile-info-play, mobile-info-stats, last-fix, speak-b166 and speak-b167 green on the new
  index, with speak-b149: 680 passed, 1 skipped).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 742 of 846 before
  (a clean checkout of origin/main a74c083, after b166) -> 747 of 846 after (+5, exactly the request's 742 -> 747).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK. last-fix.json unchanged (no rule).
## 2026-12-17 reference batch 166: verify plan phase 2, five readings whole in Common Melody (speech; shots/b166, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53462. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b166-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora. The run crossed midnight UTC: items 1-2 show
the default range 26-Nov.-2025..5-Jan.-2028 (2026-12-16), items 3 and 5 show 27-Nov.-2025..6-Jan.-2028 (2026-12-17); each is
pinned against its own day, the rows did not move. Items 1, 2, 3, 5 opened from the row and line b166-N-picker.png shows (the
Details pane = our tabs; b166-N-top.png = the tab row); Triennial items: the row selected first, then the cycle dropdown. Item 4
as b64: Custom readings, type Torah, Rishon only = LEV5:19-5:20 (b166-4-dialog0.png / -dialog.png), opened as "Customized
reading" (one tab Lev. 5:19-5:20, b166-4-opened.png). Goldens tests/fixtures/golden/b166-*.txt (SHA256SUMS: 39 lines, all OK,
every file listed); gate tests/corpus/speak-b166.test.ts.
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Vayeitzei 29-Nov-2025 (Triennial year 3) > "Shabbat Triennial year 3" (GEN31:17-32:3, Maftir GEN32:1-32:3) | 8 | 0..2452 | 95,299 | byte for byte |
| 2 | T'tzaveh 20-Feb-2027 (Triennial year 3) > "Shabbat Triennial year 3" (EXO29:19-30:10, Maftir EXO30:8-30:10) | 8 | 0..2521 | 97,466 | byte for byte |
| 3 | Vayikra 21-Mar-2026 (Triennial year 3) > "Shabbat Triennial year 3" (LEV4:27-5:26, Maftir LEV5:24-5:26) | 8 | 0..2542 | 98,210 | byte for byte |
| 4 | Custom Torah, Rishon = LEV5:19-5:20 | 1 | 0..32 | 1,407 | byte for byte |
| 5 | Tzav 28-Mar-2026 (Triennial year 3) > "Shabbat Triennial year 3" (LEV8:1-8:36, Maftir LEV8:33-8:36) | 8 | 0..2465 | 96,123 | byte for byte |
- All five byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b166-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown (Vayeitzei's four haftarah lines with their ranges in the label, "Haftarah: Most
  Ashkenazim (HOS12:13-14:10)" to "Haftarah: Chabad (HOS11:7-12:14)"; Tzav's "Haftarah: Shabbat HaGadol"); each Details pane and tab
  row (Gen., Exo. and Lev. tabs); the left list's rows around each (Vayeitzei, the range's first row, to B'shalach 2025-26; Rosh
  Chodesh Adar I to Rosh Chodesh Nisan 2027; Ki Tissa to B'har+B'chukotai 2026; book headers left out); each default range on its
  own capture day; each Triennial line only on its own cycle year. Item 4: the custom dialog's types and slots, "Customized reading".
- Item 4 straddles item 3's aliyah boundary (Shishi LEV5:17-5:19, Sh'vi'i LEV5:20-5:26), so it is sung differently from item 3 at
  those verses; it makes Vayikra~10 whole (year 3 on Shabbat Rosh Chodesh: Shishi LEV5:17-5:26, Maftir NUM28:9-28:15, where 5:19-20
  sit inside Shishi), as b155's LEV2:13-2:14 made Vayikra~4 whole. LEV5:19-5:20 added to the pinned custom-range list.
- Pinned equal (not reds): nine neighbour lines are reference goldens and ours sings each byte for byte: Vayeitzei year 2 (b115-2) and
  Annual "Shabbat" (m663-1) in Common Melody, Vayeitzei years 1 and 3 in Kreinces (b121-1, b111-3: item 1's own line in another
  melody), Vayikra year 1 (b155-1), T'tzaveh years 1 and 2 (b158-4, b151-4), Tzav years 1 and 2 (b153-1, b151-2).
- Reds (speak-b166): each golden against Spiro and Binder (item 1 also against its own line in Kreinces); items 1, 2, 5 against the
  other two cycle years, Annual and the rows before and after (Tol'dot/Vayishlach 2025, T'rumah/Ki Tissa 2027, Vayikra/Sh'mini
  2026) on year 3; item 3 against years 1/2, Annual and Tzav's year 3; item 4 against LEV5:19-5:21, LEV5:18-5:20, LEV5:19-5:19 and
  LEV5:20-5:20. No other cycle year sings the same string as a golden. A one-byte change of every call (item 4 at its middle). The
  gate itself was seen red on a sabotage (item 3's golden one byte flipped: 3 failing tests), then restored (green).
- Validation index regenerated on main after b165 (8525000, this branch's base): 1037 of 1037 offered readings verified, by
  capture 702 -> 705 (catalogue 1075 of 1075, by capture 735 -> 738; Vayeitzei~6 was already verified by a capture of the reading,
  in Kreinces); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 10 more index
  entries (922 -> 932): the four lines captured (Vayeitzei~6 36 -> 41 of 41, T'tzaveh~6 0 -> 38, Vayikra~9 0 -> 35, Tzav~6 1 -> 36),
  their date-specific Maftir rows (T'tzaveh~6~m11, Vayikra~9~m15, Tzav~6~m12, Tzav~6~m15) and Vayikra~10 7 -> 42 with ~10~m15; also
  T'tzaveh "Shabbat" 53 -> 87 of 101, Vayikra "Shabbat" 30 -> 61 of 111 and Tzav "Shabbat" 51 -> 83 of 97 in Common Melody. Floor
  pins (mobile-validation.test.ts): red on main's index (7 tests), green on this one. No older test relied on these readings being
  unverified in Common Melody (mobile-validation, mobile-validation-index, mobile-info, mobile-info-play,
  mobile-info-stats, last-fix and speak-b166 green on the new index: 636 passed, 1 skipped).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 737 of 846 before
  (a clean checkout of origin/main 8525000, after b165) -> 742 of 846 after (+5, exactly the request's 737 -> 742).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK. last-fix.json unchanged (no rule).
## 2026-12-16 reference batch 165: verify plan phase 2, four readings whole in Common Melody (speech; shots/b165, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53458. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b165-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 26-Nov.-2025..5-Jan.-2028.
Each item opened from the row and line b165-N-picker.png shows (the Details pane = our tabs; b165-N-top.png = the tab row);
Triennial items: the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b165-*.txt (SHA256SUMS: 29 lines,
all OK, every file listed); gate tests/corpus/speak-b165.test.ts. Capture day 2026-12-16 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Sh'mot 10-Jan-2026 (Triennial year 3) > "Shabbat Triennial year 3" (EXO4:18-6:1, Maftir EXO5:22-6:1) | 8 | 0..2399 | 92,924 | byte for byte |
| 2 | Emor 2-May-2026 (Triennial year 2) > "Shabbat Triennial year 2" (LEV22:17-23:22, Maftir LEV23:19-23:22) | 8 | 0..2424 | 94,093 | byte for byte |
| 3 | Shoftim 15-Aug-2026 (Triennial year 3) > "Shabbat Triennial year 3" (DEU19:14-21:9, Shvii and Maftir DEU21:7-21:9) | 8 | 0..2473 | 95,139 | byte for byte |
| 4 | Ki Tissa 27-Feb-2027 (Triennial year 1) > "Shabbat Triennial year 1" (EXO30:11-31:17, Maftir EXO31:15-31:17) | 8 | 0..2467 | 95,747 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b165-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown (Sh'mot's "Haftarah: Ashkenazim" and "Haftarah: Sephardim"; Ki Tissa's "Haftarah: Most
  Ashkenazim" and "Haftarah: Sephardim and Chabad"); each Details pane and tab row (Exo., Lev. and Deu. tabs); the left list's rows
  around each (Sh'mot to Vayakhel+P'kudei 2026; Pesach to Sh'lach 2026; Va'etchanan to Sukkot 2026; Rosh Chodesh Adar I to Rosh
  Chodesh Nisan 2027; book headers left out); the default range on the capture day; each Triennial line only on its own cycle year.
- Pinned equal (not reds): seven neighbour lines are reference goldens and ours sings each byte for byte: Vaychi 2026 year 3 (b161-1),
  Emor year 1 (b161-4), Shoftim years 1 and 2 (b160-3, b154-2), Ki Teitzei 2026 year 3 (b104-2), Ki Tissa year 3 (b117-2) and
  T'tzaveh 2027 year 1 (b158-4).
- Reds (speak-b165): each golden against Spiro and Binder; item 1 against years 1/2 and Annual and Vaychi's and Va'eira's year 3;
  item 2 against years 1/3 and Annual and Acharei+K'doshim's and B'har+B'chukotai's year 2; item 3 against years 1/2 and Annual and
  R'eh's and Ki Teitzei's year 3; item 4 against years 2/3 and Annual and T'tzaveh's year 1 and Vayakhel's "Shabbat Triennial year 1:
  Shabbat Shekalim". No other cycle year sings the same string as a golden. A one-byte change of every call. The gate itself was
  seen red on a sabotage (item 3's golden one byte flipped: 3 failing tests), then restored (17 of 17 green).
- Validation index regenerated on main after b164 (c7d87c5, this branch's base): 1037 of 1037 offered readings verified, by
  capture 699 -> 702 (catalogue 1075 of 1075, by capture 732 -> 735; Ki Tissa~2 was already verified by a capture of the reading,
  in Spiro); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 5 more index
  entries (917 -> 922): the four lines captured (Sh'mot~6 0 -> 38 of 38, Emor~4 37 -> 39, Shoftim~6 0 -> 37, Ki Tissa~2 42 -> 45)
  and Ki Tissa year 1's date-specific Maftir row (~2~m12, 64 -> 67); also Sh'mot "Shabbat" 15 -> 48 of 124 and Shoftim "Shabbat"
  52 -> 84 of 97 in Common Melody. Floor pins (mobile-validation.test.ts): red on main's index (5 tests), green on this one. No older test relied on these
  readings being unverified in Common Melody (mobile-validation, mobile-validation-index, mobile-info, mobile-info-play,
  mobile-info-stats, last-fix and speak-b165 green on the new index: 625 passed, 1 skipped).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 733 of 846 before
  (a clean checkout of origin/main c7d87c5, after b164) -> 737 of 846 after (+4, exactly the request's 733 -> 737).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).
## 2026-12-16 reference batch 164: verify plan phase 2, four readings whole in Common Melody (speech; shots/b164, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53450. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b164-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 26-Nov.-2025..5-Jan.-2028.
Each item opened from the row and line b164-N-picker.png shows (the Details pane = our tabs; b164-N-top.png = the tab row);
Triennial items: the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b164-*.txt (SHA256SUMS: 29 lines,
all OK, every file listed); gate tests/corpus/speak-b164.test.ts. Capture day 2026-12-16 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | Sh'mini 11-Apr-2026 (Triennial year 2) > "Shabbat Triennial year 2" (LEV10:12-11:32, Shvii and Maftir LEV11:29-11:32) | 8 | 0..2388 | 92,925 | byte for byte |
| 2 | B'midbar 16-May-2026 (Triennial year 2) > "Shabbat Triennial year 2" (NUM2:1-3:13, Maftir NUM3:11-3:13) | 8 | 0..2390 | 92,560 | byte for byte |
| 3 | Vayigash 27-Dec-2025 (Triennial year 3) > "Shabbat Triennial year 3" (GEN46:28-47:27, Maftir GEN47:25-47:27) | 8 | 0..2409 | 93,774 | byte for byte |
| 4 | Bo 24-Jan-2026 (Triennial year 1) > "Shabbat Triennial year 1" (EXO10:1-11:3, Shvii and Maftir EXO11:1-11:3) | 8 | 0..2406 | 93,203 | byte for byte |
- All four byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b164-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown (Sh'mini's two haftarah lines "Most Ashkenazim" and "Chabad and Sephardim"; B'midbar's
  two afternoon lines "(Nasso: Num 4:21-4:33)" and "(Nasso: Num 4:21-4:37)" and its "Haftarah: Shabbat Erev Rosh Chodesh"); each
  Details pane and tab row (Lev., Num., Gen. and Exo. tabs); the left list's rows around each (Pesach to Sh'lach 2026;
  B'har+B'chukotai to Mattot+Masei 2026; Vayeitzei 2025 to B'shalach 2026; Sh'mot to Vayakhel+P'kudei 2026; book headers left
  out); the default range on the capture day; each Triennial line only on its own cycle year.
- Pinned equal (not reds): Sh'mini 2026 Triennial year 1 (b160-4) and Vayigash 2025 Triennial year 2 (b148-3) are reference goldens and
  ours sings each byte for byte.
- Reds (speak-b164): each golden against Spiro and Binder; item 1 against years 1/3 and Annual and Tzav's year 2 and
  Tazria+M'tzora's "Shabbat Triennial year 2: Shabbat Rosh Chodesh"; item 2 against years 1/3 and Annual and B'har+B'chukotai's and
  Nasso's year 2; item 3 against years 1/2 and Annual and Mikeitz's year-3 line ("(Shabbat Mikeitz+Rosh Chodesh-Cycle 3)
  (Shvi'i:Rosh Chodesh) Day 6") and Vaychi's year 3; item 4 against years 2/3 and Annual and Va'eira's and B'shalach's year 1. No
  other cycle year sings the same string as a golden. A one-byte change of every call. The gate itself was seen red on a sabotage
  (item 2's golden one byte flipped: 3 failing tests), then restored (17 of 17 green).
- Validation index regenerated on main after b162 (1c28dc0, this branch's base): 1037 of 1037 offered readings verified, by
  capture 696 -> 699 (catalogue 1075 of 1075, by capture 729 -> 732; Bo~2 was already verified by a capture of the reading, in
  Idelsohn); verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 5 more index
  entries (912 -> 917): the four lines captured (Sh'mini~4 0 -> 41 of 41, B'midbar~4 0 -> 47, Vayigash~6 0 -> 34, Bo~2 11 -> 32)
  and Sh'mini year 2's date-specific Maftir row (~4~m12, 22 -> 63); also Sh'mini~6 (year 3) 0 -> 32 of 47, B'midbar "Shabbat"
  17 -> 59 of 159, Bo "Shabbat" 51 -> 70 of 106, Sh'mini "Shabbat" 31 -> 68 of 91 and Vayigash "Shabbat" 33 -> 62 of 106 in Common
  Melody. Floor pins (mobile-validation.test.ts): red on main's index (5 tests), green on this one. No older test relied on these
  readings being unverified in Common Melody (the full mobile-validation, mobile-validation-index, mobile-info*, last-fix files
  green on the new index; one mobile-validation-index test timed out once under box load and passed alone, 4 of 4).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 729 of 846 before
  (a clean checkout of origin/main 1c28dc0, after b161, b162 and b163) -> 733 of 846 after (+4, exactly the request's 729 -> 733).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).
## 2026-12-16 reference batch 163: verify plan phase 2, three readings whole in Common Melody (speech; shots/b163, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53416. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b163-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 26-Nov.-2025..5-Jan.-2028.
Each item opened from the row and line b163-N-picker.png shows (the Details pane = our tabs; b163-N-top.png = the tab row);
Triennial items: the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b163-*.txt (SHA256SUMS: 22 lines,
all OK, every file listed); gate tests/corpus/speak-b163.test.ts. Capture day 2026-12-16 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | M'tzora 17-Apr-2027 (Annual) > "Shabbat" (LEV14:1-15:33, Maftir LEV15:31-15:33) | 8 | 0..5367 | 209,539 | byte for byte |
| 2 | Tol'dot 14-Nov-2026 (Triennial year 1) > "Shabbat Triennial year 1" (GEN25:19-26:22, Maftir GEN26:19-26:22) | 8 | 0..2303 | 89,412 | byte for byte |
| 3 | B'ha'alotcha 6-Jun-2026 (Triennial year 2) > "Shabbat Triennial year 2" (NUM9:15-10:34, Maftir NUM10:32-10:34) | 8 | 0..2368 | 90,784 | byte for byte |
- All three byte for byte at the first run, each the size the request predicted. No rule.
- What you hear (b163-N-style.png): one melody box, set to Common Melody, for every item (melodyRowTypes: no aux).
- Picker: each row's groups exactly as shown (M'tzora's two haftarah lines "Shabbat HaGadol" and "Regular"); each Details pane and
  tab row (Lev., Gen. and Num. tabs); the left list's rows around each (P'kudei to K'doshim 2027, B'reisheet to Mikeitz 2026,
  B'har+B'chukotai to Mattot+Masei 2026; book headers left out); the default range on the capture day; each Triennial line only on
  its own cycle year, item 1's Annual "Shabbat" only on Annual.
- Pinned equal (not reds): M'tzora 2027 Triennial year 1 (b132-4) and Tol'dot 2026 Triennial year 3 (b152-2) are reference goldens and
  ours sings each byte for byte.
- Reds (speak-b163): each golden against Spiro and Binder; item 1 against years 1/2/3 and Tazria's and Acharei's 2027 "Shabbat";
  item 2 against years 2/3 and Annual and Chayei Sarah's and Vayeitzei's year 1; item 3 against years 1/3 and Annual and Nasso's
  and Sh'lach's year 2. No other cycle year sings the same string as a golden. A one-byte change of every call. The gate itself was
  seen red on a sabotage (item 3's golden one byte flipped: 3 failing tests), then restored (14 of 14 green).
- Validation index regenerated on main after b161 (266a12a, this branch's base): 1037 of 1037 offered readings verified, by
  capture 692 -> 694 (catalogue 1075 of 1075, by capture 725 -> 727; every line captured was already Verified, in Idelsohn);
  verses 10914 unchanged; no index entry lost a verse in any style. Readings whole in Common Melody: 6
  more index entries (899 -> 905): the three lines captured (M'tzora "Shabbat" 83 -> 90 of 90, Tol'dot~2 20 -> 38, B'ha'alotcha~4
  0 -> 43), M'tzora's date-specific Maftir row (~m14, 90 -> 97), and Tazria+M'tzora year 2 (~4, 49 -> 52, and its ~m13, 56 -> 59:
  item 1 sings its M'tzora verses); also B'ha'alotcha "Shabbat" 77 -> 115 of 136, Tol'dot "Shabbat" 42 -> 58 of 106 and
  Tazria+M'tzora "Shabbat" 144 -> 151 of 157 in Common Melody. Floor pins (mobile-validation.test.ts): red on main's index (5
  tests), green on this one. No older test relied on these readings being unverified in Common Melody (the full mobile-validation,
  mobile-validation-index, mobile-info*, last-fix files green on the new index). (First regenerated on 68ab9ab before b161 landed:
  by capture 691 -> 693, Common Melody whole 895 -> 901, the same six entries.)
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 721 of 846 before
  (a clean checkout of origin/main 266a12a, after b161; b162 not yet landed) -> 725 of 846 after (+4, the request's gain; the request predicted
  725 -> 729 assuming b161 and b162 had landed). (On 68ab9ab, before b161, the same count was 717.)
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK.
  last-fix.json unchanged (no rule).
## 2026-12-16 reference batch 162: verify plan phase 2, three readings whole in Common Melody (speech; shots/b162, SHA256SUMS checked)
Phase 2 of the verify plan (docs/verify-plan.md: Common Melody coverage). Reference #53413. TT6 6.0.422 under Wine, a fresh launch per
capture, defaults (Accent blank), every tab ticked, "Ashkenazic - Common Melody" set in What you hear (b162-N-style.png), toolbar
Play from the first tab's w1 to the end, one speak call each, All Readings, Diaspora, the default range 26-Nov.-2025..5-Jan.-2028.
Each item opened from the row and line b162-N-picker.png shows (the Details pane = our tabs; b162-N-top.png = the tab row);
Triennial items: the row selected first, then the cycle dropdown. Goldens tests/fixtures/golden/b162-*.txt (SHA256SUMS: 22 lines,
all OK); gate tests/corpus/speak-b162.test.ts. Capture day 2026-12-16 (pinned, not the clock).
| # | row > line | tabs | marks | B | result |
|---|---|---|---|---|---|
| 1 | P'kudei 13-Mar-2027 > "Shabbat" (EXO38:21-40:38, Maftir EXO40:34-40:38) | 8 | 0..5109 | 199,346 | byte for byte |
| 2 | Tol'dot 14-Nov-2026 (Triennial year 2) > "Shabbat Triennial year 2" (GEN26:23-27:27, Shvii = Maftir GEN27:24-27:27) | 8 | 0..2256 | 86,819 | byte for byte |
| 3 | Ki Tavo 29-Aug-2026 (Triennial year 1) > "Shabbat Triennial year 1" (DEU26:1-27:10, Maftir DEU27:7-27:10) | 8 | 0..2349 | 90,702 | byte for byte |
- All three byte for byte at the first run, each the size the request predicted. No rule.
- Picker: each row's groups exactly as shown (P'kudei's haftarah lines "Haftarah: Ashkenazim" and "Haftarah: Sephardim"); each Details
  pane and tab row (Exo., Gen., Deu. tabs); the left list's rows around each (Rosh Chodesh Adar I to Sh'mini 2027, Vayakhel and
  P'kudei apart in the leap year, while 2026 read Vayakhel+P'kudei on 14-Mar-2026; B'reisheet to Mikeitz 2026; Va'etchanan to
  Sukkot 2026); each Triennial line only on its own year; P'kudei's Annual "Shabbat" only on Annual. The default range on
  2026-12-16 is 26-Nov.-2025..5-Jan.-2028 (red: 2026-12-15's range and offsets -1, +1 differ).
- Pinned equal (not reds): P'kudei 2027's Triennial years 1 and 2 sing one string, reference golden b73-2; its year 3 is b135-4;
  Tol'dot year 3 is b152-2; item 3's line in Avery/Binder and in Binder Mod 2 is b101-2 and b106a-1: ours sings each byte for byte.
- Reds (speak-b162): each golden against Spiro and Binder; item 1 against its row's three Triennial lines, Vayakhel 2027's
  "Shabbat Shekalim" and Vayikra 2027's "Shabbat Zachor"; items 2 and 3 against their other cycle years and Annual and the Triennial
  line of the rows before and after. A one-byte change of every call. The gate itself was seen red on a sabotage (item 2's golden one
  byte flipped and item 3's Nitzavim+Vayeilech neighbour replaced by its own line: 3 of 18 tests failing), then restored (18 of 18
  green).
- Validation index regenerated on the merge with main after b161 and b163 (72c92ae): 1037 of 1037 offered readings verified, by
  capture 694 -> 696 (catalogue 1075 of 1075, by capture 727 -> 729); verses 10914 unchanged; no index entry lost a verse in any
  style. Readings whole in Common Melody: 7 more index entries (905 -> 912): the three lines captured (P'kudei 85 -> 92 of 92,
  Tol'dot~4 0 -> 40, Ki Tavo~2 14 -> 29), P'kudei~0's date-specific Maftir, and Vayakhel+P'kudei "Shabbat Triennial year 2"
  (61 -> 65) with its two Maftir variants. Floor pins (mobile-validation.test.ts): red on main's index (4 tests), green on this
  one. One older test relied on Ki Tavo year 1 being unverified in Common Melody (b101's "a capture credits its own melody only"):
  moved to N. Schwartz (14 of 29).
- Verify plan phase 2 (scripts/verify-plan.ts --no-pending, today 2026-12-16): readings Verified in Common Melody 725 of 846 before
  (a clean checkout of origin/main 72c92ae, after b158 to b161 and b163) -> 729 of 846 after (+4, the request's gain; it predicted
  721 -> 725 before b163 landed. Measured earlier on the way: 712 on ef4f46f (b160 only), 717 on 68ab9ab (b158 too), and 717 -> 721
  for this gate on that base).
- Matrix: EX 349, IG 25, NC 26 of 400 (speech EX 100, picker EX 18), unchanged (the request listed no speech cell); self-check OK. last-fix.json unchanged (no rule).
