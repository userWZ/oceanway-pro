import { type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Section({ children, className, ...props }: HTMLAttributes<HTMLElement>) {
    return (
        <section {...props} className={cn("min-w-0", className)} data-ui="section">
            {children}
        </section>
    );
}

export function SectionHeader({ title, description, actions, className, ...props }: HTMLAttributes<HTMLDivElement> & { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
    return (
        <div {...props} className={cn("flex min-w-0 items-start justify-between gap-4", className)} data-ui="section-header">
            <div className="min-w-0">
                <h2 className="text-base font-semibold text-[var(--ocean-air-text)]">{title}</h2>
                {description ? <p className="mt-1 text-xs leading-5 text-[var(--ocean-air-text-muted)]">{description}</p> : null}
            </div>
            {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
    );
}
