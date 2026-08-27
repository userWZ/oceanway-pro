"use client";

import { forwardRef, type TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
    invalid?: boolean;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ className, invalid = false, ...props }, ref) {
    return (
        <textarea
            {...props}
            ref={ref}
            aria-invalid={invalid || props["aria-invalid"] || undefined}
            data-ui="textarea"
            className={cn(
                "min-h-24 w-full resize-y rounded-[14px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_56%,transparent)] px-3 py-2.5 text-[13px] leading-5 text-[var(--ocean-air-text)] outline-none transition-[background-color,border-color,box-shadow] duration-180 placeholder:text-[var(--ocean-air-text-quiet)] hover:border-[var(--ocean-glass-control-edge-strong)] focus:border-[var(--ocean-air-focus)] focus:bg-[color-mix(in_srgb,var(--ocean-air-surface)_74%,transparent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--ocean-air-focus)_18%,transparent)] disabled:cursor-not-allowed disabled:opacity-50",
                invalid && "border-[var(--ocean-air-danger)] focus:border-[var(--ocean-air-danger)] focus:ring-[color-mix(in_srgb,var(--ocean-air-danger)_15%,transparent)]",
                className,
            )}
        />
    );
});
