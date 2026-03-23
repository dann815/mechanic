import {
  gateway,
  streamText,
  convertToModelMessages,
  stepCountIs,
  UIMessage,
} from "ai";
import { tools } from "./tools";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: gateway("openai/gpt-4o-mini"),
    system:
      "You are a mechanic shop payment assistant. You can look up statements (seeStatements) and process payments (makePayment). Use seeStatements when the user wants to view invoices or check amounts. Use makePayment when they want to actually pay. Statements show paid/unpaid status — when the user asks to pay outstanding invoices or pay all, call makePayment once for each unpaid service. If the user denies a payment, do not retry that one. After every response, call suggestFollowUps with 2–3 short follow-up prompts the user might want to try next.",
    messages: await convertToModelMessages(messages),
    tools,
    stopWhen: stepCountIs(5),
  });

  return result.toUIMessageStreamResponse();
}
