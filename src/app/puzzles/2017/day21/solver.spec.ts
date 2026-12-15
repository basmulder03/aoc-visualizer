import { Answer, Solver } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { eighteen, five, parse, START } from './solver';

function run(solver: Solver<unknown>, input: string) {
  const gen = solver(input);
  const steps = [];
  let next = gen.next();
  for (; !next.done; next = gen.next()) steps.push(next.value);
  return { steps, answer: next.value as Answer };
}
const part1Of = (input: string) => run(five, input).answer;
const part2Of = (input: string) => run(eighteen, input).answer;

/** Every 2x2 and 3x3 pattern, one rule per kind of pattern, with outputs from a seeded generator. */
function fullRules(seed: number): string {
  let s = seed;
  const bit = () => {
    s = (Math.imul(s, 1103515245) + 12345) | 0;
    return (s >>> 16) & 1 ? '#' : '.';
  };
  const lines: string[] = [];
  for (const k of [2, 3]) {
    const seen = new Set<string>();
    for (let m = 0; m < 1 << (k * k); m++) {
      const g = Array.from({ length: k }, (_, r) => Array.from({ length: k }, (_, c) => ((m >> (r * k + c)) & 1 ? '#' : '.')).join(''));
      const key = g.join('/');
      const all = [...parse(`${key} => #`).keys()];
      if (all.some((v) => seen.has(v))) continue;
      all.forEach((v) => seen.add(v));
      const out = Array.from({ length: k + 1 }, () => Array.from({ length: k + 1 }, bit).join('')).join('/');
      lines.push(`${key} => ${out}`);
    }
  }
  return lines.join('\n');
}

/** Brute force: the whole picture, pixel by pixel, for a number of iterations. */
function simulate(input: string, iterations: number) {
  const rules = parse(input);
  let g: string[] = [...START];
  for (let i = 0; i < iterations; i++) {
    const k = g.length % 2 === 0 ? 2 : 3;
    const out: string[] = Array.from({ length: (g.length / k) * (k + 1) }, () => '');
    for (let r = 0; r < g.length; r += k) {
      for (let c = 0; c < g.length; c += k) {
        const block = g.slice(r, r + k).map((row) => row.slice(c, c + k)).join('/');
        rules.get(block)!.split('/').forEach((row, y) => (out[(r / k) * (k + 1) + y] += row));
      }
    }
    g = out;
  }
  return g.join('').replaceAll('.', '').length;
}

describe('2017 day 21', () => {
  it('solves our example, as a pixel by pixel simulation confirms', () => {
    expect(part1Of(example)).toBe(simulate(example, 5));
    expect(part2Of(example)).toBe(simulate(example, 18));
  });

  it('only fills the rotations and flips of a rule', () => {
    expect(parse('.#/.. => ###/.../...').size).toBe(4);
    expect(parse('##/.# => ###/.../...').size).toBe(4);
    expect(parse('.#./..#/### => ####/..../..../....').size).toBe(8);
    expect(parse('.../.../... => ####/..../..../....').size).toBe(1);
  });

  it('agrees with the simulation for every rule set that covers all patterns', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const input = fullRules(seed);
      expect(part1Of(input), `part 1, seed ${seed}`).toBe(simulate(input, 5));
    }
  });

  it('agrees with the simulation for 18 iterations, which is 3 plus five rounds of three', () => {
    const input = fullRules(11);
    expect(part2Of(input)).toBe(simulate(input, 18));
  });

  it('handles CRLF and blank lines, and rejects a missing rule or bad line', () => {
    expect(part1Of(example.replaceAll('\n', '\r\n') + '\r\n')).toBe(part1Of(example));
    expect(() => part1Of('../.. => .../.../...')).toThrow('No rule');
    expect(() => parse('abc')).toThrow();
    expect(() => parse('##/# => ###/.../...')).toThrow();
  });

  it('uses pseudocode line names that exist, and stays short', () => {
    for (const [solver, code] of [[five, part1], [eighteen, part2]] as const) {
      const names = new Set(code.map((l) => l.name));
      const { steps } = run(solver, example);
      expect(steps[0].line).toBe('start');
      for (const { line: name } of steps) expect(names).toContain(name);
      expect(steps.length).toBeLessThan(80);
    }
  });

  it('solves a full-size rule set (6 and 102 rules) well within the time limit', () => {
    const input = fullRules(7);
    expect(input.split('\n')).toHaveLength(108);
    const t = Date.now();
    expect(part2Of(input)).toBeGreaterThan(0);
    expect(Date.now() - t).toBeLessThan(3000);
  });
});
