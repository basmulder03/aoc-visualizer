import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  count <- 0                                        @start
  for each address in input do
      outer <- false, within <- false               @read
      for each 4 letters s, no bracket among them do   @window
          if s reads xyyx and x != y then
              if s is in brackets then
                  within <- true                    @inside
              else
                  outer <- true                     @outside
      if outer and not within then                  @check
          count <- count + 1                        @count
  return count                                      @done
`;

export const part2 = pseudocode`
  count <- 0                                        @start
  for each address in input do
      out <- {}, in <- {}, found <- false           @read
      for each 3 letters s, no bracket among them do   @window
          if s reads xyx and x != y then
              if s is in brackets then
                  add yxy to in                     @addIn
                  if yxy is in out then found <- true   @matchIn
              else
                  add xyx to out                    @addOut
                  if xyx is in in then found <- true    @matchOut
      if found then                                 @check
          count <- count + 1                        @count
  return count                                      @done
`;
