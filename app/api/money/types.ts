import { InferAgentUIMessage, InferUITools } from "ai";
import { moneyAgent } from "./agent";

export type MoneyUIMessage = InferAgentUIMessage<typeof moneyAgent>;

export type MoneyTools = InferUITools<
  (typeof moneyAgent)["settings"]["tools"]
>;
