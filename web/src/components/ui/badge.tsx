import { type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
    tone?: BadgeTone;
    dot?: boolean;
    children?: ReactNode;
};

const toneClasses: Record<BadgeTone, string> = {
    neutral: "border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-text-muted)]",
    info: "border-[color-mix(in_srgb,var(--ocean-air-primary)_22%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-primary)_9%,transparent)] text-[var(--ocean-air-text-muted)]",
    success: "border-[color-mix(in_srgb,var(--ocean-air-success)_25%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-success)_10%,transparent)] text-[var(--ocean-air-success-text)]",
    warning: "border-[color-mix(in_srgb,var(--ocean-air-warning)_28%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-warning)_10%,transparent)] text-[var(--ocean-air-warning-text)]",
    danger: "border-[color-mix(in_srgb,var(--ocean-air-danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-danger)_10%,transparent)] text-[var(--ocean-air-danger-text)]",
};

export function Badge({ children, className, tone = "neutral", dot = false, ...props }: BadgeProps) {
    return (
        <span data-ui="badge" {...props} className={cn("inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium leading-none", toneClasses[tone], className)} data-tone={tone}>
            {dot ? (
                <span
                    className={cn(
                        "size-1.5 rounded-full",
                        tone === "success"
                            ? "bg-[var(--ocean-air-success)]"
                            : tone === "danger"
                              ? "bg-[var(--ocean-air-danger)]"
                              : tone === "warning"
                                ? "bg-[var(--ocean-air-warning)]"
                                : tone === "info"
                                  ? "bg-[var(--ocean-air-primary)]"
                                  : "bg-[var(--ocean-air-text-quiet)]",
                    )}
                    aria-hidden="true"
                />
            ) : null}
            {children}
        </span>
    );
}
