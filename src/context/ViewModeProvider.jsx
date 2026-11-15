import { useEffect, useReducer } from "react";

import {
  VIEW_STORAGE_KEY,
  ViewModeContext,
  initViewState,
  initialViewState,
  viewModeReducer,
} from "./viewMode";

// Shares the card/list choice with every page that shows destinations, and
// keeps it in localStorage so it is still there after a reload.
function ViewModeProvider({ children }) {
  const [state, dispatch] = useReducer(
    viewModeReducer,
    initialViewState,
    initViewState,
  );

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, state.mode);
    } catch {
      // The app keeps working if storage is unavailable.
    }
  }, [state.mode]);

  return (
    <ViewModeContext value={{ state, dispatch }}>{children}</ViewModeContext>
  );
}

export default ViewModeProvider;
