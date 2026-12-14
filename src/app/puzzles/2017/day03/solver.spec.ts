import { Part } from '../../puzzle';
import { example } from './example';
import { MAX_N, spiral } from './solver';

function run(part: Part, input: string) {
  const solver = spiral(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** The squares of the spiral found by walking it, independently of the solver. */
function walk(count: number): [number, number][] {
  const squares: [number, number][] = [[0, 0]];
  let [x, y, dx, dy] = [0, 0, 1, 0];
  for (let side = 1; squares.length < count; side++) {
    for (let turn = 0; turn < 2; turn++) {
      for (let i = 0; i < side; i++) squares.push([(x += dx), (y += dy)]);
      [dx, dy] = [-dy, dx];
    }
  }
  return squares.slice(0, count);
}

describe('2017 day 3', () => {
  it('solves the example', () => {
    expect(run(1, example).answer).toBe(11);
    expect(run(2, example).answer).toBe(304);
  });

  it('gives the distance of every square up to ring 15', () => {
    walk(961).forEach(([x, y], i) => {
      expect(run(1, `${i + 1}`).answer).toBe(Math.abs(x) + Math.abs(y));
    });
  });

  it('gives the first sum strictly larger than the number', () => {
    expect(run(2, '1').answer).toBe(2);
    expect(run(2, '303').answer).toBe(304);
    expect(run(2, '304').answer).toBe(330);
  });

  it('handles the largest number accepted, and space around it', () => {
    // Ring 1581 ends at 3163 squared, 10004569, which is 4570 past MAX_N: 1408 along a side.
    expect(run(1, ` ${MAX_N}\n`).answer).toBe(1581 + 173);
    expect(run(2, `${MAX_N}`).answer).toBeGreaterThan(MAX_N);
  });

  it('rejects what it cannot use', () => {
    for (const bad of ['', '0', '-4', '2.5', '1e3', '7 8', 'x', `${MAX_N + 1}`])
      for (const part of [1, 2] as const) expect(() => run(part, bad)).toThrow('whole number');
  });
});
