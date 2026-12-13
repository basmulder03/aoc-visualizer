import { drawContext } from '../../../shared/renderers/input-context';
import { Frame } from '../../puzzle';
import { DragonView, Fold } from './solver';

/** Characters on one row, few enough for a phone. */
const WIDTH = 28;
/** The latest folds shown. */
const ROWS = 6;
/** Cells of each half in the picture of a fold. */
const HALF = 11;

/** h characters, the 0 and their mirror image: `n` and, mirrored, the shorter prefix left to count. */
function picture({ n, h }: Fold): string[] {
  const at = HALF + 3 + Math.floor(((n - h - 1) * (HALF - 1)) / h);
  const mirror = 2 * (HALF + 2) - at;
  return [
    `|${'>'.repeat(HALF)}|0|${'<'.repeat(HALF)}|`,
    `${' '.repeat(mirror)}m${' '.repeat(at - mirror - 1)}n`,
  ];
}

const row = (...cells: (number | string)[]) => cells.map((c) => String(c).padStart(9)).join('');

export function draw(view: DragonView | undefined, input: string): Frame {
  const a = input.trim();
  if (!view) return { panels: [{ text: '' }], input: drawContext(a, -1) };
  const { length, chunk, index, checksum, folds, base } = view;
  const fold = folds.at(-1);
  const shown = folds.slice(-ROWS);
  const lines = [
    `a: ${a.length > WIDTH - 3 ? `${a.slice(0, WIDTH - 4)}…` : a}`,
    `${a.length} digits, disk ${length}`,
    `chunk ${index + 1} of ${length / chunk}, ${chunk} long`,
    '',
    ...(fold ? picture(fold) : ['', '']),
    fold ? 'm = 2h+1−n, the mirror of n' : '',
    '',
    row('n', 'h', 'adds'),
    ...Array.from({ length: ROWS }, (_, i) => (shown[i] ? row(shown[i].n, shown[i].h, shown[i].n - shown[i].h - 1) : '')),
    base === undefined ? '' : `then the ones in ${base} of a`,
    '',
    'checksum:',
    checksum.length > WIDTH ? `…${checksum.slice(1 - WIDTH)}` : checksum,
  ];
  return {
    panels: [{ label: 'dragon data, never written out', text: lines.join('\n'), fit: lines.length }],
    input: drawContext(a, (base ?? 0) - 1),
  };
}
