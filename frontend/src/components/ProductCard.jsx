import { CURRENCY } from "../api.js";

/**
 * One product card, shared by the catalog, search results, suggestions and
 * substitutes so all four look and behave identically.
 *
 * The category glyph is drawn by CSS (`.thumb::before`, keyed on
 * `data-category`) rather than placed in the DOM, so the card's text content
 * stays exactly "name / brand · size / price".
 */
export default function ProductCard({
  product,
  actionLabel = "Add",
  ariaLabel,
  onAdd,
  adding = false,
  variant = "",
  children,
}) {
  return (
    <li className={`product-card ${variant}`.trim()}>
      <div className="thumb" data-category={product.category} aria-hidden="true" />

      <div className="product-card-body">
        <span className="item-name">{product.name}</span>
        <span className="product-meta">
          {[product.brand, product.size].filter(Boolean).join(" · ")}
        </span>

        {children}

        <div className="product-card-footer">
          <span className="result-price">
            {CURRENCY}
            {product.price}
          </span>
          {product.available ? (
            <span className="stock-badge in-stock">In stock</span>
          ) : (
            <span className="unavailable-badge">Unavailable</span>
          )}
        </div>

        <button
          type="button"
          disabled={adding || !product.available}
          aria-label={ariaLabel || `Add ${product.name} to list`}
          onClick={() => onAdd({ product_id: product.id, quantity: 1 })}
        >
          {product.available ? actionLabel : "Unavailable"}
        </button>
      </div>
    </li>
  );
}
