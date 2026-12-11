import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  signal <- empty map, stack <- [a]                   @start
  while stack is not empty do
      w <- top of stack                               @visit
      if w's gate reads an unsolved wire v then
          push v onto stack                           @need
      else
          signal[w] <- gate output, in 16 bits        @compute
          pop w
  return signal[a]                                    @done
`;

export const part2 = pseudocode`
  for each run in 1, 2 do
      signal <- empty map, stack <- [a]               @start
      while stack is not empty do
          w <- top of stack                           @visit
          if w's gate reads an unsolved wire v then
              push v onto stack                       @need
          else
              signal[w] <- gate output, in 16 bits    @compute
              pop w
      if run = 1 then
          replace b's gate with signal[a] -> b        @override
  return signal[a]                                    @done
`;
