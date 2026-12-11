import { PlayerWorker } from './player';
import { createPlayerHandler, PlayerRequest } from './protocol';

/** For tests: the real message handling, answering only when asked to. */
export function fakeWorker() {
  const handle = createPlayerHandler();
  const queue: PlayerRequest[] = [];
  const worker = {
    postMessage: (request: PlayerRequest) => queue.push(request),
    terminate: () => {},
  } as unknown as PlayerWorker;
  /** Answers the oldest unanswered request. */
  const reply = () =>
    worker.onmessage?.call(null!, { data: handle(queue.shift()!) } as MessageEvent);
  const flush = () => { while (queue.length) reply(); };
  return { worker, reply, flush };
}
