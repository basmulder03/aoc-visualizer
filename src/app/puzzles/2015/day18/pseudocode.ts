import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  grid <- the lights of the input, on = 1, off = 0, outside = 0   @start
  repeat 100 times do
      for each light in grid do
          n <- number of the 8 neighbours that are on
          if light is on then
              next[light] <- 1 if n = 2 or n = 3, else 0
          else
              next[light] <- 1 if n = 3, else 0
      grid <- next                                                @generation
  return number of lights in grid that are on                     @done
`;

export const part2 = pseudocode`
  grid <- the lights of the input, on = 1, off = 0, outside = 0   @start
  set the four corner lights of grid to on                        @corners
  repeat 100 times do
      for each light in grid do
          n <- number of the 8 neighbours that are on
          if light is on then
              next[light] <- 1 if n = 2 or n = 3, else 0
          else
              next[light] <- 1 if n = 3, else 0
      grid <- next
      set the four corner lights of grid to on                    @stick
  return number of lights in grid that are on                     @done
`;
