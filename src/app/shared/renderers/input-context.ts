const CONTEXT = 12;

/** The instructions around `index` with a marker under the current one (none if `index` is -1). */
export function drawContext(input: string, index: number): string {
  const start = Math.max(0, index - CONTEXT);
  const text = input.slice(start, Math.max(0, index) + CONTEXT + 1).replace(/\s/g, ' ');
  return index < 0 ? text : `${text}\n${' '.repeat(index - start)}^`;
}
