import { Solver, Step } from '../../puzzle';

export interface GridView {
  kind: 'grid';
  couriers: 1 | 2;
  /** Moves made so far, and how many of those have had their delivery. */
  moved: number;
  delivered: number;
  /** The courier whose turn it is: 0 or 1. */
  active: number;
  /** Index in the input of the current move, -1 before the first. */
  index: number;
  done?: true;
}

export const DIRECTIONS: Record<string, readonly [number, number]> = {
  '^': [0, 1],
  v: [0, -1],
  '<': [-1, 0],
  '>': [1, 0],
};

/** One number per house, unique while |y| < 2^25. */
export const key = (x: number, y: number) => x * 2 ** 26 + y;

/** Relative playing time of a line, 1 if not listed. */
const WEIGHTS: Record<string, number> = { forEach: 0.5, turn: 0.5, move: 1.5 };

/** The couriers take the moves in turn. Characters other than `^ v < >` are skipped. */
export function deliver(couriers: 1 | 2): Solver<GridView> {
  return function* (input) {
    const positions = Array.from({ length: couriers }, () => ({ x: 0, y: 0 }));
    const visited = new Set<number>();
    let moved = 0;
    let delivered = 0;
    let active = 0;
    let index = -1;
    const at = (line: string): Step<GridView> => {
      const { x, y } = positions[active];
      const vars: Step['vars'] = { position: `(${x}, ${y})`, '|visited|': visited.size };
      if (index >= 0) vars['move'] = input[index];
      if (couriers === 2 && index >= 0) vars['courier'] = 'AB'[active];
      return {
        line,
        weight: WEIGHTS[line],
        vars,
        view: {
          kind: 'grid',
          couriers,
          moved,
          delivered,
          active,
          index,
          ...(line === 'done' && { done: true }),
        },
      };
    };

    yield at('start');
    visited.add(key(0, 0));
    yield at('first');
    for (let i = 0; i < input.length; i++) {
      if (!Object.hasOwn(DIRECTIONS, input[i])) continue;
      index = i;
      // `forEach` still shows the previous courier in part 2: the turn passes on the next line.
      yield at('forEach');
      if (couriers === 2) {
        active = moved % 2;
        yield at('turn');
      }
      const [dx, dy] = DIRECTIONS[input[i]];
      const position = positions[active];
      position.x += dx;
      position.y += dy;
      moved++;
      yield at('move');
      visited.add(key(position.x, position.y));
      delivered++;
      yield at('deliver');
    }
    yield at('done');
    return visited.size;
  };
}
