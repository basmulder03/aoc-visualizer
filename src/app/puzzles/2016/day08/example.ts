/** Moves every row right by `n`, so the whole picture. */
const shift = (n: number) =>
  Array.from({ length: 6 }, (_, y) => `rotate row y=${y} by ${n}`);

/** Made up by us, never a real puzzle input: it writes LIT, the last letter first. */
export const example = [
  // T
  'rect 1x6',
  ...shift(1),
  'rect 3x1',
  ...shift(3),
  // I
  'rect 1x6',
  ...shift(1),
  'rect 3x1',
  'rotate column x=0 by 5',
  'rotate column x=2 by 5',
  'rect 3x1',
  ...shift(4),
  // L
  'rect 3x1',
  'rotate column x=0 by 5',
  'rotate column x=1 by 5',
  'rotate column x=2 by 5',
  'rect 1x6',
].join('\n');
