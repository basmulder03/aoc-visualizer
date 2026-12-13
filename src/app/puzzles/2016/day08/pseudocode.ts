import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  screen <- 6 rows of 50 pixels, all off                  @start
  for each instruction in input do
      if it is rect a x b then
          light the a by b pixels in the top left corner  @rect
      else if it rotates row y by n then
          move row y right by n, wrapping around          @row
      else it rotates column x by n
          move column x down by n, wrapping around        @column
  return the number of lit pixels                         @done
`;

export const part2 = pseudocode`
  screen <- 6 rows of 50 pixels, all off                  @start
  for each instruction in input do
      if it is rect a x b then
          light the a by b pixels in the top left corner  @rect
      else if it rotates row y by n then
          move row y right by n, wrapping around          @row
      else it rotates column x by n
          move column x down by n, wrapping around        @column
  return screen, to be read as letters                    @done
`;
