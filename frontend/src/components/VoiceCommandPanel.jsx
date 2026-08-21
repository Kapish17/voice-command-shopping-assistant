import { useState } from "react";
import { formatAmount } from "../format.js";
import { CURRENCY } from "../api.js";
import SearchResults from "./SearchResults.jsx";
import { RecommendationList } from "./Recommendations.jsx";

export const LANGUAGES = [
  { code: "en-IN", label: "English", short: "en" },
  { code: "hi-IN", label: "हिंदी (Hindi)", short: "hi" },
];

const INTENT_LABELS = {
  ADD_ITEM: "Add",
  REMOVE_ITEM: "Remove",
  UPDATE_ITEM: "Update",
  SHOW_LIST: "Show list",
  CLEAR_LIST: "Clear list",
  SEARCH_PRODUCT: "Search",
  RECOMMEND: "Show recommendations",
  UNKNOWN: "Not understood",
};

// Each state carries its own icon and colour class so the transition is
// obvious without relying on colour alone.
const STATUS_TEXT = {
  idle: { icon: "🎙️", text: "Tap to speak" },
  listening: { icon: "🔴", text: "Listening…" },
  processing: { icon: "", text: "Understanding…" },
  success: { icon: "✓", text: "Command completed" },
  error: { icon: "!", text: "Could not complete that command" },
};

// Example commands, shown as chips. Clicking one runs it through the very same
// pipeline as speech - no second command system.
const EXAMPLES = {
  "en-IN": [
    { label: "Add milk", command: "add milk" },
    { label: "Find toothpaste", command: "find toothpaste" },
    { label: "What should I buy?", command: "show recommendations" },
  ],
  "hi-IN": [
    { label: "दूध जोड़ो", command: "दूध जोड़ो" },
    { label: "टूथपेस्ट खोजो", command: "टूथपेस्ट खोजो" },
    { label: "मुझे क्या खरीदना चाहिए", command: "मुझे क्या खरीदना चाहिए" },
  ],
};

/**
 * The voice hero: capture, live status, transcript, interpretation and any
 * results the command produced. The typed box sends text through the same
 * pipeline, so the app stays fully usable without speech recognition.
 */
export default function VoiceCommandPanel({
  supported,
  listening,
  status,
  language,
  interimTranscript,
  transcript,
  result,
  voiceError,
  onStart,
  onStop,
  onSubmitText,
  onAddProduct,
  adding,
}) {
  const [typedCommand, setTypedCommand] = useState("");
  const processing = status === "processing";
  const isHindi = language.startsWith("hi");
  const state = STATUS_TEXT[status] || STATUS_TEXT.idle;
  const examples = EXAMPLES[language] || EXAMPLES["en-IN"];

  const handleSubmit = async (event) => {
    event.preventDefault();
    const text = typedCommand.trim();
    if (!text) return;
    const handled = await onSubmitText(text);
    if (handled) setTypedCommand("");
  };

  // Rows of the "I understood" block, built from whatever the command carried.
  const interpretation = [];
  if (result) {
    interpretation.push(["Action", INTENT_LABELS[result.intent] || result.intent]);
    if (result.item) interpretation.push(["Item", result.item]);
    if (result.quantity) {
      interpretation.push(["Quantity", formatAmount(result.quantity, result.unit)]);
    }
    const filters = result.filters;
    if (filters?.query) interpretation.push(["Product", filters.query]);
    if (filters?.brand) interpretation.push(["Brand", filters.brand]);
    if (filters?.size) interpretation.push(["Size", filters.size]);
    if (filters?.min_price != null && filters?.max_price != null) {
      interpretation.push([
        "Price",
        `${CURRENCY}${filters.min_price} – ${CURRENCY}${filters.max_price}`,
      ]);
    } else if (filters?.max_price != null) {
      interpretation.push(["Maximum price", `${CURRENCY}${filters.max_price}`]);
    } else if (filters?.min_price != null) {
      interpretation.push(["Minimum price", `${CURRENCY}${filters.min_price}`]);
    }
  }

  return (
    <section className="card voice-panel" aria-label="Voice command">
      <div className="hero">
        <span className="block-label">Your personal shopping assistant</span>
        <h2 className="hero-title">Tell me what you need.</h2>

        {supported ? (
          <div className="mic-area">
            <button
              type="button"
              className={`mic-button ${listening ? "listening" : ""} state-${status}`}
              onClick={listening ? onStop : onStart}
              disabled={processing}
              aria-pressed={listening}
              aria-label={listening ? "Stop listening" : "Start voice command"}
            >
              <span aria-hidden="true">{listening ? "■" : "🎙️"}</span>
            </button>

            <p className={`voice-status status-${status}`} role="status" aria-live="polite">
              {processing ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                state.icon && <span aria-hidden="true">{state.icon}</span>
              )}
              {state.text}
            </p>
          </div>
        ) : (
          <p className="status unsupported">
            Voice input is not supported in this browser. Please use Chrome or Edge, or type your
            command below — every feature works either way.
          </p>
        )}

        {listening && interimTranscript && <p className="interim">“{interimTranscript}”</p>}

        <ul className="example-chips">
          {examples.map(({ label, command }) => (
            <li key={command}>
              <button
                type="button"
                className="chip-button"
                disabled={processing}
                onClick={() => onSubmitText(command)}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {transcript && (
        <div className="transcript-block">
          <span className="block-label">{isHindi ? "आपने कहा · You said" : "You said"}</span>
          <p className="transcript bubble" lang={isHindi ? "hi" : "en"}>
            “{transcript}”
          </p>
          {result?.understood_as && (
            <p className="translated">Read as: “{result.understood_as}”</p>
          )}
        </div>
      )}

      {result && (
        <div className="understood-block">
          <span className="block-label">I understood</span>
          <dl className="interpretation">
            {interpretation.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          <p className={result.success ? "outcome ok" : "outcome fail"}>
            <span aria-hidden="true">{result.success ? "✓" : "!"}</span> {result.message}
          </p>

          {result.intent === "SEARCH_PRODUCT" && (
            <SearchResults
              results={result.results || []}
              substitutes={result.substitutes || []}
              adding={adding}
              onAdd={onAddProduct}
            />
          )}

          {result.intent === "RECOMMEND" && (result.recommendations || []).length > 0 && (
            <RecommendationList
              recommendations={result.recommendations}
              adding={adding}
              onAdd={onAddProduct}
            />
          )}
        </div>
      )}

      {voiceError && (
        <p className="outcome fail" role="alert">
          <span aria-hidden="true">!</span> {voiceError}
        </p>
      )}

      <div className="divider">
        <span>or type a command</span>
      </div>

      <form className="command-form" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor="typed-command">
          Type a command
        </label>
        <input
          id="typed-command"
          type="text"
          value={typedCommand}
          placeholder={isHindi ? "जैसे: दो बोतल पानी जोड़ो" : "e.g. Add 2 bottles of water"}
          aria-label="Type a command"
          onChange={(event) => setTypedCommand(event.target.value)}
        />
        <button type="submit" disabled={processing || !typedCommand.trim()}>
          {processing ? "Working…" : "Process"}
        </button>
      </form>
    </section>
  );
}
