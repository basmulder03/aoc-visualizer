import { example } from './example';
import { countComposites, countMuls } from './solver';
import { draw } from './view';

const frames = (solver: typeof countMuls, input: string) =>
  [...solver(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2017 day 23 view', () => {
  it('marks the current instruction and shows the registers and the mul count', () => {
    const all = frames(countMuls, example);
    expect(all[0][0]).toBe('instruction 0 / ' + all.at(-1)![0].split('/ ')[1]);
    expect(all[0].some((r) => r.startsWith('>  0 set b 41'))).toBe(true);
    expect(all.some((rows) => rows.some((r) => r.startsWith('>') && r.includes('mul g e')))).toBe(true);
    expect(all.at(-1)![1]).toBe('pc 29   muls 1521');
  });

  it('shows the candidate, its divisor or prime, and the progress', () => {
    const all = frames(countComposites, example);
    expect(all.some((rows) => rows[2] === 'divisor: prime')).toBe(true);
    expect(all.some((rows) => rows[2] === 'divisor: 2')).toBe(true);
    expect(all.at(-1)![5]).toBe('[####################] 41/41');
    expect(all.at(-1)![0]).toBe('b 41   c 561   step 13');
  });

  it.each([countMuls, countComposites])('keeps a constant height and a narrow width', (solver) => {
    const all = frames(solver, example);
    expect(new Set(all.map((r) => r.length)).size).toBe(1);
    for (const rows of all) expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(36);
  });

  it('highlights the instruction just run', () => {
    const input = '\n  set b 1\n\n mul b b \n';
    const seen = [...countMuls(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)) : [];
    });
    expect(seen).toEqual([[], ['  set b 1'], [' mul b b '], []]);
  });

  it('highlights the set-up and the stride in part 2', () => {
    const input = '\nset b 9\n set c b\n\njnz 1 2\nsub b -2 \njnz 1 -1\n';
    const seen = [...countComposites(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)) : [];
    });
    expect(seen.slice(0, 3)).toEqual([['set b 9', ' set c b', 'jnz 1 2', 'jnz 1 -1'], ['sub b -2 '], []]);
  });
});
