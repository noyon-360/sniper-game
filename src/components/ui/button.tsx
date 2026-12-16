import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";

/* Figma: Button (2:15). Hover/active/disabled are not in the design; they are
   extensions using existing tokens only. */
const base =
  "inline-flex items-center justify-center gap-2 rounded-md px-6 py-3 type-button whitespace-nowrap " +
  "transition-[background-color,border-color,filter,transform] duration-150 " +
  "active:translate-y-px disabled:pointer-events-none disabled:opacity-40 cursor-pointer";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-ink-inverse hover:brightness-110",
  secondary: "border border-line-strong bg-raised text-ink hover:border-ink-muted",
  ghost: "border border-accent text-accent hover:bg-accent-dim",
};

/** Class string for the button look — shared with `ButtonLink` so links and buttons match. */
export function buttonClasses(variant: ButtonVariant = "primary", className?: string): string {
  return cn(base, variants[variant], className);
}

export interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: ButtonVariant;
}

export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}
