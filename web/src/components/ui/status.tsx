import { type ComponentProps, type HTMLAttributes, type ReactNode } from "react";

import { Badge, type BadgeTone } from "./badge";

export type StatusTone = BadgeTone;

export function StatusDot({ tone = "neutral", label, className, ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: StatusTone; label?: string }) {
    const dotClass =
        tone === "success"
            ? "bg-[var(--ocean-air-success)]"
            : tone === "danger"
              ? "bg-[var(--ocean-air-danger)]"
              : tone === "warning"
                ? "bg-[var(--ocean-air-warning)]"
                : tone === "info"
                  ? "bg-[var(--ocean-air-primary)]"
                  : "bg-[var(--ocean-air-text-quiet)]";
    return (
        <span {...props} className={["inline-flex items-center gap-2 text-xs text-[var(--ocean-air-text-muted)]", className].filter(Boolean).join(" ")} data-ui="status-dot" data-tone={tone}>
            <span className={["size-2 rounded-full", dotClass].join(" ")} aria-hidden="true" />
            {label ? <span>{label}</span> : null}
        </span>
    );
}

export function StatusBadge({ children, tone = "neutral", ...props }: Omit<ComponentProps<typeof Badge>, "tone" | "dot"> & { tone?: StatusTone; children?: ReactNode }) {
    return (
        <Badge {...props} tone={tone} dot data-ui="status-badge">
            {children}
        </Badge>
    );
}
