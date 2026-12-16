import { line } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { BoxView } from './solver';

/** Faces A (top, l×w), B (side, w×h) and C (front, h×l). The smallest is shaded. */
function drawBox(smallest?: number): string[] {
  const [a, b, c] = [0, 1, 2].map((face) => (face === smallest ? ':' : ' '));
  const top = `${a.repeat(2)}A${a.repeat(3)}`;
  const front = c.repeat(6);
  return [
    '    +------+',
    `   /${top}/|`,
    `  +------+${b}|`,
    `  |${front}|B|`,
    `  |${c.repeat(2)}C${c.repeat(3)}|${b}+`,
    `  |${front}|/`,
    '  +------+',
  ];
}

/** What is being computed for the current box, one note beside each row of the drawing. */
function notes({ part, size, faces, smallest, added }: BoxView): string[] {
  if (!size) return [];
  const [l, w, h] = size;
  const sides = [
    [l, w],
    [w, h],
    [h, l],
  ].map(([x, y], i) => {
    const formula = part === 1 ? `${x}×${y}` : `2(${x}+${y})`;
    const mark = i === smallest ? ' <' : '';
    return `${'ABC'[i]} ${formula}${faces ? `=${faces[i]}${mark}` : ''}`;
  });
  const rows = ['', part === 1 ? 'areas' : 'perimeters', ...sides];
  if (faces && added !== undefined) {
    const least = faces[smallest!];
    // The rest of the sum: all six sides as paper, or the volume as ribbon for the bow.
    const rest = added - least;
    rows.push(part === 1 ? `all sides ${rest}` : `volume ${rest}`);
    rows.push(`+ smallest ${least}`);
  }
  return rows;
}

export function draw(view: BoxView | undefined, input: string): Frame {
  const { index = -1, count = 0, size, added, total = 0, part = 1, row } = view ?? {};
  const name = size?.join('x');
  const title = size
    ? `box ${index + 1} of ${count}: ${name}`
    : `${count} boxes${index < 0 ? '' : ' done'}`;
  const beside = view ? notes(view) : [];
  const rows = drawBox(view?.smallest).map((row, i) =>
    beside[i] ? `${row.padEnd(13)}${beside[i]}` : row,
  );
  const gain = added === undefined ? '' : ` (+${added})`;
  const goods = part === 1 ? 'paper' : 'ribbon';
  return {
    panels: [{ text: [title, ...rows, `${goods} total ${total}${gain}`].join('\n') }],
    input: name ? undefined : `${count} boxes`,
    focus: row === undefined ? undefined : { ranges: [line(input, row)] },
  };
}
