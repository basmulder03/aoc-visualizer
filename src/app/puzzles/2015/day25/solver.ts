import { Answer, Part, Solver, Step } from '../../puzzle';

export const FIRST_CODE = 20151125;
export const MULTIPLIER = 252533;
export const MODULUS = 33554393;
export const MAX_COORDINATE = 100_000;
/** The cells filled one by one to show the order: the first four diagonals. */
export const SHOWN_CELLS = 10;
export const NO_PART_2 = 'no part 2: the story just ends';

export interface FillView {
  part: 1;
  row: number;
  column: number;
  /** The codes of the first cells filled so far, in fill order. */
  cells: readonly number[];
  /** 0 until computed. */
  diagonal: number;
  index: number;
  /** What is left of the exponent, -1 before the exponentiation. */
  exponent: number;
  /** The bit of index - 1 being handled, 0 the lowest. */
  bit: number;
  power: number;
  result: number;
  code?: number;
}

/** Part 2 has nothing to solve. */
export type CodeView = FillView | { part: 2 };

function coordinate(input: string, name: 'row' | 'column'): number {
  const found = [...input.matchAll(new RegExp(`\\b${name}\\s+(\\S+)`, 'gi'))];
  if (found.length !== 1) throw new Error(`The input must say "${name}" and a number exactly once`);
  const text = found[0][1].replace(/[.,;:!?)]+$/, '');
  const shown = text.length > 30 ? `${text.slice(0, 30)}…` : text;
  const value = Number(text);
  if (!/^\d+$/.test(text) || value < 1 || value > MAX_COORDINATE) {
    throw new Error(`The ${name} must be a whole number from 1 to ${MAX_COORDINATE}, not "${shown}"`);
  }
  return value;
}

/** Any text that says "row R" and "column C". */
export function parse(input: string): { row: number; column: number } {
  return { row: coordinate(input, 'row'), column: coordinate(input, 'column') };
}

/** Both factors are below MODULUS < 2^25, so the product is below 2^50 and exact. */
const mulmod = (a: number, b: number) => (a * b) % MODULUS;

/**
 * Finds the code's place in the fill order in closed form, then multiplies the first code by
 * MULTIPLIER^(index - 1) mod MODULUS, using square-and-multiply.
 */
function* code(input: string): Generator<Step<CodeView>, Answer, void> {
  const { row, column } = parse(input);
  const cells: number[] = [];
  let diagonal = 0;
  let index = 0;
  let exponent = -1;
  let bit = 0;
  let power = 0;
  let result = 0;
  let answer: number | undefined;
  const step = (line: string, vars: Step['vars']): Step<CodeView> => ({
    line,
    vars,
    view: { part: 1, row, column, cells: [...cells], diagonal, index, exponent, bit, power, result, code: answer },
  });

  yield step('start', { row, column });
  for (let value = FIRST_CODE; cells.length < SHOWN_CELLS; value = mulmod(value, MULTIPLIER)) {
    cells.push(value);
    yield step('fill', { cell: cells.length, value });
  }
  diagonal = row + column - 1;
  yield step('diagonal', { diagonal });
  index = (diagonal * (diagonal - 1)) / 2 + column;
  yield step('index', { index });
  result = 1;
  power = MULTIPLIER;
  exponent = index - 1;
  yield step('init', { exponent, power, result });
  // The exponent can pass 2^32, so no bit operators.
  while (exponent > 0) {
    yield step('bit', { exponent, bit: exponent % 2 });
    if (exponent % 2 === 1) {
      result = mulmod(result, power);
      yield step('multiply', { result });
    }
    power = mulmod(power, power);
    yield step('square', { power });
    exponent = Math.floor(exponent / 2);
    bit++;
    yield step('halve', { exponent });
  }
  answer = mulmod(FIRST_CODE, result);
  yield step('found', { answer });
  return answer;
}

function* ending(): Generator<Step<CodeView>, Answer, void> {
  yield { line: 'end', vars: {}, view: { part: 2 } };
  return NO_PART_2;
}

export function codeGrid(part: Part): Solver<CodeView> {
  return part === 1 ? code : ending;
}
