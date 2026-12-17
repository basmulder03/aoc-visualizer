import { Frame, Image } from '../../puzzle';
import { DuctView } from './solver';

/** A wider or taller grid is a picture instead of text. */
const ACROSS = 30;
const DOWN = 20;
/** Pixels to a side of one cell of the picture. */
export const CELL = 4;
/** The most characters in a line, to fit a phone: enough for eight points in one table. */
const WIDE = 36;

export const COLOURS: Record<string, [number, number, number]> = {
  '#': [70, 74, 86],
  '.': [214, 214, 206],
  o: [110, 160, 225],
  '@': [240, 190, 60],
  '*': [60, 170, 90],
  point: [215, 50, 60],
  digit: [255, 255, 255],
};
/** The digits, 3 by 5, row by row. */
const FONT = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111',
];

/** What each cell shows: the search running, or the winning route. */
function cells({ walls, search, route }: DuctView): string[] {
  const at = [...walls];
  if (search) {
    for (let i = 0; i < search.seen; i++) at[search.order[i]] = i < search.edge ? 'o' : '@';
  }
  for (const i of route ?? []) at[i] = '*';
  return at;
}

/** The grid as a picture, each point a red tile with its digit, which covers the cells around it. */
function picture({ width, height, points }: DuctView, at: string[]): Image {
  const size = { width: width * CELL, height: height * CELL };
  const pixels = new Uint8ClampedArray(size.width * size.height * 4);
  const fill = (x: number, y: number, colour: string) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const [r, g, b] = COLOURS[colour];
    for (let row = y * CELL; row < (y + 1) * CELL; row++) {
      for (let at = (row * size.width + x * CELL) * 4, end = at + CELL * 4; at < end; at += 4) {
        pixels[at] = r;
        pixels[at + 1] = g;
        pixels[at + 2] = b;
        pixels[at + 3] = 255;
      }
    }
  };
  at.forEach((mark, i) => fill(i % width, Math.floor(i / width), mark));
  for (const { digit, cell } of points) {
    // The tile is 5 by 7 cells, moved inwards at the edges.
    const left = Math.max(0, Math.min((cell % width) - 2, width - 5));
    const top = Math.max(0, Math.min(Math.floor(cell / width) - 3, height - 7));
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 5; x++) {
        const ink = x > 0 && x < 4 && y > 0 && y < 6 && FONT[digit][(y - 1) * 3 + x - 1] === '1';
        fill(left + x, top + y, ink ? 'digit' : 'point');
      }
    }
  }
  const label = 'Red: points, yellow: frontier, blue: reached, green: the route';
  return { label, ...size, pixels };
}

/** The distances known, with `>` at the row being searched from. Too wide a table is cut in blocks. */
function table({ points, distances, longest, search }: DuctView): string[] {
  // Sized for the longest distance from the start, so the columns never widen during a run.
  const wide = Math.max(3, String(longest).length) + 1;
  const n = points.length;
  const block = Math.ceil(n / Math.ceil((n * wide) / (WIDE - 3)));
  const lines: string[] = [];
  for (let first = 0; first < n; first += block) {
    const shown = points.slice(first, first + block);
    lines.push('   ' + shown.map((p) => String(p.digit).padStart(wide)).join(''));
    distances.forEach((row, i) => {
      const values = row.slice(first, first + block);
      const mark = search?.from === i ? '>' : ' ';
      lines.push(`${mark}${points[i].digit} |${values.map((d) => (d < 0 ? '·' : String(d)).padStart(wide)).join('')}`);
    });
  }
  return lines;
}

/** The grid, then the table of distances, the way looked at and the best one. Always the same height. */
export function draw(view: DuctView | undefined): Frame {
  if (!view) return { panels: [] };
  const { width, height, points, search, tour, best, route } = view;
  const at = cells(view);
  const big = width > ACROSS || height > DOWN;
  for (const p of big ? [] : points) at[p.cell] = String(p.digit);
  const gap = width <= WIDE / 2 ? ' ' : '';
  const grid = big
    ? []
    : [...Array.from({ length: height }, (_, y) => at.slice(y * width, (y + 1) * width).join(gap)), ''];
  const names = (path: readonly number[]) => path.map((i) => points[i].digit).join(' ');
  const now = search
    ? [`from ${points[search.from].digit}: ${search.depth} steps out`, big ? '' : 'o reached  @ frontier']
    : route
      ? [big ? 'the shortest route' : '* the shortest route', '']
      : tour
        ? [`try ${names(tour.path)}`, `  ${tour.length} steps`]
        : ['', ''];
  const lines = [
    ...grid,
    'steps from point to point:',
    ...table(view),
    '',
    ...now,
    '',
    best ? `best ${names(best.path)}` : 'best: none yet',
    best ? `  ${best.length} steps` : '',
  ];
  return {
    // The picture below the text takes about as much height as 9 lines.
    panels: [{ text: lines.join('\n'), fit: lines.length + (big ? 9 : 0), columns: WIDE }],
    image: big ? picture(view, at) : undefined,
    input: `${width} × ${height} cells`,
    // Between the start and the end there is a search or a tour, and no route yet.
    focus: !route && (search || tour) ? 'all' : undefined,
  };
}
