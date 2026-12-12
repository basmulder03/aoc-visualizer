import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  keypad <- the keys of a 3 × 3 square
  finger <- key 5, code <- ""                      @start
  for each line in input do                        @forEach
      for each move in line do
          next <- finger + direction(move)
          if next is off the keypad then
              ignore the move                      @stay
          else
              finger <- next                       @move
      code <- code + key under finger              @press
  return code                                      @done
`;

export const part2 = pseudocode`
  keypad <- the keys within 2 steps of a centre
  finger <- key 5, code <- ""                      @start
  for each line in input do                        @forEach
      for each move in line do
          next <- finger + direction(move)
          if next is off the keypad then
              ignore the move                      @stay
          else
              finger <- next                       @move
      code <- code + key under finger              @press
  return code                                      @done
`;
