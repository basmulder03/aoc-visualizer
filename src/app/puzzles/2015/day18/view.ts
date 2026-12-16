import { Frame } from '../../puzzle';
import { LightsView } from './solver';

const OFF = [24, 28, 44];
const ON = [255, 214, 74];
const CORNER = [255, 64, 160];
/** Small grids are enlarged to about this many pixels; big ones are drawn one pixel per light. */
const TARGET = 300;
/** From this many pixels per light, each one gets a dark edge. */
const EDGE_FROM = 6;

export function draw(view: LightsView | undefined): Frame {
  if (!view || !view.grid.length) return { panels: [] };
  const { part, generation, width, height, grid, working } = view;
  const scale = Math.max(1, Math.floor(TARGET / Math.max(width, height)));
  const [w, h] = [width * scale, height * scale];
  const pixels = new Uint8ClampedArray(w * h * 4);
  const edge = scale >= EDGE_FROM ? 1 : 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [lx, ly] = [Math.floor(x / scale), Math.floor(y / scale)];
      const inside = x % scale >= edge && y % scale >= edge;
      const corner = part === 2 && (lx === 0 || lx === width - 1) && (ly === 0 || ly === height - 1);
      const colour = grid[ly * width + lx] && inside ? (corner ? CORNER : ON) : OFF;
      pixels.set(colour, (y * w + x) * 4);
      pixels[(y * w + x) * 4 + 3] = 255;
    }
  }
  return {
    panels: [],
    image: {
      label: part === 2 ? 'yellow: on, pink: stuck corner' : 'yellow: on',
      width: w,
      height: h,
      pixels,
    },
    input: `${width} × ${height} lights, generation ${generation}`,
    focus: working ? 'all' : undefined,
  };
}
