# What only an activated (full, non-Demo) Tefillah Trainer 2.1 can check

One list, made 2026-12-07 (owner request). Activation is **not authorized** (owner request). Until it is, the reference
captures only Tefillah 2.1's Demo mode, and everything below stays UNVERIFIED in the port. Bead: **tt-rpr**.

**Rule for agents:** when a check needs the activated program, add it here with the bead, the code location and the
reference batch it was skipped from, instead of leaving it only in a bead or a code comment.

What **is** verified today: the 5 Demo prayers (95 speak/tef21 captures), Demo staff shots (b7, b10, b14, b19, b33),
toolbar Play from Ashrei w1 playing on through the prayer (b41, b47 item 3).

## The list (21 items)

### A. Chant (speak strings): the biggest gap
1. **Speak strings of the non-Demo prayers.** Every service except the 5 Demo prayers sings by the Demo-derived rules,
   unchecked (`src/core/prayers/chant.ts`, `tefSpeak.ts`; the "chant UNVERIFIED for this prayer" badge in PrayerView).
2. **Option strings O1–O5/O7** (season, minyan/others, "You are"): stored but not applied, because no Demo prayer uses
   them (`src/ui/prayers/options.ts`).
3. **Special days (O6 digits):** a verse needing an O6 digit we don't know is left out on that day (`tefSpeak.ts:78`).
4. **Resp values** (congregation responses) in non-Demo prayers.
5. **V'hu Rachum** and the other prayers not in the Demo list (b47 item 3 skipped it: not in Demo).
6. **Spoken prayers and Sing off:** toolbar Play on a spoken prayer's word (Kaddish), and any prayer with Sing off
   (`options.ts:38`, `tefSpeak.ts:63`).
7. **Spoken punctuation `];` and `]!`** (`tefSpeak.ts:133`, `src/ui/prayers/text.ts:19`).

### B. Playing a service
8. **Play svc** from a word other than the first; strings and timing across a prayer boundary; at a section header; at
   the list's end; a text-only prayer inside the list (`src/ui/prayers/PrayerView.tsx:7`, `tefSpeak.ts:66`).
9. **Speed** beyond one step each way, and the **Voice volume** positions (`[:volume att]`) (`tefSpeak.ts:40-58`,
   `src/ui/prayers/play.ts:37`). Some of this may be possible in Demo mode on a Demo prayer; worth trying first.
10. **Toolbar Play: one word, or on to the prayer's end?** An old full-program capture (V'hu Rachum) spoke only the
    word; Demo Ashrei (b41, b47 item 3) plays on to the prayer's end, which ours now does (R-TEF-PLAY-WORD,
    `src/ui/prayers/PrayerView.tsx`). Whether full mode or the prayer makes the difference needs the full program.

### C. Screens
11. **Motifs tab** with a prayer open (`src/ui/prayers/staff.ts:171`; only the tab itself has been seen).
12. **Printing** outputs (three printouts).
13. **Calendar dialog**, and whether choosing a day sets the Prayer options (`src/core/prayers/days.ts:2`).
14. **Red/green conditional words** across non-Demo prayers.
15. **Staff:** a metred and an unmetred prayer full-width beyond the Demo prayers; the 1/1 "no metre" reading
    (`staff.ts:123`); Kaddish V10 teal with special day "No" (`src/core/prayers/parse.ts:141`).
16. **Motif tag symbols** we draw as raw characters (`text.ts:30,45`).

### D. Program behaviour
17. Does 2.1 **remember the last prayer** across runs (`src/ui/store.ts:29`, `src/ui/prayers/picker.ts:36`)?
18. Does it **open a service's first prayer** by itself (`picker.ts:46`)?
19. **The 2009-only prayers:** 46 prayers in 2.1's data that the 2014 data lacks. We list them under one made-up book
    "2009 edition…"; 2.1 lists them in its own 28 services (`src/core/prayers/edition2009.ts`).

### E. Not Tefillah, but also blocked on the install's licence state (TropeTrainer 6)
20. **Fresh-profile first-open melody notices** (b22 item 2, b32 item 2): the reference can't make a fresh profile without
    removing the licence/prefs file.
21. **Demo readings** (8 options): an activated TT6 lists none (b21); whether an unactivated one does is untested.
    Opposite direction to the rest: it needs an *unactivated* TT6.

## Sources
- docs/PRAYERS.md, "To validate with captures from the full (activated) program" (items 1–6 there).
- `bd show tt-rpr`; reference batches b21, b22, b32, b47 (tt-handoff/requests/js-verification-batch-6.md).
- `grep -rn UNVERIFIED src/core/prayers src/ui/prayers`.
