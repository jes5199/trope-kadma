Tefillah Trainer 2.1 (program 2.1.0045, Jan 2009; CD-R release .056), observed under Wine, 2026-12-04/05.
Speak strings (DECtalk text, the same form as TT6, plus [:lang he]) for the 5 prayers Demo mode offers.

HOW THEY WERE TAKEN (observed behaviour only)
- Demo mode (activation is not available to us). Nusach: "Traditional Nusach Ashkenaz (Orthodox)". Prayer list: the
  demo list (Weekday: Avot, Ashrei; Shabbat: Avot, Ein Keiloheinu; General: Kaddish Yatom).
- Default settings: Learning what part = Hear Reader's and Congregant's parts; special day = No; season = Summer: Pesach
  Day 1 - Sh'mini Atzeret; Praying with others = With minyan (10 or more); You are = Male; Voice = Baritone; Pitch = +0
  tones; Pronunciation = Sephardi; Speed and Volume at their defaults; Sing on.
- Each variation: fresh program start, one setting changed from the defaults (see ../../shots/tef21/settings/
  var-<variation>-settings.png), then the prayer selected and **Play svc** pressed. The string was read from the
  running program. Each string is everything from "[:phon arpa on]" up to and including the single "[JH]";
  stray bytes that followed it in memory were dropped.
- Play svc builds one string per prayer, the selected prayer first and then the next prayers in the list.
  Weekday Avot -> Ashrei; Shabbat Avot -> Ein Keiloheinu -> Kaddish Yatom.
- The toolbar **Play** speaks only the selected word: play-selected-word-vhu.txt is Play with the first word of
  V'hu Rachum selected (Weekday Evening, in the full program before it fell back to Demo).
- The same strings came out byte-identical across separate program runs (default captured 3 times).
- The highlight in the text and staff follows the words during playback (TT6 under Wine does not).

FOLDERS: <variation>/<prayer>.txt. Voice/pitch/pronunciation/speed/sing variations have the 3 Shabbat-press prayers only.
  default, voice-{child,soprano,alto,tenor,bass}, pitch-{plus2,minus3}, pron-{ashk-trad,ashk-mod,us-seph,galician},
  speed-{up1,down1} (one click on + or -), sing-off (Sing button toggled off),
  season-{early-winter,late-winter}, day-{rosh-chodesh,aseret-yemei-teshuvah} ("Btw Rosh Hashanah and Yom Kippur"),
  others-{alone,3to9}, part-{reader,congregant}, youare-female.

WHAT CHANGED (byte comparison with default/)
- Voice -> [:name] and the pitch numbers: Child kit 233, Soprano betty 233, Alto betty 165, Tenor dennis 165,
  Baritone paul 116 (default), Bass harry 82 (the second number in the first note of Avot, e.g. [A1<313,116>-]).
- Pitch +2 / -3: sung prayers change; Kaddish Yatom (spoken, [:mode reading on]) is byte-identical to default.
- Speed: changes the note durations and the [:rate] values (up1: sung 220->300, spoken 160->200).
- Sing off: all three are spoken ([:rate 160][:mode reading on], stress marks, no <dur,pitch>); fewer marks.
- Pronunciation: phonemes change, e.g. Adonai = Sephardi [D O][N AH Y], Ashk. Traditional [D OY][N AO Y],
  Ashk. Modern [D O][N AO Y], Galician lower-case [d oy][n u y].
- Btw Rosh Hashanah and Yom Kippur: both Avot and Kaddish Yatom grow (Avot 150->185 marks); Ashrei, Ein Keiloheinu same.
- Learning what part = Reader's: Avot (both), Ashrei and Kaddish shorter; Ein Keiloheinu identical to default.
  = Congregant's: Kaddish Yatom shrinks to 1,528 bytes; the other four identical to default.
- NO CHANGE for these 5 prayers: Early Winter, Late Winter, Rosh Chodesh, Alone, With 3-9, Female.
  (Kaddish Yatom is still played when praying Alone.)
