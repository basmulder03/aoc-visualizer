import { Frame } from '../../puzzle';
import { KEPT, TrapView } from './solver';

/** The most tiles of a row drawn. */
const SHOWN = 100;
/** Rows up to this wide are sized by their height, wider ones shrink to fit across. */
const NARROW = 40;
/** The widest row a phone shows at the usual size. */
const PHONE = 30;
/** A phone shows rows wider than this in two blocks, the second below the first. */
const BLOCK = 50;

const tiles = (row: Uint32Array, count: number) =>
  Array.from({ length: count }, (_, i) => ((row[i >>> 5] >>> i) & 1 ? '^' : '.')).join('');

/** What a phone shows instead, where the usual text would be too small or cut off. */
function narrow(lines: string[], shown: number) {
  if (shown <= PHONE || (shown > NARROW && shown <= BLOCK)) return undefined;
  if (shown <= NARROW) return { text: lines.join('\n'), columns: shown };
  const block = (from: number, to: number) =>
    [`tiles ${from + 1}-${to}`, ...lines.map((line) => line.slice(from, to))].join('\n');
  return { text: `${block(0, BLOCK)}\n\n${block(BLOCK, shown)}`, columns: BLOCK };
}

/** The latest rows of the floor, the newest at the bottom. */
export function draw(view: TrapView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { width, rows, made, latest } = view;
  const shown = Math.min(width, SHOWN);
  const lines = Array.from({ length: KEPT }, (_, i) => (latest[i] ? tiles(latest[i], shown) : ''));
  return {
    panels: [
      {
        label: `row ${made} of ${rows}, ^ is a trap${width > shown ? `, ${shown} of ${width} wide` : ''}`,
        text: lines.join('\n'),
        narrow: narrow(lines, shown),
        ...(shown > NARROW ? { columns: shown } : { fit: lines.length }),
      },
    ],
    input: `first row: ${input.trim().length} tiles`,
  };
}
