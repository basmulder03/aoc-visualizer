import { Part } from '../../puzzle';
import { lights, parse } from './solver';

function run(part: Part, input: string) {
  const solver = lights(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

describe('2015 day 6', () => {
  it.each([
    ['', 0, 0],
    ['turn on 0,0 through 999,999', 1_000_000, 1_000_000],
    ['toggle 0,0 through 999,0', 1000, 2000],
    ['turn off 0,0 through 9,9', 0, 0],
    ['turn on 0,0 through 2,2\nturn off 1,1 through 1,1', 8, 8],
    ['turn on 0,0 through 1,1\ntoggle 1,1 through 2,2', 6, 12],
    ['turn on 5,5 through 5,5\nturn on 5,5 through 5,5\nturn off 5,5 through 5,5', 0, 1],
  ])('solves both parts of %j', (input, on, brightness) => {
    expect(run(1, input).answer).toBe(on);
    expect(run(2, input).answer).toBe(brightness);
  });

  it('skips invalid lines and clamps coordinates to the grid', () => {
    const input = 'hello\nturn up 1,1 through 2,2\n  turn on -5,998 through 1,2000\r\n';
    expect(parse(input)).toHaveLength(1);
    expect(run(1, input).answer).toBe(4);
  });

  it('takes the corners in either order', () => {
    expect(run(1, 'turn on 2,2 through 0,0').answer).toBe(9);
  });

  it('applies a rectangle in at most 10 bands of rows', () => {
    const { steps } = run(1, 'turn on 0,0 through 0,999\ntoggle 0,0 through 0,2');
    expect(steps.map(({ line }) => line)).toEqual([
      'start',
      'read',
      ...Array(10).fill('on'),
      'read',
      ...Array(3).fill('toggle'),
      'done',
    ]);
    expect(steps[2].view).toEqual({ part: 1, index: 0, rows: 100 });
    expect(steps[2].vars['lights on']).toBe(100);
    expect(steps.at(-1)!.view).toEqual({ part: 1, index: 2, rows: 0 });
  });
});
