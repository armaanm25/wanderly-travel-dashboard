import { useCallback, useEffect, useMemo, useState } from "react";

export const SHORTLIST_STORAGE_KEY = "wanderly-shortlist";

const SNAPSHOT_FIELDS = [
  "id",
  "code",
  "name",
  "officialName",
  "capital",
  "region",
  "subregion",
  "population",
  "currency",
  "languages",
  "flag",
  "flagUrl",
];

function toSnapshot(country) {
  return Object.fromEntries(
    SNAPSHOT_FIELDS.filter((field) => country[field] !== undefined).map(
      (field) => [field, country[field]],
    ),
  );
}

function parseShortlist(raw) {
  try {
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    const seen = new Set();

    return parsed
      .map((item) => {
        if (typeof item === "string") {
          return { id: item };
        }

        if (item && typeof item === "object" && typeof item.id === "string") {
          return item;
        }

        return null;
      })
      .filter((item) => {
        if (!item || seen.has(item.id)) {
          return false;
        }

        seen.add(item.id);
        return true;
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
    return;
  }
}

export default function useShortlist(countries = []) {
  const [savedItems, setSavedItems] = useState(readShortlist);

  const countriesById = useMemo(
    () => new Map(countries.map((country) => [country.id, country])),
    [countries],
  );

  useEffect(() => {
    writeShortlist(
      savedItems.map((item) => {
        const latest = countriesById.get(item.id);
        return latest ? toSnapshot(latest) : item;
      }),
    );
  }, [savedItems, countriesById]);

  useEffect(() => {
    function handleStorage(event) {
      if (event.key === SHORTLIST_STORAGE_KEY) {
        setSavedItems(event.newValue ? parseShortlist(event.newValue) : []);
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const addToShortlist = useCallback((country) => {
    setSavedItems((currentItems) =>
      currentItems.some((item) => item.id === country.id)
        ? currentItems
        : [...currentItems, toSnapshot(country)],
    );
  }, []);

  const removeFromShortlist = useCallback((countryId) => {
    setSavedItems((currentItems) =>
      currentItems.filter((item) => item.id !== countryId),
    );
  }, []);

  const toggleShortlist = useCallback((country) => {
    setSavedItems((currentItems) =>
      currentItems.some((item) => item.id === country.id)
        ? currentItems.filter((item) => item.id !== country.id)
        : [...currentItems, toSnapshot(country)],
    );
  }, []);

  const shortlistIds = useMemo(
    () => savedItems.map((item) => item.id),
    [savedItems],
  );

  const shortlistedCountries = useMemo(
    () =>
      savedItems
        .map((item) => countriesById.get(item.id) ?? item)
        .filter((country) => Boolean(country.name)),
    [savedItems, countriesById],
  );

  const pendingCount = savedItems.length - shortlistedCountries.length;

  return {
    shortlistIds,
    shortlistedCountries,
    pendingCount,
    addToShortlist,
    removeFromShortlist,
    toggleShortlist,
  };
}
