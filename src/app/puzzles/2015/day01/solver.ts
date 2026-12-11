import { Solver, Step } from '../../puzzle';
import { Line } from './pseudocode';

export interface FloorView {
  kind: 'floor';
  floor: number;
  /** Index in the input of the current instruction, -1 before the first. */
  index: number;
}

/**
 * `(` goes up a floor and `)` goes down one. Every other character (such as a trailing newline)
 * is skipped and does not count towards the position.
 */
export function ride(stopAtBasement: boolean): Solver<FloorView, Line> {
  return function* (input) {
    let floor = 0;
    let position = 0;
    let index = -1;
    let instruction = '';
    const at = (line: Line): Step<FloorView, Line> => ({
      line,
      vars: position ? { floor, position, instruction } : { floor },
      view: { kind: 'floor', floor, index },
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
        yield at('up');
      } else {
        floor--;
        yield at('down');
      }
      if (stopAtBasement) {
        yield at('ifBasement');
        if (floor === -1) {
          yield at('returnPosition');
          return position;
        }
      }
    }
    yield at(stopAtBasement ? 'returnNever' : 'returnFloor');
    return stopAtBasement ? null : floor;
  };
}
