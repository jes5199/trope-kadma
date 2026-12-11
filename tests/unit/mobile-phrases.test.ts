// src/mobile/phrases.ts R-LABEL-PHRASES: a reading's label wraps between its phrases, never inside a short one.
import { describe, expect, it } from 'vitest';
import { labelPhrases, MAX_PHRASE, phraseRuns } from '../../src/mobile/phrases';

describe('labelPhrases (R-LABEL-PHRASES)', () => {
  it('keeps a parenthetical whole and "Day N" with its holiday and "Today:"', () => {
    expect(labelPhrases('Today: Chanukah Day 6 (Rosh Chodesh)')).toEqual(['Today: Chanukah Day 6', '(Rosh Chodesh)']);
    expect(labelPhrases('Chanukah Day 6 (Rosh Chodesh)')).toEqual(['Chanukah Day 6', '(Rosh Chodesh)']);
    expect(labelPhrases('Pesach Day 3 (Chol HaMoed)')).toEqual(['Pesach Day 3', '(Chol HaMoed)']);
    expect(labelPhrases('Today: Chanukah Day 5')).toEqual(['Today: Chanukah Day 5']);
  });
  it('keeps a multi-word name together, and its "Day N"', () => {
    expect(labelPhrases('Today: Rosh Chodesh Day 1')).toEqual(['Today: Rosh Chodesh Day 1']);
    expect(labelPhrases('Rosh Hashanah Day 2')).toEqual(['Rosh Hashanah Day 2']);
    expect(labelPhrases('Simchat Torah')).toEqual(['Simchat Torah']);
    expect(labelPhrases('Shabbat Mikeitz+Rosh Chodesh (Shvi\'i:Rosh Chodesh) Day 6'))
      .toEqual(['Shabbat Mikeitz+Rosh Chodesh', '(Shvi\'i:Rosh Chodesh)', 'Day 6']);
  });
  it('splits ordinary words, keeps a dash with the word before and a number with its word', () => {
    expect(labelPhrases('Today: Vayigash Weekday')).toEqual(['Today: Vayigash', 'Weekday']);
    expect(labelPhrases('Day 5 Weekday - Ashkenazim')).toEqual(['Day 5', 'Weekday -', 'Ashkenazim']);
    expect(labelPhrases('Shabbat Triennial year 2')).toEqual(['Shabbat Triennial', 'year 2']);
    expect(labelPhrases('Mikeitz')).toEqual(['Mikeitz']);
    expect(labelPhrases('')).toEqual([]);
  });
  it('joined by spaces the phrases are the label', () => {
    for (const l of ['Today: Chanukah Day 6 (Rosh Chodesh)', "Shabbat: Shlishi at Exodus 25:31 (Shvi'i:Rosh Chodesh): Maftir", 'Haftarah (Isaiah 54:1-10)'])
      expect(labelPhrases(l).join(' ')).toBe(l);
  });
  it('keeps only short phrases with a space in them', () => {
    expect(phraseRuns('Today: Chanukah Day 6 (Rosh Chodesh)')).toEqual([{ text: 'Today: Chanukah Day 6', keep: true }, { text: '(Rosh Chodesh)', keep: true }]);
    expect(phraseRuns('Mikeitz Weekday')).toEqual([{ text: 'Mikeitz', keep: false }, { text: 'Weekday', keep: false }]);
    const long = '(Ashkenazim: Isaiah 66:1-24; Sephardim: Isaiah 66:1-24, 23)';
    expect(long.length).toBeGreaterThan(MAX_PHRASE);
    expect(phraseRuns(`Haftarah ${long}`)).toEqual([{ text: 'Haftarah', keep: false }, { text: long, keep: false }]);
  });
});
