import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  valid <- 0                   @start
  for each line do             @line
      seen <- empty set
      for each word do
          if word in seen then @check
              leave this line  @repeat
          add word to seen     @add
      if no word repeated then
          valid <- valid + 1   @valid
  return valid                 @done
`;

export const part2 = pseudocode`
  valid <- 0                   @start
  for each line do             @line
      seen <- empty set
      for each word do
          key <- sorted word   @key
          if key in seen then  @check
              leave this line  @repeat
          add key to seen      @add
      if no key repeated then
          valid <- valid + 1   @valid
  return valid                 @done
`;
