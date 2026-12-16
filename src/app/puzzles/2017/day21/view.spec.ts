import { example } from './example';
import { eighteen, five } from './solver';
import { draw } from './view';

const frames = (solver: typeof five, input: string) => [...solver(input)].map(({ view }) => draw(view, input).panels[0].text.split('\n'));

describe('2017 day 21 view', () => {
  it('shows the picture and the rule applied, then counts of 3x3 blocks', () => {
    const all = frames(five, example);
    expect(all[0].join('\n')).toContain('.#.\n..#\n###');
    expect(all.some((rows) => rows.some((r) => r.includes(' => ')))).toBe(true);
    expect(all.at(-1)!.join('\n')).toContain('different 3x3 blocks');
    expect(all.at(-1)!.join('\n')).toContain('iteration 5/5');
  });

  it.each([five, eighteen])('keeps a constant height and a narrow width', (solver) => {
    const all = frames(solver, example);
    expect(new Set(all.map((r) => r.length)).size).toBe(1);
    for (const rows of all) expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(36);
  });

  it('highlights the line of the rule applied', () => {
    const input = '\n../.. => .../.../...\n\n  .#./..#/### => #..#/..../..../#..# \n#./.. => .../.../...\n.../.../... => ..../..../..../....\n';
    const one = [...five(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      if (focus === 'all') return 'all';
      return focus ? focus.ranges.map((r) => input.slice(...r)).join('+') : '';
    });
    expect(one).toEqual(['', '  .#./..#/### => #..#/..../..../#..# ', '', '#./.. => .../.../...', '#./.. => .../.../...', '#./.. => .../.../...', '#./.. => .../.../...', '', '../.. => .../.../...', '../.. => .../.../...', '../.. => .../.../...', '../.. => .../.../...', '../.. => .../.../...', '../.. => .../.../...', '../.. => .../.../...', '../.. => .../.../...', '../.. => .../.../...', '', '', '', '']);
  });
});
