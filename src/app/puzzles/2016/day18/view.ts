import { Frame } from '../../puzzle';
import { KEPT, TrapView } from './solver';

/** The most tiles of a row drawn. */
const SHOWN = 100;
/** Rows up to this wide are sized by their height, wider ones shrink to fit across. */
const NARROW = 40;

const tiles = (row: Uint32Array, count: number) =>
  Array.from({ length: count }, (_, i) => ((row[i >>> 5] >>> i) & 1 ? '^' : '.')).join('');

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
        ...(shown > NARROW ? { columns: shown } : { fit: lines.length }),
      },
    ],
    input: `first row: ${input.trim().length} tiles`,
  };
}
