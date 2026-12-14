import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { SpiralView } from './solver';

const WIDTH = 30;
const ROWS = 7;

type Place = readonly [number, number];

/** The number of the square x right and y up of the centre. */
export function square(x: number, y: number): number {
  const r = Math.max(Math.abs(x), Math.abs(y));
  // Counted back from the ring's last square, its bottom right corner.
  const back = y === -r ? r - x : x === -r ? 3 * r + y : y === r ? 5 * r + x : 7 * r - y;
  return (2 * r + 1) ** 2 - back;
}

/** Where the square `back` before the end of ring r is. */
function place(r: number, back: number): Place {
  if (back <= 2 * r) return [r - back, -r];
  if (back <= 4 * r) return [-r, back - 3 * r];
  if (back <= 6 * r) return [back - 5 * r, r];
  return [r, 7 * r - back];
}

/** The window stays on the centre of the spiral while `focus` and its neighbours are inside. */
function window(n: number, focus: Place, cell: (x: number, y: number) => string): string[] {
  // Wide enough for any number near square n, or summed on the way past n, plus two marks.
  const width = String(4 * n + 100).length + 2;
  const columns = Math.min(7, Math.floor((Math.floor(WIDTH / width) - 1) / 2) * 2 + 1);
  const middle = (at: number, size: number) => {
    const slack = (size - 3) / 2;
    return at - Math.max(-slack, Math.min(slack, at));
  };
  const left = middle(focus[0], columns) - (columns - 1) / 2;
  const top = middle(focus[1], ROWS) + (ROWS - 1) / 2;
  return Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: columns }, (_, column) => {
      const text = cell(left + column, top - row);
      // Right aligned, leaving the last character for a closing mark.
      return (/[\]>*]$/.test(text) ? text : `${text} `).padStart(width);
    }).join(''),
  );
}

function ringPicture({ n, r = 0, back, k, distance }: SpiralView): string[] {
  const end = (2 * r + 1) ** 2;
  // The middle of the side that square n is on.
  const mid = k === undefined ? 0 : end - (back! - k + r);
  const picture = window(n, place(r, back ?? 0), (x, y) => {
    const m = square(x, y);
    if (m === (back === undefined ? end : n)) return `[${m}]`;
    return m === mid ? `<${m}>` : `${m}`;
  });
  return [
    `ring ${r} ends at ${end}`,
    ...picture,
    back === undefined ? ' ' : `${back} back from that corner`,
    k === undefined ? ' ' : `${k} along a side of ${2 * r}`,
    distance === undefined ? ' ' : `distance ${r} + ${distance - r} = ${distance}`,
  ];
}

function sumPicture({ n, values = [], at = [0, 0], sum = 1, added = [], done }: SpiralView) {
  const current = square(...at);
  const used = new Set(added.map(([x, y]) => square(x, y)));
  const picture = window(n, at, (x, y) => {
    const m = square(x, y);
    if (m === current) return `[${values[m - 1] ?? sum}]`;
    if (m > values.length) return '.';
    return used.has(m) ? `${values[m - 1]}*` : `${values[m - 1]}`;
  });
  const written = values.length >= current;
  return [
    `square ${current}`,
    ...picture,
    `${written ? 'value' : 'sum so far'} ${sum}`,
    written ? `${sum} > ${n}: ${sum > n ? 'yes' : 'no'}` : ' ',
    done ? `answer ${sum}` : ' ',
  ];
}

export function draw(view: SpiralView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }], input: drawContext(input, -1) };
  const text = view.part === 1 ? ringPicture(view) : sumPicture(view);
  const label = view.part === 1 ? '[ ] square  < > side middle' : '[ ] new square  * added';
  return {
    panels: [{ label, text: text.join('\n'), fit: text.length }],
    input: drawContext(input, input.search(/\d/)),
  };
}
