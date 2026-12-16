"use client";

import { useSyncExternalStore } from "react";

let cached: boolean | null = null;

/** True when the browser can create a WebGL2 or WebGL context. */
export function detectWebGL(): boolean {
  if (cached !== null) return cached;
  try {
    const canvas = document.createElement("canvas");
    cached = !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    cached = false;
  }
  return cached;
}

const noop = () => () => {};

/** `null` during SSR / before hydration, then whether WebGL is available. */
export function useWebGLSupport(): boolean | null {
  return useSyncExternalStore(noop, detectWebGL, () => null);
}
