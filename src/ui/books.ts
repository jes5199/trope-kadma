import { BOOK_CODES } from '../core/catalog/range';

/** readings.jsonl book id -> full English name (the "[Book]" heading over the text). R-BOOK-HEAD-NUMERAL (reference b61
 *  b61-1kgs7-chanukah2-full.png "[1 Kings]"; b54b 20_18w4-full.png "[1 Samuel]"): the numbered books are written with
 *  a digit; "[2 Samuel]", "[2 Kings]" by the same rule (UNVERIFIED: no shot shows their heading). */
const BOOKS: Readonly<Record<string, string>> = {
  gen: 'Genesis', exo: 'Exodus', lev: 'Leviticus', num: 'Numbers', deu: 'Deuteronomy', jos: 'Joshua', jud: 'Judges',
  '1sa': '1 Samuel', '2sa': '2 Samuel', '1ki': '1 Kings', '2ki': '2 Kings', isa: 'Isaiah', jer: 'Jeremiah',
  eze: 'Ezekiel', hos: 'Hosea', joe: 'Joel', amo: 'Amos', oba: 'Obadiah', jon: 'Jonah', mic: 'Micah', hab: 'Habakkuk',
  zec: 'Zechariah', mal: 'Malachi', psa: 'Psalms', rut: 'Ruth', sos: 'Song of Songs', qoh: 'Ecclesiastes',
  lam: 'Lamentations', est: 'Esther', neh: 'Nehemiah',
};

const CODE_BY_ID: Record<string, string> = Object.fromEntries(Object.entries(BOOK_CODES).map(([c, id]) => [id, c]));

export const bookName = (id: string): string => BOOKS[id] ?? id;
/** The blue book heading over the text, "[Numbers]". Genesis alone reads "[Genesis ]", a space before the bracket
 *  (shots/gv/2b, batch 7; b5 yhk (reference msg 50921): "[Exodus]", "[Isaiah]", "[Joshua]" have none). The original's
 *  quirk, copied. */
export const bookHeading = (id: string): string => `[${HEADING_NAME[id] ?? bookName(id)}${id === 'gen' ? ' ' : ''}]`;
/** R-BOOK-HEAD-MEGILLOT (reference b58, text/6-*-colours-full.png, the Megillot reading): three megillot head their text with
 *  their Hebrew name, "[Shir HaShirim]", "[Koheles/Ecclesiastes]" (Koheles, though sedrot names the option "Kohelet/…"),
 *  "[Eichah/Lamentations]"; Esther and Ruth keep "[Esther]", "[Ruth]". Not in the content data: the original's strings. */
const HEADING_NAME: Readonly<Record<string, string>> = { sos: 'Shir HaShirim', qoh: 'Koheles/Ecclesiastes', lam: 'Eichah/Lamentations' };
/** A tab's range book (AliyahTabs rangeLabel). R-TAB-ABBREV-CODE: the sedrot book code with its first letter capital
 *  and the rest small, then a dot: "Gen.", "Exo.", "Num.", "Deu.", "Isa.", "1Sa.", "1Ki.", "2Ki." (reference b61 *-tabs.png
 *  Gen./Num./1Ki.; gv/1b-opened.png Exo.; b53 5a-deu1_12-top.png Deu., 5b-2ki4_15w2-top.png 2Ki.; b54b 20_18w4-full.png
 *  1Sa.; b5 yhk-2b-yitro-haftarah.png Isa.). Ours wrote "Ex.", "Deut.", "I Kings", "I Sam." before b61. The other
 *  haftarah books (Jos., Jud., Jer., Eze. ...) follow the same rule, UNVERIFIED. */
export const bookAbbrev = (id: string): string => {
  const c = CODE_BY_ID[id];
  if (!c) return id;
  const k = c.search(/[A-Z]/);
  return `${c.slice(0, k + 1)}${c.slice(k + 1).toLowerCase()}.`;
};
/** Upper-case sedrot code for the status bar, e.g. `gen` -> `GEN`. */
export const bookCode = (id: string): string => CODE_BY_ID[id] ?? id.toUpperCase();
