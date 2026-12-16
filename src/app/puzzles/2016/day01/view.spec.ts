import { Frame, Part } from '../../puzzle';
import { walk } from './solver';
import { draw } from './view';

const last = (part: Part, input: string): Frame =>
  draw([...walk(part)(input)].at(-1)!.view, input);
const art = (frame: Frame) => frame.panels[0].text;

describe('2016 day 1 view', () => {
  it('draws the walk from the start to where it ends', () => {
    const frame = last(1, 'R3');
    expect(art(frame)).toContain('.S##@.');
    expect(frame.panels[0].label).toContain('1 char = 1 block');
  });

  it('stops at the block visited twice', () => {
    expect(art(last(2, 'R6, R2, R2, R5'))).toContain('X');
    expect(art(last(2, 'R6, R2, R2, R5'))).not.toContain('@');
  });

  it('scales a large walk to the same map', () => {
    const frame = last(1, 'R400, L300, L500, L900');
    const rows = art(frame).split('\n');
    expect(rows).toHaveLength(17);
    expect(new Set(rows.map((row) => row.length))).toEqual(new Set([29]));
    expect(art(frame)).toContain('S');
    expect(art(frame)).toContain('@');
    expect(frame.panels[0].label).toContain('53 × 53 blocks');
  });

  it('draws only the start for input the solver rejects', () => {
    expect(art(draw(undefined, 'nonsense'))).not.toContain('#');
  });

  it('forgets the later walk after seeking backwards', () => {
    const input = 'R5, R5';
    const steps = [...walk(1)(input)];
    const end = draw(steps.at(-1)!.view, input);
    expect(draw(steps[0].view, input, end).panels[0].text).not.toContain('#');
  });

  it('highlights the current instruction', () => {
    const input = 'R12,\n L3';
    const seen = [...walk(1)(input)].map(({ view }) => {
      const { focus } = draw(view, input);
      return focus && focus !== 'all' ? focus.ranges.map((r) => input.slice(...r)).join('+') : (focus ?? '');
    });
    expect(seen.filter((text, i) => text !== seen[i - 1])).toEqual(['', 'R12', 'L3', '']);
  });
});
