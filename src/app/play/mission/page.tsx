import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = { title: "Mission · Overwatch Ghost" };

/** Placeholder until the 3D scene lands in M3. */
export default function MissionPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-12 text-center">
      <h1 className="type-heading">MISSION SCENE</h1>
      <p className="max-w-[460px] text-ink-muted">
        The scope view and 3D scene arrive in M3. For now you can preview the results screen.
      </p>
      <div className="flex gap-3">
        <ButtonLink href="/play/briefing" variant="secondary">
          Back to briefing
        </ButtonLink>
        <ButtonLink href="/play/results">Preview results</ButtonLink>
      </div>
    </main>
  );
}
