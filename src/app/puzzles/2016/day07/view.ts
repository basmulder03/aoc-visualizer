import { Frame } from '../../puzzle';
import { AddressView } from './solver';

/** Characters of an address on one row, few enough for a phone. */
const WIDTH = 28;
/** Rows of an address shown at once, each with a row of marks; longer ones scroll. */
const ROWS = 4;

/** The address around the window, `^` under the letters being looked at. */
function address(text: string, window: number, size: number): string[] {
  const rows = Math.ceil(text.length / WIDTH);
  const current = Math.floor(Math.max(0, window) / WIDTH);
  const first = Math.max(0, Math.min(current - 1, rows - ROWS));
  const marks = window < 0 ? '' : ' '.repeat(window) + '^'.repeat(size);
  return Array.from({ length: ROWS }, (_, i) => {
    const from = (first + i) * WIDTH;
    return [text.slice(from, from + WIDTH), marks.slice(from, from + WIDTH).trimEnd()];
  }).flat();
}

export function draw(view: AddressView | undefined, input: string): Frame {
  if (!view?.address) return { panels: [{ text: '' }] };
  const { part, number, addresses, window, outside, inside, good, count, done } = view;
  const { at, length } = view.address;
  const size = part === 1 ? 4 : 3;
  const found = (patterns: readonly string[]) => patterns.join(' ') || 'nothing yet';
  const verdict = good === undefined ? 'scanning' : good ? '=> counts' : '=> does not count';
  const lines = [
    ...address(input.slice(at, at + length), window, size),
    '',
    part === 1 ? 'looking for xyyx' : 'looking for xyx and yxy',
    `outside: ${found(outside)}`,
    `inside:  ${found(inside)}`,
    '',
    verdict,
    `count so far: ${count}`,
  ];
  return {
    panels: [
      { label: `address ${number} of ${addresses}`, text: lines.join('\n'), fit: lines.length },
    ],
    // The window, or else the whole address.
    focus: done
      ? undefined
      : { ranges: [window < 0 ? [at, at + length] : [at + window, at + window + size]] },
  };
}
