import { Frame } from '../../puzzle';
import { RotateView } from './solver';

const mark = (ok: boolean) => (ok ? 'yes' : 'no ');

export function draw(view: RotateView | undefined): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { from, candidate, tried, jumped, straight, pairs, valid, summary, done } = view;
  const tests = tried > 0;
  // A caret under the letter that was bumped past i, o or l; a space keeps the line in a `<pre>`.
  const caret = jumped === undefined ? ' ' : ' '.repeat(11 + jumped) + '^ bumped';
  const text = [
    `from       ${from}`,
    `candidate  ${candidate}`,
    caret,
    ' ',
    `straight of three  ${tests ? mark(straight) : '-'}`,
    `two diff. pairs    ${tests ? `${mark(pairs >= 2)} (${pairs})` : '-'}`,
    ' ',
    summary ? `${tried} candidates, most not shown` : `candidates tried  ${tried}`,
    valid ? 'valid: this is the answer' : ' ',
  ];
  return {
    panels: [{ label: 'counting up, skipping what cannot be valid', text: text.join('\n'), fit: text.length, columns: 34 }],
    input: from,
    focus: tried && !done ? 'all' : undefined,
  };
}
