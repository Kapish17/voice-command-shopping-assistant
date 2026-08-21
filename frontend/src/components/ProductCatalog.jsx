import { CURRENCY } from "../api.js";

function ProductRow({ product, adding, onAdd }) {
  return (
    <li className="product-row">
      <div className="product-info">
        <span className="item-name">{product.name}</span>
        <span className="product-meta">
          {[product.brand, product.size].filter(Boolean).join(" · ")}
        </span>
        {!product.available && <span className="unavailable-badge">Currently unavailable</span>}
      </div>

      <span className="product-price">
        {CURRENCY}
        {product.price}
      </span>

      <button
        type="button"
        disabled={adding}
        aria-label={`Add ${product.name} to list`}
        onClick={() => onAdd({ product_id: product.id, quantity: 1 })}
      >
        Add
      </button>
    </li>
  );
}

export default function ProductCatalog({
  products,
  categories,
  loading,
  search,
  category,
  adding,
  onSearchChange,
  onCategoryChange,
  onAdd,
}) {
  return (
    <section className="card">
      <div className="card-header">
        <h2>Product catalog</h2>
        {!loading && <span className="count">{products.length} products</span>}
      </div>

      <div className="filters">
        <input
          type="search"
          value={search}
          placeholder="Search products or brands"
          aria-label="Search products"
          onChange={(event) => onSearchChange(event.target.value)}
        />
        <select
          value={category}
          aria-label="Filter by category"
          onChange={(event) => onCategoryChange(event.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {loading && <p className="status">Loading products…</p>}

      {!loading && products.length === 0 && (
        <p className="status">No products match that search.</p>
      )}

      {!loading && products.length > 0 && (
        <ul className="list">
          {products.map((product) => (
            <ProductRow key={product.id} product={product} adding={adding} onAdd={onAdd} />
          ))}
        </ul>
      )}
    </section>
  );
}
