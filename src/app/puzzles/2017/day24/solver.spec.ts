import { Answer, Solver } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { longest, strongest } from './solver';

function run(solver: Solver<unknown>, input: string) {
  const gen = solver(input);
  const steps = [];
  let next = gen.next();
  for (; !next.done; next = gen.next()) steps.push(next.value);
  return { steps, answer: next.value as Answer };
}

/** Plain recursion over every bridge: [strongest, strongest of the longest]. */
function reference(input: string): [number, number] {
  const parts = input.split('\n').filter(Boolean).map((l) => l.split('/').map(Number));
  const used = parts.map(() => false);
  let strong = 0;
  let long: [number, number] = [0, 0];
  const go = (port: number, length: number, strength: number) => {
    strong = Math.max(strong, strength);
    if (length > long[0] || (length === long[0] && strength > long[1])) long = [length, strength];
    parts.forEach(([a, b], i) => {
      if (used[i] || (a !== port && b !== port)) return;
      used[i] = true;
      go(a === port ? b : a, length + 1, strength + a + b);
      used[i] = false;
    });
  };
  go(0, 0, 0);
  return [strong, long[1]];
}

/** A seeded random set of components with ports below `ports`, at least one with a 0. */
function random(seed: number, count: number, ports: number): string {
  let s = seed;
  const rnd = (n: number) => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 8) % n;
  const lines = [`0/${rnd(ports)}`];
  while (lines.length < count) lines.push(`${rnd(ports)}/${rnd(ports)}`);
  return lines.join('\n');
}

describe('2017 day 24', () => {
  it('agrees with the plain recursion on the example, which has doubles and branches', () => {
    const [one, two] = reference(example);
    expect(run(strongest, example).answer).toBe(one);
    expect(run(longest, example).answer).toBe(two);
    expect(two).toBeLessThanOrEqual(one);
  });

  it('knows the answers of a tiny set', () => {
    const input = '0/1\n1/2\n1/1\n0/4\n4/9\n';
    expect(run(strongest, input).answer).toBe(17);
    expect(run(longest, input).answer).toBe(6);
  });

  it('agrees with the plain recursion on seeded random sets', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const input = random(seed, 10 + (seed % 3), 4 + (seed % 4));
      const [one, two] = reference(input);
      expect(run(strongest, input).answer, `seed ${seed}`).toBe(one);
      expect(run(longest, input).answer, `seed ${seed}`).toBe(two);
    }
  });

  it('solves a bigger set (36 components) quickly', () => {
    const input = random(7, 36, 30);
    const start = performance.now();
    const one = run(strongest, input).answer as number;
    const two = run(longest, input).answer as number;
    expect(performance.now() - start).toBeLessThan(2000);
    expect(two).toBeLessThanOrEqual(one);
    expect(one).toBeGreaterThan(0);
  }, 5000);

  it('keeps the number of steps bounded', () => {
    expect(run(strongest, example).steps.length).toBeLessThan(600);
    for (const solver of [strongest, longest]) {
      expect(run(solver, random(7, 36, 30)).steps.length).toBeLessThan(600);
    }
  }, 5000);

  it('rejects bad input', () => {
    expect(() => run(strongest, '0/1\n2-3')).toThrow(/Line 2/);
    expect(() => run(longest, '0/x')).toThrow(/Line 1/);
    expect(() => run(strongest, '1/2\n2/3')).toThrow(/port of 0/);
    expect(() => run(longest, '')).toThrow(/port of 0/);
  });

  it('uses pseudocode line names that exist and reaches them all', () => {
    for (const [solver, code] of [[strongest, part1], [longest, part2]] as const) {
      const names = new Set(code.map((l) => l.name));
      const { steps } = run(solver, example);
      expect(steps.at(-1)!.line).toBe('done');
      for (const { line: name } of steps) expect(names).toContain(name);
      expect(new Set(steps.map((s) => s.line))).toEqual(new Set(code.flatMap((l) => l.name ?? [])));
    }
  });
});
