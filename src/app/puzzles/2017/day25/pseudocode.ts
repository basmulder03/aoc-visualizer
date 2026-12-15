import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  tape <- all 0, endless both ways   @start
  state <- the begin state
  ones <- 0; cursor <- 0
  repeat N times do
      v <- tape at the cursor        @read
      take the rule of state, v
      ones <- ones + write - v
      tape at cursor <- write        @write
      cursor <- cursor + 1 or - 1    @move
      state <- the rule's next       @next
  return ones                        @done
`;

export const part2 = pseudocode`
  comment: day 25 has no part 2
  comment: nothing to compute
  the story ends                     @end
`;
