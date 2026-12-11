import { Part } from '../../puzzle';
import { example } from './example';
import { DETAIL_STEPS, walk } from './solver';

function run(part: Part, input: string) {
  const solver = walk(part)(input);
  const steps = [];
  let next = solver.next();
  for (; !next.done; next = solver.next()) steps.push(next.value);
  return { steps, answer: next.value };
}

/** The recursive way, written independently of the solver. */
function reference(obj: unknown, part: Part): number {
  if (typeof obj === 'number') return obj;
  if (Array.isArray(obj)) return obj.reduce((s: number, v) => s + reference(v, part), 0);
  if (typeof obj === 'object' && obj !== null) {
    const values = Object.values(obj);
    if (part === 2 && values.includes('red')) return 0;
    return values.reduce((s: number, v) => s + reference(v, part), 0);
  }
  return 0;
}

/** A small seeded generator, so the inputs are the same on every run. */
function generate(seed: number, depth = 0): unknown {
  const next = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const make = (d: number): unknown => {
    const r = next();
    if (d >= 4 || r < 0.35) return Math.floor(next() * 41) - 20;
    if (r < 0.5) return ['red', 'blue', 'a7', 'redder'][Math.floor(next() * 4)];
    const n = Math.floor(next() * 5);
    if (r < 0.75) return Array.from({ length: n }, () => make(d + 1));
    return Object.fromEntries(Array.from({ length: n }, (_, i) => [`k${i}`, make(d + 1)]));
  };
  return make(depth);
}

describe('2015 day 12', () => {
  it.each([
    ['[1,2,3]', 6, 6],
    ['[[1,[2]],[[-3]]]', 0, 0],
    ['{"a":4,"b":[5,{"c":-2}]}', 7, 7],
    ['["x12",{"y3":"z4"},-7]', -7, -7],
    ['{"a":3,"b":"red","c":10}', 13, 0],
    ['[1,"red",2]', 3, 3],
    ['[1,{"a":"red","b":[10,20]},2]', 33, 3],
    ['{"a":[1,{"b":"red","c":50}],"d":{"e":"red","f":{"g":"red","h":9}},"i":4}', 64, 5],
    ['{"a":{"b":2,"c":["red"]},"d":{"e":"red","f":1},"g":3}', 6, 5],
    ['{"red":5,"a":1}', 6, 6],
    ['[]', 0, 0],
    ['-8', -8, -8],
  ] as const)('sums %s', (input, one, two) => {
    expect(run(1, input).answer).toBe(one);
    expect(run(2, input).answer).toBe(two);
  });

  it('solves the example', () => {
    expect(run(1, example).answer).toBe(96);
    expect(run(2, example).answer).toBe(0);
  });

  it('agrees with the recursive reference on generated documents', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const doc = generate(seed * 7919);
      const text = JSON.stringify(doc);
      expect(run(1, text).answer).toBe(reference(doc, 1));
      expect(run(2, text).answer).toBe(reference(doc, 2));
    }
  });

  it('walks a deep and a wide document', () => {
    const deep = '['.repeat(50000) + '7' + ']'.repeat(50000);
    expect(() => JSON.parse(deep)).not.toThrow();
    expect(run(1, deep).answer).toBe(7);
    const wide = JSON.stringify(Array.from({ length: 5000 }, (_, i) => ({ a: i, b: 'x' })));
    expect(run(1, wide).answer).toBe((4999 * 5000) / 2);
  });

  it('records a bounded number of steps and sums up the rest', () => {
    const big = JSON.stringify(Array.from({ length: 3000 }, (_, i) => ({ a: i, b: 'red' })));
    const { steps, answer } = run(2, big);
    expect(answer).toBe(0);
    expect(steps.length).toBeLessThan(3 * DETAIL_STEPS + 10);
    expect(steps.at(-2)!.view.summary).toBe(true);
    expect(steps.at(-1)!.line).toBe('done');
  });

  it('rejects input that is not JSON', () => {
    for (const bad of ['', '[1,', '{a:1}', '[1] x']) {
      expect(() => run(1, bad)).toThrow('not valid JSON');
    }
  });
});
