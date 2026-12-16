import { example } from './example';
import { evolve, infect } from './solver';
import { draw } from './view';

const frames = (solver: typeof infect, input: string) =>
  [...solver(input)].map(({ view }) => draw(view).panels[0].text.split('\n'));

describe('2017 day 22 view', () => {
  it('shows the carrier, the counts and the node states', () => {
    const one = frames(infect, example);
    expect(one[0][0]).toBe('burst 0 / 10000');
    expect(one[0][4 + 7]).toContain('^');
    expect(one.at(-1)!.join('\n')).toMatch(/infections caused: \d+/);
    expect(one.at(-1)![0]).toBe('burst 10000 / 10000');
    const two = frames(evolve, example);
    expect(two.some((rows) => rows.slice(4).join('').includes('W'))).toBe(true);
    expect(two.some((rows) => rows.slice(4).join('').includes('F'))).toBe(true);
  });

  it.each([infect, evolve])('keeps a constant height and a narrow width, with a bounded number of steps', (solver) => {
    const all = frames(solver, example);
    expect(all.length).toBeLessThan(500);
    expect(new Set(all.map((r) => r.length)).size).toBe(1);
    for (const rows of all) expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(36);
  });

  it.each([infect, evolve])('highlights all of the input while the carrier moves', (solver) => {
    const seen = [...solver(example)].map(({ view }) => draw(view).focus);
    expect(seen.at(0)).toBeUndefined();
    expect(seen.at(-1)).toBeUndefined();
    expect(new Set(seen.slice(1, -1))).toEqual(new Set(['all']));
  });
});
