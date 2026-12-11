import { Part } from '../../puzzle';
import { example } from './example';
import { duel } from './solver';
import { draw } from './view';

/** The drawn text of the first `limit` steps. */
function play(part: Part, input: string, limit = Infinity) {
  const texts: string[] = [];
  for (const { view } of duel(part)(input)) {
    texts.push(draw(view).panels[0].text);
    if (texts.length >= limit) break;
  }
  return texts;
}

describe('2015 day 22 view', () => {
  it('shows the state, the spells so far and the search size', () => {
    const texts = play(1, example);
    expect(texts[0]).toContain('boss damage 8');
    expect(texts[1]).toContain('you   hp 50  mana 500\nboss  hp 40');
    expect(texts[1]).toContain('spent 0 mana\n-');
    expect(texts.at(-1)).toContain('best  491 mana');
    expect(texts.some((t) => /^seen [1-9]\d*$/m.test(t))).toBe(true);
    expect(texts.some((t) => /^[MDSPR]( [MDSPR])+$/m.test(t))).toBe(true);
  });

  it('describes the part', () => {
    expect(play(1, example)[0]).toContain('least mana to win');
    expect(play(2, example)[0]).toContain('hard mode');
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    const rows = play(part, 'Hit Points: 99\nDamage: 9\nPlayer Hit Points: 1000\nPlayer Mana: 1000', 3000).map((t) => t.split('\n'));
    const short = play(part, example).map((t) => t.split('\n'));
    expect(new Set([...rows, ...short].map((r) => r.length)).size).toBe(1);
    expect(Math.max(...[...rows, ...short].flat().map((r) => r.length))).toBeLessThanOrEqual(30);
  });
});
