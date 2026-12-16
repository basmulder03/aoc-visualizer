/** Where each line of a text starts, so that one line can be cut out without splitting them all. */
let cached: { text: string; starts: readonly number[] } | undefined;

/** A final newline ends the last line rather than starting an empty one. */
export function lineStarts(text: string): readonly number[] {
  if (cached?.text === text) return cached.starts;
  const starts = [0];
  for (let i = text.indexOf('\n'); i >= 0 && i < text.length - 1; i = text.indexOf('\n', i + 1)) {
    starts.push(i + 1);
  }
  cached = { text, starts };
  return starts;
}

/** Line `index`, counted from 0, without its newline. */
export function lineAt(text: string, index: number): string {
  const starts = lineStarts(text);
  const last = text.endsWith('\n') ? text.length - 1 : text.length;
  const end = index + 1 < starts.length ? starts[index + 1] - 1 : last;
  return text.slice(starts[index], end);
}

/** The line that the character at `offset` is on, its newline included. */
export function lineOf(text: string, offset: number): number {
  return indexAt(lineStarts(text), offset);
}

/** The index of the last of the ascending `starts` that is not after `offset`. */
export function indexAt(starts: readonly number[], offset: number): number {
  let [low, high] = [0, starts.length - 1];
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (starts[middle] <= offset) low = middle;
    else high = middle - 1;
  }
  return low;
}
