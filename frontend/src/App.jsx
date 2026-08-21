import { useCallback, useEffect, useState } from "react";
import * as api from "./api.js";
import ErrorBanner from "./components/ErrorBanner.jsx";
import ProductCatalog from "./components/ProductCatalog.jsx";
import Recommendations from "./components/Recommendations.jsx";
import ShoppingList from "./components/ShoppingList.jsx";
import VoiceCommandPanel, { LANGUAGES } from "./components/VoiceCommandPanel.jsx";
import useSpeechRecognition from "./hooks/useSpeechRecognition.js";

export default function App() {
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const [listLoading, setListLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [busyItemIds, setBusyItemIds] = useState([]);
  const [error, setError] = useState("");

  // Bumped after every change to the list so the suggestions reload with it.
  const [listVersion, setListVersion] = useState(0);
  const listChanged = () => setListVersion((version) => version + 1);

  // Voice / command state. Indian English and Hindi are the two recognition
  // languages; both end up in the same command pipeline.
  const [language, setLanguage] = useState("en-IN");
  const [commandStatus, setCommandStatus] = useState("idle");
  const [transcript, setTranscript] = useState("");
  const [commandResult, setCommandResult] = useState(null);
  const [voiceError, setVoiceError] = useState("");

  const setItemBusy = (id, busy) =>
    setBusyItemIds((current) =>
      busy ? [...current, id] : current.filter((busyId) => busyId !== id)
    );

  const loadShoppingList = useCallback(async () => {
    setListLoading(true);
    try {
      setItems(await api.getShoppingList());
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setListLoading(false);
    }
  }, []);

  // Load the shopping list and the category filter options once on mount.
  useEffect(() => {
    loadShoppingList();
    api.getCategories().then(setCategories).catch(() => setCategories([]));
  }, [loadShoppingList]);

  // Reload the catalog whenever the search text or category filter changes.
  // The short delay keeps typing from firing a request per keystroke.
  useEffect(() => {
    let cancelled = false;
    setProductsLoading(true);

    const timer = setTimeout(async () => {
      try {
        const result = await api.getProducts({ search, category });
        if (!cancelled) {
          setProducts(result);
          setError("");
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message);
      } finally {
        if (!cancelled) setProductsLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, category]);

  /**
   * Single entry point for adding an item, used by both the typed form and the
   * catalog buttons. Later phases will route recognised voice commands here.
   */
  const addItem = async (payload) => {
    setAdding(true);
    try {
      await api.addShoppingListItem(payload);
      await loadShoppingList();
      listChanged();
      setError("");
      return true;
    } catch (addError) {
      setError(addError.message);
      return false;
    } finally {
      setAdding(false);
    }
  };

  const updateItem = async (id, changes) => {
    setItemBusy(id, true);
    try {
      const updated = await api.updateShoppingListItem(id, changes);
      setItems((current) => current.map((item) => (item.id === id ? updated : item)));
      listChanged();
      setError("");
    } catch (updateError) {
      setError(updateError.message);
    } finally {
      setItemBusy(id, false);
    }
  };

  const deleteItem = async (id) => {
    setItemBusy(id, true);
    try {
      await api.deleteShoppingListItem(id);
      setItems((current) => current.filter((item) => item.id !== id));
      listChanged();
      setError("");
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setItemBusy(id, false);
    }
  };

  /**
   * The single command pipeline. Voice transcripts and typed commands both end
   * up here, so they share one parser, one set of services and one confirmation.
   */
  const runCommand = async (text) => {
    setTranscript(text);
    setCommandResult(null);
    setVoiceError("");
    setCommandStatus("processing");

    try {
      const response = await api.processCommand(text);
      setCommandResult(response);
      setItems(response.items);
      listChanged();
      setCommandStatus(response.success ? "success" : "error");
      setError("");
      return response.success;
    } catch (commandError) {
      setCommandStatus("error");
      setVoiceError(commandError.message);
      return false;
    }
  };

  const handleSpeechError = (message) => {
    setVoiceError(message);
    setCommandStatus("error");
  };

  const { supported, listening, interimTranscript, start, stop } = useSpeechRecognition({
    onResult: runCommand,
    onError: handleSpeechError,
    language,
  });

  const startListening = () => {
    setVoiceError("");
    setCommandResult(null);
    setTranscript("");
    setCommandStatus("listening");
    start();
  };

  // The recogniser reports the end of a session itself; keep the UI honest if
  // listening stops without producing a transcript.
  useEffect(() => {
    if (!listening && commandStatus === "listening") setCommandStatus("idle");
  }, [listening, commandStatus]);

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>
            <span className="brand-mark" aria-hidden="true">
              🛒
            </span>
            Voice Command Shopping Assistant
          </h1>
          <p className="subtitle">Your hands-free grocery companion</p>
        </div>

        <div className="language-picker">
          <label htmlFor="language">Language</label>
          <select
            id="language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            {LANGUAGES.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </header>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <VoiceCommandPanel
        supported={supported}
        listening={listening}
        status={commandStatus}
        language={language}
        interimTranscript={interimTranscript}
        transcript={transcript}
        result={commandResult}
        voiceError={voiceError}
        onStart={startListening}
        onStop={stop}
        onSubmitText={runCommand}
        onAddProduct={addItem}
        adding={adding}
      />

      <div className="workspace">
        <ShoppingList
          items={items}
          loading={listLoading}
          busyItemIds={busyItemIds}
          onUpdate={updateItem}
          onDelete={deleteItem}
          onAdd={addItem}
          adding={adding}
        />

        <Recommendations listVersion={listVersion} adding={adding} onAdd={addItem} />
      </div>

      <ProductCatalog
        products={products}
        categories={categories}
        loading={productsLoading}
        search={search}
        category={category}
        adding={adding}
        onSearchChange={setSearch}
        onCategoryChange={setCategory}
        onAdd={addItem}
      />
    </div>
  );
}
