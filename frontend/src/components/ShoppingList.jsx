function formatQuantity(quantity) {
  return Number.isInteger(quantity) ? String(quantity) : quantity.toFixed(2).replace(/0+$/, "");
}

function groupByCategory(items) {
  const groups = new Map();
  items.forEach((item) => {
    const group = groups.get(item.category) || [];
    group.push(item);
    groups.set(item.category, group);
  });
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

function ShoppingListRow({ item, busy, onUpdate, onDelete }) {
  const changeQuantity = (delta) => {
    const next = item.quantity + delta;
    if (next < 1) return;
    onUpdate(item.id, { quantity: next });
  };

  return (
    <li className={`list-row ${item.completed ? "completed" : ""} ${busy ? "busy" : ""}`}>
      <input
        type="checkbox"
        checked={item.completed}
        disabled={busy}
        aria-label={`Mark ${item.name} as bought`}
        onChange={(event) => onUpdate(item.id, { completed: event.target.checked })}
      />

      <span className="item-name">{item.name}</span>

      <div className="quantity-control">
        <button
          type="button"
          disabled={busy || item.quantity <= 1}
          aria-label={`Decrease quantity of ${item.name}`}
          onClick={() => changeQuantity(-1)}
        >
          −
        </button>
        <span className="quantity-value">
          {formatQuantity(item.quantity)} {item.unit}
        </span>
        <button
          type="button"
          disabled={busy}
          aria-label={`Increase quantity of ${item.name}`}
          onClick={() => changeQuantity(1)}
        >
          +
        </button>
      </div>

      <button
        type="button"
        className="delete-button"
        disabled={busy}
        aria-label={`Remove ${item.name}`}
        onClick={() => onDelete(item.id)}
      >
        Remove
      </button>
    </li>
  );
}

export default function ShoppingList({ items, loading, busyItemIds, onUpdate, onDelete }) {
  const remaining = items.filter((item) => !item.completed).length;

  return (
    <section className="card">
      <div className="card-header">
        <h2>Shopping list</h2>
        {!loading && items.length > 0 && (
          <span className="count">
            {remaining} of {items.length} left
          </span>
        )}
      </div>

      {loading && <p className="status">Loading your list…</p>}

      {!loading && items.length === 0 && (
        <p className="status">Your list is empty. Add an item to get started.</p>
      )}

      {!loading &&
        groupByCategory(items).map(([category, categoryItems]) => (
          <div key={category} className="category-group">
            <h3 className="category-title">{category}</h3>
            <ul className="list">
              {categoryItems.map((item) => (
                <ShoppingListRow
                  key={item.id}
                  item={item}
                  busy={busyItemIds.includes(item.id)}
                  onUpdate={onUpdate}
                  onDelete={onDelete}
                />
              ))}
            </ul>
          </div>
        ))}
    </section>
  );
}
