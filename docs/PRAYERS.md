# Prayers (M9, Deluxe): the data

Part 1 (bead tt-zh6) is the data layer only: parse the prayer files, build the catalogue, and send a prayer's stored
notes through our voice path. The counts below are over all 1,940 files in `TT_DATA_DIR/prayers` (tests/corpus/
prayers-corpus.test.ts). Anything marked **GUESS** is inferred from names or counts, not observed in the running app.
The speak output is **UNVERIFIED** until the reference's capture arrives (reference request msg 50704).

Code: `src/core/prayers/parse.ts` (model), `catalog.ts` (file names and services.json), `chant.ts` (notes → events →
speak string), `src/ui/prayerChant.ts` (→ `Chant`).

## 1. File schema

```xml
<Song Name="Half Kaddish" DName="Half Kaddish" HName="X:ACIY QAD.IY$" Desc="The Kaddish is …" Nusach="Ashkenaz"
      ShowScore="TRUE" AllowMusicPrinting="TRUE" AllowAudioRecording="TRUE" O1="00000000" … NO7="000…">
  <Lyrics>
    <Verse V="1" Eng="Exalted and sanctified be His great Name^" Heb="YIT:G.AD.AL W:YIT:QAD.A$ $:M&quot;H. RAB.F)00]."
           NewPar="TRUE" VerseStarts="TRUE" VerseEnds="TRUE" Opt="" NOpt="" Desc="" Src=""
           Chaz="ALOUD - Reader says aloud" Cong="NO - Congregation does not say this" O1=… NO7=…/>
    …
  </Lyrics>
  <Music>
    <Elem Idx="0" Dur="e." Pitch="e" Lyr_Idx="0" Motif_Tag="" Pivot="FALSE" Carry="FALSE" EOP="FALSE" Upbeat="FALSE"
          Syl_Start="TRUE" Syl_End="TRUE"/>
    <Elem Idx="7" Dur="m" Pitch="-" Lyr_Idx="-2" … EOP="FALSE" Syl_Start="FALSE" Syl_End="TRUE"/>   (a rest)
    …
  </Music>
</Song>
```

Elements: `Song` 1,940 · `Lyrics` 1,922 · `Verse` 17,985 · `Music` 1,940 · `Elem` 485,317. All UTF-8. One file
(`m1c_hashem malach_shabprelim.xml`) starts with a CRLF before its XML declaration; the parser strips it.

**Song** (1,922 prayers): `Name`, `DName` (display name), `HName` (Hebrew name, same transliteration as `Heb`), `Desc`,
`Nusach`; `ShowScore`/`AllowMusicPrinting`/`AllowAudioRecording` (1,455); `O1..O7`, `NO1..NO7` bit strings (1,393;
meaning unknown, **GUESS**: option masks, "N" = not); `ShowTropes` (66). **Motif files** (18, `m1a_…` to `m6c_…`):
`JustMelody="TRUE"`, `Description="Torah Brachot Mode|(Study Mode Minor - Torah)"`, no `Lyrics`, every `Lyr_Idx` -1:
a mode's melody alone.

**Verse**: `V` (1-based), `Heb`, `Eng`, `NewPar` (3,970), `VerseStarts`/`VerseEnds`, `Opt`/`NOpt` (a rubric, e.g.
"Congregation responds:"), `Desc`, `Src` (a biblical source, e.g. `DEU04:44`), `Chaz` (the reader: ALOUD / LOUD /
CHATIMA "end of paragraph and reader says loudly" / PETICHA / NO), `Cong` (the congregation: ALOUD / LOUD / NO, or a
free rubric such as "Chazan continues:"), `Resp` (1,521), the same `O*`/`NO*` bit strings.

**Elem**: `Idx`, `Dur`, `Pitch`, `Lyr_Idx`, `Motif_Tag`, `Pivot`, `Carry`, `EOP`, `Upbeat`, `Syl_Start`, `Syl_End`
on every one; `Time_Sig_Num`/`Time_Sig_Den` (1,868; `4/4`, `3/4`, `6/8`, `12/8`, `2/4`, `2/2`, `1/1`, `-1/-1`, `0/0`),
`Key_Sig` (55; `G`, `B&`, mostly empty), `BPM` (15; 120, 60, 96 at Idx 0, a few odd values elsewhere) on some.
`Pivot` and `Carry` are FALSE on every Elem.

## 2. Text, syllables, notes, rests, English

- **Heb** is the readings' Michigan-Claremont-style transliteration (`src/core/notation`), so the tokenizer and
  syllabifier read it as is. Pointed throughout; many verses (biblical ones: Ashrei, Shema, the `Src` verses) carry
  te'amim (74 ×9,112, 71 ×7,440, 92 ×5,631 …); most liturgical words have none. `00` ends a verse (16,115). Layout
  marks: `],` (26,493) and `].` (15,825) phrase/sentence punctuation (**GUESS**: comma, period), `]^` (2,850) and `?`
  line breaks, `]-` / `]+` (1,408 / 1,165) the syllabifier hints, placed after the consonant and before its vowel
  (`Z]+FK]-:R"35NW.` zokh-rei-nu). `35` (22,183) on an unaccented word marks its stress when it is not the last
  syllable (`D.A35(AT`).
- **Eng**: the translation. `~` stands where a comma would be (`You~ LORD`) and `^` ends a display line (**GUESS**,
  both from context).
- **Syllables and notes**: `Lyr_Idx` is the 0-based syllable of the whole prayer (all verses in order) that the Elem
  sings. Several Elems with one `Lyr_Idx` are a melisma: `Syl_Start` TRUE on the first, `Syl_End` TRUE on the last.
  The music's syllable count is max `Lyr_Idx` + 1.
- **Elem kinds** (`elemKind`):

  | kind | Dur | Pitch | Lyr_Idx | count |
  |---|---|---|---|---|
  | note | `w h q e s t`, `.` dotted (`s..` 6) | a pitch token | ≥ 0 (159 in motif files: -2; motifs: -1) | 367,764 |
  | rest | `j k l m n` (`k.` `l.`; one `h`, seven `-`) | `-` | -2 (8: -1) | 29,455 |
  | unset: a syllable with no music | '' | '' | ≥ 0 | 88,031 (281 files; 108 prayers are text only) |
  | placeholder | `""` | `""` | -1 | 67 (one per Amidah-mode file, **GUESS**: an empty first cell) |

- **Duration** letters are the tropedef D letters already in `src/core/melody/duration.ts`: note letters
  `w h q e s t` (1, 1/2, 1/4, 1/8, 1/16, 1/32) and rest letters `j k l m n` with the same lengths as `h q e s t`
  (`k` = a quarter rest, `l` an eighth). Observed: notes use only note letters, rests only rest letters (bar one `h`
  and seven `-`). So `dur2ms(letter, bpm)` applies unchanged: at the default Speed (46 bpm, multiplier 2) q = 652 ms,
  e = 326, s. = 245, h = 1,304. **GUESS**: that prayers use the same tempo as readings; the 15 `BPM` attributes are
  ignored for now.
- **Pitch** tokens are the tropedef spelling `pitchNumber` reads: `c..b` = MIDI 60..71, `C..B` 72..83 (`a` 69,
  `C` 72), numerals `1` 57, `2` 59, `#` sharp, `%` natural. One difference: a flat is written `b` after a LOWER-case
  letter too (`bb` ×19,460, `eb`, `ab`, `gb`), which `normalizePitch` turns into the tropedef `b-`. Frequencies:
  `hz(n, T)` as for readings, so `a` sings 220 Hz and `e` 165 Hz at T = 0. Observed range `1` (57) … `A` (81): the
  same register as the Torah melodies. **GUESS**: no other transposition (no style pitchbend) applies to prayers.
- **Motif_Tag**: one character (`M O { P [ N J ~ R X > I * U V g \ ]`) on the first note of a motif cell; it names
  the cell of the prayer's mode (the motif file's tags are the same set). **GUESS**, unused yet.
- **EOP="MINOR"** (15,904): a phrase end, on rests and on phrase-final notes. **Upbeat** (104): anacrusis notes.

## 3. The numbering prefix (catalog.ts)

`1.1.1.010.1.4a_Chol_Mincha_Orth_Ashrei_Study Minor.xml` = `denomination.day.time.order.variant.mode` then
`occasion_service_nusach_prayer_label` (the prayer part may contain `_`). 1,672 prefixes have 6 fields, 247 lack the
mode (5), 3 others.

| field | values (files) | meaning, from the name parts that co-occur |
|---|---|---|
| 1 denomination | 1 (439) 3 (448) 5 (907) 6 (128) | Orth, Chab, Cons, Ref; services `01xx` `03xx` `05xx` `06xx` agree |
| 2 day | 1 (645) 2 (781) 3 (54) 4 (163) 5 (279) | Chol (weekday), Shab, Fest (Hallel), RH, YK |
| 3 time | 1 (214) 2 (439) 3 (1,208) 7 (61) | Mincha, Arvit, morning (Shach / Musaf / Torah), Neila |
| 4 order | `010` … `495`, some with a letter (`014d`, `220a`) | position in the service (Avot 210, Gevurot 215, Binah 224 …) |
| 5 variant | `1` (1,367) `3` `2` `1b` `1a` `4` … | alternative versions of one prayer (**GUESS**: 3 = a composed tune, cf. `_Freudenthal`, `_tune`) |
| 6 mode | `4a` (507) `5c` (251) `3a` (241) `2a` … | the musical mode: motif file `m<mode>_…` (`4a` ↔ `m4a_Study Mode Minor in Em.xml`) |

The service numbering (`0112_Weekday Morning_…`) uses other time digits (1 evening, 2 morning, 3 afternoon) than the
prayer prefixes (1 Mincha, 2 Arvit, 3 morning). " Eng" after the nusach (`Orth Eng`, 54 files) goes with an English
`DName` ("Sh'moneh Esrei: Insight" for Binah) (**GUESS**).

**services.json**: 41 services (`Service_Name` `.svc`, nusach, denomination, siddur, shul, day Demo/Weekday/Shabbat/
HighHolidays/BnaiMitzvah, time, description), each with a flat `selections` list in which `Is_Header="TRUE"` rows
(`*Weekday `, `*Shabbat`) open sections and the others name a `Prayer_Name` file, a `Motif_Name` file (its mode) and a
display name. `parseServices` turns this into service → sections → items. File references must be matched
**case-insensitively** (`fileKey`): two names differ from the files only in case (`…_Vayomer_…` for `…_VaYomer_…`,
and `m1c_HaShem Malach_ShabPrelim.xml` for `m1c_hashem malach_shabprelim.xml`); with that rule all 3,805 references
resolve.

## 4. Notes → chant (chant.ts)

`prayerMelody(prayer, {voiceAdj, pitch, bpm})` builds the same `MelodyEvent`s the trope engine produces, so
`speakBody` writes them unchanged:
- a note → `NoteEvent` on syllable `Lyr_Idx` of our syllabification (verse, word, syllable; its vowel and stress),
  `hz = hz(pitchNumber(Pitch), voiceAdj + pitch)`, `ms = dur2ms(Dur, bpm)`; a note that sings the same syllable as
  the one before sets that one's `continues` (melisma, `-]`);
- a rest → `RestEvent` after the last sung word (`[JH<ms,>-]`);
- skipped with a diag line: unset syllables, placeholders, notes with no syllable, the seven rests with Dur `-`.
`prayerSpeech` adds the readings' header and trailer (defaults: the 207 config, voiceAdj 0, 46 bpm, rate 97) and
`prayerChant` returns the player's `Chant` (text, mark → verse/word, notes for the Instr. track). The `00` verse end
gives the closing `.` as in readings. One prayer's output is pinned in tests/unit/prayers-chant.test.ts (**not yet
reference-verified**): replace the pin with the reference's string to make it a byte gate.

## 5. Syllables (prayer mode)

The music fixes how many syllables each prayer has, which is a free oracle for our syllabifier on these texts. With
the readings' rules unchanged, 1,107 of 1,922 prayers match the music's count. Those rules rely on te'amim: with no
accent a word has no stress, so an unmetegged qamats before a shewa is read as qatan and the shewa as silent
(`B.FR:KW.` → `O U`, where Barchu's music has 3 syllables). `SylCtx.prayer` (set by `prepareVerses(…, {prayer})`
and carried on `WordIn.prayer` so the speak generator analyses the word the same way) changes three things:
- **PR1**: a word with no stress from its accents is stressed on its `35`/`95` syllable, else on its last full vowel;
- **PR2**: a qamats without the `]+` hint is gadol (also in accented words: the prayer texts omit the meteg,
  e.g. `Y"XFL:C74W.N`, 4 syllables in the music);
- the W7 shewa rule then counts that qamats as long (vocal shewa after it).
Result: 1,580 of 1,922 match (the corpus test holds this as a ratchet). Tried and dropped: a vocal shewa after the
article `HA-` with its dagesh omitted (`HAM:BORFK:`): it fixes Barchu but loses 25 files overall.

Gaps (342 files still differ, mostly by one syllable, ours fewer): which words differ is not located yet (a per-verse
diff against the rests' positions would find them); Barchu's `HAM:BORFK:`; whether the original sings an
unset syllable (speaks it? skips it?); the DECtalk phonemes of prayer words are the readings' (accent tables,
glottal rules) with no prayer-specific evidence.

## 6. The prayers UI (tt-co6): Tefillah Trainer 2.1's window

Evidence (allowed across the wall: images, observed behaviour, the original's own user guide): `shots/tef21/*.png`
(Tefillah Trainer 2.1.0045 in Demo mode, under Wine), `data-tef21-help/` (UsingTfTr.html, Preferences.html,
SimaneiNusach.html, FirstTimeConfig.html and their images). 2.1 reads the **2009** TfTr.db (`data-tftr2009/`); we read
the 2014 TT6 copy (`data/`), so where the two differ the shots show the 2009 text (listed below).
Code: `src/ui/prayers/` (options, picker, text, play, data, PrayerView, prayers.css); tests `tests/unit/prayers-ui.test.ts`,
`prayers-view.test.ts`.

### What each shot shows

| shot | shows |
|---|---|
| main-default.png | fresh start: top tabs Prayer options / Preferences / Printing with the five option drop-downs at their defaults, Calendar and Help at the right; Navigator (Prayers / Motifs tabs, "<Select a prayer list>", an empty list, About this prayer, Source); Prev/Next; transport row Play, Play svc, Stop, Sing (pressed), Instr., Voice Baritone, Pitch +0 tones, Pronunciation Sephardi, Speed, Volume Voice/Instr.; empty text pane; empty staves |
| nusach-list.png | the first-run prayer book selector: 10 entries, Traditional Nusach Ashkenaz (Orthodox) … Gates of Prayer (Reform), All |
| prayer-lists.png | the prayer-list drop-down open: the prompt and six services by their Service_Description ("Weekday Afternoon - Orthodox - Nusach Ashkenaz" verbatim); no Demo service |
| weekday-evening-list.png | Weekday Evening's list: section folders (Preliminary verse, Sh'ma and its blessings, Sh'moneh Esrei (Amidah)) with [−] boxes, V'hu Rachum selected (#8080ff) and shown; the drop-down back on the prompt |
| dd-youare.png | You are: Male, Female; Kaddish "וְאִמְרוּ: אָמֵן.❘ -Cong אָמֵן." (`]:` a colon; "-Cong" before the congregation's Amen) |
| dd-part.png | Learning what part?: Hear Reader's and Congregant's parts / Hear Reader's parts / Hear Congregant's parts |
| dd-season.png | Praying in which season?: Early Winter: Sh'mini Atzeret - Dec 4/5 / Late Winter: Eve Dec 4 - Pesach Day 1 / Summer: Pesach Day 1 - Sh'mini Atzeret |
| dd-specialday.png | Praying on a special day?: No, Rosh Chodesh, Chanukah, Purim, Pesach, Sukkot, Tisha b'Av, 17th (Fast) of Tammuz, Fast of Gedalia, Btw Rosh Hashanah and Yom Kippur |
| dd-others.png | Praying with others?: Alone / With 3-9 / With minyan (10 or more) |
| dd-voice.png | Voice: Child, Soprano, Alto, Tenor, Baritone, Bass |
| dd-pitch.png | Pitch: +12 tones … +0 tones … -12 tones |
| dd-pron.png | Pronunciation: Ashkenazi Traditional, Ashkenazi Modern, Sephardi, U.S. Sephardi, Galician |
| demo-weekday-avot.png | the Demo list (Weekday: Avot (Patriarchs), Ashrei; Shabbat: Avot (Patriarchs), Ein Keiloheinu; General: Kaddish Yatom (Mourner's Kaddish)); title "Sh'moneh Esrei: Avot - The Patriarchs  שְׁמוֹנֶה עֶשְׂרֵה - אָבוֹת"; rubric (verse Desc) above the Hebrew; English left, Hebrew right, row by row; teal nusach symbols; red phrase bars; first syllable highlighted grey with its English clause |
| demo-shabbat-avot.png | the Shabbat Avot: rubric "Before beginning Amidah, …"; the staff with the same symbols and bars under the transliteration |
| demo-ashrei.png | Ashrei: no te'amim drawn although the file carries them; Source PSA84:5 (the selected verse's Src); symbols ◀ ● ← ‖ ■ ∪ |
| demo-ein-keiloheinu.png | a composed tune (4/4, bar lines); no symbols; a bar after every verse |
| demo-kaddish-yatom.png | a spoken prayer: rubric with its `\r` line break; "-Cong" Amen in the same row as V1; bars after "רַבָּא." and the Amen; title "Kaddish Yatom" (2009 DName) |
| demo-after-playsvc.png | after Play svc stopped mid-Avot: the highlight on one syllable (הַ of הַגָּדוֹל, staff "ha-") and its English clause "the Almighty who is great, powerful and awesome,"; ‖‖‖ and ~ symbols |
| vhu-rachum-after-play.png | V'hu Rachum after Play: highlight back on the first syllable; hook (ᑕ), ‖‖‖, ‖, ■ symbols; Source 1CHR16:08 (2009 data) |

### Built from the shots (OBSERVED)
- The window layout above, the five Prayer options, the transport row and the Preferences tab's on-screen options and
  prayer book choice (PreferencesTabSplit.jpg). In prayers mode our reader's toolbar and status bar are hidden; a
  "TropeTrainer" button at the top right goes back (OURS).
- Prayer list drop-down: Service_Description, the services of the chosen prayer book; it always shows the prompt.
- Text rows: a `?` ends a row; verses run on until one. Punctuation `],` `.` `]:` drawn as `, . :`; the `00` verse end
  draws nothing; no te'amim. English paired clause by clause (Hebrew clauses end at `],` `].` `]:` `];` `]!` `]^`,
  English at `, . ; : ! ?` and `^`; `~` is a comma that ends no clause; `^` draws nothing).
- Rubric = the verse's `Desc` above its row; `Opt` ("Congregation responds:") is not shown.
- "-Cong" before a verse with Chaz "NO …" and Cong "ALOUD …"; nothing for a verse both say or the reader alone.
- Red phrase bar after a word whose syllable carries EOP="MINOR" (on its note, on the rest after it, or on a spoken
  syllable's empty Elem).
- Nusach symbols (teal #007f7f) over the syllable whose Elem has a Motif_Tag. Matched in the shots: P ◀ Triangle,
  `>` ◁ Hollow Triangle, M ■ Square, N □ Hollow Square, O ● Circle, `{` ← Left-Arrow, `[` ‖ Double Lines, I ‖‖‖ Triple
  Lines, `~` Tilde, U ∪ Upward U, J Hook, X × (MotifsTab.jpg). Not seen: `* R V g \ ]` (drawn as the raw character).
- Highlight: one syllable (grey #c8c8c8) and its English clause; the first syllable when a prayer opens.

### Kept as guesses (UNVERIFIED)
- `];` → ";", `]!` → "!"; `]^` draws nothing (2014: 2,352 `]^?`, 627 `]^` without `?`; no shot shows one).
- With "stack" off a row ends only at a verse end; when clause counts differ the verse's English goes with its first
  clause; labels for Resp and other Chaz/Cong values; font size scale (24 → 29 px).
- Prayer book → services: Orthodox books → Service_Denomination Orthodox (observed for Traditional), Conservative,
  Chabad, Reform likewise; All lists every service including the Demo ones. Choosing a service opens its first prayer.
- (Superseded by §7 and §8: the options are applied, and Play svc, Motifs, Printing, Calendar and the staff are built.)

### 2014 vs 2009 differences the shots show
- Kaddish Yatom DName "Kaddish Yatom" (2009, the shot's title) vs "Kaddish Yatom (Mourner's Kaddish)" (2014).
- Kaddish V4 `W:)IM:RW.00]:` (2009, the shot's colon) vs `W:)IM:RW.` (2014: no colon).
- Avot V1 Src "" (2009, Source empty in the shot) vs "Psa51:17" (2014); V'hu Rachum Source 1CHR16:08 (2009) vs PSA78:38.
- Prayer lists: the 2014 data has 8 Orthodox services (adds 0111b and Hallel) and longer descriptions
  ("… (Preferred:E. European)").

## 7. Tefillah Trainer 2.1's speak strings (tt-co6): gated, 95 of 95

Evidence: 95 strings 2.1 itself built (reference capture 2026-12-04/05, `tests/fixtures/golden/tef21/`, README.txt and
SHA256SUMS there): the 5 Demo prayers via Play svc under 24 one-setting variations, plus the toolbar Play of one word.
2.1 reads the 2009 TfTr.db, so the gate reads `data-tftr2009/` (`TT_DATA_2009_DIR`). Code: `src/core/prayers/tefSpeak.ts`;
gate `tests/corpus/prayers-speak.test.ts` (no known diffs; shown red by un-geminating Sephardi lamed: 60+ fail).
Coverage, honestly: 25 of the 95 (season-early-winter, season-late-winter, others-alone, others-3to9, youare-female,
5 prayers each) are byte-identical to default/: they show only that those settings change nothing for these 5 prayers.
70 strings exercise real paths. On the 2014 text this app plays, Avot ×2 and Ashrei give the captured strings in every
variation (tested); Kaddish Yatom (2014 lacks V4's `]:`) and Ein Keiloheinu (2014 adds an opening verse) do not, so
the UI shows those two as UNVERIFIED too (src/ui/prayers/play.ts GATED_PRAYERS / UNGATED_DEMO).
Diff tool: `scripts/tef-speak-diff.ts [variation]` (PAIRS=1 tallies the differing phonemes).

What the strings show (all of it in tefSpeak.ts's comments):
- Header `[:phon arpa on] [:index start 150]  [:name V] [:lang he] [:comma -40] [:period -140] [:volume att 80]
  [:rate 220][:mode reading off] [jh-]`; trailer `[JH]`. Marks from 4096, one per Elem (notes and rests).
- Voices: Child kit +6, Soprano betty +6, Alto betty 0, Tenor dennis 0, Baritone paul −6, Bass harry −12 (TT6's
  semitone offsets, no `[:dv]` blocks). The congregation's voice for "-Cong" verses: betty for paul/dennis, harry for
  kit/betty, dennis for harry. Pitch: semitones; a spoken prayer ignores it.
- Speed: tempo 72 bpm (q = 417 ms) and rates 220 sung / 160 spoken; one step up 90 / 300 / 200, one down 61 / 180 / 120.
- A sung note: `[` onset `<,hz>` each, vowel `<ms,hz>`, coda `<,hz>` each `-]`; a melisma's earlier notes `-] ` (space)
  without coda, later ones without onset; `.]` on a 00 word's last note only when that syllable is one note; a rest
  `[JH<ms,>-]`. No alef glottal; no stress marks.
- Spoken (Kaddish, no music; or Sing off): `['onset vowel coda punct-]` per syllable; in a sung-mode string
  `[, ][:rate 160][:mode reading on]` first and `[ ]` after each word; punctuation `, . : ^` from the layout codes.
- Verse choice: Reader's part = Chaz ALOUD/LOUD/PETICHA/CHATIMA; Congregant's = not Cong NO; O6 digit 15 = "Btw Rosh
  Hashanah and Yom Kippur" (needed by O6, refused by NO6). A left-out verse keeps its rests (at their mark numbers).
- Pronunciations differ from TT6's: see TEF_ACCENTS. Syllabifier fixes found by the gate (both prayer-only):
  Adonai pointed `Y:AHWFH` (hataf patach yod), and PR3 qamats qatan before a maqaf (`KFL-`).

Not shown by the Demo captures (UNVERIFIED; needs the full program, see the report to the coordinator): other special
days' O6 digits and the O1–O5/O7 strings (season, others, You are), the 2014 data's prayers, Speed and Volume beyond
one step, Resp, a Play of a word in a spoken prayer, how Play svc joins strings (pauses, Stop).

## 8. The full prayers UI (tt-co6, owner request: "build as best as we can and validate later")

Built over every service and prayer of the data (2014 copy), on the gated generator of §7. Only the 5 Demo prayers are
gated; every other prayer shows "chant UNVERIFIED for this prayer" (src/ui/prayers/play.ts GATED_PRAYERS).
- Play: from the selected word to the end of the prayer, one string, not on to the next prayer (b41B; b47 item 3: Demo
  Ashrei w1, Instr. off and on, plays on through the prayer). The tef21 capture play-selected-word-vhu.txt (full program,
  V'hu Rachum w1: the word alone) disagrees; V'hu Rachum is not in the Demo, so what decides is unknown
  (R-TEF-PLAY-WORD). A double-click on a word speaks that word alone (OURS, the vhu string's rule).
- Play svc: the prayer from the selected word, then each following prayer of the list from its start, one string each
  (README.txt). UNVERIFIED: starting from a word other than the first (marks before it left out, numbers kept), the
  hand-over (no pause between strings), passing over a prayer that cannot be sung, stopping at the list's end.
- Prayer options applied as §7. Season, Praying with others and You are change none of the Demo prayers and are not
  applied (their O-strings are not understood). Conditional words are coloured green (said) / red (left out): the
  user guide says conditional words are red or green; which colour means what is a GUESS.
- Motifs tab: the selection's Motif_Name file drawn on the reader's staff, one "word" per Motif_Tag with its nusach
  symbol as the lyric (an Elem with no duration letter, the `Dur="-"` that ends 7 of the 18 files, is passed over).
  The mode name is the file's Description split at "|" into two lines ("Weekday Amidah Mode" / "(Pentatonic - Amidah
  L'Chol)"); a prayer with no motif file shows a blank name (b6 rpr/motifs). Left different: 2.1 has Play / Stop on
  the tab, draws one motif per short staff in a scrolling column, then empty staves (also all that shows with no
  motif file); ours one wrapped staff, no Play.
- Printing tab: "Print options" with Print Hebrew, Print Prayer Music, Print Motifs in a row, and "Print Hebrew font
  size" 18 / "Print translation font size" 9 (pt) at the right (b6 tef-printing-tab.png). 2.1 has no preview: each
  button opens the standard Print dialog (ours: the browser's). Print Hebrew as b6 print-hebrew-weekday-avot-p1.png:
  the title maroon with the English left, the Hebrew right, a maroon rule; English left, Hebrew right row by row; a
  conditional verse and its instruction in its colour (red). Left different: 2.1's per-page footer "<title>: [n] -
  (c) Copyright 2007 Kinnor Software, Inc. ..." (not copied). Print Prayer Music / Print Motifs: 2.1's output unknown
  (Wine could not print them); ours each prints only its part of the window (no Prev/Next, no selection box, the notes
  black). Print Motifs keeps the narrow Navigator's line breaks.
- Calendar: the reader's Hebrew calendar, VIEW-ONLY as 2.1's (b6 rpr/calendar: a click or double-click only selects a
  day; the Prayer options are unchanged after Close). Port-only extra (OURS, marked "(port only)", dashed outline):
  the "Use this day (port only)" button sets the season and special day from the selected day (core/prayers/days.ts),
  any day. A double-click and Enter do nothing there.
- Shared settings: the window's Voice, Pitch, Pronunciation, Speed, Volume and Instr. are the reader's own prefs
  (changing one in prayers mode changes it in the reader). UNVERIFIED: 2.1 is a separate program with its own settings;
  whether they should be shared is a choice of ours.
- The player's buffering % and the browser-blocked "Tap to continue" show in the transport row (the reader's toolbar,
  where they live, is hidden in prayers mode).
- Staff: the reader's Staff over the prayer's notes, the transliteration as lyrics, following the sung mark. No time
  signatures or bar lines (2.1 draws them for metred tunes, demo-ein-keiloheinu.png). As demo-shabbat-avot.png: no
  verse labels, the nusach symbol before its syllable's lyric (OBSERVED.md 2026-12-05). The symbol is teal (#007f7f), a short raised red bar
  stands in the lyric row just left of the NEXT phrase's first syllable (its symbol included), after any rest; after
  the last phrase, at the end of the staff (b7 7-phrasebar-*: 2.1 has it under the barline before the syllable, and
  under the final double bar; ours draws no bar lines), and the grey box covers the selected syllable, not the whole
  word. Left different: Ashrei shows some PURPLE bars as well as red (b7); ours all red. The Preferences' "Number of
  spaces to add between words in music" sets the word gap of both staves.
- The 2009 edition (OURS, UNVERIFIED): Tefillah Trainer 2.1's own data (data-tftr2009) has 47 prayer files the 2014
  copy lacks (only-in-2009.txt). One of them is the 2014 copy's file by another case (…_Gevurot_melody_Pent.xml), so it
  stays the 2014 one. The other 46 are one extra list under the prayer book "2009 edition: prayers only in Tefillah
  Trainer 2.1 (UNVERIFIED)" (also under "All"): a section per 2009 service that names them, with 2.1's display names
  and melody files, then "Not in a 2009 service" (15, by file name; the two motif files are not listed). Served from
  /content/tftr2009 (dev: TT_DATA_2009_DIR, default data-tftr2009 beside TT_DATA_DIR; the build copies services.json,
  only-in-2009.txt and the 47 files). core/prayers/edition2009.ts, tests/unit/edition2009.test.ts.
- Browser E2E: `scripts/prayers-e2e.ts` (the staff, music spaces, Motifs, the three printouts as PDFs, the Calendar
  on Chanukah, a plain weekday, Pesach, Purim).

To validate with captures from the full (activated) program, not Demo mode:
1. Speak strings of non-Demo prayers, including ones with option strings O1–O5/O7 (season, others, You are) and with
   Resp values, and each special day (their O6 digits).
2. Play svc started from a word other than the first; the strings and timing across a prayer boundary; at a section
   header; at the list's end; with a prayer that has no music (text-only) inside the list.
3. Toolbar Play on a word of a spoken prayer (Kaddish) and with Sing off.
4. Speed beyond one step each way, and the Voice volume positions (`[:volume att]`).
5. Shots: the Motifs tab with a prayer open; the Printing outputs; the Calendar dialog; red/green conditional words;
   a metred and an unmetred staff full-width.
6. Whether 2.1 remembers the last prayer across runs, and opens a service's first prayer by itself.

## 2026-12-05, metred staves (reference batch 14 item 2)

The "Staff" item above ("No time signatures or bar lines"; "ours draws no bar lines") is out of date: since b8/b10 the
staff draws the phrase barlines and the final double bar, and now a metred prayer's time signature (where its data's
Time_Sig_Num/Den starts a metre) and a barline after every measure (b14 2a, 2b: Ein Keiloheinu 4/4). Unmetred
prayers (Avot, Ashrei) keep the phrase barlines alone. Details: docs/OBSERVED.md "reference batch 14 item 2".
