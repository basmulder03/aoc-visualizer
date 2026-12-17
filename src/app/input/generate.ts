import { Generated, Part } from '../puzzles/puzzle';
import { loadPuzzle } from '../puzzles/registry';

export interface GenerateRequest {
  year: number;
  day: number;
  part: Part;
  values: Record<string, number>;
  words: Record<string, string>;
  seed: number;
}

const MAX_SEED = 2 ** 32 - 1;

export async function generate(request: GenerateRequest): Promise<Generated> {
  const { year, day, part, values, words, seed } = request;
  if (!Number.isInteger(seed) || seed < 0 || seed > MAX_SEED) {
    return { error: `Seed must be a whole number from 0 to ${MAX_SEED}.`, kind: 'unsupported' };
  }
  try {
    const { generator } = await loadPuzzle(year, day);
    if (generator) return generator.generate(part, values, seed, words);
  } catch {} // Reported below.
  return { error: 'The generator failed to run.', kind: 'unsupported' };
}
