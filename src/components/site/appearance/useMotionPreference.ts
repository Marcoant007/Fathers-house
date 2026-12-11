"use client";
import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
export const MotionViewport = createContext<Window | null>(null);
// O servidor e a primeira renderização nunca iniciam movimento nem baixam vídeo.
export function useStillMedia() {
  const viewport = useContext(MotionViewport);
  const query = "(prefers-reduced-motion: reduce), (max-width: 767px)";
  const subscribe = useCallback((callback: () => void) => {
    const media = (viewport || window).matchMedia(query);
    media.addEventListener("change", callback);
    return () => media.removeEventListener("change", callback);
  }, [viewport]);
  return useSyncExternalStore(subscribe, () => (viewport || window).matchMedia(query).matches, () => true);
}
