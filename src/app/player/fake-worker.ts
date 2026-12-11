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
  const reply = async () => {
    const data = await handle(queue.shift()!);
    worker.onmessage?.call(null!, { data } as MessageEvent);
  };
  const flush = async () => { while (queue.length) await reply(); };
  return { worker, reply, flush };
}
