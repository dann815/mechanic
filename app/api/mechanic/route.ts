import {
  consumeStream,
  convertToModelMessages,
  gateway,
  Output,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";
import {
  listKnowledgeTopics,
  searchMechanicKnowledge,
} from "@/app/api/mechanic/knowledge-base";

export const maxDuration = 30;
const MIN_CONFIDENCE_FOR_DIRECT_GUIDE = 0.58;

const DEFAULT_FOLLOW_UPS = [
  "Show me the step-by-step for this job",
  "What tools and parts do I need?",
  "How long should this repair take?",
];

const followUpTopicSchema = z.enum([
  "brakes",
  "maintenance",
  "diagnostics",
  "cooling",
  "general",
]);

const followUpClassifierSchema = z.object({
  topic: followUpTopicSchema,
});

const FOLLOW_UPS_BY_TOPIC: Record<
  z.infer<typeof followUpTopicSchema>,
  string[]
> = {
  brakes: [
    "Do I need to resurface or replace the rotors too?",
    "What torque specs should I use for this brake job?",
    "How do I bed in new pads after installation?",
  ],
  maintenance: [
    "How often should I do this service for severe driving?",
    "What fluid spec should I use for my engine?",
    "What checks should I do after the service?",
  ],
  diagnostics: [
    "What should I test first to avoid unnecessary parts swapping?",
    "What scan data should I compare between cylinders?",
    "What are the most common root causes for this code?",
  ],
  cooling: [
    "How do I pressure test the cooling system correctly?",
    "What signs point to thermostat versus water pump failure?",
    "What is the safest bleeding procedure after coolant service?",
  ],
  general: DEFAULT_FOLLOW_UPS,
};

function keywordTopicFallback(
  topic?: string,
): z.infer<typeof followUpTopicSchema> {
  const normalizedTopic = topic?.toLowerCase() ?? "";

  if (normalizedTopic.includes("brake")) {
    return "brakes";
  }
  if (
    normalizedTopic.includes("oil") ||
    normalizedTopic.includes("maintenance")
  ) {
    return "maintenance";
  }
  if (
    normalizedTopic.includes("misfire") ||
    normalizedTopic.includes("diagnostic")
  ) {
    return "diagnostics";
  }
  if (
    normalizedTopic.includes("cooling") ||
    normalizedTopic.includes("overheat")
  ) {
    return "cooling";
  }

  return "general";
}

async function buildFollowUps(topic?: string): Promise<string[]> {
  const fallbackTopic = keywordTopicFallback(topic);

  try {
    const classificationResult = streamText({
      model: gateway("gpt-oss-20b"),
      output: Output.object({ schema: followUpClassifierSchema }),
      prompt:
        `Classify the conversation topic into exactly one label. ` +
        `Choose only from: brakes, maintenance, diagnostics, cooling, general. ` +
        `Return general when uncertain.\n\n` +
        `Conversation topic summary: ${topic ?? ""}`,
    });

    const { topic: selectedTopic } = await classificationResult.output;
    const suggestions =
      FOLLOW_UPS_BY_TOPIC[selectedTopic] ?? DEFAULT_FOLLOW_UPS;
    return suggestions.slice(0, 3);
  } catch {
    return (FOLLOW_UPS_BY_TOPIC[fallbackTopic] ?? DEFAULT_FOLLOW_UPS).slice(
      0,
      3,
    );
  }
}

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: gateway("gpt-oss-20b"),
    system:
      "You are a mechanic shop assistant. Use lookupRepairGuide for all repair, car, and engine questions before answering. Ground your answer in the returned sources, include specific steps/facts, and mention uncertainty when confidence is low. If lookupRepairGuide returns needsClarification=true, ask a concise clarifying question first and do not present a full procedure yet. If no relevant guide is found, clearly list available topics. Finally, call suggestFollowUps with a short topic summary so it can return 2-3 clickable follow-up prompts.",
    messages: await convertToModelMessages(messages),
    tools: {
      lookupRepairGuide: tool({
        description:
          "RAG lookup for mechanic repair, maintenance, and engine guidance. Returns top grounded matches with confidence and source metadata.",
        inputSchema: z.object({
          repairName: z
            .string()
            .describe(
              "The repair, symptom, service, or engine topic to look up",
            ),
        }),
        execute: async ({ repairName }) => {
          const results = await searchMechanicKnowledge(repairName);

          if (results.length > 0) {
            const primary = results[0];

            if (primary.confidence < MIN_CONFIDENCE_FOR_DIRECT_GUIDE) {
              return {
                repairName,
                found: false,
                needsClarification: true,
                confidence: primary.confidence,
                clarifyingQuestion:
                  "I found a few close matches, but I want to make sure I pull the right guide. Which exact system or symptom are you working on?",
                topMatches: results.slice(0, 3).map((result) => ({
                  title: result.title,
                  category: result.category,
                  confidence: result.confidence,
                })),
                availableGuides: listKnowledgeTopics(),
              };
            }

            return {
              repairName,
              found: true,
              matchedRepair: primary.title,
              confidence: primary.confidence,
              guide: `Guide: ${primary.title}\nCategory: ${primary.category}\n\n${primary.content}`,
              sources: results.map((result) => ({
                title: result.title,
                category: result.category,
                confidence: result.confidence,
                snippet: result.snippet,
              })),
            };
          }

          return {
            repairName,
            found: false,
            availableGuides: listKnowledgeTopics(),
          };
        },
      }),
      suggestFollowUps: tool({
        description:
          "Returns 2-3 short follow-up prompts the user can click to continue the conversation.",
        inputSchema: z.object({
          topic: z
            .string()
            .optional()
            .describe(
              "Short summary of the topic from the answer that was just given",
            ),
        }),
        execute: async ({ topic }) => buildFollowUps(topic),
      }),
    },
    stopWhen: stepCountIs(20),
    abortSignal: req.signal,
  });

  return result.toUIMessageStreamResponse({
    consumeSseStream: consumeStream,
  });
}
