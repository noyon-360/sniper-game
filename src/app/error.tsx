"use client";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

/** Route-level error page (any screen). */
export default function RouteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div
        role="alert"
        className="flex w-[440px] flex-col gap-4 rounded-lg border border-line bg-surface p-6"
      >
        <h1 className="type-heading">Something went wrong</h1>
        <p className="text-ink-muted">This screen failed to load. Your progress is saved.</p>
        <Button onClick={reset} autoFocus>
          Try again
        </Button>
        <ButtonLink href="/" variant="secondary">
          Main menu
        </ButtonLink>
      </div>
    </main>
  );
}
