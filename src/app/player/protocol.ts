import { Answer, Part, Step } from '../puzzles/puzzle';
import { loadPuzzle } from '../puzzles/registry';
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
export function createPlayerHandler(
  load = loadPuzzle,
): (request: PlayerRequest) => Promise<PlayerResponse> {
  /** Of the latest load, set as soon as it is asked for, so that later requests wait for it. */
  let session: Promise<Session> | undefined;

  return async (request) => {
    const { id } = request;
    try {
      if (request.type === 'load') {
        const { year, day, part, input } = request;
        const next: Promise<Session> = load(year, day).then((puzzle) => {
          // A newer load may have arrived meanwhile: don't spend time running this one.
          if (session !== next) throw new Error('Replaced by a newer load');
          return new Session(() => puzzle.parts[part].solve(input));
        });
        session = next;
        const { total, answer } = await next;
        return { type: 'loaded', id, total, answer };
      }
      if (!session) throw new Error('No puzzle loaded');
      const { from, count } = request;
      const steps = (await session).steps(from, Math.min(count, BLOCK_SIZE));
      return { type: 'steps', id, from, steps };
    } catch (error) {
      return { type: 'error', id, message: error instanceof Error ? error.message : String(error) };
    }
  };
}
