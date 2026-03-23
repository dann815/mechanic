import { consumeStream, createAgentUIStreamResponse } from "ai";
import { mechanicAgent } from "./agent";

export const maxDuration = 30;

export async function POST(req: Request) {
  return createAgentUIStreamResponse({
    agent: mechanicAgent,
    uiMessages: (await req.json()).messages,
    abortSignal: req.signal,
    consumeSseStream: consumeStream,
  });
}
