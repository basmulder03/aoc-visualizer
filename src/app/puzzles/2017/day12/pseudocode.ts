import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  seen <- {0}, stack <- [0]      @start
  while stack is not empty do
      p <- pop from stack        @visit
      for each q linked to p do
          if q is not in seen then
              add q to seen
              push q on stack    @push
  return the size of seen        @done
`;

export const part2 = pseudocode`
  seen <- {}, groups <- 0
  for each program s do
      if s is not in seen then
          groups <- groups + 1
          add s to seen
          stack <- [s]           @group
          while stack is not empty do
              p <- pop from stack   @visit
              for each q linked to p do
                  if q is not in seen then
                      add q to seen
                      push q on stack   @push
  return groups                  @done
`;
