"use client";

import { useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type TabItem = {
    value: string;
    label: ReactNode;
    content?: ReactNode;
    disabled?: boolean;
};

export type TabsProps = Omit<HTMLAttributes<HTMLDivElement>, "onChange"> & {
    items: readonly TabItem[];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    label?: string;
};

export function Tabs({ items, value, defaultValue, onValueChange, className, label = "选项卡", ...props }: TabsProps) {
    const id = useId().replace(/:/g, "");
    const firstEnabled = items.find((item) => !item.disabled)?.value;
    const [internalValue, setInternalValue] = useState(defaultValue ?? firstEnabled ?? "");
    const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    useEffect(() => {
        if (value !== undefined) setInternalValue(value);
    }, [value]);
    if (!items.length) return null;
    const activeValue = value ?? internalValue;
    const activeItem = items.find((item) => item.value === activeValue) ?? items[0];
    const select = (nextValue: string) => {
        if (value === undefined) setInternalValue(nextValue);
        onValueChange?.(nextValue);
    };
    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
        const enabledIndexes = items.map((item, index) => (!item.disabled ? index : -1)).filter((index) => index >= 0);
        if (!enabledIndexes.length) return;
        const enabledPosition = enabledIndexes.indexOf(currentIndex);
        if (enabledPosition < 0) return;
        let nextPosition = enabledPosition;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextPosition = (enabledPosition + 1) % enabledIndexes.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextPosition = (enabledPosition - 1 + enabledIndexes.length) % enabledIndexes.length;
        else if (event.key === "Home") nextPosition = 0;
        else if (event.key === "End") nextPosition = enabledIndexes.length - 1;
        else return;
        event.preventDefault();
        const nextIndex = enabledIndexes[nextPosition];
        const nextItem = items[nextIndex];
        select(nextItem.value);
        tabRefs.current[nextItem.value]?.focus();
    };

    return (
        <div {...props} className={cn("min-w-0", className)} data-ui="tabs">
            <div className="flex min-w-0 gap-1 overflow-x-auto rounded-[16px] border border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-glass-subtle)] p-1" role="tablist" aria-label={label}>
                {items.map((item, index) => {
                    const selected = item.value === activeItem.value;
                    return (
                        <button
                            key={item.value}
                            type="button"
                            role="tab"
                            id={`${id}-tab-${index}`}
                            aria-selected={selected}
                            aria-controls={selected && activeItem.content !== undefined ? `${id}-panel-${index}` : undefined}
                            disabled={item.disabled}
                            tabIndex={selected ? 0 : -1}
                            data-state={selected ? "active" : "inactive"}
                            className={cn(
                                "min-h-8 shrink-0 rounded-[12px] px-3 text-xs font-medium text-[var(--ocean-air-text-muted)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ocean-air-focus)_30%,transparent)] disabled:cursor-not-allowed disabled:opacity-45",
                                selected && "bg-[color-mix(in_srgb,var(--ocean-air-surface)_78%,transparent)] text-[var(--ocean-air-text)] shadow-[0_2px_8px_var(--ocean-air-shadow-soft)]",
                            )}
                            onClick={() => select(item.value)}
                            onKeyDown={(event) => handleKeyDown(event, index)}
                            ref={(node) => {
                                tabRefs.current[item.value] = node;
                            }}
                        >
                            {item.label}
                        </button>
                    );
                })}
            </div>
            {activeItem.content !== undefined ? (
                <div id={`${id}-panel-${items.indexOf(activeItem)}`} role="tabpanel" aria-labelledby={`${id}-tab-${items.indexOf(activeItem)}`} tabIndex={0} className="mt-3 min-w-0 outline-none">
                    {activeItem.content}
                </div>
            ) : null}
        </div>
    );
}
