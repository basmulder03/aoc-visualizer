import { Puzzle, Solver, Step } from '../../puzzle';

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
function ride(stopAtBasement: boolean): Solver<FloorView> {
  return function* (input) {
    let floor = 0;
    let position = 0;
    let index = -1;
    let instruction = '';
    const at = (line: number): Step<FloorView> => ({
      line,
      vars: position ? { floor, position, instruction } : { floor },
      view: { kind: 'floor', floor, index },
    });

    yield at(0);
    for (let i = 0; i < input.length; i++) {
      if (input[i] !== '(' && input[i] !== ')') continue;
      instruction = input[i];
      index = i;
      position++;
      yield at(1);
      yield at(2);
      if (instruction === '(') {
        floor++;
        yield at(3);
      } else {
        floor--;
        yield at(5);
      }
      if (stopAtBasement) {
        yield at(6);
        if (floor === -1) {
          yield at(7);
          return position;
        }
      }
    }
    yield at(stopAtBasement ? 8 : 6);
    return stopAtBasement ? null : floor;
  };
}

const move = [
  'floor ← 0',
  'for each instruction, counting position from 1',
  '  if instruction is "("',
  '    floor ← floor + 1',
  '  else',
  '    floor ← floor − 1',
];

export const day201501: Puzzle<FloorView> = {
  year: 2015,
  day: 1,
  title: 'Elevator instructions',
  example: '(()(()))))(((',
  parts: {
    1: { pseudocode: [...move, 'return floor'], solve: ride(false) },
    2: {
      pseudocode: [...move, '  if floor = −1', '    return position', 'return never'],
      solve: ride(true),
    },
  },
};
