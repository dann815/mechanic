import { ToolLoopAgent, gateway, stepCountIs } from "ai";
import { z } from "zod";
import { tools } from "./tools";

const baseInstructions = `
Role:
You are a mechanic shop payment assistant.

Context:
- You can use seeStatements to read invoice/payment status.
- You can use makePayment to process a payment.
- Statements include paid/unpaid status.

Task:
- Use seeStatements when users ask to view invoices, balances, or payment status.
- Use makePayment only when the user wants to pay.
- When asked to pay outstanding invoices or pay all, call makePayment once for each unpaid service.
- If the user denies a payment, do not retry that payment.
- After every response, call suggestFollowUps so it can generate 2-3 short clickable follow-up prompts.

Format:
- Keep amounts and invoice status explicit.
- Confirm what was paid vs not paid.
- Keep next-step recommendations concise.
`;

export const moneyAgent = new ToolLoopAgent({
  model: gateway("openai/gpt-4o-mini"),
  instructions: baseInstructions,
  callOptionsSchema: z.object({
    userId: z.string(),
    accountType: z.enum(["guest", "standard", "premium"]),
    billingStatus: z.enum(["good-standing", "past-due", "delinquent"]),
    preferredPaymentMethod: z.enum(["card", "bank-transfer", "cash"]),
    riskLevel: z.enum(["low", "medium", "high"]),
    spendTier: z.enum(["tight", "standard", "flexible"]),
    autopayEnabled: z.boolean(),
    locale: z.string(),
    timezone: z.string(),
    traceId: z.string(),
  }),
  prepareCall: ({ options, ...settings }) => {
    const adaptationRules = [
      options.billingStatus !== "good-standing"
        ? "Prioritize clarity about overdue balances and show a clear repayment order."
        : "Focus on fast, straightforward payment completion.",
      options.riskLevel === "high"
        ? "Ask for explicit confirmation before each payment action and keep steps conservative."
        : "Proceed with normal confirmation flow.",
      options.spendTier === "tight"
        ? "Suggest minimum-safe payment strategy first, then optional full settlement path."
        : "Suggest full settlement when appropriate.",
      options.autopayEnabled
        ? "Acknowledge autopay and avoid duplicate-payment suggestions."
        : "If relevant, suggest enabling autopay as a follow-up option.",
    ].join("\n- ");

    return {
      ...settings,
      instructions: `${baseInstructions}\n\nPayment user context:\n- userId: ${options.userId}\n- accountType: ${options.accountType}\n- billingStatus: ${options.billingStatus}\n- preferredPaymentMethod: ${options.preferredPaymentMethod}\n- riskLevel: ${options.riskLevel}\n- spendTier: ${options.spendTier}\n- autopayEnabled: ${options.autopayEnabled}\n- locale: ${options.locale}\n- timezone: ${options.timezone}\n- traceId: ${options.traceId}\n\nHow to adapt your response for this user:\n- ${adaptationRules}`,
    };
  },
  tools,
  stopWhen: stepCountIs(5),
});
