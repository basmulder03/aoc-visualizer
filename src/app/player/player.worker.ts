/// <reference lib="webworker" />
import { createPlayerHandler, PlayerRequest } from './protocol';

const handle = createPlayerHandler();

addEventListener('message', async ({ data }: MessageEvent<PlayerRequest>) => {
  postMessage(await handle(data));
});
