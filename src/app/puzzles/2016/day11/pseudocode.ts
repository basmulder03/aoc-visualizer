import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  start <- floors of the lift and each item
  if everything is on floor 4 then return 0
  queue <- the start, parent <- empty               @start
  while queue is not empty do
      state <- take the oldest from queue           @expand
      for each floor next to the lift do
          for each 1 or 2 items beside the lift do
              new <- state with them and lift moved
              if a chip in new is fried then skip   @fried
              key <- lift, sorted pairs of
                  (generator floor, chip floor)
              if key is known then skip             @seen
              parent[key] <- state, queue key       @add
              if all of new is on floor 4 then      @found
                  path <- follow parent to start
                  for each move on path do          @replay
                      make it with the real items
                  return the number of moves        @done
  return none                                       @none
`;

export const part2 = pseudocode`
  start <- floors of the lift and each item,
      plus 2 generators and their chips on floor 1
  if everything is on floor 4 then return 0
  queue <- the start, parent <- empty               @start
  while queue is not empty do
      state <- take the oldest from queue           @expand
      for each floor next to the lift do
          for each 1 or 2 items beside the lift do
              new <- state with them and lift moved
              if a chip in new is fried then skip   @fried
              key <- lift, sorted pairs of
                  (generator floor, chip floor)
              if key is known then skip             @seen
              parent[key] <- state, queue key       @add
              if all of new is on floor 4 then      @found
                  path <- follow parent to start
                  for each move on path do          @replay
                      make it with the real items
                  return the number of moves        @done
  return none                                       @none
`;
