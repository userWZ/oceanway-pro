import { type HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
    return <span {...props} aria-hidden="true" data-ui="skeleton" className={cn("block animate-pulse rounded-[10px] bg-[color-mix(in_srgb,var(--ocean-air-text)_10%,transparent)]", className)} />;
}
