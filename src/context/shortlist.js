import { createContext } from "react";

export const ShortlistContext = createContext(null);

export const SHORTLIST_STORAGE_KEY = "wanderly-shortlist-v2";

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

export function toSnapshot(destination) {
  return Object.fromEntries(
    SNAPSHOT_FIELDS
      .filter((field) => destination[field] !== undefined)
      .map((field) => [field, destination[field]]),
  );
}

export function parseShortlist(raw) {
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

export function readShortlist() {
  try {
    const saved = localStorage.getItem(SHORTLIST_STORAGE_KEY);
    return saved ? parseShortlist(saved) : [];
  } catch {
    return [];
  }
}

export function writeShortlist(items) {
  try {
    localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // The app remains usable if browser storage is unavailable.
  }
}
