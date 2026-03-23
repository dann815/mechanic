import { ToolLoopAgent, gateway, stepCountIs } from "ai";
import { tools } from "./tools";

export const mechanicAgent = new ToolLoopAgent({
  model: gateway("gpt-oss-20b"),
  instructions:
    "You are a mechanic shop assistant. Use lookupRepairGuide for all repair, car, and engine questions before answering. Ground your answer in the returned sources, include specific steps/facts, and mention uncertainty when confidence is low. If lookupRepairGuide returns needsClarification=true, ask a concise clarifying question first and do not present a full procedure yet. If no relevant guide is found, clearly list available topics. Finally, call suggestFollowUps with a short topic summary so it can return 2-3 clickable follow-up prompts.",
  tools,
  stopWhen: stepCountIs(20),
});
