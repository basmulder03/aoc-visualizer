import { Answer, Part, Step } from '../puzzles/puzzle';
import { findPuzzle } from '../puzzles/registry';
import { BLOCK_SIZE, Session } from './session';

/** `id` is chosen by the sender and echoed in the response. */
export type PlayerRequest =
  | { type: 'load'; id: number; year: number; day: number; part: Part; input: string }
  /** At most `BLOCK_SIZE` steps are returned. */
  | { type: 'steps'; id: number; from: number; count: number };

export type PlayerResponse =
  | { type: 'loaded'; id: number; total: number; answer: Answer }
  | { type: 'steps'; id: number; from: number; steps: Step[] }
  | { type: 'error'; id: number; message: string };

/** The worker's message handling, usable without a `Worker`. Holds one session at a time. */
export function createPlayerHandler(): (request: PlayerRequest) => PlayerResponse {
  let session: Session | undefined;

  return (request) => {
    const { id } = request;
    try {
      if (request.type === 'load') {
        session = undefined;
        const { year, day, part, input } = request;
        const puzzle = findPuzzle(year, day);
        if (!puzzle) throw new Error(`No puzzle for ${year} day ${day}`);
        session = new Session(() => puzzle.parts[part].solve(input));
        return { type: 'loaded', id, total: session.total, answer: session.answer };
      }
      if (!session) throw new Error('No puzzle loaded');
      const { from, count } = request;
      return { type: 'steps', id, from, steps: session.steps(from, Math.min(count, BLOCK_SIZE)) };
    } catch (error) {
      return { type: 'error', id, message: error instanceof Error ? error.message : String(error) };
    }
  };
}
