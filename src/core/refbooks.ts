// The books of the Tanakh by every name a reader may type (tt-ri6s.14, owner request): English (the Christian
// names and their usual abbreviations, SBL / Chicago / BibleGateway style), Jewish transliterated Hebrew (Sephardi and
// Ashkenazi spellings), and Hebrew script. OUR table (not from the original app). Pure data and string keys.
//
// Book ids are readings.jsonl's (`gen`, `1ki`, `qoh`, `sos` …); books our text lacks (Chronicles, Job, …) get ids of
// the same shape, so a reference to them is understood and answered "not in this app's text".

export type RefBook = {
  id: string;
  /** the English name in labels */ name: string;
  /** English / Christian names and abbreviations; a numbered book's are written without its number */ english: readonly string[];
  /** Jewish names in Latin letters, without the number */ translit: readonly string[];
  /** Hebrew script, without niqqud and without the number letter */ hebrew: readonly string[];
  /** 1 or 2 for Samuel, Kings, Chronicles */ num?: 1 | 2;
};

const b = (id: string, name: string, english: string[], translit: string[], hebrew: string[], num?: 1 | 2): RefBook =>
  ({ id, name, english, translit, hebrew, ...(num && { num }) });

const SAM_EN = ['samuel', 'sam', 'sa', 'sm', 'sml', 's'];
const SAM_JW = ['shmuel', 'shemuel', 'shmuail', 'schmuel'];
const KGS_EN = ['kings', 'kgs', 'kg', 'ki', 'kin', 'kngs', 'k'];
const KGS_JW = ['melachim', 'melakhim', 'mlachim', 'malachim', 'melochim', 'melokhim'];
const CHR_EN = ['chronicles', 'chron', 'chr', 'chro', 'ch', 'paralipomenon'];
const CHR_JW = ['divrei hayamim', 'divre hayamim', 'divrei hayomim', 'dibre hayamim', 'divrei yamim'];

/** In Tanakh order (Torah, Nevi'im, Ketuvim): the order a list of several matches is given in. */
export const REF_BOOKS: readonly RefBook[] = [
  b('gen', 'Genesis', ['genesis', 'gen', 'ge', 'gn'],
    ['bereshit', 'bereishit', 'breishit', 'breshit', 'bereshis', 'bereishis', 'breishis', 'bereisheet', 'breisheet', 'beresheet', 'beresheit', 'bereishees'], ['בראשית']),
  b('exo', 'Exodus', ['exodus', 'exod', 'exo', 'ex'], ['shemot', 'shmot', 'shemos', 'shmos', 'shemoth'], ['שמות']),
  b('lev', 'Leviticus', ['leviticus', 'lev', 'le', 'lv'], ['vayikra', 'vayyikra', 'vayiqra', 'wayyiqra', 'vaikra'], ['ויקרא']),
  b('num', 'Numbers', ['numbers', 'num', 'nu', 'nm', 'nb'], ['bamidbar', 'bemidbar', 'bmidbar', 'bamidbor', 'bemidbor'], ['במדבר']),
  b('deu', 'Deuteronomy', ['deuteronomy', 'deut', 'deu', 'dt', 'de'], ['devarim', 'dvarim', 'devorim', 'debarim'], ['דברים']),
  b('jos', 'Joshua', ['joshua', 'josh', 'jos', 'jsh'], ['yehoshua', 'yehoshuah', 'yhoshua'], ['יהושע']),
  b('jud', 'Judges', ['judges', 'judg', 'jdg', 'jdgs', 'jg'], ['shoftim', 'shofetim', 'shoftim'], ['שופטים', 'שפטים']),
  b('1sa', '1 Samuel', SAM_EN, SAM_JW, ['שמואל'], 1),
  b('2sa', '2 Samuel', SAM_EN, SAM_JW, ['שמואל'], 2),
  b('1ki', '1 Kings', KGS_EN, KGS_JW, ['מלכים'], 1),
  b('2ki', '2 Kings', KGS_EN, KGS_JW, ['מלכים'], 2),
  b('isa', 'Isaiah', ['isaiah', 'isa', 'is'], ['yeshayahu', 'yeshayah', 'yeshaya', 'yeshayohu', 'yeshaiah'], ['ישעיהו', 'ישעיה']),
  b('jer', 'Jeremiah', ['jeremiah', 'jer', 'je', 'jr'], ['yirmiyahu', 'yirmeyahu', 'yirmiyah', 'yirmiya', 'yirmiyohu'], ['ירמיהו', 'ירמיה']),
  b('eze', 'Ezekiel', ['ezekiel', 'ezek', 'eze', 'ezk'], ['yechezkel', 'yehezkel', 'yechezkiel', 'yekhezkel'], ['יחזקאל']),
  b('hos', 'Hosea', ['hosea', 'hos', 'ho'], ['hoshea', 'hosheia', 'hoshaya'], ['הושע']),
  b('joe', 'Joel', ['joel', 'jl', 'joe'], ['yoel'], ['יואל']),
  b('amo', 'Amos', ['amos', 'am', 'amo'], ['amos'], ['עמוס']),
  b('oba', 'Obadiah', ['obadiah', 'obad', 'oba', 'ob'], ['ovadiah', 'ovadia', 'ovadyah', 'ovadya'], ['עובדיה', 'עבדיה']),
  b('jon', 'Jonah', ['jonah', 'jon', 'jnh'], ['yonah', 'yona'], ['יונה']),
  b('mic', 'Micah', ['micah', 'mic', 'mi'], ['michah', 'micha', 'mikhah', 'mikha'], ['מיכה']),
  b('nah', 'Nahum', ['nahum', 'nah', 'na'], ['nachum'], ['נחום']),
  b('hab', 'Habakkuk', ['habakkuk', 'hab', 'hb'], ['chavakuk', 'havakuk', 'chabakuk', 'chavakkuk'], ['חבקוק']),
  b('zep', 'Zephaniah', ['zephaniah', 'zeph', 'zep', 'zp'], ['tzefaniah', 'tzefanyah', 'tzefanya', 'tsefanya', 'tzephaniah'], ['צפניה']),
  b('hag', 'Haggai', ['haggai', 'hag', 'hg'], ['chaggai', 'chagai', 'chagay'], ['חגי']),
  b('zec', 'Zechariah', ['zechariah', 'zech', 'zec', 'zc'], ['zecharyah', 'zecharia', 'zekharyah', 'zechariyah'], ['זכריה']),
  b('mal', 'Malachi', ['malachi', 'mal', 'ml'], ['malakhi', 'malachi'], ['מלאכי']),
  b('psa', 'Psalms', ['psalms', 'psalm', 'ps', 'psa', 'pss', 'psm', 'pslm', 'psalter'], ['tehillim', 'tehilim', 'tehillin', 'tillim', 'tilim', 'thillim'], ['תהלים', 'תהילים']),
  b('pro', 'Proverbs', ['proverbs', 'prov', 'pro', 'prv', 'pr'], ['mishlei', 'mishle', 'mishley'], ['משלי']),
  b('job', 'Job', ['job', 'jb'], ['iyov', 'iyyov', 'iyob', 'eyov'], ['איוב']),
  b('sos', 'Song of Songs', ['song of songs', 'song of solomon', 'song', 'sos', 'sng', 'sg', 'canticles', 'canticle of canticles', 'cant'],
    ['shir hashirim', 'shir hashirm', 'shir hashirom', 'shir hasirim'], ['שיר השירים']),
  b('rut', 'Ruth', ['ruth', 'rth', 'ru', 'rut'], ['rus', 'rut', 'root'], ['רות']),
  b('lam', 'Lamentations', ['lamentations', 'lam', 'la'], ['eichah', 'eicha', 'eikhah', 'eikha', 'echah', 'echa', 'ekha'], ['איכה']),
  b('qoh', 'Ecclesiastes', ['ecclesiastes', 'eccles', 'eccl', 'ecc', 'ec', 'qoh', 'qoheleth'],
    ['kohelet', 'koheles', 'qohelet', 'koheleth', 'kohellet', 'koheles'], ['קהלת']),
  b('est', 'Esther', ['esther', 'esth', 'est', 'es'], ['ester', 'esther', 'estair'], ['אסתר']),
  b('dan', 'Daniel', ['daniel', 'dan', 'da', 'dn'], ['daniel', 'doniel', 'daniyel'], ['דניאל']),
  b('ezr', 'Ezra', ['ezra', 'ezr'], ['ezra', 'ezro'], ['עזרא']),
  b('neh', 'Nehemiah', ['nehemiah', 'neh', 'ne'], ['nechemiah', 'nechemyah', 'nechemya', 'nehemyah', 'nechemia'], ['נחמיה']),
  b('1ch', '1 Chronicles', CHR_EN, CHR_JW, ['דברי הימים'], 1),
  b('2ch', '2 Chronicles', CHR_EN, CHR_JW, ['דברי הימים'], 2),
];

export const refBook = (id: string): RefBook | undefined => REF_BOOKS.find((x) => x.id === id);

// ---- keys

/** Latin text as a book key: lower case, accents, apostrophes, dots and hyphens gone, words run together, a book
 *  number (1, I, 1st, First, Alef, Rishon …; 2, II, 2nd, Second, Bet, Sheni …) moved to the front as a digit. */
export function latinBookKey(s: string): string {
  let words = s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[’‘'`ʼ".]/g, '').replace(/[-_/]/g, ' ').trim().split(/\s+/).filter(Boolean);
  words = words.filter((w) => !FILLER.has(w));
  let num = '';
  if (words.length > 1 && NUM_WORD[words[0]]) num = NUM_WORD[words.shift()!];
  else if (words.length > 1 && NUM_WORD[words[words.length - 1]] && NUM_SUFFIX_OK.has(words[words.length - 1])) num = NUM_WORD[words.pop()!];
  else if (/^[12](st|nd)?[a-z]/.test(words[0] ?? '')) { num = words[0][0]; words[0] = words[0].replace(/^[12](st|nd)?/, ''); }
  return num + words.join('');
}
const NUM_WORD: Readonly<Record<string, string>> = {
  1: '1', i: '1', '1st': '1', first: '1', alef: '1', aleph: '1', rishon: '1',
  2: '2', ii: '2', '2nd': '2', second: '2', bet: '2', beth: '2', beit: '2', bais: '2', sheni: '2',
};
/** Number words that may follow the name ("Shmuel Alef", "Kings II"); bare digits may not (they are the chapter). */
const NUM_SUFFIX_OK = new Set(['i', 'ii', 'alef', 'aleph', 'rishon', 'bet', 'beth', 'beit', 'bais', 'sheni']);
const FILLER = new Set(['book', 'of', 'the', 'sefer', 'sepher', 'megillat', 'megilat', 'megillas', 'megilas', 'megillah', 'megila']);

/** Hebrew text as a book key: niqqud, cantillation, geresh, gershayim, maqaf, quotes and spaces gone; a book number
 *  letter (א/ב) after the name kept at the end ("שמואלא"). */
export function hebrewBookKey(s: string): string {
  return s.normalize('NFC').replace(/[֑-ׇ]/g, (c) => (c === '־' ? ' ' : '')).replace(/[׳״'"\s]/g, '');
}

/** Every key a book answers to: its English and transliterated names as latinBookKey writes them, its Hebrew ones as
 *  hebrewBookKey does. A numbered book's keys carry its number ("1samuel", "2shmuel", "שמואלב"). */
export function bookKeys(book: RefBook): { latin: string[]; hebrew: string[] } {
  const n = book.num ? String(book.num) : '';
  const latin = [...new Set([...book.english, ...book.translit].map((a) => n + latinBookKey(a)))];
  const hebrew = book.hebrew.map((h) => hebrewBookKey(h) + (book.num ? (book.num === 1 ? 'א' : 'ב') : ''));
  return { latin, hebrew };
}
