"use client";

import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
    leading?: ReactNode;
    trailing?: ReactNode;
    invalid?: boolean;
    inputClassName?: string;
};

const inputClasses =
    "h-10 min-w-0 w-full rounded-[14px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_56%,transparent)] px-3 text-[13px] text-[var(--ocean-air-text)] outline-none transition-[background-color,border-color,box-shadow] duration-180 placeholder:text-[var(--ocean-air-text-quiet)] hover:border-[var(--ocean-glass-control-edge-strong)] focus:border-[var(--ocean-air-focus)] focus:bg-[color-mix(in_srgb,var(--ocean-air-surface)_74%,transparent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--ocean-air-focus)_18%,transparent)] disabled:cursor-not-allowed disabled:opacity-50";

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ className, inputClassName, leading, trailing, invalid = false, ...props }, ref) {
    const input = (
        <input
            {...props}
            ref={ref}
            aria-invalid={invalid || props["aria-invalid"] || undefined}
            data-ui="input"
            className={cn(
                inputClasses,
                !leading && !trailing && className,
                invalid && "border-[var(--ocean-air-danger)] focus:border-[var(--ocean-air-danger)] focus:ring-[color-mix(in_srgb,var(--ocean-air-danger)_15%,transparent)]",
                leading && "pl-10",
                trailing && "pr-10",
                inputClassName,
            )}
        />
    );
    if (!leading && !trailing) return <>{input}</>;

    return (
        <span className={cn("relative block min-w-0", className)} data-ui="input-shell" data-invalid={invalid || undefined}>
            {leading ? (
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--ocean-air-text-quiet)] [&_svg]:size-4" aria-hidden="true">
                    {leading}
                </span>
            ) : null}
            {input}
            {trailing ? <span className="absolute inset-y-0 right-3 flex items-center text-[var(--ocean-air-text-quiet)] [&_svg]:size-4">{trailing}</span> : null}
        </span>
    );
});
