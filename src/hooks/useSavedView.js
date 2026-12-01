import { useState } from "react";

// List/grid preference remembered per page in this browser.
export function useSavedView(storageKey, fallback = "list") {
  const [view, setView] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved === "grid" || saved === "list" ? saved : fallback;
    } catch {
      return fallback;
    }
  });

  function changeView(nextView) {
    setView(nextView);
    try {
      localStorage.setItem(storageKey, nextView);
    } catch {
      // Storage unavailable; the choice just won't be remembered.
    }
  }

  return [view, changeView];
}
