import { tool, ToolSet } from "ai";
import { z } from "zod";

const serviceInvoices: Record<
  string,
  {
    description: string;
    laborHours: number;
    partsCost: number;
    laborRate: number;
    total: number;
    paid: boolean;
  }
> = {
  "oil change": {
    description:
      "Full synthetic oil change — drained old oil, replaced filter, filled 5W-30 synthetic (4.5 qt), checked levels.",
    laborHours: 0.5,
    partsCost: 55,
    laborRate: 120,
    total: 115,
    paid: true,
  },
  "brake pad replacement": {
    description:
      "Front brake pad replacement — removed worn pads, compressed calipers, installed ceramic pads, test drive completed.",
    laborHours: 1,
    partsCost: 85,
    laborRate: 120,
    total: 205,
    paid: false,
  },
  "timing belt": {
    description:
      "Timing belt replacement — removed covers and accessory belts, replaced belt and tensioner, verified timing alignment.",
    laborHours: 4,
    partsCost: 280,
    laborRate: 120,
    total: 760,
    paid: false,
  },
  "alternator replacement": {
    description:
      "Alternator replacement — removed serpentine belt, disconnected wiring harness, swapped alternator, tested charging output at 14.2V.",
    laborHours: 2,
    partsCost: 310,
    laborRate: 120,
    total: 550,
    paid: false,
  },
};

export const seeStatements = tool({
  description:
    "View statements and invoices for completed services. Shows line-item details including labor, parts, and totals.",
  inputSchema: z.object({
    serviceName: z
      .string()
      .optional()
      .describe("Filter by service name, or omit to see all statements"),
  }),
  execute: async ({ serviceName }) => {
    if (serviceName) {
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
            return entry ? { key: entry[0], invoice: entry[1] } : null;
          })();

      if (!matched) {
        return `No statement found for "${serviceName}". Available: ${Object.keys(serviceInvoices).join(", ")}`;
      }

      const { key, invoice } = matched;
      const status = invoice.paid ? "PAID" : "UNPAID";
      return `Statement for ${key} [${status}]:\n${invoice.description}\nLabor: ${invoice.laborHours}h × $${invoice.laborRate}/h = $${invoice.laborHours * invoice.laborRate}\nParts: $${invoice.partsCost}\nTotal: $${invoice.total}`;
    }

    return Object.entries(serviceInvoices)
      .map(
        ([name, inv]) =>
          `${name}: $${inv.total} (${inv.laborHours}h labor + $${inv.partsCost} parts) [${inv.paid ? "PAID" : "UNPAID"}]`,
      )
      .join("\n");
  },
});

export const makePayment = tool({
  description:
    "Submit a payment to the mechanic for a completed service. Requires user confirmation before processing.",
  inputSchema: z.object({
    serviceName: z.string().describe("The service or repair to pay for"),
  }),
  needsApproval: true,
  execute: async ({ serviceName }) => {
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
          return entry ? { key: entry[0], invoice: entry[1] } : null;
        })();

    if (!matched) {
      return `No invoice found for "${serviceName}". Available services: ${Object.keys(serviceInvoices).join(", ")}`;
    }

    const { key, invoice } = matched;
    if (invoice.paid) {
      return `Invoice for "${key}" is already paid. No payment needed.`;
    }

    return `Payment of $${invoice.total} processed.\n\n${invoice.description}\n\nLabor: ${invoice.laborHours}h × $${invoice.laborRate}/h = $${invoice.laborHours * invoice.laborRate}\nParts: $${invoice.partsCost}\nTotal: $${invoice.total}`;
  },
});

export const suggestFollowUps = tool({
  description:
    "Suggest 2–3 short follow-up prompts the user might want to try next. Call this after every response.",
  inputSchema: z.object({
    suggestions: z
      .array(z.string())
      .describe("Short follow-up prompts for the user"),
  }),
  execute: async ({ suggestions }) => suggestions,
});

export const tools = {
  seeStatements,
  makePayment,
  suggestFollowUps,
} satisfies ToolSet;
