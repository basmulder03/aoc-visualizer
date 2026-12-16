import { Part } from '../../puzzle';
import { example } from './example';
import { DuctView, ducts } from './solver';
import { CELL, COLOURS, draw } from './view';

const frames = (part: Part, input: string) =>
  [...ducts(part)(input)].map(({ line, view }) => ({ line, frame: draw(view) }));
const text = ({ frame }: ReturnType<typeof frames>[number]) => frame.panels[0].text;

describe('2016 day 24 view', () => {
  it('shows the search, the table filling, a tour and the route', () => {
    const all = frames(1, '2....0.1');
    const found = text(all.find(({ line }) => line === 'found')!);
    expect(found).toContain('2 . . @ o 0 o 1');
    expect(found).toContain('>0 |   0   2   ·');
    expect(text(all.find(({ line }) => line === 'extend')!)).toContain('try 0 1\n  2 steps');
    expect(text(all.at(-1)!)).toContain('2 * * * * 0 * 1');
    expect(text(all.at(-1)!)).toContain('best 0 1 2\n  9 steps');
  });

  it('stays narrow and keeps the same height, even with ten points', () => {
    for (const input of [example, '0123456789' + '.'.repeat(20)]) {
      for (const part of [1, 2] as const) {
        const all = frames(part, input).map((f) => text(f).split('\n'));
        expect(new Set(all.map((lines) => lines.length)).size).toBe(1);
        expect(Math.max(...all.flat().map((line) => line.length))).toBeLessThanOrEqual(36);
      }
    }
  });

  it('keeps the same height when a distance reaches four digits', () => {
    const input = '0' + '.'.repeat(1000) + '1234567';
    // Drawing every step of so long a corridor is slow, and the table only changes at these.
    const steps = [...ducts(1)(input)].filter(({ line }) => line !== 'spread');
    const all = steps.map(({ view }) => draw(view).panels[0].text.split('\n'));
    expect(new Set(all.map((lines) => lines.length)).size).toBe(1);
    expect(Math.max(...all.flatMap((lines) => lines.map((line) => line.length)))).toBeLessThanOrEqual(36);
    expect(all.at(-1)!.join('\n')).toContain('1007');
  });

  it('keeps one table on a big grid with short distances', () => {
    const rows = ['01234567'.padEnd(181, '.'), ...Array<string>(40).fill('.'.repeat(181))];
    const first = ducts(1)(rows.join('\n')).next().value as { view: DuctView };
    const lines = draw(first.view).panels[0].text.split('\n');
    expect(lines.filter((line) => line.includes('|'))).toHaveLength(8);
  });

  it('draws a big grid as a picture', () => {
    const rows = ['0' + '.'.repeat(98) + '1', ...Array<string>(9).fill('#'.repeat(100))];
    const { frame } = frames(1, rows.join('\n')).at(-1)!;
    const { width, height, pixels } = frame.image!;
    expect([width, height]).toEqual([100 * CELL, 10 * CELL]);
    // The route along the top row, between the two tiles.
    expect([...pixels.slice(50 * CELL * 4, 50 * CELL * 4 + 3)]).toEqual(COLOURS['*']);
    expect(frame.panels[0].text).not.toContain('#');
    expect(frames(1, example)[0].frame.image).toBeUndefined();
  });

  it('draws nothing before the first step', () => {
    expect(draw(undefined).panels).toHaveLength(0);
  });

  it.each([1, 2] as const)('highlights all of the input while part %i searches', (part) => {
    const seen = frames(part, example).map(({ frame }) => frame.focus);
    expect(seen.at(0)).toBeUndefined();
    expect(seen.at(-1)).toBeUndefined();
    expect(new Set(seen.slice(1, -1))).toEqual(new Set(['all']));
  });
});
