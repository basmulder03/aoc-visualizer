import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  points ← the numbered cells     @start
  for each point p do             @source
    until all points are found do
      go 1 step further from p    @spread
      if a point q is there then
        dist[p, q] ← steps gone   @found
  len[{0}, 0] ← 0
  for each set S holding 0 do
    for each q ≠ 0 in S do
      len[S, q] ← min over r of
        len[S − q, r] + dist[r, q] @extend
  for each last point q do
    total ← len[all, q]           @close
    if total < shortest then
      shortest ← total            @better
  return shortest                 @done
`;

export const part2 = pseudocode`
  points ← the numbered cells     @start
  for each point p do             @source
    until all points are found do
      go 1 step further from p    @spread
      if a point q is there then
        dist[p, q] ← steps gone   @found
  len[{0}, 0] ← 0
  for each set S holding 0 do
    for each q ≠ 0 in S do
      len[S, q] ← min over r of
        len[S − q, r] + dist[r, q] @extend
  for each last point q do
    total ← len[all, q]
      + dist[q, 0]                @close
    if total < shortest then
      shortest ← total            @better
  return shortest                 @done
`;
