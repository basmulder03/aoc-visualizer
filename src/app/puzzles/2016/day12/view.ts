import { lines as inputLines } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { BunnyView, REGISTERS } from './solver';

const ROWS = 9;
const fit = (text: string) => (text.length > 28 ? `${text.slice(0, 27)}…` : text);

/** The registers, and a window of the program with what was just run marked. */
export function draw(view: BunnyView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { listing, at, pc, regs, executed, added } = view;
  const length = added ? 3 : 1;
  const centre = at === undefined ? pc : at + (length >> 1);
  const first = Math.max(0, Math.min(centre - (ROWS >> 1), listing.length - ROWS));
  const window = Array.from({ length: ROWS }, (_, row) => {
    const index = first + row;
    if (index >= listing.length) return '';
    const mark = at !== undefined && index >= at && index < at + length ? '>' : ' ';
    return `${mark} ${String(index).padStart(3)}  ${listing[index]}`;
  });
  const lines = [
    ...REGISTERS.map((name) => `${name} [${String(regs[name]).padStart(16)}]`),
    '',
    ...window,
    '',
    added ? `${added.to} += ${added.from}, which was ${added.count}` : '',
    added ? `  ${3 * added.count} instructions at once` : '',
    pc >= 0 && pc < listing.length ? `next  ${listing[pc]}` : 'halted: pc is outside',
    `ran ${executed}`,
  ].map(fit);
  return {
    panels: [{ label: 'assembunny computer', text: lines.join('\n'), fit: lines.length }],
    input: at === undefined ? `${listing.length} instructions` : undefined,
    // Programs jump about, so the rest of the input stays as readable.
    focus: at === undefined ? undefined : { ranges: inputLines(input, at, length), dim: false },
  };
}
