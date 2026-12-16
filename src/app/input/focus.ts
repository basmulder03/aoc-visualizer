/** What days use in `view.ts` to build `Frame.focus`, as `{ ranges: [line(input, 3)] }`. */
import { lineAt, lineStarts } from './line-index';

type Range = readonly [number, number];

let cached: { input: string; lines: readonly Range[] } | undefined;

/** The `n`th line that is not blank, counted from 0, without its newline. Empty if there is none. */
export function line(input: string, n: number): Range {
  if (cached?.input !== input) {
    const lines = lineStarts(input).flatMap((start, i): Range[] => {
      const text = lineAt(input, i);
      return text.trim() ? [[start, start + text.length]] : [];
    });
    cached = { input, lines };
  }
  return cached.lines[n] ?? [input.length, input.length];
}

/** The character at offset `i`. */
export const char = (_input: string, i: number): Range => [i, i + 1];

/** `count` lines that are not blank, from the `n`th on. */
export const lines = (input: string, n: number, count = 1): Range[] =>
  Array.from({ length: count }, (_, i) => line(input, n + i));
