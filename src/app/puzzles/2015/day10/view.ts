import { Focus, Frame } from '../../puzzle';
import { LookView, SHOWN } from './solver';

/** Wide enough for a label and the digits shown, plus a mark that there are more. */
const row = (label: string, digits: string, total: number) =>
  `${label.padEnd(9)}${digits}${total > SHOWN ? '…' : ''}`;

/** Round 1 reads the input run by run; every later round depends on all of it. */
function focusOn(input: string, { round, run, written }: LookView): Focus | undefined {
  if (!run) return written === undefined ? undefined : 'all';
  if (round > 1) return 'all';
  const start = input.length - input.trimStart().length + run.start;
  return { ranges: [[start, start + run.count]] };
}

export function draw(view: LookView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { round, rounds, length, written, reading, writing, run } = view;
  // The mark under the run being read. A space keeps the line, which a `<pre>` would otherwise lose.
  const mark = run ? ' '.repeat(9 + run.start) + '^'.repeat(run.count) : ' ';
  const out = written ?? writing.length;
  const text = [
    `round ${round} of ${rounds}`,
    row('reading', reading, length),
    mark,
    row('writing', writing || '-', written ?? 0),
    ' ',
    `length ${length}`,
    written === undefined ? ' ' : `next   ${written}  (x${(out / length).toFixed(3)})`,
  ];
  return {
    panels: [{ label: 'each run of equal digits is said aloud', text: text.join('\n'), columns: 10 + SHOWN }],
    input: `${length} digits`,
    focus: focusOn(input, view),
  };
}
