import { useState } from "react";
import { formatAmount } from "../format.js";
import SearchResults from "./SearchResults.jsx";
import { RecommendationList } from "./Recommendations.jsx";

const INTENT_LABELS = {
  ADD_ITEM: "Add",
  REMOVE_ITEM: "Remove",
  UPDATE_ITEM: "Update",
  SHOW_LIST: "Show list",
  CLEAR_LIST: "Clear list",
  SEARCH_PRODUCT: "Search",
  RECOMMEND: "Suggestions",
  UNKNOWN: "Not understood",
};

const STATUS_TEXT = {
  idle: "Tap the microphone and say a command.",
  listening: "Listening…",
  processing: "Processing…",
  success: "Done.",
  error: "Something went wrong.",
};

/**
 * Voice capture, live status, transcript, and the interpretation of the last
 * command. The typed box below sends text through the same pipeline, which
 * keeps the app usable in browsers without speech recognition.
 */
export default function VoiceCommandPanel({
  supported,
  listening,
  status,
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    const text = typedCommand.trim();
    if (!text) return;
    const handled = await onSubmitText(text);
    if (handled) setTypedCommand("");
  };

  return (
    <section className="card voice-panel">
      <h2>Voice command</h2>

      {supported ? (
        <div className="mic-area">
          <button
            type="button"
            className={`mic-button ${listening ? "listening" : ""}`}
            onClick={listening ? onStop : onStart}
            disabled={processing}
            aria-label={listening ? "Stop listening" : "Start voice command"}
          >
            {listening ? "■" : "🎙"}
          </button>
          <p className={`voice-status status-${status}`} role="status">
            {STATUS_TEXT[status]}
          </p>
        </div>
      ) : (
        <p className="status unsupported">
          Voice input is not supported in this browser. Please use a supported browser or type your
          command below.
        </p>
      )}

      {listening && interimTranscript && <p className="interim">“{interimTranscript}”</p>}

      {transcript && (
        <div className="transcript-block">
          <span className="block-label">You said</span>
          <p className="transcript">“{transcript}”</p>
        </div>
      )}

      {result && (
        <div className="understood-block">
          <span className="block-label">I understood</span>
          <p className="understood">
            <strong>{INTENT_LABELS[result.intent] || result.intent}</strong>
            {result.item ? ` · ${result.item}` : ""}
            {result.quantity ? ` · ${formatAmount(result.quantity, result.unit)}` : ""}
          </p>
          <p className={result.success ? "outcome ok" : "outcome fail"}>
            {result.success ? "✓" : "✕"} {result.message}
          </p>

          {result.intent === "SEARCH_PRODUCT" && (
            <SearchResults
              results={result.results || []}
              filters={result.filters}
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
          ✕ {voiceError}
        </p>
      )}

      <form className="command-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={typedCommand}
          placeholder="Type a command, e.g. Add 2 bottles of water"
          aria-label="Type a command"
          onChange={(event) => setTypedCommand(event.target.value)}
        />
        <button type="submit" disabled={processing || !typedCommand.trim()}>
          {processing ? "…" : "Process"}
        </button>
      </form>
    </section>
  );
}
