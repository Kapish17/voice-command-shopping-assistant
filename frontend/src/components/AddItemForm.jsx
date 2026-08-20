import { useState } from "react";

/**
 * Typed path for adding an item. A later phase will send recognised voice
 * commands through the same `onAdd` callback.
 */
export default function AddItemForm({ onAdd, adding }) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState(1);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;

    const added = await onAdd({ name: name.trim(), quantity: Number(quantity) || 1 });
    if (added) {
      setName("");
      setQuantity(1);
    }
  };

  return (
    <section className="card">
      <h2>Add an item</h2>
      <form className="add-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={name}
          placeholder="Item name, e.g. Milk"
          aria-label="Item name"
          onChange={(event) => setName(event.target.value)}
        />
        <input
          type="number"
          min="1"
          max="999"
          value={quantity}
          aria-label="Quantity"
          onChange={(event) => setQuantity(event.target.value)}
        />
        <button type="submit" disabled={adding || !name.trim()}>
          {adding ? "Adding…" : "Add"}
        </button>
      </form>
      <p className="hint">
        Known products are categorised automatically. Anything else is added under “Other”.
      </p>
    </section>
  );
}
