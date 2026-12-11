import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  seen <- empty set                                 @start
  for each rule (from => to) do
      pos <- first place where from occurs in molecule
      while from occurs at pos do
          new <- molecule with that one occurrence of from replaced by to   @match
          add new to seen
          pos <- next place from occurs, searching from pos + 1
  return number of molecules in seen                @done
`;

export const part2 = pseudocode`
  undo <- the rules turned around (to => from), longest to first   @start
  steps <- 0
  // Greedy: always take the first rule that fits, with no search or backtracking. It is not
  // guaranteed to reach e, but it is what this solution does.
  while molecule is not e do
      find the first rule in undo whose to occurs in molecule
      if there is none then
          return none                               @stuck
      molecule <- molecule with the first occurrence of to replaced by from   @replace
      steps <- steps + 1
  return steps                                      @done
`;
