import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

export interface PanelProps extends ComponentPropsWithoutRef<"div"> {
  as?: "div" | "section" | "aside";
}

/** Surface card used for every screen column (e.g. Figma "Area Details" 6:225). */
export function Panel({ as: Tag = "div", className, ...props }: PanelProps) {
  return (
    <Tag
      className={cn("flex flex-col gap-4 rounded-lg border border-line bg-surface p-6", className)}
      {...props}
    />
  );
}
