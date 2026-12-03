"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

import {
  useState,
  useEffect,
  useRef,
  type FormEvent,
} from "react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import type { AIModelProfile } from "@/lib/ai-models";

import styles from "@/app/advisor/advisor.module.css";

const transport = new DefaultChatTransport({
  api: "/api/chat",
});

const SUGGESTIONS = [
  {
    title: "Water quality monitoring",
    description:
      "Understand essential measurement parameters.",
    prompt:
      "Which parameters should I monitor for industrial water quality?",
  },
  {
    title: "Field instrumentation",
    description:
      "Explore portable measurement technologies.",
    prompt:
      "What should I consider when selecting a portable water quality meter?",
  },
  {
    title: "Industrial processes",
    description:
      "Discuss continuous monitoring requirements.",
    prompt:
      "How should I monitor dissolved oxygen in a wastewater treatment plant?",
  },
  {
    title: "Compare technologies",
    description:
      "Understand different sensor technologies.",
    prompt:
      "Compare optical and electrochemical dissolved oxygen sensors.",
  },
];

export default function AdvisorChat() {
  const [input, setInput] = useState("");

  const [profile, setProfile] =
    useState<AIModelProfile>("fast");

  const bottomRef =
    useRef<HTMLDivElement>(null);

  const textareaRef =
    useRef<HTMLTextAreaElement>(null);

  const {
    messages,
    sendMessage,
    status,
    stop,
    error,
    clearError,
    setMessages,
  } = useChat({
    transport,
  });

  const isBusy =
    status === "submitted" ||
    status === "streaming";

  const hasMessages = messages.length > 0;

  const historyLength = messages.reduce(
    (total, message) =>
      total +
      message.parts.reduce(
        (length, part) =>
          length +
          (part.type === "text"
            ? part.text.length
            : 0),
        0
      ),
    0
  );

  const historyLimitReached =
    messages.length >= 20 ||
    historyLength >= 24000;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "instant",
    });
  }, [messages, status]);

  async function submitMessage(text: string) {
    const value = text.trim();

    if (
      !value ||
      isBusy ||
      historyLimitReached ||
      value.length > 4000 ||
      historyLength + value.length > 24000
    ) {
      return;
    }

    clearError();
    setInput("");

    try {
      await sendMessage(
        { text: value },
        {
          body: {
            profile,
          },
        }
      );
    } catch {
      // useChat exposes request errors through
      // its error state.
    }
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    void submitMessage(input);
  }

  function resetConversation() {
    if (isBusy) return;

    setMessages([]);
    clearError();
    setInput("");

    textareaRef.current?.focus();
  }

  return (
    <section className={styles.advisor}>
      <div className={styles.toolbar}>
        <div>
          <div className={styles.eyebrow}>
            AXIOM INTELLIGENCE
          </div>

          <h1 className={styles.title}>
            Technical Product Advisor
          </h1>
        </div>

        <div className={styles.toolbarActions}>
          <label className={styles.modelControl}>
            <span>Model</span>

            <select
              value={profile}
              disabled={isBusy}
              onChange={(event) =>
                setProfile(
                  event.target.value === "advanced"
                    ? "advanced"
                    : "fast"
                )
              }
            >
              <option value="fast">
                Fast
              </option>

              <option value="advanced">
                Advanced
              </option>
            </select>
          </label>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={resetConversation}
            disabled={isBusy || !hasMessages}
          >
            New chat
          </button>
        </div>
      </div>

      <div className={styles.conversation}>
        {!hasMessages && (
          <div className={styles.emptyState}>
            <div className={styles.advisorIcon}>
              ✦
            </div>

            <h2>Find the right instrument.</h2>

            <p>
              Describe your application,
              measurement requirements and
              operating environment.
            </p>

            <div className={styles.suggestions}>
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion.title}
                  type="button"
                  className={styles.suggestion}
                  onClick={() =>
                    void submitMessage(
                      suggestion.prompt
                    )
                  }
                  disabled={isBusy}
                >
                  <strong>
                    {suggestion.title}
                  </strong>

                  <span>
                    {suggestion.description}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <article
            key={message.id}
            className={
              message.role === "user"
                ? styles.userMessage
                : styles.assistantMessage
            }
          >
            <div className={styles.messageAuthor}>
              {message.role === "user"
                ? "You"
                : "AXIOM Advisor"}
            </div>

            {message.parts.map((part, index) => {
              if (part.type !== "text") {
                return null;
              }

              return (
                <div
                  key={`${message.id}-${index}`}
                  className={styles.markdown}
                >
                  {message.role === "user" ? (
                    <div className={styles.userText}>
                      {part.text}
                    </div>
                  ) : (
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      skipHtml
                    >
                      {part.text}
                    </ReactMarkdown>
                  )}
                </div>
              );
            })}
          </article>
        ))}

        {status === "submitted" && (
          <div
            className={styles.loading}
            role="status"
          >
            <span className={styles.loadingDot} />
            Preparing your response…
          </div>
        )}

        {error && (
          <div
            className={styles.error}
            role="alert"
          >
            The advisor could not complete
            the request. Please try again.

            <button
              type="button"
              onClick={clearError}
            >
              Dismiss
            </button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className={styles.composerArea}>
        {historyLimitReached && (
          <p
            className={styles.limitNotice}
            role="status"
          >
            This conversation has reached its
            context limit. Start a new chat
            to continue.
          </p>
        )}

        <form
          className={styles.composer}
          onSubmit={handleSubmit}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(event) =>
              setInput(event.target.value)
            }
            placeholder={
              "Describe your measurement requirements…"
            }
            aria-label="Message to AXIOM Advisor"
            maxLength={4000}
            rows={3}
            disabled={historyLimitReached}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();

                void submitMessage(input);
              }
            }}
          />

          <div className={styles.composerFooter}>
            <span className={styles.characterCount}>
              {input.length.toLocaleString()}
              {" / 4,000"}
            </span>

            {isBusy ? (
              <button
                type="button"
                className={styles.stopButton}
                onClick={() => void stop()}
              >
                ■ Stop
              </button>
            ) : (
              <button
                type="submit"
                className={styles.sendButton}
                disabled={
                  !input.trim() ||
                  historyLimitReached ||
                  historyLength +
                    input.trim().length >
                    24000
                }
              >
                Send ↑
              </button>
            )}
          </div>
        </form>

        <p className={styles.disclaimer}>
          AI-generated guidance should be
          verified against manufacturer
          specifications. Live catalog
          recommendations are not yet enabled.
        </p>
      </div>
    </section>
  );
}
