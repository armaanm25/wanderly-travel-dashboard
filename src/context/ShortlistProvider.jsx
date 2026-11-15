
import { createContext, useCallback, useEffect, useMemo, useState } from "react";

export const SHORTLIST_STORAGE_KEY = "wanderly-shortlist-v2";

const ShortlistContext = createContext(null);

const SNAPSHOT_FIELDS = [
  "id",
  "name",
  "lat",
  "lon",
  "airport",
  "tags",
  "bestMonths",
  "budget",
  "blurb",
  "image",
  "wikiUrl",
  "country",
];

function toSnapshot(destination) {
  return Object.fromEntries(
    SNAPSHOT_FIELDS
      .filter((field) => destination[field] !== undefined)
      .map((field) => [field, destination[field]]),
  );
}

function parseShortlist(raw) {
  try {
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    const seen = new Set();

    return parsed.filter((item) => {
      const valid =
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        !seen.has(item.id);

      if (valid) seen.add(item.id);
      return valid;
    });
  } catch {
    return [];
  }
}

function readShortlist() {
  try {
    const saved = localStorage.getItem(SHORTLIST_STORAGE_KEY);
    return saved ? parseShortlist(saved) : [];
  } catch {
    return [];
  }
}

function writeShortlist(items) {
  try {
    localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // The app remains usable if browser storage is unavailable.
  }
}

export function ShortlistProvider({ children }) {
  const [items, setItems] = useState(readShortlist);

  useEffect(() => {
    writeShortlist(items);
  }, [items]);

  useEffect(() => {
    function handleStorage(event) {
      if (event.key === SHORTLIST_STORAGE_KEY) {
        setItems(event.newValue ? parseShortlist(event.newValue) : []);
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const toggleShortlist = useCallback((destination) => {
    setItems((current) =>
      current.some((item) => item.id === destination.id)
        ? current.filter((item) => item.id !== destination.id)
        : [...current, toSnapshot(destination)],
    );
  }, []);

  const refreshShortlist = useCallback((latest) => {
    const byId = new Map(latest.map((item) => [item.id, item]));

    setItems((current) =>
      current.map((item) =>
        byId.has(item.id) ? toSnapshot(byId.get(item.id)) : item,
      ),
    );
  }, []);

  const shortlistIds = useMemo(
    () => items.map((item) => item.id),
    [items],
  );

  const value = useMemo(
    () => ({
      shortlist: items,
      shortlistIds,
      toggleShortlist,
      refreshShortlist,
    }),
    [items, shortlistIds, toggleShortlist, refreshShortlist],
  );

  return (
    <ShortlistContext.Provider value={value}>
      {children}
    </ShortlistContext.Provider>
  );
}

export default ShortlistContext;
