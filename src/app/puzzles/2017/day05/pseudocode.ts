import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  jumps <- 0                   @start
  i <- 0
  while i is in the list do
      offset <- list[i]        @read
      list[i] <- offset + 1    @raise
      i <- i + offset          @jump
      jumps <- jumps + 1
  return jumps                 @done
`;

export const part2 = pseudocode`
  jumps <- 0                   @start
  i <- 0
  while i is in the list do
      offset <- list[i]        @read
      if offset >= 3 then
          list[i] <- offset - 1  @lower
      else
          list[i] <- offset + 1  @raise
      i <- i + offset          @jump
      jumps <- jumps + 1
  return jumps                 @done
`;
