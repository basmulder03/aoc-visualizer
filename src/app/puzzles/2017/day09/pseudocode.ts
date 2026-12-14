import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  depth <- 0, score <- 0       @start
  for each c in the stream do
      if in garbage then
          if c = "!" then
              skip next one    @cancel
          else if c = ">" then
              leave garbage    @leave
          else ignore c        @junk
      else if c = "<" then
          enter garbage        @enter
      else if c = "{" then
          depth <- depth + 1   @open
      else if c = "}" then
          score <-             @close
              score + depth
          depth <- depth - 1
      else pass over c         @other
  return score                 @done
`;

export const part2 = pseudocode`
  count <- 0                   @start
  for each c in the stream do
      if in garbage then
          if c = "!" then
              skip next one    @cancel
          else if c = ">" then
              leave garbage    @leave
          else
              count <-         @junk
                  count + 1
      else if c = "<" then
          enter garbage        @enter
      else if c = "{" then
          open a group         @open
      else if c = "}" then
          close a group        @close
      else pass over c         @other
  return count                 @done
`;
