# Kinnor text vs public-domain WLC (Task 6)

**Question (spec open question 3):** how close is the Hebrew text TropeTrainer ships (Kinnor's
MC-style notation, rendered by `src/core/notation/render.ts`) to the Westminster Leningrad Codex,
which is public domain?

**Answer:** after rendering, **98.29 % of Kinnor's words are identical to WLC**, letter for letter,
point for point and accent for accent (NFC, meteg ignored). Every one of the 2,467 remaining word
differences is a real difference between the two editions; none is a renderer error. If metegs are
compared too, the figure is 97.17 %, because Kinnor adds pronunciation metegs that Leningrad lacks.

## How it is checked

`npm run check:wlc` (script `scripts/check-wlc.ts`; needs `scripts/fetch-wlc.sh all` first, because
`local/wlc/` is gitignored). It is a script, not a Vitest test, for that reason. It exits 1 if
`local/wlc` is missing or too small, or if any result below changes.

- Kinnor side: `renderVerse(text, { book })`. P/S markers and the `=` gap word are dropped, and the
  inverted nun is kept as the word ׆.
- WLC side: OSHB morphhb `<w>` words, joined by maqqef, with paseq → ׀, sof pasuq → ׃ and
  reversednun → ׆. Ketiv and qere are separate words.
- Both sides use NFC, drop meteg U+05BD (meteg placement differs between editions; plan Task 6),
  and drop spaces. WLC's holam haser for vav (U+05BA) is read as holam (Kinnor has one holam).
  Large, small and suspended letters become flags on their letter, so `]5 ]6 ]7` targeting is
  compared too. Ketiv words are compared by consonants only, because WLC's ketiv is unpointed and
  Kinnor's is partly pointed.
- Words are aligned per verse by consonant skeleton (the Task 3 aligner, `scripts/lib/wlc.ts`).
  Every unequal or unaligned word is a diff, categorised by what differs.

Gates:
1. **Sample** (the plan's passages: Gen 1, Exo 15, Est 1, Psa 150, Isa 42:5–43:10). Every diff is
   listed in `data-rulings/known-data-issues.json#wlcDiffs.sample.diffs` and classed by hand. The
   list must match exactly, and every entry must be `edition`.
2. **Corpus.** The per-category counts must equal `wlcDiffs.corpus.byCategory`, and every category
   must be classed `edition`.
3. **Accent agreement.** Every glyph-drawing accent code that occurs at least 20 times must put its
   glyph on the same letter as WLC in at least 90 % of skeleton-equal word pairs. A wrong mapping
   drops a code to about 0 %.

Red check (done): mapping `61` to U+0599 instead of U+059C makes the script exit 1 on all three
gates. 18 new sample diffs appear, `accent` goes from 461 to 2,273, and `61` agrees 1/1,828. A
missing `local/wlc` and an empty one also exit 1.

## Totals

| | verses | Kinnor words | identical | diffs | identical % |
|---|---|---|---|---|---|
| whole corpus (every verse with a WLC book) | 12,011 | 131,974 | 129,721 | 2,467 | **98.29 %** |
| plan sample (5 passages) | 117 | 1,353 | 1,344 | 9 | 99.33 % |
| whole corpus, metegs compared too | 12,011 | 131,974 | 128,237 | 3,951 | 97.17 % |

WLC has 131,890 comparable words in the same verses.

### Corpus diffs by category (all `edition`)

| count | category | what it is |
|---|---|---|
| 1,061 | consonants | Spelling: plene vs defective vav/yod in about 315 cases. Words joined by maqaf on one side only, so a word shifts into its neighbour's pair. Consonants come straight from the token letter, so a renderer bug would be systematic per letter; none is. |
| 461 | accent | A different accent, or the same accent on another letter, e.g. kadma before zaqef that L lacks (2ki 4:12 w7), or munach vs mapach (1ki 6:2). |
| 302 | vowel/point | Dagesh/mapiq added or missing (~133), shewa vs chatef (~70), furtive patach, pausal vowels, Kinnor's 6 Decalogue rafes. |
| 298 | kinnor-only word | Mostly the Decalogue: Kinnor gives both accentuations, WLC merges them. Also verse-division differences. |
| 214 | wlc-only word | The same causes seen from the other side, plus words Kinnor joins with maqaf. |
| 39 | accent+vowel/point | Both of the above. Includes ketiv/qere encoding differences (Kinnor `*` where WLC has a plain word). |
| 27 | letter-size | All Kinnor-only: the traditional large/small letters (`]5`/`]6`, e.g. the large bet of Gen 1:1) that OSHB does not mark. Every OSHB large, small and suspended letter matches Kinnor. |
| 13 | sof-pasuq | Leningrad has no sof pasuq there (WLC note 1, Kinnor `00]2`). |
| 13 | accent+sof-pasuq | Decalogue and Jer 31:1 verse-division differences. |
| 11 | paseq | Paseq on one side only. |
| 9 | accent+paseq | Decalogue double accentuation. |
| 5 | accent+sof-pasuq+vowel/point | Decalogue, and one ketiv. |
| 5 | maqaf | Maqaf on one side only (e.g. num 2:12 צוּרִי־שַׁדָּי). |
| 5 | maqaf+vowel/point | בַּל־אֻמִּים written as one word in Kinnor (4×), psa 9:1. |
| 2 | sof-pasuq+vowel/point | Verse-final ketiv words. |
| 1 | letter-size+maqaf+vowel/point | deu 32:6 w1, Leningrad's separated large he (`H]5A=L`). |
| 1 | paseq+sof-pasuq | exo 34:6, verse-division difference. |

### Accent agreement (letter-level, skeleton-equal pairs)

Every glyph-drawing code agrees with WLC on 96–100 % of its letters. The exceptions are 52, the upper
punctum (42/46 = 91 %), and 53, the lower punctum (3/4, below the n ≥ 20 gate threshold). `33` →
U+05A8 agrees 1,784/1,788, and `82` → U+0598 in Psalms agrees 157/157. The script prints the full
table.

### The 9 sample diffs

| ref | Kinnor | WLC | why |
|---|---|---|---|
| gen 1:1 w1 | בְּ{L}רֵאשִׁ֖ית | בְּרֵאשִׁ֖ית | Kinnor's traditional large bet (TropeTrainer's screenshot draws it); OSHB does not mark it |
| gen 1:11 w5 | דֶּ֗שֶׁא | דֶּ֔שֶׁא | revia vs zaqef qatan, a known Leningrad accent variant |
| gen 1:18 w4 | וּלְהַבְדִּ֔יל | וּלֲהַבְדִּ֔יל | shewa vs chatef patach |
| exo 15:10 w6 | צָלְלוּ֙ | צָלֲלוּ֙ | shewa vs chatef patach |
| est 1:5 w10 | לְמִגָּד֧וֹל | לְמִגָּ֧דוֹל | darga on a different letter |
| est 1:6 w1 | ח֣{L}וּר׀ | ח֣וּר׀ | traditional large het, not marked by OSHB |
| isa 42:9 w8 | אַשְׁמִ֥יעַ | אַשְׁמִ֥יע | furtive patach |
| psa 150:4 w2 | בְּתֹ֣ף | בְתֹ֣ף | dagesh lene |
| psa 150:4 w7 | וְעֻגָב׃ | וְעוּגָב׃ | defective vs plene spelling |

## Renderer bugs this check found (fixed)

1. **Holam male.** MC writes it `OW`, with the holam on the consonant followed by a bare vav.
   Unicode and WLC put the holam on the vav. Before the fix, 16,135 words differed, and identity was
   86.29 %. The renderer now moves the holam onto a following vav that has no vowel or dagesh of its
   own. A vav with its own vowel is consonantal (`Y:HOWF91H`, `$OWE73H`), so the holam stays put.
2. **Mark order for two ccc-230 marks on one letter** (NFC does not reorder these). Puncta (52/53)
   now come before accents (deu 29:28, isa 44:9). Dechi/telisha gedola (13/14) now come after another
   accent on the same letter (gen 5:29). Mugrash (11) stays before revia, which matches WLC in 138
   Psalms cases.

## Caveats

- WLC versification is used as is. The 12,011 verses are those whose `book|chapter|verse` exists on
  both sides; Kinnor verses with no WLC counterpart are not counted.
- Meteg is ignored in the headline figure, as the plan specifies.
- Ketiv words are compared by consonants only. Whether TropeTrainer shows the ketiv's partial
  pointing is still unverified (see `render.ts`, `// UNVERIFIED`).
- Kinnor marks P/S paragraph markers, but they are not compared here; Task 3 aligned them, with
  432/435 pe agreement.
