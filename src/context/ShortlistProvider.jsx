import { useCallback, useEffect, useMemo, useState } from "react";

import {
  SHORTLIST_STORAGE_KEY,
  ShortlistContext,
  parseShortlist,
  readShortlist,
  toSnapshot,
  writeShortlist,
} from "./shortlist";

// Shares the saved shortlist with the whole app. Components read it through
// the useShortlist() hook, never with useContext directly.
function ShortlistProvider({ children }) {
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

export default ShortlistProvider;
