import {
  createUIMessageStreamResponse,
  gateway,
  streamText,
  createUIMessageStream,
  convertToModelMessages,
  stepCountIs,
} from "ai";
import { processToolCalls } from "./utils";
import { tools } from "./tools";
import { MoneyUIMessage } from "./types";

export const maxDuration = 30;

const serviceInvoices: Record<
  string,
  {
    description: string;
    laborHours: number;
    partsCost: number;
    laborRate: number;
    total: number;
  }
> = {
  "brake pad replacement": {
    description:
      "Front brake pad replacement — removed worn pads, compressed calipers, installed ceramic pads, test drive completed.",
    laborHours: 1,
    partsCost: 85,
    laborRate: 120,
    total: 205,
  },
  "oil change": {
    description:
      "Full synthetic oil change — drained old oil, replaced filter, filled 5W-30 synthetic (4.5 qt), checked levels.",
    laborHours: 0.5,
    partsCost: 55,
    laborRate: 120,
    total: 115,
  },
  "timing belt": {
    description:
      "Timing belt replacement — removed covers and accessory belts, replaced belt and tensioner, verified timing alignment.",
    laborHours: 4,
    partsCost: 280,
    laborRate: 120,
    total: 760,
  },
};

export async function POST(req: Request) {
  const { messages }: { messages: MoneyUIMessage[] } = await req.json();

  const stream = createUIMessageStream({
    originalMessages: messages,
    execute: async ({ writer }) => {
      const processedMessages = await processToolCalls(
        { messages, writer, tools },
        {
          makePayment: async ({ serviceName }) => {
            const normalized = serviceName.trim().toLowerCase();
            const exact = serviceInvoices[normalized];
            const matched = exact
              ? { key: normalized, invoice: exact }
              : (() => {
                  const entry = Object.entries(serviceInvoices).find(
                    ([name]) =>
                      name.includes(normalized) ||
                      normalized.includes(name.split(" ")[0]),
                  );
                  return entry
                    ? { key: entry[0], invoice: entry[1] }
                    : null;
                })();

            if (!matched) {
              return `No invoice found for "${serviceName}". Available services: ${Object.keys(serviceInvoices).join(", ")}`;
            }

            const { invoice } = matched;
            return `Payment of $${invoice.total} processed.\n\n${invoice.description}\n\nLabor: ${invoice.laborHours}h × $${invoice.laborRate}/h = $${invoice.laborHours * invoice.laborRate}\nParts: $${invoice.partsCost}\nTotal: $${invoice.total}`;
          },
        },
      );

      const result = streamText({
        model: gateway("openai/gpt-4o-mini"),
        system:
          "You are a mechanic shop payment assistant. You can look up statements (seeStatements) and process payments (makePayment). Use seeStatements when the user wants to view invoices or check amounts. Use makePayment when they want to actually pay. If the user denies a payment, do not retry. After every response, call suggestFollowUps with 2–3 short follow-up prompts the user might want to try next.",
        messages: await convertToModelMessages(processedMessages),
        tools,
        stopWhen: stepCountIs(5),
      });

      writer.merge(
        result.toUIMessageStream({ originalMessages: processedMessages }),
      );
    },
  });

  return createUIMessageStreamResponse({ stream });
}
