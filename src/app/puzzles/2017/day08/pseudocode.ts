import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  reg[every name] <- 0         @start
  for each line do
      if its condition         @check
              holds then
          add N to reg[name]   @apply
              (dec: subtract)
  best <- -infinity            @scan
  for each name do
      best <- max(best,        @look
              reg[name])
  return best                  @done
`;

export const part2 = pseudocode`
  reg[every name] <- 0         @start
  best <- 0
  for each line do
      if its condition         @check
              holds then
          add N to reg[name]   @apply
              (dec: subtract)
          if reg[name] > best then
              best <- reg[name]  @record
  return best                  @done
`;
