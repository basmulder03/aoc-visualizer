import { Frame } from '../../puzzle';
import { FloorView } from './solver';

const LIFT_ROWS = 9;
const CONTEXT = 12;
/** Above this many steps per second, one arrow per move would only flicker. */
const FOLLOW_RATE = 5;

/** -1 is down, 1 is up, 0 is neither. */
type Direction = -1 | 0 | 1;

interface Memo {
  /** The lowest floor drawn. */
  bottom: number;
  /** The overall direction of the lift, and the furthest floor it has reached that way. */
  heading: Direction;
  extreme: number;
}

export function draw(
  view: FloorView | undefined,
  input: string,
  previous?: Frame,
  rate = 0,
): Frame {
  const floor = view?.floor ?? 0;
  const index = view?.index ?? -1;
  const memo = previous?.memo as Memo | undefined;
  // The window only moves when the lift would leave it.
  const old = memo?.bottom ?? floor - Math.floor(LIFT_ROWS / 2);
  const bottom = Math.max(floor - LIFT_ROWS + 2, Math.min(old, floor - 1));

  const instruction: Direction = index < 0 ? 0 : input[index] === '(' ? 1 : -1;
  const fast = rate > FOLLOW_RATE;
  let heading = instruction;
  let extreme = floor;
  if (fast && instruction && memo?.heading) {
    heading = memo.heading;
    // How far the lift is beyond `extreme`, negative if it has come back.
    const gain = (floor - memo.extreme) * heading;
    // Turn only after coming back further than the usual jitter, which grows with the speed.
    if (gain <= -Math.max(3, Math.sqrt(rate))) heading = heading === 1 ? -1 : 1;
    else if (gain < 0) extreme = memo.extreme;
  }
  const arrow = fast ? heading : (view?.moving ?? 0);

  return {
    panels: [
      { text: drawLift(floor, bottom, arrow) },
      { label: 'Instructions', text: drawContext(input, index) },
    ],
    memo: { bottom, heading, extreme } satisfies Memo,
  };
}

/**
 * The shaft from floor `bottom + LIFT_ROWS - 1` down to `bottom`, with the lift at `floor` and an
 * arrow above it when going up or below it when going down. All rows are equally wide.
 */
function drawLift(floor: number, bottom: number, arrow: Direction): string {
  return Array.from({ length: LIFT_ROWS }, (_, row) => {
    const level = bottom + LIFT_ROWS - 1 - row;
    let car = level === floor ? '[@]' : '   ';
    if (arrow && level === floor + arrow) car = arrow === 1 ? ' ^ ' : ' v ';
    const note = level === 0 ? ' ground' : level === -1 ? ' basement' : '';
    return `${String(level).padStart(7)} | ${car} |${note.padEnd(' basement'.length)}`;
  }).join('\n');
}

/** The instructions around `index` with a marker under the current one (none if `index` is -1). */
function drawContext(input: string, index: number): string {
  const start = Math.max(0, index - CONTEXT);
  const text = input.slice(start, Math.max(0, index) + CONTEXT + 1).replace(/\s/g, ' ');
  return index < 0 ? text : `${text}\n${' '.repeat(index - start)}^`;
}
