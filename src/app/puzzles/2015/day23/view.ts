import { lines as inputLines } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { LockView } from './solver';

const ROWS = 7;
const fit = (text: string) => (text.length > 30 ? `${text.slice(0, 29)}…` : text);

/** The registers, and a window of the program with the instruction just run marked. */
export function draw(view: LockView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { listing, at, pc, a, b, executed } = view;
  const centre = at ?? pc;
  const first = Math.max(0, Math.min(centre - (ROWS >> 1), listing.length - ROWS));
  const window = Array.from({ length: ROWS }, (_, row) => {
    const index = first + row;
    return index < listing.length ? `${index === at ? '>' : ' '} ${String(index).padStart(3)}  ${listing[index]}` : '';
  });
  const lines = [
    `a ${a}`,
    `b ${b}`,
    `pc ${pc}  run ${executed}`,
    '',
    ...window,
    '',
    pc >= 0 && pc < listing.length ? `next  ${listing[pc]}` : 'halted: pc is outside',
  ].map(fit);
  return {
    panels: [{ label: 'the turing lock', text: lines.join('\n'), fit: lines.length }],
    input: at === undefined ? `${listing.length} instructions` : undefined,
    // Programs jump about, so the rest of the input stays as readable.
    focus: at === undefined ? undefined : { ranges: inputLines(input, at), dim: false },
  };
}
