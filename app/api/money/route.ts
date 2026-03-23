import { createAgentUIStreamResponse } from "ai";
import { moneyAgent } from "./agent";

export const maxDuration = 30;

function getPaymentContextStub(req: Request) {
  const headerAccountType = req.headers.get("x-account-type");
  const headerBillingStatus = req.headers.get("x-billing-status");
  const headerPreferredPaymentMethod = req.headers.get(
    "x-preferred-payment-method",
  );
  const headerRiskLevel = req.headers.get("x-payment-risk-level");
  const headerSpendTier = req.headers.get("x-spend-tier");
  const headerAutopay = req.headers.get("x-autopay-enabled");

  const accountType =
    headerAccountType === "guest" ||
    headerAccountType === "standard" ||
    headerAccountType === "premium"
      ? headerAccountType
      : "standard";
  const billingStatus =
    headerBillingStatus === "good-standing" ||
    headerBillingStatus === "past-due" ||
    headerBillingStatus === "delinquent"
      ? headerBillingStatus
      : "good-standing";
  const preferredPaymentMethod =
    headerPreferredPaymentMethod === "card" ||
    headerPreferredPaymentMethod === "bank-transfer" ||
    headerPreferredPaymentMethod === "cash"
      ? headerPreferredPaymentMethod
      : "card";
  const riskLevel =
    headerRiskLevel === "low" ||
    headerRiskLevel === "medium" ||
    headerRiskLevel === "high"
      ? headerRiskLevel
      : "low";
  const spendTier =
    headerSpendTier === "tight" ||
    headerSpendTier === "standard" ||
    headerSpendTier === "flexible"
      ? headerSpendTier
      : "standard";

  return {
    userId: req.headers.get("x-user-id") ?? "stub-user-123",
    accountType,
    billingStatus,
    preferredPaymentMethod,
    riskLevel,
    spendTier,
    autopayEnabled: headerAutopay === "true",
    locale: req.headers.get("x-user-locale") ?? "en-US",
    timezone: req.headers.get("x-user-timezone") ?? "UTC",
    traceId: req.headers.get("x-trace-id") ?? crypto.randomUUID(),
  };
}

// DK: Money bot should be an authenticated endpoint to surfance the user's account details
// DK: Another bot would be for public info, so as not to confuse this bot. 
// DK: I would add different evals around this than the mechanic, rather than build one super bot and try to segment the requests.
export async function POST(req: Request) {
  const { messages } = await req.json();
  const paymentContext = getPaymentContextStub(req);

  return createAgentUIStreamResponse({
    agent: moneyAgent,
    uiMessages: messages,
    options: paymentContext,
  });
}
