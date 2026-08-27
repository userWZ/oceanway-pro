import { Inbox } from "lucide-react";
import { type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type EmptyStateProps = HTMLAttributes<HTMLDivElement> & {
    title: string;
    description?: ReactNode;
    icon?: ReactNode;
    action?: ReactNode;
};

export function EmptyState({ title, description, icon, action, className, ...props }: EmptyStateProps) {
    return (
        <div {...props} className={cn("flex min-h-28 items-center justify-center rounded-[18px] border border-dashed border-[var(--ocean-glass-control-edge)] px-4 py-6 text-center", className)} data-ui="empty-state">
            <div className="flex max-w-md flex-col items-center">
                <span className="grid size-9 place-items-center rounded-[13px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-text-quiet)]">{icon ?? <Inbox className="size-4" aria-hidden="true" />}</span>
                <strong className="mt-2 text-sm font-medium text-[var(--ocean-air-text)]">{title}</strong>
                {description ? <p className="mt-1 text-xs leading-5 text-[var(--ocean-air-text-muted)]">{description}</p> : null}
                {action ? <div className="mt-3">{action}</div> : null}
            </div>
        </div>
    );
}
