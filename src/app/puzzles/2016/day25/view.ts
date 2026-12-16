import { lines as inputLines } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { REGISTERS } from '../../../shared/algorithms/assembunny';
import { ClockView, SignalView } from './solver';

const ROWS = 9;
const WIDTH = 28;
/** The values of the signal shown at once, two columns each. */
const SHOWN = 12;
const fit = (text: string) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);

/** The last values sent, as a square wave: `##` right, `XX` the one that broke the pattern. */
function wave({ sent, wrong }: SignalView): string[] {
  const values = Array.from({ length: sent }, (_, i) => i % 2);
  if (wrong !== undefined) values.push(wrong);
  const shown = values.slice(-SHOWN);
  const broken = wrong === undefined ? -1 : shown.length - 1;
  // A wrong value that is neither 0 nor 1 is drawn in the row the right one is not in.
  const row = (level: number) =>
    shown.map((value, i) => {
      const at = value === 0 || value === 1 ? value : 1 - (sent % 2);
      return at === level ? (i === broken ? 'XX' : '##') : '  ';
    }).join('');
  return [`1 |${row(1)}`.trimEnd(), `0 |${row(0)}`.trimEnd()];
}

/** What the step did, in two lines. */
function did({ added, multiplied, divided, wrong, period, sent, pc, listing }: SignalView): [string, string] {
  if (multiplied) return [`${multiplied.to} += ${multiplied.count} × ${multiplied.times}`, '  the whole loop at once'];
  if (divided) return [`${divided.to} += ${divided.value} div ${divided.by}`, '  the whole loop at once'];
  if (added) return [`${added.to} += ${added.from}, which was ${added.count}`, '  the whole loop at once'];
  if (wrong !== undefined) return [`sent ${wrong}, not ${sent % 2}:`, '  try the next a'];
  if (period !== undefined) return [`same state as ${period} values ago:`, '  it repeats for ever'];
  if (pc < 0 || pc >= listing.length) return ['halted: the signal ends,', '  try the next a'];
  return ['', ''];
}

/**
 * The start being tried, the signal it has sent, the registers and a window of the program, where `>`
 * marks what was just run. At most 28 wide, and always the same height.
 */
export function draw(view: ClockView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  if (view.part === 2) {
    const text = 'There is no part 2.\n\nDay 25 has one puzzle only:\nthe story just ends here.';
    return { panels: [{ label: 'the end', text }] };
  }
  const { start, listing, at, pc, regs, sent, period, added, multiplied, divided } = view;
  const length = divided ? 8 : multiplied ? 6 : added ? 3 : 1;
  const centre = at === undefined ? pc : at + (length >> 1);
  const first = Math.max(0, Math.min(centre - (ROWS >> 1), listing.length - ROWS));
  const window = Array.from({ length: ROWS }, (_, row) => {
    const index = first + row;
    if (index >= listing.length) return '';
    const run = at !== undefined && index >= at && index < at + length ? '>' : ' ';
    return `${run}${String(index).padStart(3)}  ${listing[index]}`;
  });
  const failed = start === 1 ? '' : start === 2 ? 'a = 1 failed' : `a = 1 to ${start - 1} failed`;
  const lines = [
    `try a = ${start}${period === undefined ? '' : '   ← the answer'}`,
    failed,
    '',
    `sent ${sent} right value${sent === 1 ? '' : 's'}`,
    ...wave(view),
    '',
    ...REGISTERS.map((name) => `${name} [${String(regs[name]).padStart(16)}]`),
    '',
    ...window,
    '',
    ...did(view),
  ].map(fit);
  return {
    panels: [{ label: 'the signal and the program', text: lines.join('\n'), fit: lines.length }],
    input: at === undefined ? `${listing.length} instructions` : undefined,
    // Programs jump about, so the rest of the input stays as readable.
    focus: at === undefined ? undefined : { ranges: inputLines(input, at, length), dim: false },
  };
}
