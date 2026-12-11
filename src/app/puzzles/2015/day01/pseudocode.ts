import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  floor <- 0                                              @start
  for each instruction at position 1, 2, … in input do    @forEach
      if instruction = "(" then                           @ifUp
          floor <- floor + 1                              @up
      else
          floor <- floor − 1                              @down
  return floor                                            @returnFloor
`;

export const part2 = pseudocode`
  floor <- 0                                              @start
  for each instruction at position 1, 2, … in input do    @forEach
      if instruction = "(" then                           @ifUp
          floor <- floor + 1                              @up
      else
          floor <- floor − 1                              @down
      if floor = −1 then                                  @ifBasement
          return position                                 @returnPosition
  return never                                            @returnNever
`;
