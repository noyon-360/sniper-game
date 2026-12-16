import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button-link";

export interface MissionNoticeProps {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}

/** Full-screen message on the mission page (no WebGL, scene crash). */
export function MissionNotice({ title, children, actions }: MissionNoticeProps) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-canvas">
      <div
        role="alert"
        className="flex w-[440px] flex-col gap-4 rounded-lg border border-line bg-surface p-6"
      >
        <h1 className="type-heading">{title}</h1>
        <div className="flex flex-col gap-2 text-ink-muted">{children}</div>
        <div className="flex flex-col gap-3">
          {actions}
          <ButtonLink href="/" variant="secondary" className="w-full">
            Main menu
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
