import { Part } from '../../puzzle';
import { example } from './example';
import { shop } from './solver';
import { draw } from './view';

const play = (part: Part, input: string) => [...shop(part)(input)].map(({ view }) => draw(view).panels[0].text);

describe('2015 day 21 view', () => {
  it('shows the boss, the shop in use and the progress', () => {
    const texts = play(1, example);
    expect(texts[0]).toContain('boss  hp 45  dmg 9  arm 2\nshop  made up (default)\nloadout 0 of 99');
    expect(texts[1]).toContain('loadout 1 of 99');
    expect(texts[1]).toContain('Twig');
    expect(texts.at(-1)).toContain('best  ');
  });

  it('says when the shop comes from the input', () => {
    const input = `${example}\nWeapons:\nStick 1 2 0`;
    expect(play(1, input)[0]).toContain('shop  from the input');
  });

  it('describes the part and a win or a loss', () => {
    expect(play(1, example)[0]).toContain('least gold to win');
    expect(play(2, example)[0]).toContain('most gold, still losing');
    expect(play(1, example).some((t) => t.includes('result  we win'))).toBe(true);
    expect(play(1, example).some((t) => t.includes('result  we lose'))).toBe(true);
  });

  it.each([1, 2] as const)('keeps part %i the same height and at most 30 columns', (part) => {
    const long = `${example}\nWeapons:\n${'Very long weapon name '.repeat(4)} 5 5 0\nRings:\nA 1 1 0\nB 2 0 1`;
    const rows = play(part, long).map((t) => t.split('\n'));
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(Math.max(...rows.flat().map((r) => r.length))).toBeLessThanOrEqual(30);
  });
});
