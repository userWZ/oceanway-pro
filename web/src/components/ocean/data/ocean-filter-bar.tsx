"use client";

import { useRef, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-filter-bar.module.css";

export type OceanFilterOption = {
    value: string;
    label: ReactNode;
    count?: ReactNode;
    disabled?: boolean;
};

export type OceanFilterBarProps = Omit<HTMLAttributes<HTMLDivElement>, "onChange"> & {
    options: readonly OceanFilterOption[];
    value: string;
    onValueChange?: (value: string) => void;
    label?: string;
    leading?: ReactNode;
    trailing?: ReactNode;
};

/** Neutral pill filter inspired by React Bits PillNav; it is not a navigation owner. */
export function OceanFilterBar({ options, value, onValueChange, label = "筛选", leading, trailing, className, ...props }: OceanFilterBarProps) {
    const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    // Without a controlled boundary this is a read-only preview. Keep the
    // current value visible but do not expose keyboard/click actions that
    // cannot commit a new value.
    const availableOptions = options.filter((option) => !option.disabled);
    const enabledOptions = onValueChange ? availableOptions : [];
    const selectedOption = availableOptions.find((option) => option.value === value) ?? availableOptions[0];
    const selectedValue = selectedOption?.value;
    const select = (nextValue: string) => {
        if (!enabledOptions.some((option) => option.value === nextValue)) return;
        onValueChange?.(nextValue);
        if (typeof window !== "undefined") window.requestAnimationFrame(() => optionRefs.current[nextValue]?.focus());
    };
    const move = (currentValue: string, direction: 1 | -1) => {
        if (!enabledOptions.length) return;
        const currentIndex = enabledOptions.findIndex((option) => option.value === currentValue);
        const baseIndex = currentIndex >= 0 ? currentIndex : direction === 1 ? -1 : 0;
        const nextIndex = (baseIndex + direction + enabledOptions.length) % enabledOptions.length;
        select(enabledOptions[nextIndex].value);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, option: OceanFilterOption) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            event.preventDefault();
            move(option.value, 1);
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            event.preventDefault();
            move(option.value, -1);
        } else if (event.key === "Home" && enabledOptions.length) {
            event.preventDefault();
            select(enabledOptions[0].value);
        } else if (event.key === "End" && enabledOptions.length) {
            event.preventDefault();
            select(enabledOptions[enabledOptions.length - 1].value);
        }
    };

    return (
        <div {...props} className={cn(styles.root, className)} data-ocean-component="filter-bar">
            {leading ? <div className={styles.slot}>{leading}</div> : null}
            <div className={styles.group} role="radiogroup" aria-label={label} aria-orientation="horizontal">
                {options.map((option) => {
                    const selected = option.value === selectedValue;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            className={cn(styles.option, selected && styles.active)}
                            role="radio"
                            aria-checked={selected}
                            aria-label={typeof option.label === "string" && option.count !== undefined ? `${option.label} ${option.count}` : undefined}
                            disabled={option.disabled || !onValueChange}
                            tabIndex={selected && onValueChange ? 0 : -1}
                            onClick={() => select(option.value)}
                            onKeyDown={(event) => handleKeyDown(event, option)}
                            ref={(node) => {
                                optionRefs.current[option.value] = node;
                            }}
                        >
                            <span>{option.label}</span>
                            {option.count !== undefined ? <span className={styles.count}>{option.count}</span> : null}
                        </button>
                    );
                })}
            </div>
            {trailing ? <div className={styles.slot}>{trailing}</div> : null}
        </div>
    );
}
