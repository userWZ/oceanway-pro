import { forwardRef, type HTMLAttributes, type LabelHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type FieldProps = HTMLAttributes<HTMLDivElement> & {
    label?: ReactNode;
    hint?: ReactNode;
    error?: ReactNode;
    htmlFor?: string;
    required?: boolean;
    /** Optional stable ids so the input can explicitly reference its help text. */
    hintId?: string;
    errorId?: string;
};

export const Field = forwardRef<HTMLDivElement, FieldProps>(function Field({ children, className, label, hint, error, htmlFor, required, hintId, errorId, ...props }, ref) {
    return (
        <div {...props} ref={ref} className={cn("grid min-w-0 gap-1.5", className)} data-ui="field" data-invalid={Boolean(error) || undefined}>
            {label ? (
                <FieldLabel htmlFor={htmlFor} required={required}>
                    {label}
                </FieldLabel>
            ) : null}
            {children}
            {error ? <FieldError id={errorId}>{error}</FieldError> : hint ? <FieldHint id={hintId}>{hint}</FieldHint> : null}
        </div>
    );
});

export type FieldLabelProps = LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean };

export function FieldLabel({ children, className, required, ...props }: FieldLabelProps) {
    return (
        <label {...props} className={cn("text-xs font-medium text-[var(--ocean-air-text)]", className)} data-ui="field-label">
            {children}
            {required ? (
                <span className="ml-1 text-[var(--ocean-air-danger-text)]" aria-hidden="true">
                    *
                </span>
            ) : null}
        </label>
    );
}

export function FieldHint({ children, className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
    return (
        <p {...props} className={cn("text-[11px] leading-4 text-[var(--ocean-air-text-quiet)]", className)} data-ui="field-hint">
            {children}
        </p>
    );
}

export function FieldError({ children, className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
    return (
        <p {...props} role="alert" className={cn("text-[11px] leading-4 text-[var(--ocean-air-danger-text)]", className)} data-ui="field-error">
            {children}
        </p>
    );
}
