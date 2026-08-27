"use client";

import { type CSSProperties, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

import styles from "./ocean-pixel-swap.module.css";

export type OceanPixelSwapProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    front: ReactNode;
    back: ReactNode;
    label?: string;
    durationMs?: number;
    interactive?: boolean;
    disabled?: boolean;
};

/** PixelSwap-inspired media transition; intended for non-interactive thumbnails and previews. */
export function OceanPixelSwap({ front, back, label = "媒体预览", durationMs = 520, interactive = false, disabled = false, className, style, ...props }: OceanPixelSwapProps) {
    const safeDuration = Number.isFinite(durationMs) ? Math.max(180, Math.min(1200, durationMs)) : 520;
    const { onClick, onKeyDown, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, ...restProps } = props;
    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (interactive && !disabled && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            (event.currentTarget as HTMLDivElement).click();
        }
        onKeyDown?.(event);
    };
    const handleClick = (event: MouseEvent<HTMLDivElement>) => {
        if (!disabled) onClick?.(event);
    };
    return (
        <div
            {...restProps}
            onClick={interactive ? handleClick : onClick}
            onKeyDown={interactive ? handleKeyDown : onKeyDown}
            className={[styles.root, className].filter(Boolean).join(" ")}
            style={{ ...style, "--ocean-pixel-swap-duration": `${safeDuration}ms` } as CSSProperties}
            role={interactive ? "button" : label ? "img" : undefined}
            aria-label={ariaLabel ?? (ariaLabelledby ? undefined : label || undefined)}
            aria-labelledby={ariaLabelledby}
            aria-disabled={interactive && disabled ? "true" : undefined}
            tabIndex={interactive && !disabled ? 0 : undefined}
            data-ocean-motion="pixel-swap"
            data-ocean-effect-disabled={disabled ? "true" : "false"}
        >
            <span className={styles.srOnly}>{label}</span>
            <span className={[styles.layer, styles.front].join(" ")} aria-hidden="true">
                {front}
            </span>
            {!disabled ? (
                <span className={[styles.layer, styles.back].join(" ")} aria-hidden="true">
                    {back}
                </span>
            ) : null}
        </div>
    );
}
