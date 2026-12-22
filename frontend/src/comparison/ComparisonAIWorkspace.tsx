import {
  useEffect,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import {
  COMPARISON_PRIORITIES,
  getComparisonCompatibility,
} from "./comparison.types";

import type {
  ComparisonSelection,
  ComparisonPriority,
  ComparisonAIAnswer,
  ComparisonAICitation,
  ComparisonAIMessage,
} from "./comparison.types";

// ----------------------------------------
// Configuration
// ----------------------------------------

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const REQUEST_TIMEOUT = 45000;
const MAX_QUESTION_LENGTH = 500;
const MAX_MESSAGES = 30;

// ----------------------------------------
// Component props
// ----------------------------------------

interface ComparisonAIWorkspaceProps {
  selection: ComparisonSelection;
  priority: ComparisonPriority;
  onClose: () => void;

  // Explicit mapping to supported backend
  // sample phone IDs.
  supportedSamplePhoneIds?: readonly string[];
}

// ----------------------------------------
// Suggested questions
// ----------------------------------------

const SUGGESTIONS: Record<
  ComparisonPriority,
  string[]
> = {
  EVERYDAY: [
    "What are the main differences?",
    "Which claims have supporting evidence?",
    "What information is missing?",
  ],

  GAMING: [
    "Which product is better for gaming?",
    "Is gaming performance independently tested?",
    "What performance evidence is missing?",
  ],

  CAMERA: [
    "Compare the available camera evidence.",
    "Are camera claims independently verified?",
    "What camera information is missing?",
  ],

  BATTERY: [
    "Compare battery performance.",
    "Is battery endurance independently tested?",
    "What battery evidence is missing?",
  ],

  VALUE: [
    "Which product offers better value?",
    "Are the reported prices comparable?",
    "What information is needed to assess value?",
  ],
};

// ----------------------------------------
// Runtime response validation
// ----------------------------------------

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isStringArray(
  value: unknown
): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) => typeof item === "string"
    )
  );
}

function safeSourceUrl(
  value: unknown
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

// ----------------------------------------
// Adapt backend AI response
// ----------------------------------------

function parseAIAnswer(
  payload: unknown
): ComparisonAIAnswer {
  if (!isRecord(payload)) {
    throw new Error(
      "Invalid AI response received."
    );
  }

  if (payload.success === false) {
    throw new Error(
      "The AI service could not answer."
    );
  }

  const data = isRecord(payload.data)
    ? payload.data
    : payload;

  if (
    typeof data.answer !== "string" ||
    !data.answer.trim() ||
    !Array.isArray(data.evidence) ||
    !isStringArray(data.missingInfo)
  ) {
    throw new Error(
      "The AI response format is invalid."
    );
  }

  const citations: ComparisonAICitation[] =
    data.evidence.map((item: unknown) => {
      if (
        !isRecord(item) ||
        typeof item.claimId !== "string" ||
        !item.claimId.trim() ||
        typeof item.sourceName !== "string" ||
        !item.sourceName.trim() ||
        typeof item.exactQuote !== "string" ||
        !item.exactQuote.trim()
      ) {
        throw new Error(
          "Invalid evidence citation received."
        );
      }

      return {
        evidenceId: item.claimId,
        sourceName: item.sourceName,
        sourceUrl: safeSourceUrl(item.url),
        exactQuote: item.exactQuote,
      };
    });

  // Existing integration is sample-only.
  // Do not present sample confidence as
  // real-world product confidence.
  return {
    answer: data.answer,
    citations,
    confidence: "NOT_EVALUATED",
    missingInformation: data.missingInfo,
  };
}

// ----------------------------------------
// AI API request
// ----------------------------------------

async function requestAIAnswer(
  question: string,
  firstPhoneId: string,
  secondPhoneId: string,
  priority: ComparisonPriority,
  signal: AbortSignal
): Promise<ComparisonAIAnswer> {
  const timeoutController =
    new AbortController();

  const timeout = window.setTimeout(
    () => timeoutController.abort(),
    REQUEST_TIMEOUT
  );

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/ai/ask`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          question,
          firstPhoneId,
          secondPhoneId,
          priority: ({
            EVERYDAY: "Everyday",
            GAMING: "Gaming",
            CAMERA: "Camera",
            BATTERY: "Battery",
            VALUE: "Value",
          } as const)[priority],
        }),

        cache: "no-store",

        signal: AbortSignal.any([
          signal,
          timeoutController.signal,
        ]),
      }
    );

    const payload: unknown =
      await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error(
          "AI request limit reached. Please try again later."
        );
      }

      if (response.status === 503) {
        throw new Error(
          "The AI service is temporarily unavailable."
        );
      }

      if (response.status === 404) {
        throw new Error(
          "These products are not supported by the AI backend."
        );
      }

      if (response.status === 400) {
        throw new Error(
          "The AI request was rejected. Check the selected products."
        );
      }

      throw new Error(
        "The AI service could not complete the request."
      );
    }

    return parseAIAnswer(payload);
  } catch (error) {
    if (timeoutController.signal.aborted) {
      throw new Error(
        "The AI request timed out. Please try again."
      );
    }

    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

// ----------------------------------------
// Product eligibility
// ----------------------------------------

function getAIEligibility(
  selection: ComparisonSelection,
  supportedIds: readonly string[]
): {
  eligible: boolean;
  reason: string;
} {
  const { left, right } = selection;

  if (!left || !right) {
    return {
      eligible: false,
      reason:
        "Select two products to begin an AI conversation.",
    };
  }

  if (
    getComparisonCompatibility(selection) !==
    "COMPATIBLE"
  ) {
    return {
      eligible: false,
      reason:
        "Confirmed category compatibility is required.",
    };
  }

  if (!left.isSample || !right.isSample) {
    return {
      eligible: false,
      reason:
        "AI analysis for live products is not yet supported. Independent product evidence must be integrated first.",
    };
  }

  if (
    !supportedIds.includes(left.id) ||
    !supportedIds.includes(right.id)
  ) {
    return {
      eligible: false,
      reason:
        "These sample products are not registered with the AI backend.",
    };
  }

  return {
    eligible: true,
    reason:
      "Sample evidence demonstration is available.",
  };
}

// ----------------------------------------
// Reset conversation when context changes
// ----------------------------------------

export default function ComparisonAIWorkspace(
  props: ComparisonAIWorkspaceProps
) {
  const contextKey = JSON.stringify([
    props.selection.left?.id ?? null,
    props.selection.right?.id ?? null,
    props.priority,
    props.selection.left?.retrievedAt ?? null,
    props.selection.right?.retrievedAt ?? null,
    props.supportedSamplePhoneIds ?? [],
  ]);

  return (
    <AIConversation
      key={contextKey}
      {...props}
    />
  );
}

// ----------------------------------------
// Main AI conversation
// ----------------------------------------

function AIConversation({
  selection,
  priority,
  onClose,
  supportedSamplePhoneIds = [],
}: ComparisonAIWorkspaceProps) {
  const [question, setQuestion] =
    useState("");

  const [messages, setMessages] =
    useState<ComparisonAIMessage[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [inputError, setInputError] =
    useState<string | null>(null);

  const controllerRef =
    useRef<AbortController | null>(null);

  const conversationEndRef =
    useRef<HTMLDivElement | null>(null);

  const eligibility = getAIEligibility(
    selection,
    supportedSamplePhoneIds
  );

  const priorityLabel =
    COMPARISON_PRIORITIES.find(
      (item) => item.id === priority
    )?.label ?? "Everyday use";

  // Cancel pending requests on unmount.
  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  // Keep latest conversation visible.
  useEffect(() => {
    if (messages.length > 0) {
      conversationEndRef.current
        ?.scrollIntoView({
          behavior: "auto",
          block: "nearest",
        });
    }
  }, [messages]);

  // --------------------------------------
  // Submit question
  // --------------------------------------

  async function submitQuestion(
    rawQuestion: string
  ) {
    if (
      loading ||
      controllerRef.current
    ) {
      return;
    }

    const normalizedQuestion =
      rawQuestion.trim();

    if (!normalizedQuestion) {
      setInputError(
        "Please enter a question."
      );

      return;
    }

    if (
      normalizedQuestion.length >
      MAX_QUESTION_LENGTH
    ) {
      setInputError(
        "Questions must contain at most 500 characters."
      );

      return;
    }

    if (
      !eligibility.eligible ||
      !selection.left ||
      !selection.right
    ) {
      setInputError(eligibility.reason);
      return;
    }

    setInputError(null);
    setQuestion("");

    const messageId =
      crypto.randomUUID();

    const controller =
      new AbortController();

    controllerRef.current = controller;

    const pendingMessage:
      ComparisonAIMessage = {
        id: messageId,
        question: normalizedQuestion,
        status: "LOADING",
        response: null,
        error: null,
        createdAt:
          new Date().toISOString(),
      };

    setMessages((previous) => [
      ...previous.slice(
        -(MAX_MESSAGES - 1)
      ),
      pendingMessage,
    ]);

    setLoading(true);

    try {
      const response =
        await requestAIAnswer(
          normalizedQuestion,
          selection.left.id,
          selection.right.id,
          priority,
          controller.signal
        );

      if (
        controller.signal.aborted ||
        controllerRef.current !== controller
      ) {
        return;
      }

      setMessages((previous) =>
        previous.map((message) =>
          message.id === messageId
            ? {
                ...message,
                status: "ANSWERED",
                response,
              }
            : message
        )
      );
    } catch (error) {
      if (
        controller.signal.aborted ||
        controllerRef.current !== controller
      ) {
        return;
      }

      const errorMessage =
        error instanceof TypeError
          ? "Unable to connect to the AI backend."
          : error instanceof Error
            ? error.message
            : "An unexpected AI error occurred.";

      setMessages((previous) =>
        previous.map((message) =>
          message.id === messageId
            ? {
                ...message,
                status: "ERROR",
                error: errorMessage,
              }
            : message
        )
      );
    } finally {
      if (
        controllerRef.current === controller
      ) {
        controllerRef.current = null;
        setLoading(false);
      }
    }
  }

  // --------------------------------------
  // Cancel request
  // --------------------------------------

  function cancelRequest() {
    controllerRef.current?.abort();
    controllerRef.current = null;

    setLoading(false);

    setMessages((previous) =>
      previous.map((message) =>
        message.status === "LOADING"
          ? {
              ...message,
              status: "UNAVAILABLE",
              error: "Request cancelled.",
            }
          : message
      )
    );
  }

  // --------------------------------------
  // Clear conversation
  // --------------------------------------

  function clearConversation() {
    controllerRef.current?.abort();
    controllerRef.current = null;

    setMessages([]);
    setLoading(false);
    setQuestion("");
    setInputError(null);
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    void submitQuestion(question);
  }

  // --------------------------------------
  // Render workspace
  // --------------------------------------

  return (
    <aside
      aria-label="TrueCompare AI assistant"
      className="
        flex h-full min-h-0 min-w-0
        flex-col overflow-hidden
        rounded-[24px] border
        border-[#DFE3DD] bg-white
      "
    >
      {/* AI header */}
      <header
        className="
          flex shrink-0 items-center
          gap-3 border-b
          border-[#DFE3DD] p-4
        "
      >
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-2xl bg-[#142F32]
            text-[#C8E5D5]
          "
        >
          <SparklesIcon />
        </div>

        <div className="min-w-0 flex-1">
          <h2
            className="
              text-sm font-bold
              text-[#142F32]
            "
          >
            TrueCompare AI
          </h2>

          <p
            className="
              mt-1 text-[10px]
              text-[#687674]
            "
          >
            Evidence-grounded assistant
          </p>
        </div>

        <button
          type="button"
          aria-label="Clear conversation"
          title="Clear conversation"
          onClick={clearConversation}
          disabled={messages.length === 0}
          className="
            flex h-8 w-8 shrink-0
            items-center justify-center
            rounded-lg bg-[#F5F4EF]
            text-[#687674]
            hover:text-[#142F32]
            disabled:opacity-40
          "
        >
          <TrashIcon />
        </button>

        <button
          type="button"
          aria-label="Close AI assistant"
          title="Close AI assistant"
          onClick={onClose}
          className="
            flex h-8 w-8 shrink-0
            items-center justify-center
            rounded-lg bg-[#F5F4EF]
            text-[#687674]
            hover:text-[#142F32]
          "
        >
          <CloseIcon />
        </button>
      </header>

      {/* Product context */}
      <div className="shrink-0 p-4">
        <div
          className="
            rounded-2xl
            bg-[#E9EDE8] p-3
          "
        >
          <p
            className="
              text-[9px] font-bold uppercase
              tracking-wider text-[#687674]
            "
          >
            Comparison context
          </p>

          <p
            className="
              mt-2 break-words
              text-xs font-bold
              text-[#142F32]
            "
          >
            {selection.left?.title ??
              "Product A"}

            {" vs "}

            {selection.right?.title ??
              "Product B"}
          </p>

          <p
            className="
              mt-2 text-[10px]
              text-[#687674]
            "
          >
            Priority: {priorityLabel}
          </p>
        </div>

        <p
          className={`
            mt-3 rounded-xl p-3
            text-[10px] leading-relaxed
            ${
              eligibility.eligible
                ? "bg-[#E9EDE8] text-[#142F32]"
                : "bg-[#F5E8CE] text-[#85632B]"
            }
          `}
        >
          {eligibility.reason}
        </p>
      </div>

      {/* Scrollable conversation */}
      <div
        role="log"
        aria-live="polite"
        aria-label="AI conversation"
        className="
          min-h-0 flex-1
          space-y-4 overflow-y-auto
          overscroll-contain px-4 pb-4
        "
      >
        {messages.length === 0 && (
          <div
            className="
              rounded-2xl border
              border-[#DFE3DD]
              bg-[#F5F4EF] p-4
            "
          >
            <div
              className="
                flex h-9 w-9
                items-center justify-center
                rounded-xl bg-[#142F32]
                text-[#C8E5D5]
              "
            >
              <SparklesIcon />
            </div>

            <h3
              className="
                mt-3 text-sm font-bold
                text-[#142F32]
              "
            >
              Let's explore the evidence.
            </h3>

            <p
              className="
                mt-2 text-xs leading-relaxed
                text-[#687674]
              "
            >
              Ask about product differences,
              supporting claims and missing
              information.
            </p>

            <p
              className="
                mt-3 text-[10px]
                leading-relaxed text-[#687674]
              "
            >
              The current AI integration
              supports registered sample
              phone comparisons only.
            </p>
          </div>
        )}

        {messages.map((message) => (
          <ConversationMessage
            key={message.id}
            message={message}
          />
        ))}

        {/* Suggested questions */}
        {messages.length === 0 && (
          <div className="space-y-2">
            <p
              className="
                text-[10px] font-bold uppercase
                tracking-wider text-[#687674]
              "
            >
              Suggested questions
            </p>

            {SUGGESTIONS[priority].map(
              (suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={
                    !eligibility.eligible ||
                    loading
                  }
                  onClick={() => {
                    setQuestion(suggestion);
                    setInputError(null);
                  }}
                  className="
                    flex w-full items-center
                    justify-between gap-2
                    rounded-xl border
                    border-[#DFE3DD]
                    bg-white p-3 text-left
                    text-[11px] font-medium
                    text-[#142F32]
                    transition-colors
                    hover:bg-[#E9EDE8]
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >
                  <span>{suggestion}</span>

                  <span aria-hidden="true">
                    â†—
                  </span>
                </button>
              )
            )}
          </div>
        )}

        <div ref={conversationEndRef} />
      </div>

      {/* Message composer */}
      <footer
        className="
          shrink-0 border-t
          border-[#DFE3DD] p-4
        "
      >
        <form onSubmit={handleSubmit}>
          <div
            className="
              rounded-2xl border
              border-[#DFE3DD]
              bg-[#F5F4EF] p-3
              focus-within:border-[#142F32]
            "
          >
            <textarea
              aria-label="Ask about selected products"
              value={question}
              onChange={(event) => {
                setQuestion(event.target.value);
                setInputError(null);
              }}
              maxLength={MAX_QUESTION_LENGTH}
              disabled={
                !eligibility.eligible ||
                loading
              }
              rows={2}
              placeholder={
                eligibility.eligible
                  ? "Ask about these products..."
                  : "AI analysis unavailable"
              }
              className="
                w-full resize-none
                bg-transparent text-xs
                leading-relaxed text-[#142F32]
                outline-none
                placeholder:text-[#687674]
                disabled:cursor-not-allowed
              "
            />

            <div
              className="
                mt-2 flex items-center
                justify-between gap-2
              "
            >
              <span
                className="
                  text-[9px] tabular-nums
                  text-[#687674]
                "
              >
                {question.length}/
                {MAX_QUESTION_LENGTH}
              </span>

              {loading ? (
                <button
                  type="button"
                  onClick={cancelRequest}
                  className="
                    rounded-xl border
                    border-[#DFE3DD]
                    bg-white px-3 py-2
                    text-xs font-bold
                    text-[#142F32]
                  "
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  aria-label="Send question"
                  disabled={
                    !eligibility.eligible ||
                    !question.trim()
                  }
                  className="
                    flex h-9 w-9
                    items-center justify-center
                    rounded-xl bg-[#142F32]
                    text-white
                    hover:bg-[#23484C]
                    disabled:cursor-not-allowed
                    disabled:opacity-40
                  "
                >
                  <SendIcon />
                </button>
              )}
            </div>
          </div>

          {inputError && (
            <p
              role="alert"
              className="
                mt-2 text-[10px]
                text-[#9A4427]
              "
            >
              {inputError}
            </p>
          )}
        </form>

        <p
          className="
            mt-3 text-center text-[9px]
            leading-relaxed text-[#687674]
          "
        >
          AI may make mistakes. Review the
          supporting evidence before relying
          on an answer.
        </p>
      </footer>
    </aside>
  );
}

// ----------------------------------------
// Conversation message
// ----------------------------------------

function ConversationMessage({
  message,
}: {
  message: ComparisonAIMessage;
}) {
  return (
    <article className="space-y-3">
      {/* User question */}
      <div className="flex justify-end">
        <div
          className="
            max-w-[90%] break-words
            rounded-2xl rounded-br-sm
            bg-[#142F32] p-3
            text-xs leading-relaxed
            text-white
          "
        >
          {message.question}
        </div>
      </div>

      {/* AI response */}
      <div
        className="
          rounded-2xl rounded-tl-sm
          border border-[#DFE3DD]
          bg-[#F5F4EF] p-4
        "
      >
        <div
          className="
            mb-3 flex items-center gap-2
            text-[#142F32]
          "
        >
          <SparklesIcon />

          <span
            className="
              text-[10px] font-bold
            "
          >
            TrueCompare AI
          </span>
        </div>

        {message.status === "LOADING" && (
          <div
            role="status"
            className="
              flex items-center gap-2
              text-xs text-[#687674]
            "
          >
            <span
              className="
                h-4 w-4 animate-spin
                rounded-full border-2
                border-[#DFE3DD]
                border-t-[#142F32]
                motion-reduce:animate-none
              "
            />

            Analyzing available evidence...
          </div>
        )}

        {message.response &&
          message.status === "ANSWERED" && (
            <AnswerContent
              answer={message.response}
            />
          )}

        {(message.status === "ERROR" ||
          message.status === "UNAVAILABLE") && (
          <p
            className="
              text-xs leading-relaxed
              text-[#9A4427]
            "
          >
            {message.error ??
              "AI response unavailable."}
          </p>
        )}
      </div>
    </article>
  );
}

// ----------------------------------------
// AI answer with evidence citations
// ----------------------------------------

function AnswerContent({
  answer,
}: {
  answer: ComparisonAIAnswer;
}) {
  return (
    <div className="space-y-4">
      <p
        className="
          whitespace-pre-wrap break-words
          text-xs leading-relaxed
          text-[#142F32]
        "
      >
        {answer.answer}
      </p>

      <div
        className="
          rounded-lg bg-[#F5E8CE]
          p-3 text-[10px]
          text-[#85632B]
        "
      >
        <p className="font-bold">
          Confidence: Not evaluated
        </p>

        <p className="mt-1">
          Sample evidence demonstration.
          Not a real-world recommendation.
        </p>
      </div>

      {/* Evidence citations */}
      {answer.citations.length > 0 && (
        <details
          className="
            rounded-xl border
            border-[#DFE3DD]
            bg-white p-3
          "
        >
          <summary
            className="
              cursor-pointer text-xs
              font-bold text-[#142F32]
            "
          >
            Evidence citations (
            {answer.citations.length})
          </summary>

          <div className="mt-3 space-y-3">
            {answer.citations.map(
              (citation, index) => (
                <div
                  key={
                    `${citation.evidenceId}-${index}`
                  }
                  className="
                    rounded-lg
                    bg-[#F5F4EF] p-3
                  "
                >
                  <p
                    className="
                      break-words text-[10px]
                      font-bold text-[#142F32]
                    "
                  >
                    {citation.sourceName}
                  </p>

                  <p
                    className="
                      mt-2 break-words
                      text-[11px]
                      leading-relaxed
                      text-[#687674]
                    "
                  >
                    â€œ{citation.exactQuote}â€
                  </p>

                  <p
                    className="
                      mt-2 text-[9px]
                      text-[#85632B]
                    "
                  >
                    Sample citation
                  </p>

                  {citation.sourceUrl && (
                    <a
                      href={citation.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="
                        mt-2 inline-block
                        text-[10px] font-bold
                        text-[#142F32]
                        underline
                      "
                    >
                      View referenced source
                    </a>
                  )}
                </div>
              )
            )}
          </div>
        </details>
      )}

      {/* Missing information */}
      {answer.missingInformation.length >
        0 && (
        <div
          className="
            rounded-xl border
            border-[#DFE3DD]
            bg-white p-3
          "
        >
          <h4
            className="
              text-[10px] font-bold
              text-[#142F32]
            "
          >
            Missing information
          </h4>

          <ul
            className="
              mt-2 list-disc space-y-2
              pl-4 text-[11px]
              leading-relaxed
              text-[#687674]
            "
          >
            {answer.missingInformation.map(
              (item, index) => (
                <li
                  key={index}
                  className="break-words"
                >
                  {item}
                </li>
              )
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------
// Custom SVG icons
// ----------------------------------------

function SparklesIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
      <path d="M19 2v4M17 4h4" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m22 2-7 20-4-9-9-4 20-7Z" />
      <path d="M22 2 11 13" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 6h18M9 6V3h6v3" />
      <path d="m5 6 1 15h12l1-15" />
      <path d="M10 10v7M14 10v7" />
    </svg>
  );
}
