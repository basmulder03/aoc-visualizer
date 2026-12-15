import { Frame } from '../../puzzle';
import { DiskView, SIDE } from './solver';

/** Pixels to a side of one square. */
export const CELL = 3;

export const COLOURS = {
  unknown: [24, 28, 44],
  free: [48, 54, 74],
  used: [140, 144, 156],
  current: [255, 255, 255],
};
/** Finished regions take these in turn. */
export const REGIONS = [
  [230, 90, 80],
  [240, 180, 50],
  [90, 180, 90],
  [60, 170, 200],
  [110, 120, 230],
  [200, 100, 200],
];

/** The disk as a picture: the rows hashed so far, then the regions as the fill takes them. */
export function draw(view: DiskView | undefined): Frame {
  if (!view) return { panels: [] };
  const { part, key, rows, hashed, order, seen, starts, regions } = view;
  const size = SIDE * CELL;
  const pixels = new Uint8ClampedArray(size * size * 4);
  const fill = (square: number, colour: readonly number[]) => {
    const left = (square % SIDE) * CELL;
    const top = Math.floor(square / SIDE) * CELL;
    for (let y = top; y < top + CELL; y++) {
      for (let x = left; x < left + CELL; x++) {
        const p = (y * size + x) * 4;
        pixels.set(colour, p);
        pixels[p + 3] = 255;
      }
    }
  };
  for (let square = 0; square < SIDE * SIDE; square++) {
    const y = Math.floor(square / SIDE);
    const bit = y < hashed ? rows[y][square % SIDE] : undefined;
    fill(square, bit === undefined ? COLOURS.unknown : bit === '1' ? COLOURS.used : COLOURS.free);
  }
  for (let r = 0; r < regions; r++) {
    // The last region is still being filled until the run is over, when it is full anyway.
    const colour = r === regions - 1 ? COLOURS.current : REGIONS[r % REGIONS.length];
    const end = r === regions - 1 ? seen : starts[r + 1];
    for (let i = starts[r]; i < end; i++) fill(order[i], colour);
  }
  const label = part === 1 ? 'grey: used squares' : 'white: newest region';
  return {
    panels: [],
    image: { label, width: size, height: size, pixels },
    input: hashed ? `row ${hashed - 1}: hash of "${key}-${hashed - 1}"` : `key "${key}"`,
  };
}
