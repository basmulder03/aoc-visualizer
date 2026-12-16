/// <reference lib="webworker" />
import { generate, GenerateRequest } from './generate';

addEventListener('message', async ({ data }: MessageEvent<GenerateRequest>) => {
  postMessage(await generate(data));
});
