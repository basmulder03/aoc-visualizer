import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  position <- (0, 0), heading <- north                    @start
  for each instruction in input do                        @forEach
      heading <- turn(heading, L or R)                    @turn
      position <- position + blocks × heading             @move
  return |position.x| + |position.y|                      @done
`;

export const part2 = pseudocode`
  position <- (0, 0), heading <- north, segments <- [ ]   @start
  for each instruction in input do                        @forEach
      heading <- turn(heading, L or R)                    @turn
      walk <- the blocks ahead, up to the given number
      hit <- first block of walk on any of segments       @check
      if there is a hit then
          position <- hit                                 @found
          return |position.x| + |position.y|              @done
      add walk, with its start, to segments
      position <- end of walk                             @move
  return never                                            @never
`;
