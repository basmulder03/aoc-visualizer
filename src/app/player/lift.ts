export const LIFT_ROWS = 9;
const CONTEXT = 12;

/** The shaft from floor `bottom + LIFT_ROWS - 1` down to `bottom`, with the lift at `floor`. */
export function drawLift(floor: number, bottom: number): string {
  return Array.from({ length: LIFT_ROWS }, (_, row) => {
    const level = bottom + LIFT_ROWS - 1 - row;
    const car = level === floor ? '[@]' : '   ';
    const note = level === 0 ? ' ground' : level === -1 ? ' basement' : '';
    return `${String(level).padStart(7)} | ${car} |${note}`;
  }).join('\n');
}

/** The instructions around `index` with a marker under the current one (none if `index` is -1). */
export function drawContext(input: string, index: number): string {
  const start = Math.max(0, index - CONTEXT);
  const text = input.slice(start, Math.max(0, index) + CONTEXT + 1).replace(/\s/g, ' ');
  return index < 0 ? text : `${text}\n${' '.repeat(index - start)}^`;
}
