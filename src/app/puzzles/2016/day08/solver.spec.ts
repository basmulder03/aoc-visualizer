import { Part } from '../../puzzle';
import { example } from './example';
import { display } from './solver';

function run(part: Part, input: string) {
  const solver = display(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** The top left corner of the screen after `input`. */
const corner = (input: string, width: number, height: number) =>
  String(run(2, input).answer)
    .split('\n')
    .slice(0, height)
    .map((row) => row.slice(0, width));

describe('2016 day 8', () => {
  it('counts the lit pixels of the example and draws its letters', () => {
    expect(run(1, example).answer).toBe(26);
    expect(corner(example, 12, 6)).toEqual([
      '#...###.###.',
      '#....#...#..',
      '#....#...#..',
      '#....#...#..',
      '#....#...#..',
      '###.###..#..',
    ]);
    const rows = String(run(2, example).answer).split('\n');
    expect(rows.map((row) => row.length)).toEqual(Array(6).fill(50));
  });

  it('wraps rows and columns round, however far they move', () => {
    expect(corner('rect 2x1\nrotate row y=0 by 49', 3, 1)).toEqual(['#..']);
    expect(run(2, 'rect 2x1\nrotate row y=0 by 99').answer).toMatch(/^#\.{48}#\n/);
    expect(corner('rect 1x2\nrotate column x=0 by 11', 1, 6)).toEqual([...'#....#']);
  });

  it('ignores blank lines, CRLF and a trailing newline', () => {
    expect(run(1, '\r\nrect 2x2\r\n\r\nrect 3x1\r\n').answer).toBe(5);
  });

  it.each([
    ['', 'no instructions'],
    ['rect 1x1\nrect 2', 'Line 2 is not'],
    ['rotate row x=1 by 1', 'Line 1 is not'],
    ['rect 51x1', 'Line 1 is outside'],
    ['rect 1x7', 'Line 1 is outside'],
    ['rotate row y=6 by 1', 'Line 1 is outside'],
    ['rotate column x=50 by 1', 'Line 1 is outside'],
    ['a'.repeat(100_001), 'More than 100000'],
  ])('rejects %#', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });

  it('takes one step for each instruction', () => {
    const { steps } = run(1, 'rect 1x1\nrotate row y=0 by 1\nrotate column x=1 by 1');
    expect(steps.map(({ line }) => line)).toEqual(['start', 'rect', 'row', 'column', 'done']);
    expect(steps[2].vars).toEqual({ lit: 1, y: 0, n: 1 });
  });
});
