import { example } from './example';
import { collide, nearest } from './solver';
import { draw } from './view';

const frames = (solver: typeof nearest | typeof collide, input: string) =>
  [...solver(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2017 day 20 view', () => {
  it('marks the best candidate in part 1', () => {
    const all = frames(nearest, example);
    expect(all.at(-1)!.join('\n')).toContain('best so far: 3');
    expect(all.some((rows) => rows.some((r) => r.startsWith('>*   3')))).toBe(true);
  });

  it('logs collisions, counts survivors and plots particles in part 2', () => {
    const all = frames(collide, example);
    expect(all.at(-1)!.join('\n')).toContain('alive 3/6');
    expect(all.some((rows) => rows.includes('t=2: 0 1 2'))).toBe(true);
    expect(all.some((rows) => rows.join('').includes('X'))).toBe(true);
  });

  it.each([nearest, collide])('keeps a constant height and a narrow width, also for 1000 particles', (solver) => {
    const big = Array.from({ length: 1000 }, (_, i) => `p=<${i},${-i * 3},${i % 7}>, v=<${i % 5},1,-1>, a=<${i % 3},0,${i % 2}>`).join('\n');
    for (const input of [example, big]) {
      const all = frames(solver, input);
      expect(new Set(all.map((r) => r.length)).size).toBe(1);
      for (const rows of all) expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(30);
    }
  });

  it('highlights the particles compared or hit', () => {
    const input = '\n p=<1,0,0>, v=<0,0,0>, a=<0,0,0>\n\n  p=<-1,0,0>, v=<1,0,0>, a=<0,0,0>\np=<1,0,0>, v=<-1,0,0>, a=<0,0,0> \n';
    const one = [...nearest(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    const two = [...collide(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    expect(one).toEqual(['', 'all', 'all', ' p=<1,0,0>, v=<0,0,0>, a=<0,0,0>', ' p=<1,0,0>, v=<0,0,0>, a=<0,0,0>', '  p=<-1,0,0>, v=<1,0,0>, a=<0,0,0>', 'p=<1,0,0>, v=<-1,0,0>, a=<0,0,0> ', '']);
    expect(two).toEqual(['', 'all', '  p=<-1,0,0>, v=<1,0,0>, a=<0,0,0>+p=<1,0,0>, v=<-1,0,0>, a=<0,0,0> ', '  p=<-1,0,0>, v=<1,0,0>, a=<0,0,0>+p=<1,0,0>, v=<-1,0,0>, a=<0,0,0> ', '']);
  });
});
