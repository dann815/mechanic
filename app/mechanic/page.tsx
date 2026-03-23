"use client";

import { useState } from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Streamdown } from "streamdown";

const styles = {
  page: "mx-auto flex h-full w-full max-w-3xl flex-1 flex-col p-4",
  backRow: "mb-4 flex items-center gap-3",
  backLink: "text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100",
  title: "text-2xl font-semibold",
  messageContainer:
    "mb-4 flex-1 space-y-3 overflow-y-auto rounded-md border border-zinc-200 p-4 dark:border-zinc-800",
  mutedText: "text-sm text-zinc-500",
  messageGrid: "grid gap-3 md:grid-cols-2",
  messagePanel: "rounded-md border border-zinc-200 p-3 dark:border-zinc-800",
  messageLabel:
    "mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500",
  messageText: "text-sm",
  plainText: "whitespace-pre-wrap text-sm",
  errorText: "text-sm text-red-600",
  form: "flex gap-2",
  input:
    "flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 dark:border-zinc-700",
  stopButton: "rounded-md bg-zinc-700 px-4 py-2 text-sm font-medium text-white",
  sendButton:
    "rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-40",
  suggestionCard:
    "rounded-md border border-zinc-200 p-3 dark:border-zinc-800",
  suggestionLabel:
    "mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500",
  suggestionRow: "flex flex-wrap gap-2",
  suggestionButton:
    "rounded-full border border-zinc-300 px-3 py-1 text-xs text-zinc-700 transition hover:border-black hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800",
};

const defaultSuggestions = [
  "Look up the brake pad replacement procedure",
  "How do I do an oil change?",
  "Pull up the timing belt repair guide",
];

export default function MechanicPage() {
  const { messages, sendMessage, status, stop, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/mechanic" }),
  });
  const [input, setInput] = useState("");

  return (
    <div className={styles.page}>
      <div className={styles.backRow}>
        <Link href="/" className={styles.backLink}>&larr; Back</Link>
        <h1 className={styles.title}>Mechanic Chat</h1>
      </div>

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
            <div
              key={message.id}
              className={message.role === "user" ? "text-right" : "text-left"}
            >
              {message.parts.map((part, idx) => {
                if (part.type === "text") {
                  return (
                    <div key={idx} className={styles.messageGrid}>
                      <div className={styles.messagePanel}>
                        <p className={styles.messageLabel}>Plain Text</p>
                        <p className={styles.plainText}>{part.text}</p>
                      </div>
                      <div className={styles.messagePanel}>
                        <p className={styles.messageLabel}>Streamdown</p>
                        <div className={styles.messageText}>
                          <Streamdown>{part.text}</Streamdown>
                        </div>
                      </div>
                    </div>
                  );
                }

                if (
                  part.type === "tool-suggestFollowUps" &&
                  "output" in part &&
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
        className={styles.form}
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
          disabled={status !== "ready"}
          className={styles.input}
          placeholder="Ask about a repair procedure or service..."
        />

        {status === "streaming" ? (
          <button
            type="button"
            onClick={() => stop()}
            className={styles.stopButton}
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={status !== "ready" || input.trim().length === 0}
            className={styles.sendButton}
          >
            Send
          </button>
        )}
      </form>
    </div>
  );
}
