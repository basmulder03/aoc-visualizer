import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  position <- (0, 0)                                      @start
  visited <- { position }                                 @first
  for each move in input do                               @forEach
      position <- position + direction(move)              @move
      visited <- visited ∪ { position }                   @deliver
  return |visited|                                        @done
`;

export const part2 = pseudocode`
  position[A], position[B] <- (0, 0)                      @start
  visited <- { (0, 0) }                                   @first
  for each move in input do                               @forEach
      courier <- A, B, A, … in turn                       @turn
      position[courier] <- position[courier] + direction(move)    @move
      visited <- visited ∪ { position[courier] }          @deliver
  return |visited|                                        @done
`;
