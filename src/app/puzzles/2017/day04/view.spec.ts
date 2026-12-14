import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_LETTERS, MAX_WORDS, passphrases } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) =>
  [...passphrases(part)(input)].map(({ view }) => draw(view, input).panels[0].text);

/** The longest words allowed, in a line of many pages. */
const wide = Array.from({ length: MAX_WORDS }, (_, i) =>
  String.fromCharCode(97 + (i % 26), 97 + Math.floor(i / 26)).padEnd(MAX_LETTERS, 'z'),
).join(' ');

describe('2017 day 4 view', () => {
  it('marks the words and says what was found', () => {
    expect(play(1, 'ox yak ox').at(-2)).toContain('+ ox\n+ yak\n! ox\n');
    expect(play(2, 'tea cow ate').at(-2)).toContain('! ate           aet\n');
    expect(play(2, 'tea cow ate').at(-2)).toContain('aet seen: invalid\nin set 2  valid 0');
    expect(play(1, 'ox yak').at(-2)).toContain('no repeat: valid\nin set 2  valid 1');
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    for (const input of [example, wide]) {
      const rows = play(part, input).map((text) => text.split('\n'));
      expect(new Set(rows.map((r) => r.length))).toEqual(new Set([12]));
      expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  });
});
