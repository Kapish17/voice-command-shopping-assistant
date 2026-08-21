import { CURRENCY } from "../api.js";

/**
 * Results of a SEARCH_PRODUCT command. Adding from here reuses the same
 * shopping-list call as the catalog and the voice ADD command.
 */
export default function SearchResults({ results, filters, substitutes = [], adding, onAdd }) {
  const summary = [];
  if (filters?.query) summary.push(["Product", filters.query]);
  if (filters?.brand) summary.push(["Brand", filters.brand]);
  if (filters?.size) summary.push(["Size", filters.size]);
  if (filters?.min_price != null && filters?.max_price != null) {
    summary.push(["Price", `${CURRENCY}${filters.min_price} – ${CURRENCY}${filters.max_price}`]);
  } else if (filters?.max_price != null) {
    summary.push(["Maximum price", `${CURRENCY}${filters.max_price}`]);
  } else if (filters?.min_price != null) {
    summary.push(["Minimum price", `${CURRENCY}${filters.min_price}`]);
  }

  return (
    <div className="search-block">
      {summary.length > 0 && (
        <dl className="filter-summary">
          {summary.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {results.length === 0 ? (
        <p className="status">
          No products found matching your search.
          <br />
          Try changing the brand, size or price range.
        </p>
      ) : (
        <>
          <span className="block-label">Search results</span>
          <ul className="result-grid">
            {results.map((product) => (
              <li key={product.id} className="result-card">
                <span className="item-name">{product.name}</span>
                <span className="product-meta">
                  {[product.brand, product.size].filter(Boolean).join(" · ")}
                </span>
                {!product.available && (
                  <span className="unavailable-badge">Currently unavailable</span>
                )}
                <span className="result-price">
                  {CURRENCY}
                  {product.price}
                </span>
                <button
                  type="button"
                  disabled={adding}
                  aria-label={`Add ${product.name} to list from search results`}
                  onClick={() => onAdd({ product_id: product.id, quantity: 1 })}
                >
                  Add to list
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {substitutes.map((group) => (
        <div key={group.for_product} className="substitute-block">
          <p className="substitute-heading">
            <strong>{group.for_product}</strong> is currently unavailable. Suggested alternatives:
          </p>
          <ul className="result-grid">
            {group.alternatives.map((alternative) => (
              <li key={alternative.id} className="result-card substitute">
                <span className="item-name">{alternative.name}</span>
                <span className="product-meta">
                  {[alternative.brand, alternative.size].filter(Boolean).join(" · ")}
                </span>
                <span className="result-price">
                  {CURRENCY}
                  {alternative.price}
                </span>
                <button
                  type="button"
                  disabled={adding}
                  aria-label={`Add ${alternative.name} to list as a substitute`}
                  onClick={() => onAdd({ product_id: alternative.id, quantity: 1 })}
                >
                  Add to list
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
