# Nice URLs for the Trope Kadma reader

owner request: "I want nicer link URLs too". Phase 1 was this design and its proof; jes approved it ("nice urls approved",
2026-12-08) with the four defaults of section 4. **Phase 2 implements it** (branch nice-urls-2):

- The codec: `src/mobile/niceUrl.ts` (pure: `routeUrl`, `parseRoute`, `canonicalAddress`, `readRedirect`), on the generated
  slug table `src/mobile/generated/nice-slugs.json` (95 readings, every option, Maftir, legacy-only id, book verse counts
  and melody slugs: about 85 KB, 11 KB gzipped). The app, the dev server (`tools/mobile-route-plugin.ts`) and the edge
  worker (`deploy/edge.ts`) all use it, so they map every address the same way.
- The table's builder: `scripts/lib/nice-urls-codec.ts` (reads the catalogue, the text and the tropedefs).
- The proof: `nice -n 19 npx tsx scripts/nice-urls-proof.ts [--write] [--table FILE]` (seconds; exits 1 on any failure;
  `--write` regenerates the table). `scripts/precheck.sh` runs it on every push, so a stale table or a broken mapping
  blocks the push.
- Tests: `tests/unit/mobile-nice-url.test.ts` (the app's side), `tests/unit/edge-route.test.ts` (the 301s),
  `scripts/mobile-e2e.ts` (a real browser lands on the nice address, the tab from the Location's fragment).

## The 5 examples for jes

Each "before" was built with the current profile code (`routeUrl` from origin/mobile-4's `src/mobile/profile.ts`, which
is main's plus slices 3 and 4). Each "after" was made from it by the prototype redirect, then parsed back to the same
reading, tab and profile.

| | Before (today) | After (nice) |
|---|---|---|
| 1. This week, your own settings (8 Dec 2026, diaspora) | `/read/Chanukah~1` | `/read/chanukah/day-1-shabbat-vayeishev` |
| 2. Shared: Syrian melody, speed 6, opened on Shishi | `/read/Mikeitz?v=1&style=sephardic-syrian-halab-aleppo&speed=6&colors=1&size=m&at=SHISHI` | `/read/mikeitz?melody=syrian&speed=6#shishi` |
| 3. A holiday day: Chanukah day 3 (weekday, Ashkenazim) | `/read/Chanukah~11` | `/read/chanukah/day-3-weekday-ashkenazim` |
| 4. A haftarah: Mikeitz | `/read/Mikeitz~8` | `/read/mikeitz/haftarah` |
| 5. A custom verse range: 1 Kings 7:40-50 | `/read/1KI.7.40-7.50` | `/read/1-kings/7:40-50` |

Two more, for the edge cases:
- Shared, but every setting at its default: `/read/Mikeitz?v=1&speed=4&colors=1&size=m` becomes `/read/mikeitz`.
- Triennial year 1 with the Chanukah day 3 Maftir, large text, staff and text, pitch -2, church organ, on the Maftir tab:
  `/read/Mikeitz~2~m15?v=1&speed=4&colors=1&size=l&pitch=-2&instr=1&midi=19&layout=both&at=MAFTIR` becomes
  `/read/mikeitz/triennial-1/maftir-chanukah-day-3?size=l&pitch=-2&instr=on&instrument=church-organ&layout=both#maftir`.

On example 1: the bare `/read` stays the "this week" link. Example 1 is what **Share** gives on that page: the
concrete reading, so the link still means the same thing next week. On Tuesday 8 Dec 2026 this week's reading is the
Chanukah row's preselected line (the picker's own choice, `week.ts`). In an ordinary week it is just `/read/vayeishev`.

## 1. The grammar

```
/read                                        this week's reading (the reader's locale); unchanged
/read/<reading>                              the reading's first option (optionIdx 0): /read/mikeitz
/read/<reading>/<option>                     another option: /read/mikeitz/haftarah, /read/mikeitz/triennial-2
/read/<reading>[/<option>]/maftir-<maftir>   with a date-specific Maftir: /read/mishpatim/maftir-shekalim
/read/<reading>[/<option>]/annual-maftir     triennial, with the annual Maftir: /read/noach/triennial-1/annual-maftir
/read/<book>/<range>                         a custom range: /read/genesis/1, /read/genesis/1:1-5, /read/1-kings/7:40-50
   ?<settings>                               only settings that differ from the defaults; none means "your own settings"
   #<tab>                                    the tab shown, when it is not the first: #shishi, #ch-3, #section-2
```

Everything is lower case ASCII. Parsing lower-cases the path first, so `/read/Mikeitz` works too and is then rewritten.

### Slug rule

`slug(name)`: lower case, accents dropped, **apostrophes dropped** (`B'reisheet` → `breisheet`, `Sh'mini Atzeret` →
`shmini-atzeret`), and every other run of non-alphanumerics one `-`. The transliteration is the catalogue's own,
chosen once. Other spellings (`bereshit`, `devarim`) are not canonical. They are handled by the fallback in §3.

### Readings (95)

A reading's slug is `slug(name)`, except for 8 long names where people say something shorter:

| Catalogue name | Slug |
|---|---|
| Tehillim by Chapter | `tehillim` (so `/read/tehillim/23`) |
| Daily Tehillim (complete each month) | `tehillim-monthly` |
| Daily Tehillim (complete each week) | `tehillim-weekly` |
| Megillat Esther / Ruth | `esther` / `ruth` |
| Megillat Shir HaShirim (Song of Songs) | `shir-hashirim` |
| Megillat Kohelet (Ecclesiastes) | `kohelet` |
| Megillat Eichah (Lamentations) | `eichah` |

The full list as the proof prints it: Demo - Torah → `demo-torah` (and the other 7 demos alike); B'reisheet → `breisheet`; Noach → `noach`; Lech
L'cha → `lech-lcha`; Vayeira; Chayei Sarah → `chayei-sarah`; Tol'dot → `toldot`; Vayeitzei; Vayishlach; Vayeishev;
Mikeitz; Vayigash; Vaychi; Sh'mot → `shmot`; Va'eira → `vaeira`; Bo; B'shalach → `bshalach`; Yitro; Mishpatim; T'rumah →
`trumah`; T'tzaveh → `ttzaveh`; Ki Tissa → `ki-tissa`; Vayakhel; Vayakhel+P'kudei → `vayakhel-pkudei`; P'kudei →
`pkudei`; Vayikra; Tzav; Sh'mini → `shmini`; Tazria; Tazria+M'tzora → `tazria-mtzora`; M'tzora → `mtzora`; Acharei;
Acharei+K'doshim → `acharei-kdoshim`; K'doshim → `kdoshim`; Emor; B'har → `bhar`; B'har+B'chukotai → `bhar-bchukotai`;
B'chukotai → `bchukotai`; B'midbar → `bmidbar`; Nasso; B'ha'alotcha → `bhaalotcha`; Sh'lach → `shlach`; Korach; Chukkat;
Chukkat+Balak → `chukkat-balak`; Balak; Pinchas; Mattot; Mattot+Masei → `mattot-masei`; Masei; D'varim → `dvarim`;
Va'etchanan → `vaetchanan`; Eikev; R'eh → `reh`; Shoftim; Ki Teitzei → `ki-teitzei`; Ki Tavo → `ki-tavo`; Nitzavim;
Nitzavim+Vayeilech → `nitzavim-vayeilech`; Vayeilech; Ha'azinu → `haazinu`; V'zot Hab'rachah → `vzot-habrachah`; Rosh
Chodesh → `rosh-chodesh`; Rosh Hashanah → `rosh-hashanah`; Fast of Gedalia → `fast-of-gedalia`; Yom Kippur → `yom-kippur`;
Sukkot; Tehillim by Book → `tehillim-by-book`; Hoshana Rabbah → `hoshana-rabbah`; Sh'mini Atzeret → `shmini-atzeret`;
Simchat Torah → `simchat-torah`; Chanukah; Tenth of Tevet → `tenth-of-tevet`; Fast of Esther → `fast-of-esther`; Purim;
Pesach; Shavuot; Seventeenth of Tammuz → `seventeenth-of-tammuz`; Tisha B'Av → `tisha-bav`; Megillot; and the 8 in the
table above. No two readings share a slug, and none is `haftarah`.

### Options (the second segment)

The first option (index 0) has the bare path. Its own slug is also accepted, as an alias rewritten to the bare path.
Other options get a short slug made from the option's name by a few fixed rules:

| Kind | Rule | Examples |
|---|---|---|
| Torah / High Holiday | drop a leading reading name; `Shabbat Triennial year N` → `triennial-N`; `Shabbat <reading>-…` → `shabbat-…` | `/read/mikeitz/triennial-1`, `/read/mikeitz/weekday`, `/read/rosh-hashanah/day-1-standard-melody`, `/read/sukkot/israel-day-1`, `/read/pesach/diaspora-day-7-shabbat` |
| Haftarah | `haftarah-` + the rest, with "Haftarah/Haftarat" and the reading's name dropped; just `haftarah` when nothing is left | `/read/mikeitz/haftarah`, `/read/pesach/haftarah-day-7-israel`, `/read/mishpatim/haftarah-shabbat-shekalim-most-ashkenazim` |
| Megillah | the name before ` (` or `/`, without `Megillat ` | `/read/purim/esther`, `/read/tisha-bav/eichah`, `/read/megillot/shir-hashirim` |
| Tehillim | without `Tehillim `; `Chapter N` → `N` | `/read/tehillim/23`, `/read/tehillim-monthly/day-29-of-30`, `/read/tehillim-weekly/sunday`, `/read/tehillim-by-book/book-1` |
| Holiday days | (Torah rule) | `/read/chanukah/day-3-weekday-ashkenazim`, `/read/chanukah/day-6-shabbat-mikeitz-rosh-chodesh` |

**Collisions, and how they are broken.** Clashes are settled per reading, in stages. A later stage applies only to
the slugs that still clash:
1. the short slug;
2. the short slug plus the option's **qualifiers** from the data: its compound triennial CYCLE (`1SST`, used by the
   combined parashiyot) and its `SPECIAL` (`ThreeTorahs` → `three-torahs`). Examples: `/read/vayakhel/triennial-1-1sst`
   and `/read/vayakhel/triennial-1-1sts`; `/read/mishpatim/shabbat-three-torahs`; `/read/tazria/triennial-1-1stt-three-torahs`;
3. the option's full name slugged, plus its qualifiers;
4. `-2`, `-3` … in file order.

On today's catalogue, stage 4 is never reached: the proof reports **0** clashes left after stage 3. Two options with
identical names and ranges (Mikeitz's two "Shabbat Chanukah" haftarot, ~21 and ~22) are told apart by ~22's SPECIAL:
`haftarah-shabbat-chanukah` and `haftarah-shabbat-chanukah-shabbat-chanukah-rosh-chodesh`.

Reserved words: an option slug may not be `annual-maftir` or start with `maftir-`. The one option that would (Vayakhel's
Torah option "Maftir Parashas Shekalim") gets a `reading-` prefix: `/read/vayakhel/reading-maftir-parashas-shekalim`.

Path lengths: median 38 characters, 90th percentile 60, longest 112 (a rare Ha'azinu haftarah variant with a long
name).

### Date-specific and annual Maftir

The Maftir segment comes last: `maftir-<slug>`, where the Maftir option's slug has no `Shabbat ` prefix. The option
segment is left out when the option is the first one:
`/read/mishpatim/maftir-shekalim`, `/read/mikeitz/maftir-chanukah-day-3`, `/read/tazria/triennial-1-1stt/maftir-hachodesh`,
`/read/ttzaveh/maftir-shushan-purim-in-jerusalem-etc`. The annual Maftir on a triennial option is
`/read/noach/triennial-1/annual-maftir`.

### Special Shabbatot

Special Shabbatot are not readings in the catalogue: each is a parashah plus a Maftir (plus a haftarah), and which
parashah depends on the year. Their canonical URL is therefore the parashah form above
(`/read/mishpatim/maftir-shekalim`). As an optional alias layer (phase 3, not part of the bijection),
`/read/shekalim[?year=5787]` could look up the calendar and redirect to that canonical form.

### Custom ranges (book slugs)

Each book's slug is its English name, as the By book list writes it without the Hebrew gloss:
`genesis exodus leviticus numbers deuteronomy joshua judges 1-samuel 2-samuel 1-kings 2-kings isaiah jeremiah ezekiel
hosea joel amos obadiah jonah micah habakkuk zechariah malachi psalms ruth song-of-songs ecclesiastes lamentations
esther nehemiah`. That is every book code the range id accepts today (`BOOK_CODES`).

The range segment is written as short as it can be, and parsed in every form:

| Range | Segment |
|---|---|
| a whole chapter | `/read/genesis/1` |
| whole chapters | `/read/genesis/1-3` |
| verses within a chapter | `/read/genesis/1:1-5`, `/read/1-kings/7:40-50` |
| one verse | `/read/genesis/1:1` |
| across chapters | `/read/genesis/1:1-2:3` |

A chapter counts as "whole" when the range runs from its first to its last verse in the text (readings.jsonl). The
canonical form is unique: `1:1-1:31` is accepted, but it is rewritten to `/1`. The ids today are upper case
(`GEN.1.1-2.3`), and the edge can map them from the code alone.

Reading slugs and book slugs share one namespace only for `esther` and `ruth`. That is deliberate: `/read/esther` is the
whole Megillah (the reading), and `/read/esther/3` is chapter 3 (a range). The parser checks for a book first, and only
when the second segment has a range's shape (digits, `:`, `-`). The proof checks that no option slug of such a
reading has that shape. `/read/psalms/23` (a range) and `/read/tehillim/23` (the catalogue's Psalm 23) are different
ids, as they are today.

### Tabs (`#<tab>`)

The tab is a **hash**: `/read/mikeitz#shishi`. It is not a path segment, which would clash with option slugs, and not a
query parameter. Today it is `at=`, which is not part of the profile either. A hash keeps it out of the "same profile"
key, is never sent to the server, and reads naturally. The first tab is never written.

A tab's slug is its label slugged. The full set the proof finds: `rishon sheini shlishi rvii chamishi shishi shvii
maftir chatan-hatorah chatan-bereisheet-bara section-1…section-6` (haftarah sections) and `ch-N` (Megillot and Psalms
chapter tabs). Slugs are unique within every option (8,932 tabs checked). Also accepted, then rewritten: the old keys,
in any case (`#KOHEN`, `#r1.5`), and the spellings `kohen levi sheni revii shevii`.

### Settings (the query): only what is not the default

**Semantics:** a link with **no** settings parameters opens with the reader's own settings ("mine"). A link with **any**
setting opens the link's settings exactly ("shared"), and every parameter it leaves out takes its default. That is
today's `v=1` rule with the `v` made implicit. The one change: a shared link whose settings are all default is written
bare, so it opens as "mine". This is what jes asked for ("typical link is just /read/mikeitz").

| Today (`v=1&…`) | Nice | Values | Default (omitted) |
|---|---|---|---|
| `style=<full slug>` | `melody=<short slug>` | the table below; the old full slug is also accepted | the TYPE's default style |
| `speed=0..13` | `speed=` | 0..13 | 4 |
| `tabs=KOHEN,LEVI` | `play=rishon,sheini` | tab slugs | all tabs |
| `colors=0` | `colors=off` | on/off | on |
| `size=` | `size=` | s, l, xl | m |
| `voice=` | `voice=` | child soprano alto tenor baritone bass | blank |
| `accent=` | `accent=` | ashkenazi-traditional ashkenazi-modern sephardi sephardi-traditional u-s-sephardi galician | blank |
| `pitch=` | `pitch=` | -12..12 (no `+`: in a query it decodes as a space) | 0 |
| `sing=0` | `sing=off` | on/off | on |
| `shorten=1` | `shorten=on` | on/off | off |
| `vol=` | `vol=` | 0..6 | 3 |
| `instr=1` | `instr=on` | on/off | off |
| `midi=19` | `instrument=church-organ` | the GM program name slugged (128, unique) | acoustic-grand |
| `ivol=` | `ivol=` | 0..6 | 3 |
| `palette=` | `palette=` | five, ten | v5 |
| `pausal=1` | `pausal=on` | on/off | off |
| `theme=` | `theme=` | light, dark | system |
| `layout=` (slice 4) | `layout=` | text, staff | both (the default since 2026-12-08) |
| `view=book` (main, mobile-5) | dropped from /read links: it belongs to `/readings?view=book` | | |
| `at=` | `#<tab>` | | first tab |
| `v=1` | dropped | | |

Booleans also accept `1/0/true/false`, and a bare `?shorten`. Parameters are written in the fixed order of the table.
If a default ever changes, links will carry `v=2`. An absent `v` keeps meaning today's defaults.

### Melody slugs (complete)

A style's short slug is its name slugged, with "Ashkenazic - " / "Sephardic - " and a leading initial (J., N.) dropped,
and High Holiday styles without "Hi/High Holiday/Holy Days". Three are set by hand (†). A slug only has to be unique
within its TYPE, because the reading fixes the TYPE. The proof checks that it is, and that both the short and the old
slug parse back.

| TYPE | Style | Today (`style=`) | Nice (`melody=`) |
|---|---|---|---|
| Torah | Ashkenazic - Common Melody | `ashkenazic-common-melody` | `common-melody` (default, omitted) |
| Torah | Ashkenazic - J.Jacobson | `ashkenazic-j-jacobson` | `jacobson` |
| Torah | Ashkenazic - N.Schwartz | `ashkenazic-n-schwartz` | `schwartz` |
| Torah | Ashkenazic - Rosowsky (High Silluq) | `ashkenazic-rosowsky-high-silluq` | `rosowsky-high-silluq` |
| Torah | Ashkenazic - Rosowsky | `ashkenazic-rosowsky` | `rosowsky` |
| Torah | Ashkenazic - Rosenbaum/Lipton | `ashkenazic-rosenbaum-lipton` | `rosenbaum-lipton` |
| Torah | Ashkenazic - Propis | `ashkenazic-propis` | `propis` |
| Torah | Ashkenazic - Weisberg | `ashkenazic-weisberg` | `weisberg` |
| Torah | Ashkenazic - Binder | `ashkenazic-binder` | `binder` |
| Torah | Ashkenazic - Wolff/Portnoy | `ashkenazic-wolff-portnoy` | `wolff-portnoy` |
| Torah | Ashkenazic - Binder/Mod 1 | `ashkenazic-binder-mod-1` | `binder-mod-1` |
| Torah | Ashkenazic - Binder Mod 2 | `ashkenazic-binder-mod-2` | `binder-mod-2` |
| Torah | Ashkenazic - Avery/Binder | `ashkenazic-avery-binder` | `avery-binder` |
| Torah | Ashkenazic - Avery/Binder High Sof Pasuk | `ashkenazic-avery-binder-high-sof-pasuk` | `avery-binder-high-sof-pasuk` |
| Torah | Ashkenazic - Avery/Binder - Mod 2 | `ashkenazic-avery-binder-mod-2` | `avery-binder-mod-2` |
| Torah | Ashkenazic - Chabad | `ashkenazic-chabad` | `chabad` |
| Torah | Ashkenazic - Spiro | `ashkenazic-spiro` | `spiro` |
| Torah | Ashkenazic - Grob | `ashkenazic-grob` | `grob` |
| Torah | Ashkenazic - Kreinces | `ashkenazic-kreinces` | `kreinces` |
| Torah | Ashkenazic - British | `ashkenazic-british` | `british` |
| Torah | Ashkenazic - Hungarian | `ashkenazic-hungarian` | `hungarian` |
| Torah | Ashkenazic - Hungarian - Mod 1 | `ashkenazic-hungarian-mod-1` | `hungarian-mod-1` |
| Torah | Ashkenazic - Goldenberg | `ashkenazic-goldenberg` | `goldenberg` |
| Torah | Ashkenazic - Landau | `ashkenazic-landau` | `landau` |
| Torah | Ashkenazic - Zemel | `ashkenazic-zemel` | `zemel` |
| Torah | Ashkenazic - Schubert | `ashkenazic-schubert` | `schubert` |
| Torah | Ashkenazic - King | `ashkenazic-king` | `king` |
| Torah | Sephardic - Yerushalmi | `sephardic-yerushalmi` | `yerushalmi` |
| Torah | Sephardic - Moroccan - Casablanca | `sephardic-moroccan-casablanca` | `moroccan-casablanca` |
| Torah | Sephardic - Moroccan - (Idelsohn) | `sephardic-moroccan-idelsohn` | `moroccan-idelsohn` |
| Torah | Sephardic - Syrian - Halab (Aleppo) | `sephardic-syrian-halab-aleppo` | `syrian` † |
| Torah | Sephardic - Moses Gaster(Spanish-Portuguese) | `sephardic-moses-gaster-spanish-portuguese` | `spanish-portuguese` † |
| Haftarah | Ashkenazic - Common Melody | `ashkenazic-common-melody` | `common-melody` (default, omitted) |
| Haftarah | Ashkenazic - Rosowsky | `ashkenazic-rosowsky` | `rosowsky` |
| Haftarah | Ashkenazic - Rosenbaum/Lipton | `ashkenazic-rosenbaum-lipton` | `rosenbaum-lipton` |
| Haftarah | Ashkenazic - Propis | `ashkenazic-propis` | `propis` |
| Haftarah | Ashkenazic - Weisberg | `ashkenazic-weisberg` | `weisberg` |
| Haftarah | Ashkenazic - Binder/Avery (Reform Standard) | `ashkenazic-binder-avery-reform-standard` | `binder-avery-reform-standard` |
| Haftarah | Ashkenazic - Binder/Avery Mod 2 | `ashkenazic-binder-avery-mod-2` | `binder-avery-mod-2` |
| Haftarah | Ashkenazic - Binder/Avery Mod 3 | `ashkenazic-binder-avery-mod-3` | `binder-avery-mod-3` |
| Haftarah | Ashkenazic - Binder | `ashkenazic-binder` | `binder` |
| Haftarah | Ashkenazic - Chabad | `ashkenazic-chabad` | `chabad` |
| Haftarah | Ashkenazic - Spiro | `ashkenazic-spiro` | `spiro` |
| Haftarah | Ashkenazic - N.Schwartz | `ashkenazic-n-schwartz` | `schwartz` |
| Haftarah | Ashkenazic - Grob | `ashkenazic-grob` | `grob` |
| Haftarah | Ashkenazic - Kreinces | `ashkenazic-kreinces` | `kreinces` |
| Haftarah | Ashkenazic - Eliot Vogel | `ashkenazic-eliot-vogel` | `eliot-vogel` |
| Haftarah | Ashkenazic - British | `ashkenazic-british` | `british` |
| Haftarah | Ashkenazic - Urstein | `ashkenazic-urstein` | `urstein` |
| Haftarah | Ashkenazic - Goldenberg | `ashkenazic-goldenberg` | `goldenberg` |
| Haftarah | Ashkenazic - Zemel | `ashkenazic-zemel` | `zemel` |
| Haftarah | Ashkenazic - Spiro/Weber High Sof Pasuk | `ashkenazic-spiro-weber-high-sof-pasuk` | `spiro-weber-high-sof-pasuk` |
| Haftarah | Ashkenazic - Schubert | `ashkenazic-schubert` | `schubert` |
| Haftarah | Ashkenazic - King | `ashkenazic-king` | `king` |
| Haftarah | Sephardic - Syrian - Halab (Aleppo) | `sephardic-syrian-halab-aleppo` | `syrian` † |
| Haftarah | Sephardic - Moroccan | `sephardic-moroccan` | `moroccan` |
| Haftarah | Sephardic - Moses Gaster(Spanish-Portuguese) | `sephardic-moses-gaster-spanish-portuguese` | `spanish-portuguese` † |
| HiHoliday | Ashkenazic - Binder Hi Holiday (Mod) | `ashkenazic-binder-hi-holiday-mod` | `binder-mod` (default, omitted) |
| HiHoliday | Ashkenazic - Jacobson High Holiday | `ashkenazic-jacobson-high-holiday` | `jacobson` |
| HiHoliday | Ashkenazic - Binder High Holiday | `ashkenazic-binder-high-holiday` | `binder` |
| HiHoliday | Ashkenazic - Chabad High Holiday | `ashkenazic-chabad-high-holiday` | `chabad` |
| HiHoliday | Ashkenazic - Spiro High Holiday | `ashkenazic-spiro-high-holiday` | `spiro` |
| HiHoliday | Ashkenazic - N.Schwartz High Holy Days high key | `ashkenazic-n-schwartz-high-holy-days-high-key` | `schwartz-high-key` |
| Esther | Ashkenazic - Binder: No detours | `ashkenazic-binder-no-detours` | `binder-no-detours` (default, omitted) |
| Esther | Ashkenazic - Jacobson | `ashkenazic-jacobson` | `jacobson` |
| Esther | Ashkenazic - Chabad | `ashkenazic-chabad` | `chabad` |
| Esther | Ashkenazic - Spiro | `ashkenazic-spiro` | `spiro` |
| Esther | Ashkenazic - Spiro: No Detours | `ashkenazic-spiro-no-detours` | `spiro-no-detours` |
| Esther | Ashkenazic - Esther Binder - JTS with Jacobson extras | `ashkenazic-esther-binder-jts-with-jacobson-extras` | `binder-jts-jacobson` † |
| Eichah | Ashkenazic - Spiro | `ashkenazic-spiro` | `spiro` (default, omitted) |
| Eichah | Ashkenazic - Spiro:No detours | `ashkenazic-spiro-no-detours` | `spiro-no-detours` |
| Eichah | Ashkenazic - Rosen/JTS | `ashkenazic-rosen-jts` | `rosen-jts` |
| Ruth-Koheles-ShirHashirim | Ashkenazic - Spiro | `ashkenazic-spiro` | `spiro` (default, omitted) |
| Ruth-Koheles-ShirHashirim | Ashkenazic - Rosowsky/JTS | `ashkenazic-rosowsky-jts` | `rosowsky-jts` |
| Tehillim | Sephardic - Syrian | `sephardic-syrian` | `syrian` (default, omitted) |
| TorahBlessing | Ashkenazic - Binder / Spiro | | `binder` (default) / `spiro` |
| HaftarahBlessing | Ashkenazic - Schleifer / Binder | | `schleifer` (default) / `binder` |

The melody is a **parameter**, not a path segment (`/read/mikeitz/syrian`). In the path it would share a namespace
with option slugs and tabs, and `syrian` means a different style in each TYPE.

### Israel / diaspora and dates

- **A reading link never needs a locale.** Where the catalogue tells Israel from the diaspora, that is in the option
  itself: `/read/pesach/israel-day-7-shabbat` vs `/read/pesach/diaspora-day-7-shabbat`. The link means the same
  reading for everyone.
- Only `/read` ("this week") depends on the locale, and it uses the reader's own setting. A shared "this week" is
  turned into the concrete reading by Share (example 1). If jes wants an explicit one later: `/read?israel` and
  `/readings?israel`.
- Dates appear only where they disambiguate, and in no canonical reading link. `/read?today=YYYY-MM-DD` already exists
  (week.ts, for tests) and can stay as "the reading for that date". `?year=` belongs only to the optional
  special-Shabbat aliases.

## 2. The proof (bijection)

`nice -n 19 npx tsx scripts/nice-urls-proof.ts`, run on this branch (main 5224085 + the two script files). Output:

```
catalogue ids (U, well-formed) 1628; nice paths 1628 (distinct); option-0 aliases 95
ids in U that openRef refuses today: 18 (T'tzaveh~*~m14, Ki Tissa~*~m15, Tzav~*~m19: Shushan Purim)
picker lines (31 years x 2 locales x 4 filters x 8 cycle choices, + By book): 1373 ids, all in U: true
picker lines that openRef refuses today (a bug outside this design): 8 (T'tzaveh~0/2/4/6~m14, Ki Tissa~0/2/4/6~m15)
legacy-only ids (Maftir option alone): 327; redirected into U: 326; kept as old-form URLs: Nitzavim~2
ranges checked: 40699; book slugs shared with a reading: ruth, esther
tabs checked: 8932
melodies: 79 styles over 9 TYPEs
settings combinations checked: 5254
negative controls: RED as expected (slug clash -> 16 problems; dropped slug -> 1; unknown option -> null;
  backwards range -> null; chapter past the book -> null)
option-slug clashes broken by -2/-3: none
OK: bijective
```

What each line means:
- **U** is every catalogue id the reader can be asked to open. For each non-Maftir option of each reading: the plain
  option; the option with its annual Maftir (`~a`), where it has one; and the option with each date-specific Maftir of
  its reading (`~m<k>`), where it is a Torah or High Holiday option. That makes **1,628 ids**. Each has exactly one nice
  path, all 1,628 paths are distinct, and each parses back, as canonical, to the same id. Every id the picker can
  produce is in U: 1,373 ids from By calendar (2019 to 2050, both locales, every filter, every cycle choice) plus By book.
- **Aliases** parse to an id but are not canonical, so the app rewrites them: option 0's own slug (95), upper-case
  paths, old tab keys, the old style slugs, `/read/haftarah/<reading>`, and non-shortest range forms.
- **Legacy-only ids**: a Maftir option alone (`Mikeitz~1`). The app never writes these, but the old decoder accepts
  them. 326 of 327 redirect to what `canonicalSelection` gives: the Torah option with that Maftir, on `#maftir`. The
  three Shushan Purim Maftirs (SPECIAL with a CYCLE) go to option 0 plus that Maftir. One, `Nitzavim~2` (the second
  "Standard" Maftir, Hertz/Etz Chaim), has no nice form. Its old URL stays valid, because the old decoder is kept
  forever.
- **Ranges**: every book code; every whole chapter, every chapter span and every single verse in the text; plus 500
  seeded random ranges per book. That is 40,699 ranges, each round-tripping both ways (id → path → id, and path →
  id → path).
- **Settings**: every value of every field alone, plus 5,000 random combinations. The query round-trips to the same
  canonical settings, and re-encoding gives the same query.
- **Negative controls**: the gates were seen to go red. With a deliberately clashing slug table, the catalogue gate
  reports the collision. With a dropped slug, it reports the missing path. Unknown slugs, a backwards range and a
  chapter past the book's end parse to null. On the real tables the same gate stays green.

**A bug found on the way (outside this design):** the picker offers "Shabbat Shushan Purim in Jerusalem" lines
(`T'tzaveh~0~m14`, `Ki Tissa~0~m15`, 8 in all), but `openRef` / `resolveSelection` refuse them ("has no date-specific
Maftir 14"). `specialMaftirPart` only takes CYCLE-less Maftir options, and these carry `CYCLE="0" SPECIAL="Shushan
Purim"`. The nice scheme gives them paths anyway (`/read/ttzaveh/maftir-shushan-purim-in-jerusalem-etc`), so they will
work once that is fixed.

## 3. Redirects

**In the app (authoritative).** On load, a `/read/...` address that is in the old form is rewritten with
`history.replaceState`, so the visible URL is always the nice one. The old form means any of: an upper-case letter, a
`~`, an apostrophe or `%` in the path, a `GEN.1.1-2.3` range, or `v` / `style` / `at` / `tabs` / `colors` / `midi` in
the query. The steps:
1. The path goes through the old `decodeReadingId` (kept as is), then `nicePath`. A legacy-only Maftir id goes through
   `canonicalSelection` first. `Nitzavim~2` and anything else without a nice form is left alone.
2. The query goes through the old `parseRoute` to a profile. If `v` was present, the profile is re-encoded by
   `niceQuery` (only non-defaults). With no `v`, there is no query.
3. `at=KEY` becomes `#<tab slug>` (left out when it is the first tab).
4. The recent-shared list (`tt.m.recentShared`) is migrated the same way in `cleanRecent`, as slice 1's `/m/` entries
   were.

A nice path that does not parse is never an error page: `/read/chanukah/day-3` (ambiguous between Ashkenazim and
Sephardim), `/read/bereshit` (another spelling) and similar go to **`/readings?q=<the words>`**. That is the Readings
search, which already matches names with or without apostrophes. If it finds exactly one reading, it opens it. When
the Go-to box (refparse, tt-ri6s.14) lands, its `lookupReference` can do the same job.

**At the edge (`deploy/edge.ts`, 301).** It is pure, with no catalogue loaded:
- `/m/...` already 301s to `/read/...`. That becomes one hop straight to the nice form.
- `/read/<old-id>`: when the id decodes and maps unambiguously, 301 to the nice path, with the query translated by the
  same table as above and `at=KEY` written as `#key` in lower case (the app accepts the old keys in the hash and
  rewrites them). This needs a **generated slug table**, `src/mobile/generated/nice-slugs.json`, holding reading name →
  slug, option index → slug, Maftir index → slug, and each option's TYPE for the melody slug. It has about 1,700
  entries and comes from the codec in the build, with this proof as its test. The edge does not have the text, so
  ranges are 301'd in the explicit form (`/read/genesis/1:1-31`), and the app shortens them to `/read/genesis/1` with
  `replaceState`.
- Anything the table cannot map (Nitzavim~2, unknown names) passes through to the app unchanged.

**Share** writes `nicePath + ?niceQuery + #tab`. "Copy link" and the recent-shared key (`profileKey`) use the same form
without the hash.

## 4. Decisions (jes 2026-12-08: "nice urls approved", with these four defaults)

As implemented: (1) the tab is the hash, `#shishi`; (2) a shared link whose settings are all default is written bare (an
old such link 301s to the bare address, and the app reads it as the reader's own settings); (3) an ambiguous short form
goes to the Readings search; (4) other spellings go to the search, not to aliases: only the one canonical slug per reading
resolves directly (upper case, the first option's own slug, `/read/haftarah/<reading>` and non-shortest ranges are still
accepted and rewritten, since each names one reading).

The questions as they were put:

1. Tab as `#shishi` (chosen) or `?tab=shishi`?
2. A shared link whose settings are all default is written bare, so it opens in the recipient's own settings (chosen,
   per "typical link is just /read/mikeitz"). The alternative keeps a marker, such as `?shared`.
3. Should an ambiguous short form like `/read/chanukah/day-3` go to the Readings search (chosen), or should a few
   hand-written aliases pick one (for example Ashkenazim)?
4. Should transliterated alternatives (`bereshit`, `devarim`) also be first-class aliases? Today they go through the
   search fallback.

## Phase 2, as built

- At the edge, an old address is ONE 301 straight to the canonical nice address (the table carries the verse counts, so
  a range is shortened there too: `/read/GEN.1.1-1.31` -> `/read/genesis/1`), its `at=` as the Location's `#fragment`
  (browsers take a Location's fragment; the e2e checks Chromium lands on it). The search fallback is a 302 (a later alias
  may claim the words). An old id with no nice form (`Nitzavim~2`, an unknown option) is served as it is.
- Old form = one path segment naming a catalogue reading exactly (or `GEN.1.1-2.3`), and a query with `v` (or `at`,
  `style`, `tabs`, `midi`). A path and a query are read independently, so a mix also works.
- In the app, `canonicalAddress` rewrites any non-canonical address with `history.replaceState` on load and on
  back/forward (the dev server already 301s like the edge); the recent-shared list is migrated in `cleanRecent`.
- `view=book` is no longer written in a /read link (it stays in the in-page profile; the Readings page keeps its own).
- Chatan Torah tabs: the old `TAB_RE` (12 characters) never read `at=CHATANHATORAH`; the nice form does (`#chatan-hatorah`),
  and the edge maps those old links too.

The plan, as it was:

- Move the codec to `src/mobile/niceUrl.ts`, with the slug tables generated into `src/mobile/generated/nice-slugs.json`.
  This proof becomes `tests/unit/mobile-nice-url.test.ts`. The catalogue and range sweeps go to `tests/corpus/`.
- `routeUrl` writes the nice form and `parseRoute` reads both forms. Add the replaceState migration and the cleanRecent
  migration.
- `deploy/edge.ts`: the 301 for `/read/<old-id>` from the generated table, plus edge-route tests.
- e2e (`scripts/mobile-e2e.ts`): old link → nice URL in the address bar, Share gives the nice form, and a nice link
  with settings opens them.
