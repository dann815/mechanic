import {
  consumeStream,
  convertToModelMessages,
  gateway,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";

export const maxDuration = 30;

const repairGuides: Record<string, string> = {
  "brake pad replacement":
    "Brake Pad Replacement Guide:\n- Lift vehicle and remove wheel.\n- Remove caliper bolts and slide caliper off rotor.\n- Remove old pads, compress piston, install new pads.\n- Reassemble caliper, torque bolts to 25 ft-lbs.\n- Estimated labor: 1 hour per axle. Parts: $45–$100.",
  "oil change":
    "Oil Change Procedure:\n- Warm engine for 2 minutes, then shut off.\n- Drain old oil, replace drain plug washer, torque to 30 ft-lbs.\n- Replace oil filter, hand-tighten plus ¾ turn.\n- Fill with manufacturer-spec oil (typically 5W-30, 4.5 quarts).\n- Estimated labor: 30 minutes. Parts: $35–$75.",
  "timing belt":
    "Timing Belt Replacement Guide:\n- Remove accessory belts, covers, and crankshaft pulley.\n- Align timing marks on camshaft and crankshaft sprockets.\n- Remove tensioner and old belt, install new belt and tensioner.\n- Verify timing mark alignment, reassemble covers.\n- Estimated labor: 3–5 hours. Parts: $150–$400.",
};

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: gateway("openai/gpt-4o-mini"),
    system:
      "You are a mechanic shop assistant. When a customer asks about a repair or service, use the lookupRepairGuide tool to find the relevant procedure. If no exact match is found, explain what guides are available. After every response, call suggestFollowUps with 2–3 short follow-up prompts the user might want to try next.",
    messages: await convertToModelMessages(messages),
    tools: {
      lookupRepairGuide: tool({
        description:
          "Look up a repair or service guide by name (e.g., brake pad replacement, oil change).",
        inputSchema: z.object({
          repairName: z.string().describe("The repair or service to look up"),
        }),
        execute: async ({ repairName }) => {
          const normalized = repairName.trim().toLowerCase();
          const exact = repairGuides[normalized];

          if (exact) {
            return {
              repairName,
              found: true,
              guide: exact,
            };
          }

          const matchEntry = Object.entries(repairGuides).find(([name]) =>
            name.includes(normalized) || normalized.includes(name.split(" ")[0]),
          );

          if (matchEntry) {
            return {
              repairName,
              found: true,
              matchedRepair: matchEntry[0],
              guide: matchEntry[1],
            };
          }

          return {
            repairName,
            found: false,
            availableGuides: Object.keys(repairGuides),
          };
        },
      }),
      suggestFollowUps: tool({
        description:
          "Suggest 2–3 short follow-up prompts the user might want to try next. Call this after every response.",
        inputSchema: z.object({
          suggestions: z
            .array(z.string())
            .describe("Short follow-up prompts for the user"),
        }),
        execute: async ({ suggestions }) => suggestions,
      }),
    },
    stopWhen: stepCountIs(5),
    abortSignal: req.signal,
  });

  return result.toUIMessageStreamResponse({
    consumeSseStream: consumeStream,
  });
}
