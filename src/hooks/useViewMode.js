import { useContext } from "react";

import { ViewModeContext } from "../context/viewMode";

export default function useViewMode() {
  const context = useContext(ViewModeContext);

  if (!context) {
    throw new Error("useViewMode must be used inside <ViewModeProvider>");
  }

  return context;
}
