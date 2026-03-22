"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

const styles = {
  page: "mx-auto flex h-full w-full max-w-3xl flex-1 flex-col p-4",
  title: "mb-4 text-2xl font-semibold",
  messageContainer:
    "mb-4 flex-1 space-y-3 overflow-y-auto rounded-md border border-zinc-200 p-4 dark:border-zinc-800",
  mutedText: "text-sm text-zinc-500",
  messageText: "whitespace-pre-wrap text-sm",
  errorText: "text-sm text-red-600",
  form: "flex gap-2",
  input:
    "flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 dark:border-zinc-700",
  stopButton: "rounded-md bg-zinc-700 px-4 py-2 text-sm font-medium text-white",
  sendButton:
    "rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-40",
  prefillRow: "mb-3 flex flex-wrap gap-2",
  prefillButton:
    "rounded-full border border-zinc-300 px-3 py-1 text-xs text-zinc-700 transition hover:border-black dark:border-zinc-700 dark:text-zinc-200",
};

const prefillPrompts = [
  "Pull the document for Gearbox Pro",
  "What is Torque Cloud used for?",
  "Show setup steps for Hydra Inspect",
];

export default function DemoPage() {
  const { messages, sendMessage, status, stop, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const [input, setInput] = useState("");

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Mechanic Chat</h1>

      <div className={styles.messageContainer}>
        {messages.length === 0 ? (
          <p className={styles.mutedText}>Ask anything to get started.</p>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={message.role === "user" ? "text-right" : "text-left"}
            >
              {message.parts.map((part, idx) =>
                part.type === "text" ? (
                  <p key={idx} className={styles.messageText}>
                    {part.text}
                  </p>
                ) : null,
              )}
            </div>
          ))
        )}

        {status === "streaming" && (
          <p className={styles.mutedText}>Thinking...</p>
        )}

        {error && <p className={styles.errorText}>{error.message}</p>}
      </div>

      {messages.length === 0 && (
        <div className={styles.prefillRow}>
          {prefillPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className={styles.prefillButton}
              onClick={() => setInput(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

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
          placeholder="Ask about a product or request its document..."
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
