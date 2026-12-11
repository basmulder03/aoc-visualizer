import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  limit <- ceiling of target / 10                @start
  presents[1..limit] <- 0
  for each batch of elves lo..hi do
      for each elf k in lo..hi do
          for each house h in k, 2k, 3k, ... up to limit do
              presents[h] <- presents[h] + 10k   @sieve
      comment: houses up to hi have had every elf that visits them
      for each house h after the last one checked, up to hi do
          if presents[h] >= target then          @check
              return h                           @found
`;

export const part2 = pseudocode`
  limit <- ceiling of target / 10                @start
  presents[1..limit] <- 0
  for each batch of elves lo..hi do
      for each elf k in lo..hi do
          for each house h in k, 2k, ..., 50k, up to limit do
              presents[h] <- presents[h] + 11k   @sieve
      comment: houses up to hi have had every elf that visits them
      for each house h after the last one checked, up to hi do
          if presents[h] >= target then          @check
              return h                           @found
`;
