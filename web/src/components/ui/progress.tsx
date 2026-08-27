import { type HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export type ProgressProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    value?: number;
    max?: number;
    label?: string;
};

export function Progress({ value = 0, max = 100, label, className, ...props }: ProgressProps) {
    const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
    const safeValue = Math.max(0, Math.min(safeMax, Number.isFinite(value) ? value : 0));
    const percent = (safeValue / safeMax) * 100;
    return (
        <div {...props} className={cn("grid gap-1.5", className)} data-ui="progress" aria-label={label}>
            <div className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--ocean-air-text)_10%,transparent)]" role="progressbar" aria-valuemin={0} aria-valuemax={safeMax} aria-valuenow={safeValue} aria-label={label}>
                <span className="block h-full rounded-full bg-[var(--ocean-air-primary)] transition-[width] duration-300 ease-out" style={{ width: `${percent}%` }} />
            </div>
            {label ? <span className="text-[11px] text-[var(--ocean-air-text-quiet)]">{label}</span> : null}
        </div>
    );
}
