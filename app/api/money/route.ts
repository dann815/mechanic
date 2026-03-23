import { createAgentUIStreamResponse } from "ai";
import { moneyAgent } from "./agent";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages } = await req.json();

  return createAgentUIStreamResponse({
    agent: moneyAgent,
    uiMessages: messages,
  });
}
