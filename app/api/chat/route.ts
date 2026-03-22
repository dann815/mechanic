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

const productDocuments: Record<string, string> = {
  "gearbox pro":
    "Gearbox Pro Product Note:\n- Purpose: Predictive maintenance for rotating equipment.\n- Key features: sensor anomaly detection, failure forecasting, technician timeline.\n- Setup: Install edge collector, map sensor IDs, run 24h baseline calibration.",
  "torque cloud":
    "Torque Cloud Product Note:\n- Purpose: Fleet diagnostics and remote service orchestration.\n- Key features: fault code triage, work-order sync, OTA config updates.\n- Setup: Connect telematics provider, configure asset groups, enable alert routing.",
  "hydra inspect":
    "Hydra Inspect Product Note:\n- Purpose: Digital inspection workflows for field teams.\n- Key features: guided checklists, photo evidence, compliance exports.\n- Setup: Import checklist templates, assign roles, configure approval rules.",
};

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: gateway("openai/gpt-4o-mini"),
    system:
      "You are Mechanic Chat. For requests asking for product documents or product details, use the getProductDocument tool with the product name. If no exact product is found, explain what is available.",
    messages: await convertToModelMessages(messages),
    tools: {
      getProductDocument: tool({
        description:
          "Return an internal product document by product name (e.g., Gearbox Pro).",
        inputSchema: z.object({
          productName: z.string().describe("Product name from the user request"),
        }),
        execute: async ({ productName }) => {
          const normalized = productName.trim().toLowerCase();
          const exact = productDocuments[normalized];

          if (exact) {
            return {
              productName,
              found: true,
              document: exact,
            };
          }

          const matchEntry = Object.entries(productDocuments).find(([name]) =>
            name.includes(normalized),
          );

          if (matchEntry) {
            return {
              productName,
              found: true,
              matchedProduct: matchEntry[0],
              document: matchEntry[1],
            };
          }

          return {
            productName,
            found: false,
            availableProducts: Object.keys(productDocuments),
          };
        },
      }),
    },
    stopWhen: stepCountIs(5),
    abortSignal: req.signal,
  });

  return result.toUIMessageStreamResponse({
    consumeSseStream: consumeStream,
  });
}
