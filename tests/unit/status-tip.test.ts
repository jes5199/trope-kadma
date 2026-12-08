// tt-eys (b7 5-eys-click-gen1_5-vayhi-erev.png, reference msg 51002): clicking a word of a special-melody passage puts the
// passage's note in brackets before the trope name. Gen 1:5 ויהי־ערב (the 8th word, the maqaf group as one) under the
// default style reads exactly "(GEN 1:5)   Trope: [On Simchat Torah: Chanted with 'Festive' melody.]   MERCHA" (the gap
// after "]" the same as after ")": ours two spaces). Control: לילה in the same verse, "(GEN 1:5)   Trope: ETNACHTA".
// The note is the style's MELODY TYPE="TIP" entry (tropedef.xml: LOC="GEN1:5" STARTWORD="8" ENDWORD="11" TIP=...).
import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { loadTropeNames, traditionOf } from '../../src/core/tropes/names';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { byToken, melodyTips } from '../../src/core/melody/passages';
import { verseTropes } from '../../src/ui/layout';
import { StatusBar } from '../../src/ui/StatusBar';
import { wordInfo } from '../../src/ui/wordInfo';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const names = loadTropeNames(readData('encodings/tropenames3.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const style = chosenStyle(styles, styleType('Torah'), undefined)!; // the default (Ashkenazic - Common Melody)
const tips = melodyTips(style);
const words = renderVerse(db.verse('gen', 1, 5)!.text, { book: 'gen' });
const v = { chapter: 1, verse: 5, words, tropes: verseTropes(words, false) };
const letters = (s: string) => s.replace(/[^א-ת]/g, '');
const at = (h: string) => words.findIndex((w) => letters(w.hebrew) === letters(h));
const bar = (wi: number) => {
  const el = StatusBar({ word: wordInfo('gen', [v], 0, wi, tips)!, tradition: traditionOf(names, style.encoding), names }) as { props: { children: unknown[] } };
  return String(el.props.children[0]);
};

describe('the special-melody note in the status bar (tt-eys, b7)', () => {
  it('the default style has the GEN1:5 tip (a positive control on the data)', () => {
    expect(tips).not.toBeNull();
    expect(at('ויהי־ערב')).toBe(7);
  });
  it('Gen 1:5 ויהי־ערב: the bracketed note, then the trope', () => {
    expect(bar(at('ויהי־ערב'))).toBe("(GEN 1:5)  Trope: [On Simchat Torah: Chanted with 'Festive' melody.]  MERCHA");
  });
  it('control: לילה, outside the passage, has no note', () => {
    expect(bar(at('לילה'))).toBe('(GEN 1:5)  Trope: ETNACHTA');
  });
  it('without tips (no style yet) no note', () => {
    expect(wordInfo('gen', [v], 0, 7)!.tip).toBeUndefined();
  });
});

// R-MELODY-WORDS (reference b25 1, shots/b25/1-exo15_2-w1-song-word-*): Exo 15:2 w2 וְזִמְרָת reads "(EXO 15:2)  Trope:
// [Chanted with 'Song of Moses' melody.]  PASHTA", and 15:1's TIP 10–17 underlines אָשִׁירָה … גָּאָה, סוּס, וְרֹכְבוֹ רָמָה
// בַּיָּם: the entry counts the verse's lettered words; the `S` paragraph markers (tokens 10 and 15) are not words.
describe('the Song of Moses notes count lettered words (b25 1)', () => {
  const byTok = byToken(tips!, (r) => db.verse(r.book, r.chapter, r.verse)?.text);
  const ref = (verse: number) => ({ book: 'exo', chapter: 15, verse });
  const toks = (verse: number) => db.verse('exo', 15, verse)!.text.split(' ').filter(Boolean);
  const NOTE = "Chanted with 'Song of Moses' melody.";
  it('15:1: the tokens with the note are ashira … bayam (lettered words 10–17), not the S markers', () => {
    const t = toks(1);
    const noted = t.map((x, i) => (byTok(ref(1), i) === NOTE ? x : null)).filter(Boolean);
    expect(noted).toEqual([')F$I70YRFH', 'LA95/YHWFH03', 'K.I75Y-GF)O74H', 'G.F)F80H', 'S71W.S?', '@W:/ROK:B/O73W', 'RFMF71H', 'BA/Y.F75M00']);
  });
  it('red: asked by token index without byToken, the range would stop at וְרֹכְבוֹ and take in the marker', () => {
    const t = toks(1);
    expect(t.map((x, i) => (tips!(ref(1), i) === NOTE ? x : null)).filter(Boolean)).toEqual(
      ['S', ')F$I70YRFH', 'LA95/YHWFH03', 'K.I75Y-GF)O74H', 'G.F)F80H', 'S', 'S71W.S?', '@W:/ROK:B/O73W']);
  });
  it('15:2 w2 וְזִמְרָת: the status bar the door saw', () => {
    const w15 = renderVerse(db.verse('exo', 15, 2)!.text, { book: 'exo' });
    const v15 = { chapter: 15, verse: 2, words: w15, tropes: verseTropes(w15, false) };
    const el = StatusBar({ word: wordInfo('exo', [v15], 0, 1, byTok)!, tradition: traditionOf(names, style.encoding), names }) as { props: { children: unknown[] } };
    expect(String(el.props.children[0])).toBe("(EXO 15:2)  Trope: [Chanted with 'Song of Moses' melody.]  PASHTA");
  });
});
