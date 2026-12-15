import { Answer, Solver } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { collide, nearest, parse } from './solver';

function run(solver: Solver<unknown>, input: string) {
  const gen = solver(input);
  const steps = [];
  let next = gen.next();
  for (; !next.done; next = gen.next()) steps.push(next.value);
  return { steps, answer: next.value as Answer };
}
const part1Of = (input: string) => run(nearest, input).answer;
const part2Of = (input: string) => run(collide, input).answer;

const line = (p: number[], v: number[], a: number[]) => `p=<${p}>, v=<${v}>, a=<${a}>`;

/** Brute force: tick by tick, all particles at once, removing every group in one place. */
function simulate(input: string, ticks: number) {
  const P = parse(input);
  const n = P.length / 9;
  const ps = Array.from({ length: n }, (_, i) => P.slice(9 * i, 9 * i + 9));
  const dist = (q: number[]) => Math.abs(q[0]) + Math.abs(q[1]) + Math.abs(q[2]);
  let alive = ps.map((_, i) => i);
  for (let t = 0; t < ticks; t++) {
    for (const q of ps) {
      for (let k = 0; k < 3; k++) {
        q[3 + k] += q[6 + k];
        q[k] += q[3 + k];
      }
    }
    const count = new Map<string, number>();
    for (const i of alive) count.set(`${ps[i].slice(0, 3)}`, (count.get(`${ps[i].slice(0, 3)}`) ?? 0) + 1);
    alive = alive.filter((i) => count.get(`${ps[i].slice(0, 3)}`) === 1);
  }
  let near = 0;
  for (let i = 1; i < n; i++) if (dist(ps[i]) < dist(ps[near])) near = i;
  return { near, left: alive.length, ps };
}

function random(seed: number, n: number) {
  let s = seed;
  const next = (lo: number, hi: number) => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0;
    s ^= s >>> 13;
    return lo + (Math.abs(s) % (hi - lo + 1));
  };
  const vec = (lo: number, hi: number) => [next(lo, hi), next(lo, hi), next(lo, hi)];
  return Array.from({ length: n }, () => line(vec(-4, 4), vec(-2, 2), vec(-1, 1))).join('\n');
}

describe('2017 day 20', () => {
  it('solves our example, as a simulation confirms', () => {
    expect(part1Of(example)).toBe(3);
    expect(part2Of(example)).toBe(3);
    const sim = simulate(example, 100);
    expect(sim.near).toBe(3);
    expect(sim.left).toBe(3);
  });

  it('agrees with a tick-by-tick simulation on random small inputs', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const input = random(seed, 8);
      const sim = simulate(input, 300);
      expect(part2Of(input), `part 2, seed ${seed}`).toBe(sim.left);
      expect(part1Of(input), `part 1, seed ${seed}`).toBe(sim.near);
    }
  });

  it('handles negative numbers, spaces, CRLF and blank lines', () => {
    const lf = `${line([-3, 0, 0], [1, 0, 0], [0, 0, 0])}\n${line([3, 0, 0], [-1, 0, 0], [0, 0, 0])}\n`;
    const messy = 'p=< -3,0,0 >,  v=<1, 0,0>, a=<0,0,0>\r\n\r\np=<3,0,0>, v=<-1,0,0>, a=<0,0,0>\r\n\r\n';
    expect(part2Of(messy)).toBe(0);
    expect(part2Of(lf)).toBe(0);
    expect(part1Of(messy)).toBe(0);
    expect(() => parse('p=<1,2>, v=<0,0,0>, a=<0,0,0>')).toThrow();
  });

  it('keeps particles that meet between two ticks', () => {
    // They are 3 apart and close in by 2 a tick: level at tick 1.5, never at a whole tick.
    const input = `${line([0, 0, 0], [1, 0, 0], [0, 0, 0])}\n${line([3, 0, 0], [-1, 0, 0], [0, 0, 0])}`;
    expect(part2Of(input)).toBe(2);
    expect(simulate(input, 50).left).toBe(2);
  });

  it('removes particles that start together and never part, and handles a = 0 on every axis', () => {
    const same = line([1, 2, 3], [0, 1, 0], [0, 0, 1]);
    expect(part2Of(`${same}\n${same}\n${line([9, 9, 9], [0, 0, 0], [0, 0, 0])}`)).toBe(1);
    // Same place at the start, but moving apart: they never meet again.
    expect(part2Of(`${line([0, 0, 0], [1, 0, 0], [0, 0, 0])}\n${line([0, 0, 0], [-1, 0, 0], [0, 0, 0])}`)).toBe(2);
  });

  it('removes all three in a three-way collision, and a dead particle cannot collide later', () => {
    const three = [-2, 0, 2].map((x) => line([x, 0, 0], [-x / 2 === 0 ? 0 : -x / 2, 0, 0], [0, 0, 0])).join('\n');
    expect(part2Of(three)).toBe(0);
    // 0 and 1 meet at tick 2; 2 would reach 1's spot at tick 3, but 1 is gone by then.
    const chain = [line([0, 0, 0], [2, 0, 0], [0, 0, 0]), line([4, 0, 0], [0, 0, 0], [0, 0, 0]), line([4, 6, 0], [0, -2, 0], [0, 0, 0])];
    expect(part2Of(chain.join('\n'))).toBe(1);
    expect(simulate(chain.join('\n'), 20).left).toBe(1);
  });

  it('decides among equal accelerations by the long run, including speed and sign', () => {
    // Same |a|: the one starting far away but heading in beats the one slowly leaving.
    const input = [line([50, 0, 0], [-3, 0, 0], [1, 0, 0]), line([0, 0, 0], [1, 0, 0], [1, 0, 0]), line([-9, 0, 0], [5, 0, 0], [-1, 0, 0])].join('\n');
    expect(part1Of(input)).toBe(simulate(input, 3000).near);
    // Only the acceleration counts first, even if another starts nearer and is faster.
    expect(part1Of([line([0, 0, 0], [9, 9, 9], [1, 0, 0]), line([99, 99, 99], [0, 0, 0], [0, 0, 0])].join('\n'))).toBe(1);
  });

  it('uses pseudocode line names that exist', () => {
    for (const [solver, code] of [[nearest, part1], [collide, part2]] as const) {
      const names = new Set(code.map((l) => l.name));
      const { steps } = run(solver, example);
      expect(steps[0].line).toBe('start');
      for (const { line: name } of steps) expect(names).toContain(name);
    }
  });

  it('runs 1000 random particles quickly', () => {
    const input = Array.from({ length: 1000 }, (_, i) => {
      const r = (m: number, k: number) => ((i * 7919 + k * 104729 + 13) * (k + 3) * 2654435761) % m;
      const c = (m: number, k: number) => (Math.abs(r(2 * m + 1, k)) % (2 * m + 1)) - m;
      return line([c(10000, 1), c(10000, 2), c(10000, 3)], [c(100, 4), c(100, 5), c(100, 6)], [c(5, 7), c(5, 8), c(5, 9)]);
    }).join('\n');
    const t = Date.now();
    expect(part1Of(input)).toBeTypeOf('number');
    expect(part2Of(input)).toBeLessThanOrEqual(1000);
    expect(Date.now() - t).toBeLessThan(3000);
  });
});
