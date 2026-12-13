/** Made up by us. `#` is a node too full to move, `_` the empty one. */
const PICTURE = ['.......', '.......', '..#####', '.......', '....._.'];

const node = (mark: string, x: number, y: number) => {
  const size = mark === '#' ? 300 + x : mark === '_' ? 47 : 42 + ((3 * x + 5 * y) % 7);
  const used = mark === '#' ? size - 9 : mark === '_' ? 0 : 29 + ((x + 2 * y) % 5);
  const use = Math.floor((100 * used) / size);
  return `/dev/grid/node-x${x}-y${y}  ${size}T  ${used}T  ${size - used}T  ${use}%`;
};

export const example = [
  'Filesystem  Size  Used  Avail  Use%',
  ...PICTURE.flatMap((row, y) => [...row].map((mark, x) => node(mark, x, y))),
].join('\n');
