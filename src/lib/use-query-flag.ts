import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * True when `?name` is present in the URL. Reads `location` only on the
 * client (server snapshot is false) so it never causes a hydration mismatch
 * and needs no Suspense boundary.
 */
export function useQueryFlag(name: string): boolean {
  return useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).has(name),
    () => false,
  );
}
