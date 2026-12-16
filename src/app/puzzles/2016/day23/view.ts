import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { REGISTERS } from '../../../shared/algorithms/assembunny';
import { KEYS, SETTING, ToggleView } from './solver';

const ROWS = 9;
const WIDTH = 28;
const fit = (text: string) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);

let cached: { input: string; ranges: (readonly [number, number])[] } | undefined;

/** Where each instruction is in the input: the lines that are neither blank nor a starting value. */
function instructions(input: string) {
  if (cached?.input !== input) {
    const ranges = [];
    for (let n = 0, range = line(input, n); range[0] < input.length; range = line(input, ++n)) {
      if (!SETTING.test(input.slice(...range))) ranges.push(range);
    }
    cached = { input, ranges };
  }
  return cached.ranges;
}

/** What the step did, in two lines. */
function did({ added, multiplied, toggled, skipped, listing }: ToggleView): [string, string] {
  if (multiplied) {
    const { to, count, times } = multiplied;
    return [`${to} += ${count} × ${times}`, `  ${times * (3 * count + 3)} instrs at once`];
  }
  if (added) return [`${added.to} += ${added.from}, which was ${added.count}`, `  ${3 * added.count} instrs at once`];
  if (toggled) return [`toggled line ${toggled.index}:`, `  ${toggled.was} → ${listing[toggled.index]}`];
  return [skipped ? 'invalid: skipped' : '', ''];
}

/**
 * The registers and a window of the program: `>` marks what was just run, `*` an instruction that
 * toggling has changed. At most 28 wide, and always the same height.
 */
export function draw(view: ToggleView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, start, given, original, listing, at, pc, regs, executed, added, multiplied, toggled } = view;
  const length = multiplied ? 6 : added ? 3 : 1;
  // A toggle near enough is shown together with the `tgl` that did it.
  const near = toggled && Math.abs(toggled.index - at!) < ROWS ? (toggled.index + at!) >> 1 : undefined;
  const centre = near ?? (at === undefined ? pc : at + (length >> 1));
  const first = Math.max(0, Math.min(centre - (ROWS >> 1), listing.length - ROWS));
  const window = Array.from({ length: ROWS }, (_, row) => {
    const index = first + row;
    if (index >= listing.length) return '';
    const run = at !== undefined && index >= at && index < at + length ? '>' : ' ';
    const changed = listing[index] !== original[index] ? '*' : ' ';
    return `${run}${changed}${String(index).padStart(3)}  ${listing[index]}`;
  });
  const lines = [
    `a starts at ${start} (${given ? 'input' : "puzzle's"})`,
    `set by "${KEYS[part]}: <n>"`,
    '',
    ...REGISTERS.map((name) => `${name} [${String(regs[name]).padStart(16)}]`),
    '',
    ...window,
    '',
    ...did(view),
    pc >= 0 && pc < listing.length ? `next  ${listing[pc]}` : 'halted: pc is outside',
    `ran ${executed}`,
  ].map(fit);
  return {
    panels: [{ label: '> run   * toggled', text: lines.join('\n'), fit: lines.length }],
    input: at === undefined ? `${listing.length} instructions` : undefined,
    // Programs jump about, so the rest of the input stays as readable.
    focus:
      at === undefined
        ? undefined
        : { ranges: instructions(input).slice(at, at + length), dim: false },
  };
}
