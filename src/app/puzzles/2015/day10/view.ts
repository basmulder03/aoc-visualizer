import { Frame } from '../../puzzle';
import { LookView, SHOWN } from './solver';

/** Wide enough for a label and the digits shown, plus a mark that there are more. */
const row = (label: string, digits: string, total: number) =>
  `${label.padEnd(9)}${digits}${total > SHOWN ? '…' : ''}`;

export function draw(view: LookView | undefined): Frame {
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
  };
}
