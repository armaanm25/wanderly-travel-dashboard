import { useContext } from "react";

import { ShortlistContext } from "../context/shortlist";

// The only way components should read the shortlist. It hides the context
// object and fails loudly if the provider is missing.
export default function useShortlist() {
  const context = useContext(ShortlistContext);

  if (!context) {
    throw new Error("useShortlist must be used inside <ShortlistProvider>");
  }

  return context;
}
