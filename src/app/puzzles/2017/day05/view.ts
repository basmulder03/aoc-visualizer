import { Focus, Frame } from '../../puzzle';
import { JumpView, SHOWN } from './solver';

/** The offsets around the pointer, `>` at it. Spaces keep empty lines in a `<pre>`. */
function list({ at, from, cells }: JumpView): string[] {
  return Array.from({ length: SHOWN }, (_, k) => {
    if (k >= cells.length) return ' ';
    const i = from + k;
    return `${i === at ? '>' : ' '} ${String(i).padStart(4)}: ${String(cells[k]).padStart(9)}`;
  });
}

function note({ at, length, offset, changed, done }: JumpView): string {
  if (done) return at < 0 ? 'out before the start' : 'out past the end';
  if (at < 0 || at >= length) return ' ';
  if (offset === undefined) return ' ';
  return changed ? `changed, now jump by ${offset}` : `read ${offset}`;
}

/** The offset at the pointer. */
function focus({ jumps, offset, done, index }: JumpView, input: string): Focus | undefined {
  if (done || index < 0 || (!jumps && offset === undefined)) return undefined;
  const number = /\S+/y;
  number.lastIndex = index;
  number.test(input);
  // The pointer jumps about, so the rest of the input stays as readable.
  return { ranges: [[index, number.lastIndex]], dim: false };
}

export function draw(view: JumpView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, length, at, jumps } = view;
  const text = [
    `pointer ${at} of ${length}`,
    ...list(view),
    note(view),
    `jumps ${jumps}`,
  ];
  const label = part === 1 ? '> pointer, used offset: +1' : '> pointer, used: -1 if >= 3, else +1';
  return {
    panels: [{ label, text: text.join('\n'), fit: text.length }],
    focus: focus(view, input),
  };
}
