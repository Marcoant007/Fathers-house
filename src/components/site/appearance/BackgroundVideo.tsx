"use client";
import { useState } from "react";
import { useStillMedia } from "./useMotionPreference";

export function BackgroundVideo({ src, poster }: { src: string; poster: string }) {
  const still = useStillMedia();
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  if (still || !src || failed) return null;
  return <>
    {!paused ? <video aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" src={src} poster={poster} autoPlay muted loop playsInline preload="none" onError={() => setFailed(true)} /> : null}
    <button type="button" onClick={() => setPaused(!paused)} className="absolute right-5 bottom-5 z-20 min-h-11 rounded-full bg-black px-5 text-sm font-bold text-white focus-visible:outline-white">{paused ? "Reproduzir vídeo" : "Pausar vídeo"}</button>
  </>;
}
