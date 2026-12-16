import { Focus, Frame } from '../../puzzle';
import { BLOCK, KnotView, ROUNDS, WIDTH } from './solver';

/** At most this many characters across. */
const COLUMNS = 28;

const clip = (text: string) => (text.length > COLUMNS ? `${text.slice(0, COLUMNS - 1)}…` : text);

/** The length being used, or everything when a step reads the whole line of lengths. */
function focus({ part, line, index }: KnotView, input: string): Focus | undefined {
  if (line === 'codes' || line === 'round') return 'all';
  if (index < 0) return undefined;
  // Part 1 reads a number, part 2 one character.
  const length = part === 1 ? /\d+/y : /./y;
  length.lastIndex = index;
  length.test(input);
  return { ranges: [[index, length.lastIndex]] };
}

/** The list in rows: `>` before the position or the span's first number, `*` before its rest. */
export function draw(view: KnotView | undefined, input: string): Frame {
  if (!view) return { panels: [{ text: '' }] };
  const { part, size, suffix, given, round, number, count, pos, span, from, cells } = view;
  const mark = (i: number) => {
    if (i === (span?.start ?? pos)) return '>';
    return span && (i - span.start + size) % size < span.length ? '*' : '';
  };
  const grid: string[] = [];
  for (let row = 0; row < cells.length; row += WIDTH)
    grid.push(
      cells
        .slice(row, row + WIDTH)
        .map((value, k) => (mark(from + row + k) + value).padStart(4))
        .join(''),
    );

  const owner = (is: boolean) => (is ? 'input' : "puzzle's");
  const lines = [
    part === 1 ? 'one round' : `round ${round} of ${ROUNDS}`,
    view.length === undefined ? `${count} lengths` : `length ${number} of ${count}: ${view.length}`,
    view.source,
    ' ',
    ...grid,
    ' ',
    span ? `> start  * ${view.hex ? 'in the block' : 'reversed'}` : '> position',
    `size: ${size} (${owner(given.size)})`,
  ];
  if (part === 2)
    lines.push(clip(`suffix: ${suffix.join(',')}`), `  (${owner(given.suffix)})`);
  lines.push('set by input lines', part === 1 ? '"size: N"' : '"size: N", "suffix: a,b"', ' ');
  if (part === 1) lines.push(view.product ?? ' ');
  else {
    const digits = view.hex.length;
    lines.push(digits ? `XOR of each ${BLOCK}, in hex:` : ' ');
    // As many rows as the whole hash will take, so that nothing moves.
    const all = view.blocks * Math.max(2, (size - 1).toString(16).length);
    for (let i = 0; i < all; i += COLUMNS) lines.push(view.hex.slice(i, i + COLUMNS) || ' ');
  }
  return {
    panels: [{ label: 'the list', text: lines.join('\n'), fit: lines.length }],
    focus: focus(view, input),
  };
}
