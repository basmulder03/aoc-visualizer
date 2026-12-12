import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { keypad, KeypadView } from './solver';

/** Keys of the code shown on one row, and the most rows kept in sight. */
const ROW = 20;
const ROWS = 4;

export function draw(view: KeypadView | undefined, input: string): Frame {
  const { size, keys } = keypad(view?.part ?? 1);
  const key = view?.key ?? '5';
  const cells = keys.map((k) => (k === key ? `[${k}]` : ` ${k} `));
  const pad = Array.from({ length: size }, (_, y) => cells.slice(y * size, (y + 1) * size).join(''));

  const code = view?.code ?? '';
  const rows: string[] = [];
  for (let i = 0; i < code.length; i += ROW) rows.push(code.slice(i, i + ROW));

  let label = '[ ] finger';
  if (view?.line) {
    label = `line ${view.line} of ${view.lines}, move ${view.move}`;
    if (view.blocked) label += ' (ignored)';
  }
  return {
    panels: [
      { label, text: pad.join('\n'), fit: size },
      { label: 'code', text: rows.slice(-ROWS).join('\n') },
    ],
    input: drawContext(input, view?.index ?? -1),
  };
}
