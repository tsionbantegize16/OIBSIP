import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import PresetPizzaCard from "./PresetPizzaCard";
import Alert from "@/shared/ui/Alert";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "classic", label: "Classic" },
  { value: "specialty", label: "Specialty" },
  { value: "vegetarian", label: "Vegetarian" },
];

/** Preset pizzas with category filter + search. */
export default function PresetMenu({ pizzas, loading, error, onRetry, ...cardProps }) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c = { all: pizzas.length };
    pizzas.forEach((p) => (c[p.category] = (c[p.category] || 0) + 1));
    return c;
  }, [pizzas]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pizzas.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q))
    );
  }, [pizzas, category, query]);

  if (error) {
    return (
      <Alert type="error" title="Menu unavailable">
        {error}{" "}
        <button type="button" className="link-button" onClick={onRetry}>
          Try again
        </button>
      </Alert>
    );
  }

  return (
    <div>
      <div className="menu-toolbar">
        <div className="chip-group" role="group" aria-label="Filter by category">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              className={`chip${category === f.value ? " chip-active" : ""}`}
              aria-pressed={category === f.value}
              onClick={() => setCategory(f.value)}
            >
              {f.label}
              {!loading && <span className="chip-count">{counts[f.value] || 0}</span>}
            </button>
          ))}
        </div>
        <label className="search-box">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search pizzas</span>
          <input
            type="search"
            placeholder="Search pizzas…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>

      {loading ? (
        <div className="pizza-grid" aria-busy="true" aria-label="Loading menu">
          {[1, 2, 3].map((n) => (
            <div key={n} className="pizza-card skeleton" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <p>
            {pizzas.length === 0
              ? "No pizzas are on the menu right now. Build your own below!"
              : "No pizzas match your filters."}
          </p>
          {pizzas.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setCategory("all");
                setQuery("");
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="pizza-grid">
          {visible.map((pizza) => (
            <PresetPizzaCard key={pizza._id} pizza={pizza} {...cardProps} />
          ))}
        </div>
      )}
    </div>
  );
}
