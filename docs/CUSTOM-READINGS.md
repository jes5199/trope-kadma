# Custom readings (M11)

A custom reading is a named set of verse ranges, one per slot (Rishon … Maftir, or Reading 1 … 6), saved in the
browser and opened like any reading. A teacher can send one to a student as a file (owner request: "teacher → student
as a file, not email").

Evidence: reference msg 50622 — `shots/m553c/c01…c35`, the original's save file `data/custom/custom-sedrot-final.xml`, and
the speak strings `speak/m553/m553c-*`. What the original does and where we differ: `docs/OBSERVED.md`, batch M11.

Code: `src/core/custom/custom.ts` (types, save file, lists, catalogue entries, Play's parts),
`src/core/custom/exchange.ts` (the exchange file), `src/ui/custom/` (storage, the form, import, the App glue).

## The form (Readings → Custom readings)

As the original (c01, c03-*, c04, c09):

- **Custom reading name:** an editable combo. Typing a name and pressing **Save** saves the form under it ("Custom
  reading NAME was saved."). Picking a saved name from the list loads its slots and switches the type radio. The list
  holds every saved reading, all types mixed. **Delete** asks "Do you want to delete the custom reading
  NAME?" (Yes / No), then says "Custom reading NAME was deleted." The list is in plain byte order ("Reference HH" before
  "Reference Haftarah", reference msg 50632).
- **Custom reading type:** Torah, Haftarah, Megillah, High Holidays Torah. Torah and High Holidays Torah have Rishon …
  Shvii, a gap, then Maftir; Haftarah has Reading 1–6; Megillah has Reading 1–2. Switching type keeps a slot the new
  type can hold (Torah ↔ High Holidays Torah, a book both list) and clears the others.
- Each slot: a read-only box showing the range as the save file writes it (`GEN1:1-1:5`, `NUM6:22-7:2`), **Edit** and
  **Clear**.
- **Edit** opens "Edit SLOT reading": Select book, Starting chapter : verse, To chapter : verse (two-digit numbers), Set
  and Cancel. The rest of the form is greyed while it is open. Book lists: Torah: Genesis … Deuteronomy; High Holidays
  Torah: Genesis, Numbers, Leviticus, Deuteronomy; Haftarah: the 19 books of c22; Megillah: Esther, Lamentations
  (Eichah), Koheles (Ecclesiastes), Ruth, Song of Songs (Shir HaShirim). The chapter lists hold only chapters with text
  (a Haftarah book: its haftarah chapters). High Holidays Torah offers only these chapters (c41, c50, c51; reference msgs 50632, 50639): Genesis 01
  02 03 04 18 21 22 50, Numbers 29, Leviticus 16 19, Deuteronomy 29 30 — an explicit table, as sedrot.xml's High Holiday
  readings do not yield Genesis 03 04 18; its verse lists are whole chapters. The To lists cannot go backwards: To chapter starts at the starting chapter,
  To verse at the starting verse in that chapter (else at the first verse). Slots may overlap.
- **Open** (enabled once a slot is set) shows the reading: its name as the title, one tab per slot ("Shishi / Num.
  6:22-7:2"), all ticked. An unsaved form opens too (under "Customized reading" if it has no name, as the original: reference b64) until the page reloads.
- **Cancel** closes; **Help** opens the user guide's "Create and Open Custom Readings".

Ours, on purpose: Edit reloads the slot's range (the original's panel does not); Save and Delete are disabled while the
name is empty, and Delete while the name is not saved; at most 64 custom readings; at most 300 verses in a slot and 750
in a reading (Set, Save and Open refuse more). The caps are a few times the longest real readings in the data: an aliyah
72 verses (Mattot+Masei R'vi'i), a haftarah 52, a whole Kohelet 222 (a megillah slot may hold a book), a Torah reading
247 (Mattot+Masei).

## Play

Play on a custom reading is ONE speak() call of every ticked tab from the first, started at the shown tab, marks not
renumbered. Rishon shown: Rishon … Shvii **and Maftir** (54,602 bytes, marks 0–1405). Shishi shown: the same call from
Shishi's first mark (26,218 bytes, marks 739–1405). Maftir shown: from Maftir's first mark (8,335 bytes, marks
1199–1405). All three are byte-identical to the original's (`tests/corpus/speak-m11-custom.test.ts`).

## Storage: the original's save file

localStorage key `tt.customReadings` holds the text of the original's save file, so a file from the original can be
read and ours could be handed back:

```xml
<?xml version="1.0" encoding="UTF-8"?><READINGS><READING NAME="Reference Torah 1" TYPE="Torah" WRAPPED="TRUE" KOHEN="GEN1:1-1:5" LEVI="GEN1:5-1:7"/><READING NAME="Reference Haftarah" TYPE="Haftarah" WRAPPED="FALSE" R1="ISA66:1-66:3" R2="HOS14:2-14:4"/></READINGS>
```

- No whitespace between elements; an empty list is `<READINGS/>`.
- Attributes: `NAME`, `TYPE`, `WRAPPED`, then the set slots in slot order: `KOHEN LEVI SHLISHI REVII CHAMISHI SHISHI
  SHVII MAFTIR` (Torah, High Holidays Torah) or `R1 … R6` (Haftarah, Megillah). Empty slots are left out.
- `TYPE`/`WRAPPED` (all observed, reference msg 50632): Torah `Torah`/`TRUE`, Haftarah `Haftarah`/`FALSE`, Megillah
  `Reading`/`FALSE`, High Holidays Torah `HiHoliday`/`TRUE`.
- Readings stay in the order they were first saved (the reference's file: Reference Torah 1, Reference Torah full, Reference Haftarah,
  Reference Esther, Reference HH); a re-save replaces in place. The name list sorts them.
- A name is escaped (`&amp; &lt; &gt; &quot;`); the original's escaping is UNVERIFIED (no capture has such a name).
- A name holds only XML 1.0 characters (no lone surrogate, no U+FFFE/U+FFFF, no control character), so the file
  always parses back.
- **Text that does not load whole** (it does not parse, or readings were skipped) is copied to
  `tt.customReadings.backup` (a different older backup is kept; the new one goes to `.backup.1`, `.backup.2` …) before
  anything is saved, and a message names the key. If the copy fails, nothing is saved in that session.
- Each of the reference's files (both versions of the final file and the first-save file) round-trips byte for byte
  (`tests/unit/m11-custom.test.ts`).

## The exchange file: `.ttreading` (OURS)

The original's "Export custom reading..." sent the reading through the vendor's server to an e-mail address (From / To
fields, c34, c35). That server is gone, and we do not use its payload. Ours keeps the panel ("Export custom reading
info", "On recipient's computer:" and its three checkboxes) and puts a **Download** button where the e-mail fields were.
The note under the button and "Import custom reading..." are our wording.

The file is `<name with spaces as underscores>.ttreading` (characters other than `A–Z a–z 0–9 _ . -` dropped), UTF-8
JSON:

```json
{
  "format": "tropetrainer-reading",
  "version": 1,
  "reading": {
    "name": "Reference Torah full",
    "type": "torah",
    "slots": { "KOHEN": "GEN1:1-1:5", "LEVI": "GEN1:5-1:7", "MAFTIR": "GEN50:24-50:26" }
  },
  "options": { "useMyMelody": true, "hideMusic": false, "hebrewInMusic": false },
  "melodies": { "Torah": "Ashkenazic - Common Melody" }
}
```

| Field | Meaning |
|---|---|
| `format` | always `"tropetrainer-reading"` |
| `version` | `1`. A reader refuses any other version. |
| `reading.name` | 1–64 characters, XML 1.0 characters only, no control characters |
| `reading.type` | `"torah"`, `"haftarah"`, `"megillah"` or `"hh-torah"` |
| `reading.slots` | slot key → range, as in the save file. Only the type's slot keys. |
| `options.useMyMelody` | "Use my melody setting": the student's melody style for the reading's type becomes `melodies[type]` |
| `options.hideMusic` | "Hide music": the student's staff is turned off |
| `options.hebrewInMusic` | "Use Hebrew text in music": Hebrew lyrics under the staff |
| `melodies` | present only with `useMyMelody`: tropedef TYPE (`Torah`, `Haftarah`, `HiHoliday`, `Esther` …) → the sender's style name |

There are no licence, lock or edition fields: everything is available (owner request). An option applies only when it is
true; false leaves the student's own setting alone.

**Import.** "Import custom reading..." on the form (a file picker), or drop the file anywhere on the window (the reading
then opens). Validation is strict, and a file failing any check is refused with a message naming the check:

- at most 16 KB, read only after the size check; JSON; an object with exactly the fields above (unknown fields, including
  `__proto__`, are refused);
- `format` and `version` as above; a usable name; a known type; slot keys of that type only;
- every range shaped `BOOKc:v-c:v`, its book in the type's book list, both ends real verses in the data, not backwards;
  at most 300 verses in a slot and 750 in all; at least one slot;
- options booleans; at most 8 melodies of names up to 100 characters, each an existing style here (with the styles
  loaded);
- at most 64 custom readings after the import. Over a saved reading of the same name the app asks first ("Do you want
  to replace it?"), as for Delete; Yes replaces it (and the message says so).

The name is only ever rendered as text, and stored escaped in the XML.

## Gates

- `tests/corpus/speak-m11-custom.test.ts`: Play on Rishon, Shishi and Maftir, byte for byte against `m553c-custom-*`;
  red: the call without Maftir (fails at mark 1198), Maftir as a call of its own (fails at mark 0), Shishi started one
  tab early.
  Before the two engine rules below, the Rishon gate failed at marks 179, 550, 577, 636–639 and 657 (seen red, golden numbering).
- Engine rules first shown by that capture (every earlier speak and melody gate unchanged):
  - `src/core/speak/generate.ts`: the verse-end `.` also falls at a part boundary inside a repeated verse (1:5 at the
    end of Rishon, mark 179), and only on a verse that has a sof pasuq (the Decalogue's Ex 20:2–4 have none: marks 550,
    577, 657);
  - `src/core/melody/context.ts` L1: `BEFORE="X"` also holds before `X_LEGARMEH` (MERCHA before MUNACH_LEGARMEH, Ex
    20:4, marks 636–638).
- `tests/unit/m11-custom.test.ts`: the save file round-trip (red: reordered, lower-case WRAPPED, an empty slot written),
  escaping, the name list, the types and book lists, the slot text, Play's parts.
- `tests/corpus/m11-custom.test.ts`: the chapter and verse lists, the catalogue entries, the exchange round-trip, hostile
  files, importing.
- `scripts/m11-custom-e2e.ts`: create, save, reload, load, open, export, delete, import (with `--shots`:
  `docs/evidence/m11-*.png`).
