import { example } from './example';
import { longest, strongest } from './solver';
import { draw } from './view';

const frames = (solver: typeof strongest, input: string) =>
  [...solver(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2017 day 24 view', () => {
  it('shows the counters and the bridges as chains', () => {
    const all = frames(strongest, example);
    expect(all[0][0]).toBe('bridges tried 0');
    expect(all[0][1]).toBe('best strength 0');
    expect(all.some((rows) => rows[5].startsWith('0/3-3/3'))).toBe(true);
    expect(all.at(-1)![1]).toMatch(/^best strength [1-9]\d*$/);
    expect(all.at(-1)!.slice(9).join('').startsWith('0/')).toBe(true);
    expect(frames(longest, example).at(-1)![1]).toMatch(/^best length \d+, strength \d+$/);
  });

  it.each([strongest, longest])('keeps a constant height and a narrow width', (solver) => {
    const all = frames(solver, example);
    expect(new Set(all.map((r) => r.length)).size).toBe(1);
    for (const rows of all) expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(32);
  });

  it('wraps long chains within the width', () => {
    const input = Array.from({ length: 20 }, (_, i) => `${i}/${i + 1}`).join('\n');
    const all = frames(longest, input);
    expect(new Set(all.map((r) => r.length)).size).toBe(1);
    for (const rows of all) expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(32);
    expect(all.at(-1)!.filter((r) => r.startsWith('0/1-')).length).toBeGreaterThan(0);
  });

  it('highlights the components of the bridge, the last added first', () => {
    const input = '\n0/1\n\n  1/2\n';
    const seen = [...strongest(input)].map(({ line, view }) => {
      const { focus } = draw(view, input);
      return { line, focus: focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)) : focus };
    });
    expect(seen[0].focus).toBeUndefined();
    expect(seen[1].focus).toEqual(['0/1']);
    expect(seen.find(({ focus }) => Array.isArray(focus) && focus.length === 2)!.focus).toEqual(['  1/2', '0/1']);
    expect(seen.at(-1)!.focus).toBeUndefined();
  });
});
