import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  pos <- the | in the top row     @start
  dir <- down, letters <- empty
  loop
      if cell at pos is a letter  @letter
      then add it to letters
      if at + or blocked ahead    @turn
      then dir <- the sideways
          direction with a cell
      if no cell ahead then stop  @end
      pos <- pos + dir            @move
  return letters
`;

export const part2 = pseudocode`
  pos <- the | in the top row     @start
  dir <- down, steps <- 1
  loop
      if at + or blocked ahead    @turn
      then dir <- the sideways
          direction with a cell
      if no cell ahead then stop  @end
      pos <- pos + dir            @move
      steps <- steps + 1
  return steps
`;
