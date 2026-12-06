"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  type InferUITools,
  type UIDataTypes,
  type UIMessage,
} from "ai";

import {
  useState,
  useEffect,
  useRef,
  type FormEvent,
} from "react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import type { AIModelProfile } from "@/lib/ai-models";
import { sanitizeMessagesForTransport } from "@/lib/ai-request";
import type { AdvisorTools } from "@/lib/ai-tools";

import AdvisorProductResults from "@/components/advisor-product-results";
import styles from "@/app/advisor/advisor.module.css";

type AdvisorUIMessage = UIMessage<
  never,
  UIDataTypes,
  InferUITools<AdvisorTools>
>;

const transport = new DefaultChatTransport<AdvisorUIMessage>({
  api: "/api/chat",
  prepareSendMessagesRequest({ messages, body }) {
    return {
      body: {
        ...body,
        messages: sanitizeMessagesForTransport(messages),
      },
    };
  },
});

const SUGGESTIONS = [
  {
    title: "Field water quality meters",
    description:
      "Search portable and field-capable instruments in the catalog.",
    prompt:
      "Find instruments suitable for field water quality measurements.",
  },
  {
    title: "Budget-filtered discovery",
    description:
      "Explore water quality meters under €1,500.",
    prompt:
      "Find water quality meters under €1,500 that are in stock.",
  },
  {
    title: "SKU lookup",
    description:
      "Check a specific AXIOM instrument and its pricing.",
    prompt:
      "Find product AX-PM-003 in the AXIOM catalog.",
  },
  {
    title: "Compare technologies",
    description:
      "Understand different sensor technologies.",
    prompt:
      "Compare optical and electrochemical dissolved oxygen sensors.",
  },
];

const MARKDOWN_COMPONENTS = {
  img: () => null,
  a: ({
    children,
  }: {
    children?: React.ReactNode;
  }) => <span>{children}</span>,
};

export default function AdvisorChat() {
  const [input, setInput] = useState("");

  const [profile, setProfile] =
    useState<AIModelProfile>("fast");

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const shouldAutoScrollRef = useRef(true);

  const {
    messages,
    sendMessage,
    status,
    stop,
    error,
    clearError,
    setMessages,
  } = useChat<AdvisorUIMessage>({
    transport,
  });

  const isBusy =
    status === "submitted" || status === "streaming";

  const hasMessages = messages.length > 0;

  const historyLength = messages.reduce(
    (total, message) =>
      total +
      message.parts.reduce(
        (length, part) =>
          length +
          (part.type === "text" ? part.text.length : 0),
        0
      ),
    0
  );

  const historyLimitReached =
    messages.length >= 20 || historyLength >= 24000;

  useEffect(() => {
    function handleScroll() {
      const distanceFromBottom =
        document.documentElement.scrollHeight -
        window.scrollY -
        window.innerHeight;
      shouldAutoScrollRef.current = distanceFromBottom < 120;
    }

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });
    return () =>
      window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      bottomRef.current?.scrollIntoView({
        behavior: "instant",
      });
    }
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

    shouldAutoScrollRef.current = true;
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
      // useChat exposes request errors through its error state.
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
    shouldAutoScrollRef.current = true;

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
              <option value="fast">Fast</option>
              <option value="advanced">Advanced</option>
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
            <div className={styles.advisorIcon}>✦</div>

            <h2>Find the right instrument.</h2>

            <p>
              Describe your application, measurement
              requirements, budget, and operating environment
              to search the live AXIOM catalog.
            </p>

            <div className={styles.suggestions}>
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion.title}
                  type="button"
                  className={styles.suggestion}
                  onClick={() =>
                    void submitMessage(suggestion.prompt)
                  }
                  disabled={isBusy}
                >
                  <strong>{suggestion.title}</strong>
                  <span>{suggestion.description}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, messageIndex) => {
          const isLastMessage =
            messageIndex === messages.length - 1;
          const seenToolCallIds = new Set<string>();

          return (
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
                if (part.type === "text") {
                  if (!part.text) {
                    return null;
                  }

                  return (
                    <div
                      key={`${message.id}-text-${index}`}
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
                          components={MARKDOWN_COMPONENTS}
                        >
                          {part.text}
                        </ReactMarkdown>
                      )}
                    </div>
                  );
                }

                if (part.type === "tool-searchProducts") {
                  if (seenToolCallIds.has(part.toolCallId)) {
                    return null;
                  }
                  seenToolCallIds.add(part.toolCallId);

                  if (
                    part.state === "input-streaming" ||
                    part.state === "input-available"
                  ) {
                    return (
                      <AdvisorProductResults
                        key={part.toolCallId}
                        state={
                          isBusy && isLastMessage
                            ? "loading"
                            : "interrupted"
                        }
                      />
                    );
                  }

                  if (part.state === "output-available") {
                    return (
                      <AdvisorProductResults
                        key={part.toolCallId}
                        state="output"
                        output={part.output}
                      />
                    );
                  }

                  return (
                    <AdvisorProductResults
                      key={part.toolCallId}
                      state="error"
                    />
                  );
                }

                return null;
              })}
            </article>
          );
        })}

        {status === "submitted" && (
          <div className={styles.loading} role="status">
            <span className={styles.loadingDot} />
            Preparing your response…
          </div>
        )}

        {error && (
          <div className={styles.error} role="alert">
            The advisor could not complete the request. Please
            try again.
            <button type="button" onClick={clearError}>
              Dismiss
            </button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className={styles.composerArea}>
        {historyLimitReached && (
          <p className={styles.limitNotice} role="status">
            This conversation has reached its context limit.
            Start a new chat to continue.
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
            placeholder="Describe your measurement requirements…"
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
                  historyLength + input.trim().length > 24000
                }
              >
                Send ↑
              </button>
            )}
          </div>
        </form>

        <p className={styles.disclaimer}>
          Live catalog discovery is connected to BigCommerce.
          Returned products are candidates only; verify
          technical specifications, variant pricing, and
          configuration compatibility on each product page.
        </p>
      </div>
    </section>
  );
}
