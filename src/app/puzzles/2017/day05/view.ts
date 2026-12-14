import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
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

export function draw(view: JumpView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const { part, length, at, jumps, index } = view;
  const text = [
    `pointer ${at} of ${length}`,
    ...list(view),
    note(view),
    `jumps ${jumps}`,
  ];
  const label = part === 1 ? '> pointer, used offset: +1' : '> pointer, used: -1 if >= 3, else +1';
  return {
    panels: [{ label, text: text.join('\n'), fit: text.length }],
    input: drawContext(input, index),
  };
}
