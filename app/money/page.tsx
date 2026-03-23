"use client";

import { useState } from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  getStaticToolName,
  isStaticToolUIPart,
  lastAssistantMessageIsCompleteWithApprovalResponses,
} from "ai";
import { Streamdown } from "streamdown";
import type { MoneyUIMessage, MoneyTools } from "@/app/api/money/types";

const styles = {
  page: "mx-auto flex h-full w-full max-w-4xl flex-1 flex-col p-4",
  backRow: "mb-2 flex items-center gap-3",
  backLink: "text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100",
  title: "text-2xl font-semibold",
  subtitle: "mb-4 text-sm text-zinc-500",
  messageContainer:
    "mb-4 flex-1 space-y-3 overflow-y-auto rounded-md border border-zinc-200 p-4 dark:border-zinc-800",
  panel: "rounded-md border border-zinc-200 p-3 dark:border-zinc-800",
  label: "mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500",
  plainText: "whitespace-pre-wrap text-sm",
  mutedText: "text-sm text-zinc-500",
  errorText: "text-sm text-red-600",
  inputRow: "flex gap-2",
  input:
    "flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 dark:border-zinc-700",
  button:
    "rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-40",
  secondaryButton:
    "rounded-md bg-zinc-700 px-4 py-2 text-sm font-medium text-white",
  actionRow: "mt-2 flex gap-2",
  approveButton: "rounded-md bg-emerald-600 px-3 py-2 text-sm text-white",
  denyButton: "rounded-md bg-red-600 px-3 py-2 text-sm text-white",
  suggestionCard:
    "rounded-md border border-zinc-200 p-3 dark:border-zinc-800",
  suggestionLabel:
    "mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500",
  suggestionRow: "flex flex-wrap gap-2",
  suggestionButton:
    "rounded-full border border-zinc-300 px-3 py-1 text-xs text-zinc-700 transition hover:border-black hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800",
  statementPanel:
    "money-tool-output money-tool-output-statements border-amber-300/70 bg-amber-50/70 shadow-sm dark:border-amber-900/70 dark:bg-amber-950/30",
  statementContent: "statement-content mt-2",
};

const defaultSuggestions = [
  "Show me my statements",
  "Pay all outstanding invoices",
  "What do I still owe?",
];

export default function MoneyPage() {
  const [input, setInput] = useState("");
  const {
    messages,
    sendMessage,
    addToolApprovalResponse,
    status,
    stop,
    error,
  } =
    // DK: useChat was already great for React wiring to the HTTP SSE stream
    // DK: This property `sendAutomaticallyWhen` with the very long `lastAssistantMessageIsCompleteWithApprovalResponses` implements a "approve before payment" elevated access workflow
    useChat<MoneyUIMessage>({
      transport: new DefaultChatTransport({ api: "/api/money" }),
      sendAutomaticallyWhen:
        lastAssistantMessageIsCompleteWithApprovalResponses,
    });

  // DK: parts is available after the messages have been processed by the SDK's Agent methods
  // DK: we check here if there's any tool calls pending approval so as to disable the input and the other tool calls from starting while waiting for the user's response
  const pendingToolCallConfirmation = messages.some((m) =>
    m.parts?.some(
      (part) => isStaticToolUIPart(part) && part.state === "approval-requested",
    ),
  );

  return (
    <div className={styles.page}>
      <div className={styles.backRow}>
        <Link href="/" className={styles.backLink}>
          &larr; Back
        </Link>
        <h1 className={styles.title}>Money Chat</h1>
      </div>
      <p className={styles.subtitle}>
        Payments require your explicit approval before they are processed.
      </p>

      <div className={styles.messageContainer}>
        {messages.length === 0 ? (
          <div className={styles.suggestionCard}>
            <p className={styles.suggestionLabel}>Suggested</p>
            <div className={styles.suggestionRow}>
              {defaultSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={styles.suggestionButton}
                  onClick={() => sendMessage({ text: s })}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div key={message.id} className="space-y-2">
              <p className={styles.label}>{message.role}</p>
              {message.parts?.map((part, idx) => {
                if (part.type === "text") {
                  return (
                    <div key={idx} className={styles.panel}>
                      <Streamdown>{part.text}</Streamdown>
                    </div>
                  );
                }

                if (isStaticToolUIPart<MoneyTools>(part)) {
                  const toolName = getStaticToolName(part);
                  const toolCallId = part.toolCallId;

                  // Render suggestFollowUps as inline suggestion card
                  if (
                    toolName === "suggestFollowUps" &&
                    part.state === "output-available" &&
                    Array.isArray(part.output)
                  ) {
                    return (
                      <div key={idx} className={styles.suggestionCard}>
                        <p className={styles.suggestionLabel}>Suggested</p>
                        <div className={styles.suggestionRow}>
                          {(part.output as string[]).map((s) => (
                            <button
                              key={s}
                              type="button"
                              className={styles.suggestionButton}
                              onClick={() => sendMessage({ text: s })}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  if (toolName === "suggestFollowUps") return null;

                  if (part.state === "approval-requested") {
                    return (
                      <div key={idx} className={styles.panel}>
                        <p className={styles.plainText}>
                          Approve payment for{" "}
                          {
                            (part.input as { serviceName?: string })
                              ?.serviceName
                          }
                          ?
                        </p>
                        <div className={styles.actionRow}>
                          <button
                            type="button"
                            className={styles.approveButton}
                            onClick={() =>
                              addToolApprovalResponse({
                                id: part.approval.id,
                                approved: true,
                              })
                            }
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className={styles.denyButton}
                            onClick={() =>
                              addToolApprovalResponse({
                                id: part.approval.id,
                                approved: false,
                              })
                            }
                          >
                            Deny
                          </button>
                        </div>
                      </div>
                    );
                  }

                  if (part.state === "output-available") {
                    const isStatementTool = toolName === "seeStatements";
                    return (
                      <div
                        key={idx}
                        className={`${styles.panel} ${isStatementTool ? styles.statementPanel : ""}`}
                        data-tool-output={toolName}
                      >
                        <p className={styles.mutedText}>Processed {toolName}</p>
                        {part.output && typeof part.output === "string" && (
                          <div
                            className={`${styles.plainText} ${isStatementTool ? styles.statementContent : ""}`}
                          >
                            <Streamdown>{part.output}</Streamdown>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div key={idx} className={styles.panel}>
                      <p className={styles.mutedText}>
                        Processing {toolName}...
                      </p>
                    </div>
                  );
                }

                return null;
              })}
            </div>
          ))
        )}

        {status === "streaming" && (
          <p className={styles.mutedText}>Thinking...</p>
        )}
        {error && <p className={styles.errorText}>{error.message}</p>}
      </div>

      <form
        className={styles.inputRow}
        onSubmit={(event) => {
          event.preventDefault();
          const text = input.trim();
          if (!text || status !== "ready") return;
          sendMessage({ text });
          setInput("");
        }}
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={status !== "ready" || pendingToolCallConfirmation}
          className={styles.input}
          placeholder="View statements or make a payment..."
        />

        {status === "streaming" ? (
          <button
            type="button"
            onClick={() => stop()}
            className={styles.secondaryButton}
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={
              status !== "ready" ||
              input.trim().length === 0 ||
              pendingToolCallConfirmation
            }
            className={styles.button}
          >
            Send
          </button>
        )}
      </form>
    </div>
  );
}
