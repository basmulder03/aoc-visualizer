import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  text <- input without whitespace
  length <- 0, i <- 0                     @start
  while i is inside text do
      if a marker (n x r) is at i then
          n <- min(n, what follows it)
          length <- length + n * r        @repeat
          skip the marker and n more
      else
          length <- length + 1            @plain
          i <- i + 1
  return length                           @done
`;

export const part2 = pseudocode`
  text <- input without whitespace
  length <- 0, i <- 0                     @start
  sections <- empty stack
  while i is inside text do
      pop sections that end by i
      t <- times of the top one, or 1
      if a whole marker is at i
          (n x r), inside that one, then
          end <- after marker + n, at
              most the top one's end
          push (end, times t * r)         @open
          skip the marker
      else
          length <- length + t            @plain
          i <- i + 1
  return length                           @done
`;
