import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  seen <- empty map            @start
  cycles <- 0
  n <- number of banks
  while banks not in seen do
      seen[banks] <- cycles    @record
      i <- first fullest bank  @pick
      blocks <- banks[i]       @take
      banks[i] <- 0
      add blocks div n to all  @deal
      add 1 to each of the
          blocks mod n after i
      cycles <- cycles + 1
  return cycles                @done
`;

export const part2 = pseudocode`
  seen <- empty map            @start
  cycles <- 0
  n <- number of banks
  while banks not in seen do
      seen[banks] <- cycles    @record
      i <- first fullest bank  @pick
      blocks <- banks[i]       @take
      banks[i] <- 0
      add blocks div n to all  @deal
      add 1 to each of the
          blocks mod n after i
      cycles <- cycles + 1
  return cycles - seen[banks]  @done
`;
