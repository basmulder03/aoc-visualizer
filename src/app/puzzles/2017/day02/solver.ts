import { Part, Solver, Step } from '../../puzzle';

/** Limits on pasted input: part 2 may try every pair of a row, about 3 million at most. */
export const MAX_NUMBERS = 2500;
export const MAX_VALUE = 999_999;
/** Numbers of a row that a step carries for the animation. */
export const SHOWN = 16;

export interface SheetView {
  part: Part;
  row: number;
  rows: number;
  /** How many numbers the row has. */
  n: number;
  /** The page of the row holding the number at `at`, and the position of its first number. */
  cells: readonly number[];
  from: number;
  sorted: boolean;
  /** Positions in the row of the number being read and, in part 2, of the divisor tried. */
  at?: number;
  divisor?: number;
  low?: number;
  high?: number;
  /** The two numbers being tried, and the pair of this row once found: smaller first. */
  trial?: readonly [number, number];
  pair?: readonly [number, number];
  total: number;
  done: boolean;
  /** False only before the first row. */
  started: boolean;
  /** Where in the input the numbers at `at` and `divisor` are, -1 if none. */
  index: number;
  divisorIndex: number;
}

interface Cell {
  value: number;
  index: number;
}

/** The rows of numbers. Blank lines are skipped. */
export function parse(input: string): Cell[][] {
  const rows: Cell[][] = [];
  let count = 0;
  for (const { 0: line, index: start } of input.matchAll(/.+/g)) {
    const row = Array.from(line.matchAll(/\S+/g), ({ 0: word, index }) => {
      const value = Number(word);
      if (!/^\d+$/.test(word) || value < 1 || value > MAX_VALUE)
        throw new Error(`Not a whole number from 1 to ${MAX_VALUE}: ${word.slice(0, 20)}`);
      return { value, index: start + index };
    });
    count += row.length;
    if (count > MAX_NUMBERS)
      throw new Error(`The input is too long: at most ${MAX_NUMBERS} numbers`);
    if (row.length) rows.push(row);
  }
  if (!rows.length) throw new Error('The input must be rows of numbers');
  return rows;
}

/** Sums over the rows: largest minus smallest, or the quotient of the one even division. */
export function checksum(part: Part): Solver<SheetView> {
  return function* (input) {
    const sheet = parse(input);
    let total = 0;
    let row = 0;
    let cells = sheet[0];
    let page: number[] = [];
    let from = -1;
    let now: Partial<SheetView> = {};
    const show = (at: number) => {
      const first = at - (at % SHOWN);
      if (first === from) return;
      from = first;
      page = cells.slice(from, from + SHOWN).map((c) => c.value);
    };
    const step = (line: string): Step<SheetView> => {
      const { at, divisor, low, high, trial, pair } = now;
      const vars: Step['vars'] = { row: row + 1, total };
      if (at !== undefined && part === 1) vars['x'] = cells[at].value;
      if (low !== undefined) Object.assign(vars, { low, high });
      if (trial) Object.assign(vars, { a: trial[0], b: trial[1] });
      if (pair) vars['q'] = pair[1] / pair[0];
      const view: SheetView = {
        part,
        row,
        rows: sheet.length,
        n: cells.length,
        cells: page,
        from,
        sorted: false,
        ...now,
        total,
        done: line === 'done',
        started: line !== 'start',
        index: at === undefined ? -1 : cells[at].index,
        divisorIndex: divisor === undefined ? -1 : cells[divisor].index,
      };
      return { line, vars, view };
    };

    show(0);
    yield step('start');
    for (row = 0; row < sheet.length; row++) {
      cells = sheet[row];
      now = {};
      from = -1;
      show(0);
      yield step('row');
      if (part === 1) {
        let low = cells[0].value;
        let high = low;
        for (let at = 0; at < cells.length; at++) {
          low = Math.min(low, cells[at].value);
          high = Math.max(high, cells[at].value);
          show(at);
          now = { at, low, high };
          yield step('scan');
        }
        total += high - low;
      } else {
        cells = cells.toSorted((a, b) => a.value - b.value);
        from = -1;
        show(0);
        now = { sorted: true };
        yield step('sort');
        let pair: readonly [number, number] | undefined;
        for (let i = 0; i < cells.length; i++) {
          const a = cells[i].value;
          for (let j = i + 1; j < cells.length; j++) {
            const b = cells[j].value;
            show(j);
            now = { sorted: true, at: j, divisor: i, trial: [a, b], pair };
            yield step('try');
            if (b % a) continue;
            if (pair) throw new Error(`Row ${row + 1} has more than one pair that divides evenly`);
            pair = [a, b];
            now = { ...now, pair };
            yield step('found');
          }
        }
        if (!pair) throw new Error(`Row ${row + 1} has no pair that divides evenly`);
        total += pair[1] / pair[0];
      }
      yield step('add');
    }
    row = sheet.length - 1;
    yield step('done');
    return total;
  };
}
