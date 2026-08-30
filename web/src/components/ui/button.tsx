"use client";

import { LoaderCircle } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "plain";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    leadingIcon?: ReactNode;
    trailingIcon?: ReactNode;
};

const variantClasses: Record<ButtonVariant, string> = {
    primary: "border-transparent bg-[var(--ocean-air-action-fill)] text-[var(--ocean-air-on-primary)] shadow-[0_8px_20px_var(--ocean-air-glow)] hover:bg-[var(--ocean-air-action-hover)]",
    secondary: "border-[var(--ocean-glass-control-edge-strong)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_62%,transparent)] text-[var(--ocean-air-text)] hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_84%,transparent)]",
    ghost: "border-transparent bg-transparent text-[var(--ocean-air-text-muted)] hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_44%,transparent)] hover:text-[var(--ocean-air-text)]",
    danger: "border-[color-mix(in_srgb,var(--ocean-air-danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-danger)_10%,transparent)] text-[var(--ocean-air-danger-text)] hover:bg-[color-mix(in_srgb,var(--ocean-air-danger)_16%,transparent)]",
    plain: "border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-text)] hover:border-[var(--ocean-glass-control-edge-strong)] hover:bg-[var(--ocean-glass)]",
};

const sizeClasses: Record<ButtonSize, string> = {
    sm: "h-8 gap-1.5 rounded-[12px] px-3 text-xs",
    md: "h-10 gap-2 rounded-[14px] px-4 text-[13px]",
    lg: "h-12 gap-2.5 rounded-[16px] px-5 text-sm",
    icon: "size-9 rounded-[12px] p-0",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ children, className, variant = "secondary", size = "md", loading = false, disabled, leadingIcon, trailingIcon, type = "button", style, ...props }, ref) {
    const resolvedStyle =
        variant === "primary"
            ? {
                  ...style,
                  color: "var(--ocean-air-on-primary, #ffffff)",
              }
            : style;
    return (
        <button
            {...props}
            ref={ref}
            type={type}
            style={resolvedStyle}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            data-ui="button"
            data-variant={variant}
            data-size={size}
            className={cn(
                "inline-flex shrink-0 items-center justify-center whitespace-nowrap border font-medium outline-none transition-[background-color,border-color,color,box-shadow,transform] duration-180 ease-out focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ocean-air-focus)_34%,transparent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ocean-air-background)] active:translate-y-px disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
                variantClasses[variant],
                sizeClasses[size],
                className,
            )}
        >
            {loading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : leadingIcon}
            {children ? <span className={cn(size === "icon" && "sr-only")}>{children}</span> : null}
            {!loading ? trailingIcon : null}
        </button>
    );
});
