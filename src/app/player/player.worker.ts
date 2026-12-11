/// <reference lib="webworker" />
import { createPlayerHandler, PlayerRequest } from './protocol';

const handle = createPlayerHandler();

addEventListener('message', ({ data }: MessageEvent<PlayerRequest>) => {
  postMessage(handle(data));
});
