import { Part } from '../../puzzle';
import { generator } from './generator';
import { circuit, parse } from './solver';

function solve(part: Part, input: string): number {
  const steps = circuit(part)(input);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value as number;
}

function make(part: Part, signal: number, gates: number, seed = 1): string {
  const result = generator.generate(part, { signal, gates }, seed);
  if (!('input' in result)) throw new Error(result.error);
  return result.input;
}

/** The wires that a depends on. */
function needed(input: string): number {
  const gates = parse(input);
  const seen = new Set(['a']);
  for (const wire of seen) {
    for (const x of gates.get(wire)!.inputs) if (typeof x === 'string') seen.add(x);
  }
  return seen.size;
}

describe('2015 day 7 generator', () => {
  it.each([1, 2] as const)('repeats part %i for the same seed only', (part) => {
    expect(make(part, 500, 40, 5)).toBe(make(part, 500, 40, 5));
    expect(make(part, 500, 40, 6)).not.toBe(make(part, 500, 40, 5));
  });

  it.each([1, 2] as const)('gives part %i the signal, with every gate in use', (part) => {
    for (const gates of [2, 3, 4, 5, 8, 9, 10, 14, 40, 300, 701]) {
      for (const signal of [0, 1, 40_000, 65535]) {
        for (const seed of gates > 100 ? [1] : [0, 1, 2, 3, 4294967295]) {
          const input = make(part, signal, gates, seed);
          expect(input.split('\n')).toHaveLength(gates);
          expect(parse(input).size).toBe(gates);
          expect(needed(input)).toBe(gates);
          expect(solve(part, input)).toBe(signal);
        }
      }
    }
  });

  it.each([1, 2] as const)('names every wire with one or two letters at part %i', (part) => {
    for (const wire of parse(make(part, 500, 701)).keys()) {
      expect(wire).toMatch(/^[a-z]{1,2}$/);
    }
  });

  it.each([
    [-1, 9, 'impossible'],
    [65536, 9, 'impossible'],
    [1.5, 9, 'unsupported'],
    [NaN, 9, 'unsupported'],
    [1, 1, 'unsupported'],
    [1, 702, 'unsupported'],
    [1, 2.5, 'unsupported'],
  ] as const)('rejects signal %i with %i gates as %s', (signal, gates, kind) => {
    expect(generator.generate(1, { signal, gates }, 1)).toEqual({
      kind,
      error: expect.any(String),
    });
  });
});
