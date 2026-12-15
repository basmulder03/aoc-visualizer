/** The list size, the suffix and the counts the puzzles give everybody. */
export const SIZE = 256;
export const SUFFIX: readonly number[] = [17, 31, 73, 47, 23];
/** The hash ties all the knots this many times, then XORs each block of this many numbers. */
export const ROUNDS = 64;
export const BLOCK = 16;

/** Reverses `length` numbers of the list from `pos`, going around the end. */
export function reverse(list: number[], pos: number, length: number): void {
  for (let i = 0, j = length - 1; i < j; i++, j--) {
    const a = (pos + i) % list.length;
    const b = (pos + j) % list.length;
    [list[a], list[b]] = [list[b], list[a]];
  }
}

/** The XOR of the block that starts at `start`. The last block of a list may be short. */
export const xorBlock = (list: readonly number[], start: number) =>
  list.slice(start, start + BLOCK).reduce((a, b) => a ^ b);

/** The knot hash of an ASCII string, as its 16 bytes. */
export function knotHash(key: string): number[] {
  const lengths = [...[...key].map((c) => c.charCodeAt(0)), ...SUFFIX];
  const list = Array.from({ length: SIZE }, (_, i) => i);
  let pos = 0;
  let skip = 0;
  for (let round = 0; round < ROUNDS; round++) {
    for (const length of lengths) {
      reverse(list, pos, length);
      pos = (pos + length + skip++) % SIZE;
    }
  }
  return Array.from({ length: SIZE / BLOCK }, (_, i) => xorBlock(list, i * BLOCK));
}
