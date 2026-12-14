import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  r <- 0                    @start
  while (2r+1)^2 < n do     @ring
      r <- r + 1            @grow
  if r = 0 then return 0    @centre
  k <- (2r+1)^2 - n         @back
  k <- k mod 2r             @side
  d <- r + |k - r|          @dist
  return d                  @done
`;

export const part2 = pseudocode`
  write 1 in the centre     @start
  v <- 1
  while v <= n do           @check
      s <- next square      @move
      v <- 0
      for each t by s do
          v <- v + t        @add
      write v in s          @write
  return v                  @done
`;
