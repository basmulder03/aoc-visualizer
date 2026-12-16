import { Frame } from '../../puzzle';
import { LiteralView, TAIL } from './solver';

/** Characters of a line that fit in the picture. */
const WIDTH = 24;

/** A decoded byte need not be something we can show. */
const printable = (text: string) => text.replace(/[^ -~]/g, '·');

const row = (label: string, left: number | string, right: number | string) =>
  `${label.padEnd(10)}${String(left).padStart(8)}${String(right).padStart(9)}`;

export function draw(view: LiteralView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, index, count, start, end, at, size, piece, tail, code, other } = view;
  const current = index >= 0 && index < count;
  const length = end - start;
  // The window follows the cursor along a long line, and shows its end when closing it.
  const centre = at >= 0 ? at - WIDTH / 2 : view.lineOther > 1 && part === 2 ? length : 0;
  const from = Math.max(0, Math.min(centre, length - WIDTH));
  const to = Math.min(length, from + WIDTH);
  const shown = `${from > 0 ? '…' : ' '}${input.slice(start + from, start + to)}${to < length ? '…' : ''}`;
  const cursor = at < 0 ? '' : `${' '.repeat(at - from + 1)}${'^'.repeat(size)}`;
  const read = at < 0 ? '' : input.slice(start + at, start + at + size);
  const name = part === 1 ? 'memory' : 'encoded';
  // `lineOther` counts everything built, of which `tail` is only the end.
  const built = current ? `${view.lineOther > TAIL ? '…' : ' '}${printable(tail)}` : '';
  const difference = part === 1 ? code - other : other - code;
  const answer = part === 1 ? `code − ${name} = ${difference}` : `${name} − code = ${difference}`;
  // Few lines, so that it all fits beside the pseudocode without scrolling.
  const text = [
    current ? `line ${index + 1} of ${count}` : index < 0 ? `${count} lines` : answer,
    '',
    'in code:',
    current ? shown : '',
    cursor,
    read && `${read}  ${part === 1 ? 'is' : 'becomes'}  ${printable(piece)}`,
    part === 1 ? 'in memory:' : 'encoded:',
    built,
    row('', 'code', name),
    row('this line', current ? view.lineCode : '-', current ? view.lineOther : '-'),
    row('total', code, other),
  ];
  return {
    panels: [{ text: text.join('\n') }],
    input: current ? undefined : `${count} lines`,
    // The characters just read, or else the whole literal.
    focus: current
      ? { ranges: [at < 0 ? [start, end] : [start + at, start + at + size]] }
      : undefined,
  };
}
