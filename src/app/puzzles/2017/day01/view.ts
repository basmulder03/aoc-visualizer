import { char } from '../../../input/focus';
import { Focus, Frame } from '../../puzzle';
import { RingView } from './solver';

/** A window of digits with a mark under its middle one. Spaces keep empty lines in a `<pre>`. */
function marked(label: string, digits: string): string[] {
  // Every digit but the first has a separator before it.
  const middle = 2 * (((digits.length + 1) / 2) >> 1);
  return [`${label.padEnd(7)}${digits || ' '}`, digits ? `${' '.repeat(7 + middle)}^` : ' '];
}

/** The digit, first so that the box follows it, and its partner. */
function focus({ n, offset, i, index }: RingView, input: string): Focus | undefined {
  if (i === undefined) return undefined;
  const partner = index - i + ((i + offset) % n);
  // The partner wraps around to the start, so nothing is dimmed.
  return { ranges: [index, partner].map((at) => char(input, at)), dim: false };
}

export function draw(view: RingView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { n, offset, sum, i, here, there } = view;
  const a = here[2 * (((here.length + 1) / 2) >> 1)];
  const b = there[2 * (((there.length + 1) / 2) >> 1)];
  let verdict = i === undefined ? ' ' : `${a} ≠ ${b}   skip`;
  if (i !== undefined && a === b) verdict = `${a} = ${b}   add ${a}`;
  const text = [
    i === undefined ? `${n} digits in a ring` : `digit ${i + 1} of ${n}`,
    `partner: ${offset} ahead`,
    ' ',
    ...marked('here', here),
    ...marked('there', there),
    verdict,
    ' ',
    `sum ${sum}`,
  ];
  return {
    panels: [{ label: '| is where the ring closes', text: text.join('\n'), fit: text.length }],
    focus: focus(view, input),
  };
}
