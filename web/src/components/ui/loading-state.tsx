import { LoaderCircle } from "lucide-react";
import { type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export function LoadingState({ label = "正在加载", compact = false, className, ...props }: HTMLAttributes<HTMLDivElement> & { label?: ReactNode; compact?: boolean }) {
    return (
        <div {...props} className={cn("flex items-center justify-center gap-2 text-xs text-[var(--ocean-air-text-muted)]", compact ? "py-2" : "min-h-28 flex-col", className)} role="status" aria-live="polite" data-ui="loading-state">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            <span>{label}</span>
        </div>
    );
}
