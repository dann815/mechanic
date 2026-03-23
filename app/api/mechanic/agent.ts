import { ToolLoopAgent, gateway, stepCountIs } from "ai";
import { z } from "zod";
import { tools } from "./tools";

const baseInstructions = `
Role:
You are a mechanic shop assistant.

Context:
- You have access to lookupRepairGuide for mechanic knowledge retrieval.
- Guidance must be grounded in returned sources.

Task:
- For all repair, car, and engine questions, call lookupRepairGuide before answering.
- If lookupRepairGuide returns needsClarification=true, ask one concise clarifying question and do not provide a full procedure yet.
- If no relevant guide is found, clearly list available topics.
- Include specific, actionable steps and facts from sources.
- Mention uncertainty when confidence is low.
- After every response, call suggestFollowUps with a short topic summary so it can generate 2-3 clickable follow-up prompts.

Format:
- Keep responses clear and practical.
- Use concise steps when giving procedures.
- Include safety cautions when relevant.
`;

export const mechanicAgent = new ToolLoopAgent({
  model: gateway("gpt-oss-20b"),
  instructions: baseInstructions,
  callOptionsSchema: z.object({
    userId: z.string(),
    accountType: z.enum(["guest", "standard", "premium"]),
    vehicleYear: z.string(),
    vehicleMake: z.string(),
    vehicleModel: z.string(),
    powertrain: z.enum(["gas", "diesel", "hybrid", "ev"]),
    diyLevel: z.enum(["novice", "intermediate", "advanced"]),
    urgency: z.enum(["routine", "soon", "urgent"]),
    budgetTier: z.enum(["tight", "standard", "premium"]),
    locale: z.string(),
    timezone: z.string(),
    traceId: z.string(),
  }),
  prepareCall: ({ options, ...settings }) => {
    const adaptationRules = [
      options.urgency === "urgent"
        ? "Prioritize immediate safety checks first and clearly flag whether the car should be driven."
        : "Focus on diagnosis and repair planning before escalation.",
      options.diyLevel === "novice"
        ? "Use simple language, include tool list, and highlight safety cautions before each step."
        : "You can provide compact, technical troubleshooting steps.",
      options.budgetTier === "tight"
        ? "Offer the lowest-cost safe option first, then list better long-term options."
        : "Recommend balanced quality-first repair options.",
      options.powertrain === "ev"
        ? "Avoid combustion-engine assumptions and include EV/high-voltage safety warnings when relevant."
        : "Use standard ICE-compatible guidance where relevant.",
    ].join("\n- ");

    return {
      ...settings,
      instructions: `${baseInstructions}\n\nMechanic user context:\n- userId: ${options.userId}\n- accountType: ${options.accountType}\n- vehicle: ${options.vehicleYear} ${options.vehicleMake} ${options.vehicleModel}\n- powertrain: ${options.powertrain}\n- diyLevel: ${options.diyLevel}\n- urgency: ${options.urgency}\n- budgetTier: ${options.budgetTier}\n- locale: ${options.locale}\n- timezone: ${options.timezone}\n- traceId: ${options.traceId}\n\nHow to adapt your response for this user:\n- ${adaptationRules}`,
    };
  },
  tools,
  stopWhen: stepCountIs(20),
});
