import { useEffect, useState } from "react";
import * as api from "../api.js";
import { CURRENCY } from "../api.js";

/**
 * Presentational list of suggestions. Used by the section below and by the
 * voice panel when a "show recommendations" command is processed.
 */
export function RecommendationList({ recommendations, adding, onAdd }) {
  return (
    <ul className="result-grid">
      {recommendations.map(({ product, reasons }) => (
        <li key={product.id} className="result-card">
          <span className="item-name">{product.name}</span>
          <span className="product-meta">
            {[product.brand, product.size].filter(Boolean).join(" · ")}
          </span>
          {!product.available && <span className="unavailable-badge">Currently unavailable</span>}

          <ul className="reasons">
            {reasons.map((reason) => (
              <li key={reason} className={reason === "On sale" ? "reason sale" : "reason"}>
                {reason}
              </li>
            ))}
          </ul>

          <span className="result-price">
            {CURRENCY}
            {product.price}
          </span>

          <button
            type="button"
            disabled={adding || !product.available}
            aria-label={`Add ${product.name} to list from suggestions`}
            onClick={() => onAdd({ product_id: product.id, quantity: 1 })}
          >
            {product.available ? "Add" : "Unavailable"}
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Smart Suggestions section. Reloads whenever the shopping list changes, so
 * marking an item as bought feeds straight back into the recommendations.
 */
export default function Recommendations({ listVersion, adding, onAdd }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    api
      .getRecommendations()
      .then((response) => {
        if (!cancelled) {
          setData(response);
          setError("");
        }
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listVersion]);

  return (
    <section className="card">
      <div className="card-header">
        <h2>Smart suggestions</h2>
        {data?.season && <span className="count">season: {data.season}</span>}
      </div>

      {loading && <p className="status">Loading suggestions…</p>}

      {!loading && error && <p className="status">Suggestions are unavailable right now.</p>}

      {!loading && !error && data && (
        <>
          <p className="status">{data.message}</p>
          {data.recommendations.length === 0 ? (
            <p className="status">Nothing to suggest yet. Add and tick off a few items first.</p>
          ) : (
            <RecommendationList
              recommendations={data.recommendations}
              adding={adding}
              onAdd={onAdd}
            />
          )}
        </>
      )}
    </section>
  );
}
