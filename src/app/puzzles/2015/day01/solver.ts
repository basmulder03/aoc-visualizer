import { Solver, Step } from '../../puzzle';

export interface FloorView {
  kind: 'floor';
  floor: number;
  /** Index in the input of the current instruction, -1 before the first. */
  index: number;
  /** Set on the step that moves the lift: 1 up, -1 down. */
  moving?: 1 | -1;
  /** Set once all the instructions have been followed. */
  done?: boolean;
}

/** Relative playing time of a line, 1 if not listed. A loop iteration should average about 1. */
const WEIGHTS: Record<string, number> = { ifUp: 0.5, up: 1.5, down: 1.5 };

/**
 * `(` goes up a floor and `)` goes down one. Every other character (such as a trailing newline)
 * is skipped and does not count towards the position.
 */
export function ride(stopAtBasement: boolean): Solver<FloorView> {
  return function* (input) {
    let floor = 0;
    let position = 0;
    let index = -1;
    let instruction = '';
    const at = (line: string, moving?: 1 | -1, done?: boolean): Step<FloorView> => ({
      line,
      weight: WEIGHTS[line],
      vars: position ? { floor, position, instruction } : { floor },
      view: { kind: 'floor', floor, index, moving, done },
    });

    yield at('start');
    for (let i = 0; i < input.length; i++) {
      if (input[i] !== '(' && input[i] !== ')') continue;
      instruction = input[i];
      index = i;
      position++;
      yield at('forEach');
      yield at('ifUp');
      if (instruction === '(') {
        floor++;
        yield at('up', 1);
      } else {
        floor--;
        yield at('down', -1);
      }
      if (stopAtBasement) {
        yield at('ifBasement');
        if (floor === -1) {
          yield at('returnPosition');
          return position;
        }
      }
    }
    yield at(stopAtBasement ? 'returnNever' : 'returnFloor', undefined, true);
    return stopAtBasement ? null : floor;
  };
}
