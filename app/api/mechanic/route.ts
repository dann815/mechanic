import { consumeStream, createAgentUIStreamResponse } from "ai";
import { mechanicAgent } from "./agent";

export const maxDuration = 30;

// DK: Added this stub user to show it consumed by the AI agent.
function getUserContextStub(req: Request) {
  const headerUserId = req.headers.get("x-user-id");
  const headerAccountType = req.headers.get("x-account-type");
  const headerPowertrain = req.headers.get("x-vehicle-powertrain");
  const headerDiyLevel = req.headers.get("x-diy-level");
  const headerUrgency = req.headers.get("x-service-urgency");
  const headerBudget = req.headers.get("x-budget-tier");
  const accountType =
    headerAccountType === "guest" ||
    headerAccountType === "standard" ||
    headerAccountType === "premium"
      ? headerAccountType
      : "standard";
  const powertrain =
    headerPowertrain === "gas" ||
    headerPowertrain === "diesel" ||
    headerPowertrain === "hybrid" ||
    headerPowertrain === "ev"
      ? headerPowertrain
      : "gas";
  const diyLevel =
    headerDiyLevel === "novice" ||
    headerDiyLevel === "intermediate" ||
    headerDiyLevel === "advanced"
      ? headerDiyLevel
      : "novice";
  const urgency =
    headerUrgency === "routine" ||
    headerUrgency === "soon" ||
    headerUrgency === "urgent"
      ? headerUrgency
      : "soon";
  const budgetTier =
    headerBudget === "tight" ||
    headerBudget === "standard" ||
    headerBudget === "premium"
      ? headerBudget
      : "standard";

  // Replace this with real auth/session lookup (e.g. Clerk, Auth.js, your own JWT).
  return {
    userId: headerUserId ?? "stub-user-123",
    accountType,
    vehicleYear: req.headers.get("x-vehicle-year") ?? "2025",
    vehicleMake: req.headers.get("x-vehicle-make") ?? "Genesis",
    vehicleModel: req.headers.get("x-vehicle-model") ?? "GV60",
    powertrain,
    diyLevel,
    urgency,
    budgetTier,
    locale: req.headers.get("x-user-locale") ?? "en-US",
    timezone: req.headers.get("x-user-timezone") ?? "UTC",
    traceId: req.headers.get("x-trace-id") ?? crypto.randomUUID(),
  };
}

// DK: The simplicity of this route is intentional.
// DK: This is where authentication, rate limiting, payments and usage tracking could be.
export async function POST(req: Request) {
  const { messages } = await req.json();
  const userContext = getUserContextStub(req);

  return createAgentUIStreamResponse({
    agent: mechanicAgent,
    uiMessages: messages,
    options: userContext,
    abortSignal: req.signal,
    consumeSseStream: consumeStream,
  });
}
