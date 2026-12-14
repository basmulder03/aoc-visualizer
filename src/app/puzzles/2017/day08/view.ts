import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { RegisterView, SHOWN_LINES, SHOWN_REGISTERS } from './solver';

const WIDTH = 30;
const clip = (text: string) => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);

export function draw(view: RegisterView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const { part, head, lines, current, note, best, rows, index } = view;
  const text = [
    head,
    // Spaces keep empty lines in a `<pre>`.
    ...Array.from({ length: SHOWN_LINES }, (_, k) =>
      k < lines.length ? clip(`${k === current ? '>' : ' '} ${lines[k]}`) : ' ',
    ),
    note,
    best === undefined ? ' ' : `${part === 1 ? 'largest so far' : 'highest ever'}: ${best}`,
    '  register               value',
    ...Array.from({ length: SHOWN_REGISTERS }, (_, k) => {
      const row = rows[k];
      return row ? `${row.mark} ${row.name.padEnd(16)} ${String(row.value).padStart(11)}` : ' ';
    }),
  ];
  return {
    panels: [{ label: '> changed, ? tested', text: text.join('\n'), fit: text.length }],
    input: drawContext(input, index),
  };
}
