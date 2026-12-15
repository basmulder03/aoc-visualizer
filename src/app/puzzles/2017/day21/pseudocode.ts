import { pseudocode } from '../../pseudocode';

const art = pseudocode`
  grid <- ".#./..#/###"                @start
  repeat 3 times, or fewer if done
      k <- 2 if the size is even else 3
      for each k x k block of grid do
          out <- rule for the block,    @match
              under any rotation or flip
      grid <- all the outs, joined      @replace
  count <- number of each 3x3 block     @tally
  while 3 or more iterations are left do
      for each (p, c) in count do       @expand
          grow p by 3 iterations
          add c to each of the nine
              3x3 blocks that result
  grow each p by the last 0 to 2        @rest
  return the number of # in count       @done
`;

/** Both parts run the same steps, for 5 and for 18 iterations. */
export const part1 = art;
export const part2 = art;
