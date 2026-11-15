import { createContext } from "react";

// The two ways destinations can be shown.
export const VIEW_MODES = ["card", "list"];

export const VIEW_STORAGE_KEY = "wanderly-view-mode";

export const ViewModeContext = createContext(null);

export const initialViewState = { mode: "card" };

// Pure reducer: it owns the rule that only known modes are accepted.
export function viewModeReducer(state, action) {
  switch (action.type) {
    case "set":
      if (!VIEW_MODES.includes(action.mode) || action.mode === state.mode) {
        return state;
      }
      return { ...state, mode: action.mode };
    default:
      return state;
  }
}

// Lazy initialiser: read the saved mode once. Storage can throw or hold junk,
// so fall back to the default.
export function initViewState(fallback) {
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY);
    return VIEW_MODES.includes(saved) ? { ...fallback, mode: saved } : fallback;
  } catch {
    return fallback;
  }
}
