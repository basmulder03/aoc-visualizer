import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  total <- 0                                    @start
  stack <- [the document]
  while stack is not empty do                   @loop
      node <- remove the last of stack          @pop
      if node is a number then
          total <- total + node                 @add
      else if node is an array or an object then
          add its items (or values) to stack    @push
  return total                                  @done
`;

export const part2 = pseudocode`
  total <- 0                                    @start
  stack <- [the document]
  while stack is not empty do                   @loop
      node <- remove the last of stack          @pop
      if node is a number then
          total <- total + node                 @add
      else if node is an object and
              one of its values = "red" then
          skip it and everything inside it      @skip
      else if node is an array or an object then
          add its items (or values) to stack    @push
  return total                                  @done
`;
