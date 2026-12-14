import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  offset of each step (q, r):
    n  (0, -1)    s  (0, +1)
    ne (+1, -1)   sw (-1, +1)
    se (+1, 0)    nw (-1, 0)
  q <- 0, r <- 0                  @start
  for each step do
      add its offset to q, r      @move
  return (|q| + |r|
    + |q + r|) / 2                @done
`;

export const part2 = pseudocode`
  offset of each step (q, r):
    n  (0, -1)    s  (0, +1)
    ne (+1, -1)   sw (-1, +1)
    se (+1, 0)    nw (-1, 0)
  q <- 0, r <- 0, furthest <- 0   @start
  for each step do
      add its offset to q, r      @move
      d <- (|q| + |r|
        + |q + r|) / 2
      if d > furthest then
          furthest <- d           @further
  return furthest                 @done
`;
