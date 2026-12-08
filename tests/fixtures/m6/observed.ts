// What the original shows (docs/OBSERVED.md batch 13; images in $TT_HANDOFF/shots/m6/, not committed),
// transcribed for the M6 gates. Read off the PNGs: background colours are the exact pixel values, word extents from
// the coloured boxes (scratch analysis: grey boxes per frame found by pixel colour 200/229, mapped to the words on the
// row), status texts read from sNN.png.

/** Colour group of every word (in order, paragraph markers left out), as the default colours show it:
 *  A = Aqua (Sof Pasuk), F = Fuchsia (Etnachta), Y = Yellow (Zakef Katon), B = Blue (End of Aliyah), W = White. */
export const GROUP_COLOURS: Record<string, { ref: string; colours: string; note?: string }[]> = {
  // m6-gen-a-highlight-groups-a/b.png. Gen 1:7 only up to its 12th word (the b shot ends there); 1:8 is not in the shots.
  gen: [
    { ref: '1:1', colours: 'FFFAAAA' },
    { ref: '1:2', colours: 'WYYYFFFYYAAA' },
    { ref: '1:3', colours: 'FFFFA' },
    { ref: '1:4', colours: 'WWFFYYAAAA' },
    { ref: '1:5', colours: 'YYYYFFFAAAA' },
    { ref: '1:6', colours: 'YYFFFFYYAAA' },
    { ref: '1:7', colours: 'WWWWYYYYYYYF', note: 'first 12 words' },
  ],
  // m6-esther-a-highlight-groups-a/b.png
  est: [
    { ref: '1:1', colours: 'FFFWWYYYWAAA' },
    { ref: '1:2', colours: 'FFWWWYYYAAA' },
    { ref: '1:3', colours: 'YYYYYFFWWWWAAA' },
    { ref: '1:4', colours: 'WYYYYFFYYAAA' },
    { ref: '1:5', colours: 'WWWWWWWWWWWFFFWAAA' },
  ],
  // m6-ps150-a-highlight-groups-a/b.png (the last group of the chapter is End of Aliyah, Blue)
  psa: [
    { ref: '150:1', colours: 'WWFFWAA' },
    { ref: '150:2', colours: 'FFWWA' }, // כרב (MUNACH) is not filled: read again for tt-en6 (was FFWAA)
    { ref: '150:3', colours: 'WFFWWA' }, // בנבל (MUNACH) is not filled: read again for tt-en6 (was WFFWAA)
    { ref: '150:4', colours: 'WFFWAA' },
    { ref: '150:5', colours: 'FFWAA' },
    { ref: '150:6', colours: 'WWWWB' },
  ],
};

/** Gen 1:1 – the 12th word of 1:7 with "Use ten default colors" (shots/m523/m523-gen-highlight-ten-palette-a/b.png):
 *  R = Red, L = the Version 6 blue (LightBlue), Y = Yellow, O = Orange, G = Green, A = Aqua. */
export const GROUP_COLOURS_TEN = [
  { ref: '1:1', colours: 'LLLRRRR' }, { ref: '1:2', colours: 'OYYYLLLYYRRR' }, { ref: '1:3', colours: 'LLLLR' },
  { ref: '1:4', colours: 'GGLLYYRRRR' }, { ref: '1:5', colours: 'YYYYLLLRRRR' }, { ref: '1:6', colours: 'YYLLLLYYRRR' },
  { ref: '1:7', colours: 'AAAOYYYYYYYL' },
];

/**
 * sel-gen1_1-1_3: the selection stepped through Gen 1:1–1:4 one word at a time. wNN.png is the text (the selected word
 * dark grey 200,200,200, the rest of its phrase light grey 229,229,229, the English span 200,200,200), sNN.png the status
 * bar. w34 was not captured (s34 is 1:5's first word). `phrase` = word indices (in the verse) of the boxed phrase.
 */
export const SEL_FRAMES: { verse: number; word: number; status: string; phrase: number[]; english: string }[] = (() => {
  const P = (verse: number, words: number[], english: string, statuses: string[]) =>
    words.map((word, i) => ({ verse, word, status: statuses[i], phrase: words, english }));
  return [
    ...P(1, [0, 1, 2], 'In the beginning God created', ['TIPCHA', 'MUNACH', 'ETNACHTA']),
    ...P(1, [3, 4, 5, 6], 'the heavens and the earth.', ['MERCHA', 'TIPCHA', 'MERCHA', 'SILLUQ']),
    ...P(2, [0, 1, 2, 3], 'Now the earth was formless and empty.', ['REVII', 'MERCHA', 'PASHTA', 'ZAKEF KATON']),
    ...P(2, [4, 5, 6], 'Darkness was on the surface of the deep.', ['TIPCHA', 'MUNACH', 'ETNACHTA']),
    ...P(2, [7, 8], "God's Spirit", ['MUNACH', 'ZAKEF KATON']),
    ...P(2, [9, 10, 11], 'was hovering over the surface of the waters.', ['TIPCHA', 'MERCHA', 'SILLUQ']),
    ...P(3, [0, 1, 2, 3], 'God said, "Let there be light,"', ['MERCHA', 'TIPCHA', 'MUNACH', 'ETNACHTA']),
    ...P(3, [4], 'and there was light.', ['SILLUQ']),
    ...P(4, [0, 1, 2, 3], 'God saw the light that it was good.', ['DARGA', 'TEVIR', 'TIPCHA', 'ETNACHTA']),
    ...P(4, [4, 5], 'God divided', ['MUNACH', 'ZAKEF KATON']),
    ...P(4, [6, 7, 8, 9], 'the light from the darkness.', ['MERCHA', 'TIPCHA', 'MERCHA', 'SILLUQ']),
  ];
})();
/** s34.png: the next word after the frames. */
export const SEL_S34 = { ref: 'GEN 1:5', status: 'KADMA' };

/**
 * The English pane row by row (one row per Hebrew data line; a row starts level with its line), as printed:
 * m6-english-select-tohu.png (Gen 1:1–1:7, 10 rows), m6-esther-*-b.png (Esther 1:1–1:6; the original also wraps an
 * over-long Hebrew line onto a row of its own with no English: that is a wrap, not a data line, and is left out here),
 * m6-ps150-a-…-a/b.png (Psalm 150).
 */
export const ENGLISH_ROWS: Record<string, { from: string; to: string; rows: string[] }> = {
  gen: { from: '1:1', to: '1:7', rows: [
    '(1)1: In the beginning God created the heavens and the earth.',
    "2: Now the earth was formless and empty. Darkness was on the surface of the deep. God's Spirit",
    'was hovering over the surface of the waters. 3: God said, "Let there be light,"',
    'and there was light. 4: God saw the light that it was good.',
    'God divided the light from the darkness. 5: God called the light Day,',
    'and the darkness He called Night. There was evening and there was morning, one day.',
    '',
    '6: God said, "Let there be an expanse in the midst of the waters, and let it divide',
    'the waters from the waters." 7: God made the expanse, and divided the waters which were under the expanse',
    'from the waters which were above the expanse,',
  ] },
  est: { from: '1:1', to: '1:6', rows: [
    '(1)1: Now it happened in the days of Achashverosh (this is Achashverosh who reigned from Hoddu even to Cush,',
    'over one hundred twenty-seven provinces), 2: that in those days,',
    'when the king Achashverosh sat on the throne of his kingdom, which was in Shushan the palace,',
    '3: in the third year of his reign, he made a feast for all his princes and his servants;',
    'the host of Paras and Madai, the nobles and princes of the provinces, being before him;',
    '4: when he showed the riches of his glorious kingdom and the honor of his excellent majesty',
    'many days, even one hundred eighty days. 5: When these days were fulfilled,',
    'the king made for all the people who were present in Shushan the palace,',
    "both great and small, a feast for seven days, in the court of the garden of the king's palace.",
    '6: There were hangings of white cloth, of green, and of blue, fastened with cords of fine linen and purple',
    'to silver rings and pillars of marble: the couches were of gold and silver,',
  ] },
  psa: { from: '150:1', to: '150:6', rows: [
    '(150)1: HaleluYah!', 'Praise the Almighty in His sanctuary!', 'Praise Him in the skies of His power!',
    '2: Praise Him for His mighty acts!', 'Praise Him according to His excellent greatness!',
    '3: Praise Him with the sounding of the shofar!', 'Praise Him with harp and lyre!',
    '4: Praise Him with tambourine and dancing!', 'Praise Him with stringed instruments and flute!',
    '5: Praise Him with loud cymbals!', 'Praise Him with ringing cymbals!',
    '6: Let everything that has breath praise GOD!', 'HaleluYah!',
  ] },
};

/** Pausal mark colours read off m6-gen-b-pausal-*.png and m6-esther-b-pausal-*.png (code → colour; null = black). */
export const PAUSAL_SEEN: { where: string; code: string; colour: 'red' | 'orange' | 'green' | 'grey' | null }[] = [
  { where: 'Gen 1:1 הארץ silluq', code: '75', colour: 'red' }, { where: 'Gen 1:1 בראשית tipcha', code: '73', colour: 'orange' },
  { where: 'Gen 1:1 ברא munach', code: '74', colour: 'green' }, { where: 'Gen 1:1 אלהים etnachta', code: '92', colour: 'red' },
  { where: 'Gen 1:1 את mercha', code: '71', colour: 'green' }, { where: 'Gen 1:2 והארץ revia', code: '81', colour: 'red' },
  { where: 'Gen 1:2 תהו stress pashta', code: '33', colour: 'orange' }, { where: 'Gen 1:2 תהו positional pashta', code: '03', colour: 'grey' },
  { where: 'Gen 1:2 ובהו zakef', code: '80', colour: 'red' }, { where: 'Gen 1:4 וירא darga', code: '94', colour: 'green' },
  { where: 'Gen 1:4 אלהים tevir', code: '91', colour: 'orange' }, { where: 'Gen 1:5 ויקרא kadma', code: '63', colour: 'green' },
  { where: 'Gen 1:5 אלהים mahpach', code: '70', colour: 'green' }, { where: 'Gen 1:5 לאור pashta', code: '03', colour: 'orange' },
  { where: 'Gen 1:7 אלהים zarqa', code: '02', colour: 'orange' }, { where: 'Gen 1:7 את־הרקיע stress segol', code: '31', colour: 'red' },
  // tt-woc: the original draws segol twice here; the positional copy (01, over the last letter) is grey
  { where: 'Gen 1:7 את־הרקיע positional segol', code: '01', colour: 'grey' },
  { where: 'Esth 1:2 על yetiv', code: '10', colour: 'orange' }, { where: 'Esth 1:5 המלך pazer', code: '83', colour: 'orange' },
  { where: 'Esth 1:5 הנמצאים telisha ketana', code: '04', colour: 'green' }, { where: 'Esth 1:5 הבירה azla', code: '61', colour: 'orange' },
  { where: 'Esth 1:5 בחצר zakef gadol', code: '85', colour: 'red' },
];
