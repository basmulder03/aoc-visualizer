import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  wall(x, y): odd count of 1 bits in
      x² + 3x + 2xy + y + y² + n
  target <- (31, 39), or as given
  queue <- [(1, 1)], known <- {(1, 1)}       @start
  while queue is not empty do
      take the first cell c of queue         @take
      if c = target then
          walk back to the start             @path
          return the steps to c              @done
      for each neighbour m ≥ 0 of c do
          if wall(m) then skip               @wall
          else if m in known then skip       @seen
          else add m to known, queue     @add
  return unreachable
`;

export const part2 = pseudocode`
  wall(x, y): odd count of 1 bits in
      x² + 3x + 2xy + y + y² + n
  queue <- [(1, 1)], known <- {(1, 1)}       @start
  while queue is not empty do
      take the first cell c of queue         @take
      if c is 50 steps away then skip        @limit
      for each neighbour m ≥ 0 of c do
          if wall(m) then skip               @wall
          else if m in known then skip       @seen
          else add m to known, queue     @add
  return size of known                       @done
`;
