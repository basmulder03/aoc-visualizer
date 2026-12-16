import { char } from '../../../input/focus';
import { Frame } from '../../puzzle';
import { DIRECTIONS, GridView, key } from './solver';

const WIDTH = 29;
const HEIGHT = 9;
/** The viewport scrolls to keep the active courier at least this far from its edges. */
const MARGIN = 3;

/** The whole route, worked out once per run, so that any step can be drawn without the set. */
interface Route {
  input: string;
  couriers: number;
  /** Where the courier making move n (from 1) ends up; entry 0 is the start. */
  path: (readonly [number, number])[];
  /** For each house, the number of the first move that delivers there. */
  first: Map<number, number>;
}

interface Memo {
  route: Route;
  left: number;
  bottom: number;
}

function plot(input: string, couriers: number): Route {
  const path: Route['path'] = [[0, 0]];
  const first = new Map([[key(0, 0), 0]]);
  for (const move of input) {
    if (!Object.hasOwn(DIRECTIONS, move)) continue;
    const n = path.length;
    const [x, y] = path[Math.max(0, n - couriers)];
    const [dx, dy] = DIRECTIONS[move];
    path.push([x + dx, y + dy]);
    const house = key(x + dx, y + dy);
    if (!first.has(house)) first.set(house, n);
  }
  return { input, couriers, path, first };
}

export function draw(view: GridView | undefined, input: string, previous?: Frame): Frame {
  const couriers = view?.couriers ?? 1;
  const moved = view?.moved ?? 0;
  const delivered = view?.delivered ?? 0;
  const active = view?.active ?? 0;
  let memo = previous?.memo as Memo | undefined;
  // A memo of another run (or another day) is of no use.
  if (memo?.route?.input !== input || memo.route.couriers !== couriers) memo = undefined;
  const route = memo?.route ?? plot(input, couriers);
  const index = view?.index ?? -1;

  // Courier c made the latest of the moves c + 1, c + 1 + couriers, … or is still at the start.
  const positions = Array.from({ length: couriers }, (_, c) => {
    const last = moved - ((((moved - 1 - c) % couriers) + couriers) % couriers);
    return route.path[Math.max(0, last)];
  });
  const [x, y] = positions[active];
  const follow = (old: number | undefined, at: number, size: number) =>
    old === undefined
      ? at - Math.floor(size / 2)
      : Math.max(at - size + 1 + MARGIN, Math.min(old, at - MARGIN));
  const left = follow(memo?.left, x, WIDTH);
  const bottom = follow(memo?.bottom, y, HEIGHT);

  const rows = Array.from({ length: HEIGHT }, (_, row) =>
    Array.from({ length: WIDTH }, (_, column) => {
      const house = key(left + column, bottom + HEIGHT - 1 - row);
      const here = positions.flatMap(([px, py], c) => (key(px, py) === house ? c : []));
      if (here.length > 1) return '&';
      if (here.length) return couriers === 1 ? '@' : 'AB'[here[0]];
      const visit = route.first.get(house);
      return visit !== undefined && visit <= delivered ? '#' : '.';
    }).join(''),
  );

  const who = couriers === 1 ? '@ courier' : `A, B couriers (& both), following ${'AB'[active]}`;
  return {
    panels: [{ label: `${who}   # delivered`, text: rows.join('\n'), fit: rows.length }],
    focus: index < 0 || view?.done ? undefined : { ranges: [char(input, index)] },
    memo: { route, left, bottom } satisfies Memo,
  };
}
