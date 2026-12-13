import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  avail ← free space, sorted      @sort
  count ← 0                       @start
  for each node a with data do    @take
    find the first avail
      ≥ used(a), by halving       @probe
    count ← count + those from it @count
    if a has that much free then
      count ← count − 1           @self
  return count                    @done
`;

export const part2 = pseudocode`
  wall ← data too big for empty   @start
  goal data is top right
  for each side of the goal do
    walk the empty node there     @walk
  while a (goal, side) waits do
    take the one in fewest moves  @take
    if goal = top left, stop
    swap goal and empty (1 move)  @swap
    for each other side do
      walk empty there, not
        through goal or walls     @around
  go along the way found          @replay
    empty walks around            @move
    goal moves into empty         @push
  return the moves d              @done
`;
