import { Frame } from '../../puzzle';
import { CURRENT, KNOWN, MazeView, OPEN, PATH, QUEUED, SIDE, TARGET_MARK, WALL } from './solver';

/** Pixels to a side of one cell. */
export const CELL = 8;

const COLOURS: Record<string, [number, number, number]> = {
  [WALL]: [70, 74, 86],
  [OPEN]: [214, 214, 206],
  [KNOWN]: [110, 160, 225],
  [QUEUED]: [240, 190, 60],
  [PATH]: [60, 170, 90],
  [CURRENT]: [215, 50, 60],
  [TARGET_MARK]: [170, 60, 200],
};

/** A window of the maze, a square of pixels for each cell with a gap of one pixel between them. */
export function draw(view: MazeView | undefined): Frame {
  if (!view) return { panels: [] };
  const { cells, left, top } = view;
  const width = SIDE * CELL;
  const pixels = new Uint8ClampedArray(width * width * 4);
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      const gap = x % CELL === CELL - 1 || y % CELL === CELL - 1;
      const [r, g, b] = gap ? [128, 128, 128] : COLOURS[cells[Math.floor(y / CELL) * SIDE + Math.floor(x / CELL)]];
      pixels.set([r, g, b, 255], (y * width + x) * 4);
    }
  }
  const label = `x ${left}–${left + SIDE - 1}, y ${top}–${top + SIDE - 1}. Red: here, yellow: queued, blue: known, green: way, purple: target`;
  return { panels: [], image: { label, width, height: width, pixels } };
}
