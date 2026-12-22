
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Phone } from '../schemas/phone.schema'

type AIAssistantProps = {
  firstPhone: Phone
  secondPhone: Phone
  priority: string
  onClose: () => void
}

type EvidenceCitation = {
  claimId: string
  sourceName: string
  exactQuote: string
  url: string | null
}

type AIAnswer = {
  answer: string
  evidence: EvidenceCitation[]
  confidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'NOT_EVALUATED'
  missingInfo: string[]
}

type ConversationEntry = {
  id: number
  question: string
  status: 'PENDING' | 'ANSWERED' | 'UNAVAILABLE' | 'ERROR'
  response: AIAnswer | null
  error: string | null
}

const suggestedQuestions = [
  {
    title: 'Gaming performance',
    question: 'Which phone is better for gaming?',
    icon: '01',
  },
  {
    title: 'Value for money',
    question: 'Which phone offers better value for money?',
    icon: '02',
  },
  {
    title: 'Battery comparison',
    question: 'Compare battery performance and charging.',
    icon: '03',
  },
  {
    title: 'Evidence reliability',
    question: 'Which product claims have supporting evidence?',
    icon: '04',
  },
]

const confidenceLabels = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
  NOT_EVALUATED: 'Not evaluated',
}

const confidenceStyles = {
  HIGH: 'bg-jade text-verified',
  MEDIUM: 'bg-[#FAF1E9] text-warning',
  LOW: 'bg-[#F8E6E6] text-contradiction',
  NOT_EVALUATED: 'bg-porcelain text-slate-muted',
}

function getSafeUrl(value: string | null) {
  if (!value) return null

  try {
    const url = new URL(value)

    return url.protocol === 'https:'
      ? url.href
      : null
  } catch {
    return null
  }
}

function AIAssistant({
  firstPhone,
  secondPhone,
  priority,
  onClose,
}: AIAssistantProps) {
  const [question, setQuestion] = useState('')

  const [conversation, setConversation] =
    useState<ConversationEntry[]>([])

  const isSample =
    firstPhone.isSample || secondPhone.isSample

  const isLoading = conversation.some(
    (entry) => entry.status === 'PENDING',
  )

  function submitQuestion(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    const cleanQuestion = question.trim()

    if (
      !cleanQuestion ||
      cleanQuestion.length > 500 ||
      isLoading
    ) {
      return
    }

    // Backend integration will be added in Milestone 6.
    // Do not generate fictional AI answers.

    const entry: ConversationEntry = {
      id: Date.now(),
      question: cleanQuestion,
      status: 'UNAVAILABLE',
      response: null,
      error:
        'AI backend is not connected yet. No answer has been generated.',
    }

    setConversation((previous) => [
      ...previous,
      entry,
    ])

    setQuestion('')
  }

  function clearConversation() {
    setConversation([])
    setQuestion('')
  }

  return (
    <section className="overflow-hidden rounded-card border border-mineral bg-white shadow-card">

      {/* ========================================
          ASSISTANT HEADER
      ======================================== */}

      <header className="bg-petrol p-5 text-white">

        <div className="flex items-start justify-between gap-3">

          <div className="flex items-center gap-3">

            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-jade text-petrol">

              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>

            </div>

            <div>

              <h2 className="text-lg font-bold sm:text-xl">
                TrueCompare Intelligence
              </h2>

              <p className="mt-1 text-xs text-jade/80">
                Evidence-first product assistant
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI assistant"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/15 text-xl transition-colors hover:bg-white/10"
          >
            ×
          </button>

        </div>

        {/* CURRENT COMPARISON CONTEXT */}

        <div className="mt-5 rounded-xl border border-white/10 bg-white/5 p-4">

          <p className="text-[10px] font-semibold tracking-[0.18em] text-jade">
            CURRENT COMPARISON
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">

            <span className="rounded-lg bg-white/10 px-3 py-2 text-xs font-medium">
              {firstPhone.name}
            </span>

            <span className="text-xs text-jade/70">
              VS
            </span>

            <span className="rounded-lg bg-white/10 px-3 py-2 text-xs font-medium">
              {secondPhone.name}
            </span>

          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-jade/80">

            <span>{priority} mode</span>

            {isSample && (
              <>
                <span aria-hidden="true">·</span>
                <span>Demo workspace</span>
              </>
            )}

          </div>

        </div>

      </header>

      {/* ========================================
          BACKEND STATUS
      ======================================== */}

      <div className="flex items-center gap-2 border-b border-[#DCC7B8] bg-[#FAF1E9] px-5 py-3">

        <span className="h-2 w-2 shrink-0 rounded-full bg-copper" />

        <p className="text-xs font-medium text-warning">
          Preview mode — AI backend integration pending
        </p>

      </div>

      {/* ========================================
          CONVERSATION WORKSPACE
      ======================================== */}

      <div className="p-4 sm:p-6">

        {conversation.length === 0 ? (

          <div>

            <div className="py-3 text-center">

              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-sage text-petrol">

                <svg
                  width="30"
                  height="30"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                </svg>

              </div>

              <h3 className="mt-4 text-2xl font-bold text-petrol">
                What would you like to know?
              </h3>

              <p className="mx-auto mt-2 max-w-lg text-sm text-slate-muted">
                Explore the evidence, understand product
                trade-offs and make a more informed decision.
              </p>

            </div>

            {/* SUGGESTED QUESTIONS */}

            <div className="mt-5 grid gap-3 sm:grid-cols-2">

              {suggestedQuestions.map((item) => (

                <button
                  key={item.title}
                  type="button"
                  onClick={() => setQuestion(item.question)}
                  className="group flex items-start gap-3 rounded-xl border border-mineral bg-porcelain p-4 text-left transition-colors hover:border-[#93B8A7] hover:bg-sage"
                >

                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-jade text-xs font-bold text-petrol">
                    {item.icon}
                  </div>

                  <div className="min-w-0 flex-1">

                    <h4 className="text-sm font-semibold text-petrol">
                      {item.title}
                    </h4>

                    <p className="mt-1 text-xs text-slate-muted">
                      {item.question}
                    </p>

                  </div>

                  <span
                    aria-hidden="true"
                    className="text-sm text-slate-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  >
                    ↗
                  </span>

                </button>

              ))}

            </div>

          </div>

        ) : (

          <div>

            <div className="mb-4 flex items-center justify-between gap-3">

              <h3 className="text-sm font-semibold text-petrol">
                Conversation
              </h3>

              <button
                type="button"
                onClick={clearConversation}
                disabled={isLoading}
                className="rounded-lg border border-mineral px-3 py-2 text-xs text-slate-muted hover:bg-porcelain disabled:opacity-50"
              >
                Clear conversation
              </button>

            </div>

            <div
              aria-live="polite"
              className="max-h-[480px] space-y-5 overflow-y-auto pr-1"
            >

              {conversation.map((entry) => (

                <article
                  key={entry.id}
                  className="space-y-3"
                >

                  {/* USER QUESTION */}

                  <div className="flex justify-end">

                    <div className="max-w-[90%] break-words rounded-2xl rounded-tr-sm bg-sage px-4 py-3 sm:max-w-[75%]">

                      <p className="mb-1 text-[10px] font-semibold text-verified">
                        YOU
                      </p>

                      <p className="text-sm text-petrol">
                        {entry.question}
                      </p>

                    </div>

                  </div>

                  {/* ASSISTANT RESPONSE */}

                  <div className="flex items-start gap-2 sm:gap-3">

                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-petrol text-xs font-bold text-jade">
                      T
                    </div>

                    <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-mineral bg-white p-4">

                      <p className="mb-2 text-[10px] font-semibold tracking-[0.12em] text-verified">
                        TRUECOMPARE INTELLIGENCE
                      </p>

                      {/* LOADING STATE */}

                      {entry.status === 'PENDING' && (

                        <div
                          role="status"
                          className="flex items-center gap-3"
                        >

                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-jade border-t-petrol" />

                          <p className="text-sm text-slate-muted">
                            Examining available evidence...
                          </p>

                        </div>

                      )}

                      {/* UNAVAILABLE OR ERROR STATE */}

                      {(entry.status === 'UNAVAILABLE' ||
                        entry.status === 'ERROR') && (

                        <div>

                          <p className="text-sm leading-relaxed text-carbon">
                            {entry.error}
                          </p>

                          <div className="mt-4 grid gap-2 sm:grid-cols-2">

                            <div className="rounded-xl bg-porcelain p-3">

                              <p className="text-xs text-slate-muted">
                                Confidence
                              </p>

                              <p className="mt-1 text-xs font-semibold text-petrol">
                                Not evaluated
                              </p>

                            </div>

                            <div className="rounded-xl bg-porcelain p-3">

                              <p className="text-xs text-slate-muted">
                                Evidence citations
                              </p>

                              <p className="mt-1 text-xs font-semibold text-petrol">
                                None
                              </p>

                            </div>

                          </div>

                        </div>

                      )}

                      {/* FUTURE STRUCTURED AI RESPONSE */}

                      {entry.status === 'ANSWERED' &&
                        entry.response && (

                        <div>

                          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-carbon">
                            {entry.response.answer}
                          </p>

                          {/* CONFIDENCE */}

                          <div className="mt-4 flex flex-wrap items-center gap-2">

                            <span className="text-xs text-slate-muted">
                              Confidence:
                            </span>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                confidenceStyles[
                                  entry.response.confidence
                                ]
                              }`}
                            >
                              {confidenceLabels[
                                entry.response.confidence
                              ]}
                            </span>

                          </div>

                          {/* EVIDENCE CITATIONS */}

                          <div className="mt-4 border-t border-mineral pt-4">

                            <h4 className="text-sm font-bold text-petrol">
                              Supporting evidence
                            </h4>

                            {entry.response.evidence.length === 0 && (

                              <p className="mt-2 text-xs text-slate-muted">
                                No supporting citations available.
                              </p>

                            )}

                            <div className="mt-3 space-y-2">

                              {entry.response.evidence.map(
                                (citation, index) => {

                                  const safeUrl =
                                    getSafeUrl(citation.url)

                                  return (

                                    <div
                                      key={`${citation.claimId}-${index}`}
                                      className="rounded-xl border border-mineral bg-porcelain p-3"
                                    >

                                      <p className="text-xs font-semibold text-verified">
                                        [{index + 1}] {citation.sourceName}
                                      </p>

                                      <p className="mt-2 break-words text-xs leading-relaxed text-carbon">
                                        “{citation.exactQuote}”
                                      </p>

                                      <p className="mt-2 break-all text-[10px] text-slate-muted">
                                        Claim ID: {citation.claimId}
                                      </p>

                                      {safeUrl && (

                                        <a
                                          href={safeUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="mt-2 inline-block text-xs font-medium text-verified underline"
                                        >
                                          Inspect source ↗
                                        </a>

                                      )}

                                    </div>

                                  )
                                },
                              )}

                            </div>

                          </div>

                          {/* MISSING INFORMATION */}

                          {entry.response.missingInfo.length > 0 && (

                            <div className="mt-4 rounded-xl border border-[#DCC7B8] bg-[#FAF1E9] p-4">

                              <h4 className="text-xs font-bold text-warning">
                                Missing information
                              </h4>

                              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-carbon">

                                {entry.response.missingInfo.map(
                                  (item, index) => (

                                    <li key={index}>
                                      {item}
                                    </li>

                                  ),
                                )}

                              </ul>

                            </div>

                          )}

                        </div>

                      )}

                    </div>

                  </div>

                </article>

              ))}

            </div>

          </div>

        )}

        {/* ========================================
            QUESTION INPUT
        ======================================== */}

        <form
          onSubmit={submitQuestion}
          className="mt-6"
        >

          <label
            htmlFor="assistant-question"
            className="mb-2 block text-xs font-semibold text-petrol"
          >
            Ask about these products
          </label>

          <div className="flex items-end gap-2 rounded-2xl border border-[#B8C7BE] bg-porcelain p-2 focus-within:border-verified">

            <textarea
              id="assistant-question"
              value={question}
              onChange={(event) =>
                setQuestion(event.target.value)
              }
              placeholder="Ask about performance, camera, battery or value..."
              maxLength={500}
              rows={2}
              disabled={isLoading}
              className="min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-sm text-carbon outline-none placeholder:text-slate-muted"
            />

            <button
              type="submit"
              disabled={!question.trim() || isLoading}
              aria-label="Submit question"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-petrol text-white transition-colors hover:bg-[#24494B] disabled:cursor-not-allowed disabled:opacity-40"
            >

              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 19V5M5 12L12 5L19 12"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

            </button>

          </div>

          <div className="mt-2 flex items-center justify-between gap-3">

            <p className="text-[10px] text-slate-muted">
              Preview only — no API request is sent.
            </p>

            <span className="numeric-text text-[10px] text-slate-muted">
              {question.length}/500
            </span>

          </div>

        </form>

      </div>

      {/* ========================================
          TRANSPARENCY FOOTER
      ======================================== */}

      <footer className="flex items-start gap-3 border-t border-mineral bg-porcelain px-5 py-4">

        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="shrink-0 text-verified"
        >
          <path
            d="M12 3L20 6V12C20 17 16 20 12 22C8 20 4 17 4 12V6L12 3Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M8 12L11 15L16 9"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div>

          <p className="text-xs font-semibold text-petrol">
            Our evidence-first approach
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-muted">
            The planned assistant will distinguish facts
            from opinions, cite available evidence and
            acknowledge missing information instead of
            inventing answers.
          </p>

        </div>

      </footer>

    </section>
  )
}

export default AIAssistant
