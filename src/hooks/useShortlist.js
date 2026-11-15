import { useContext } from "react";

import ShortlistContext from "../context/ShortlistProvider";

export default function useShortlist() {
  const context = useContext(ShortlistContext);

  if (!context) {
    throw new Error(
      "useShortlist must be used inside a ShortlistProvider",
    );
  }

  return context;
}
