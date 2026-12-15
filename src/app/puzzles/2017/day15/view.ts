import { Frame } from '../../puzzle';
import { DuelView } from './solver';

export const WIDTH = 34;
const ROWS = 12;

const clip = (text: string) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);
const low16 = (n: number) => (n & 0xffff).toString(2).padStart(16, '0');

/** The two start lines, whole: the input is too short for a window around a position. */
const both = (input: string) =>
  input
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');

/** The numbers passed over, the newest last, as many as fit after the label. */
function passed(label: string, values: readonly number[], total: number): string {
  const shown = values.length ? values.slice(-2).join(' ') : '';
  return clip(`${label} skipped ${total}${shown ? `: ${shown}` : ''}`);
}

/** Both generators' values and lowest 16 bits, with a bar under each bit that agrees. */
export function draw(view: DuelView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: both(input) };
  const { part, pairs, judged, a, b, compared, matches } = view;
  const [bitsA, bitsB] = [low16(a), low16(b)];
  const bars = [...bitsA].map((bit, i) => (bit === bitsB[i] ? '|' : ' ')).join('');
  const same = (a & 0xffff) === (b & 0xffff);
  const lines = [
    clip(`pairs judged: ${judged} of ${pairs}`),
    `matches: ${matches}`,
    '',
    clip(`A  ${a}`),
    `   ${bitsA}`,
    `   ${compared ? bars : ' '.repeat(16)}`,
    `   ${bitsB}`,
    clip(`B  ${b}`),
    compared ? (same ? '   16 bits agree: a match' : '   they differ: no match') : '',
    '',
    part === 2 ? passed('A', view.passedA, view.skippedA) : '',
    part === 2 ? passed('B', view.passedB, view.skippedB) : '',
  ];
  return {
    panels: [{ label: 'lowest 16 bits of each', text: lines.join('\n'), fit: ROWS, columns: WIDTH }],
    input: both(input),
  };
}
