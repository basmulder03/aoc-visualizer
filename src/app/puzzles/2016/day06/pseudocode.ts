import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  counts <- 0 for every column and letter           @start
  for each line in input do
      for each column i do
          add 1 to counts[i][line[i]]               @tally
  message <- ""
  for each column i do
      c <- the most frequent letter that occurs in i
      append c to message                           @pick
  return message                                    @done
`;

export const part2 = pseudocode`
  counts <- 0 for every column and letter           @start
  for each line in input do
      for each column i do
          add 1 to counts[i][line[i]]               @tally
  message <- ""
  for each column i do
      c <- the least frequent letter that occurs in i
      append c to message                           @pick
  return message                                    @done
`;
