import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  infected <- the # nodes of the grid      @start
  here <- the centre, facing up
  repeat 10 000 times do
      if here is infected then
          turn right                        @turn
          remove here from infected         @update
      else
          turn left
          add here to infected, count it
      here <- one step forward              @move
  return the count                          @done
`;

export const part2 = pseudocode`
  state <- infected for #, else clean      @start
  here <- the centre, facing up
  repeat 10 000 000 times do
      if here is clean then turn left       @turn
      if here is infected then turn right
      if here is flagged then turn around
      advance the state of here:            @update
          clean, weakened, infected,
          flagged, clean again
          (count each new infected)
      here <- one step forward              @move
  return the count                          @done
`;
