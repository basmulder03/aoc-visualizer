import { Part } from '../../puzzle';
import { example } from './example';
import { DETAIL_STEPS, MAX_REINDEER, parse, race, RACE } from './solver';

function run(part: Part, input: string, seconds?: number) {
  const solver = race(part, seconds)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

const line = (name: string, speed: number, fly: number, rest: number) =>
  `${name} can fly ${speed} km/s for ${fly} seconds, but then must rest for ${rest} seconds.`;

/** A port of the reference: the distance at each second, and a point for each reindeer in the lead. */
function brute(part: Part, input: string): number {
  const deer = input.split('\n').filter(Boolean).map((text) => {
    const [, , speed, fly, rest] = /(\w+) can fly (\d+) km\/s for (\d+) seconds, but then must rest for (\d+) seconds\./.exec(text)!;
    return [Number(speed), Number(fly), Number(rest)];
  });
  const at = ([speed, fly, rest]: number[], t: number) => {
    let d = 0;
    for (let s = 0; s < t; s++) if (s % (fly + rest) < fly) d += speed;
    return d;
  };
  if (part === 1) return Math.max(...deer.map((r) => at(r, RACE)));
  const points = deer.map(() => 0);
  for (let t = 1; t <= RACE; t++) {
    const d = deer.map((r) => at(r, t));
    d.forEach((x, i) => { if (x === Math.max(...d)) points[i]++; });
  }
  return Math.max(...points);
}

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

describe('2015 day 14', () => {
  it('solves the example over 10 seconds', () => {
    // Dash: 4 8 8 8 8 12 16 16 16 16. Bolt: 2 4 6 8 8 8 10 12 14 16. Pip: 3 3 6 6 9 9 12 12 15 15.
    // Lead: Dash in seconds 1-3, Dash and Bolt tie in 4, Pip in 5, Dash in 6-9, Dash and Bolt tie in 10.
    expect(run(1, example, 10).answer).toBe(16);
    expect(run(2, example, 10).answer).toBe(9);
    const { view } = run(2, example, 10).steps.at(-1)!;
    expect(view).toMatchObject({ distance: [16, 16, 15], points: [9, 2, 1] });
  });

  it('gives the tied leaders a point each, and shows a rest', () => {
    const { steps } = run(2, example, 10);
    const four = steps.find((s) => s.line === 'award' && s.vars['s'] === 4)!;
    expect(four.view).toMatchObject({ points: [4, 1, 0], flying: [false, true, false] });
  });

  it('agrees with the reference on random inputs', () => {
    const next = random(14);
    for (let round = 0; round < 25; round++) {
      const input = Array.from({ length: 1 + (round % 6) }, (_, i) =>
        line(`R${i}`, Math.floor(next() * 30), 1 + Math.floor(next() * 40), Math.floor(next() * 60)),
      ).join('\n');
      for (const part of [1, 2] as const) {
        expect(run(part, input).answer, `part ${part} of\n${input}`).toBe(brute(part, input));
      }
    }
  });

  it('keeps the steps few and deterministic, however the lead changes', () => {
    const input = Array.from({ length: MAX_REINDEER }, (_, i) => line(`R${i}`, 1 + i, 1 + i, 20 - i)).join('\n');
    const { steps, answer } = run(2, input);
    expect(steps.length).toBeLessThan(2 * DETAIL_STEPS + 2 * RACE / 100 + 120);
    expect(run(2, input)).toEqual({ steps, answer });
    expect(steps.at(-2)!.view.second).toBe(RACE);
  });

  it('tolerates spacing, blank lines and speed 0 or no rest', () => {
    const input = `\r\n ${line('A', 0, 3, 4)}\r\n\r\n${line('B', 2, 5, 0)}  \n`.replace('can fly', 'can  fly');
    expect(run(1, input).answer).toBe(2 * RACE);
    expect(run(2, input).answer).toBe(RACE);
    expect(parse(input).map((r) => r.name)).toEqual(['A', 'B']);
  });

  it.each([
    ['', 'The input has no reindeer'],
    ['\n\n', 'The input has no reindeer'],
    ['A can fly 1 km/s for 2 seconds, but then must rest for 3 seconds', 'Line 1 is not a reindeer'],
    [`${line('A', 1, 1, 1)}\nA can run 1 km/s for 2 seconds, but then must rest for 3 seconds.`, 'Line 2 is not a reindeer'],
    [line('A', -1, 1, 1), 'Line 1 is not a reindeer'],
    [line('A', 1, 0, 5), 'Line 1: a reindeer must fly for at least 1 second'],
    [`\n${line('A', 1, 1, 12345)}`, 'Line 2 is not a reindeer'],
    [Array.from({ length: MAX_REINDEER + 1 }, (_, i) => line(`R${i}`, 1, 1, 1)).join('\n'), `Line ${MAX_REINDEER + 1}: too many reindeer`],
    ['x'.repeat(1000), `"${'x'.repeat(30)}…"`],
  ])('rejects %j', (input, message) => {
    expect(() => run(1, input)).toThrow(message);
  });
});
