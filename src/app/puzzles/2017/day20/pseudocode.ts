import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  best <- none                    @start
  m <- smallest sum of |a|        @minA
  C <- particles with that sum    @filter
  for each i in C do              @compare
      if i ends nearer to 0
      when t is huge then
          best <- i               @better
  return best                     @done
`;

export const part2 = pseudocode`
  alive <- all particles          @start
  for each pair (i, j) do         @pairs
      for each whole t >= 1 where
      all three axes are equal
          add (t, i, j) to events
  sort events by t
  for each group of events at t   @group
      hit <- particles in a pair
          of which both are alive
      remove all of hit           @remove
  return the number alive         @done
`;
