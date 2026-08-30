"use client";

import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type InputHTMLAttributes, type KeyboardEvent, type LabelHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-controls.module.css";

export type OceanRangeFieldProps = Omit<LabelHTMLAttributes<HTMLLabelElement>, "htmlFor" | "onChange"> & {
    id?: string;
    label: ReactNode;
    description?: ReactNode;
    value: number;
    min: number;
    max: number;
    step?: number;
    formatValue?: (value: number) => ReactNode;
    onValueChange?: (value: number) => void;
    disabled?: boolean;
    inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "id" | "min" | "max" | "step" | "value" | "defaultValue" | "onChange" | "disabled">;
};

/** Token-backed range control for material, media and non-financial settings. */
export function OceanRangeField({ id, label, description, value, min, max, step = 1, formatValue = (next) => String(next), onValueChange, disabled = false, className, style, inputProps, ...props }: OceanRangeFieldProps) {
    const generatedId = `ocean-range-${useId().replace(/:/g, "")}`;
    const inputId = id ?? generatedId;
    const descriptionId = description ? `${inputId}-description` : undefined;
    const normalizedMin = Math.min(min, max);
    const normalizedMax = Math.max(min, max);
    const normalizedValue = clamp(value, normalizedMin, normalizedMax);
    const rawProgress = normalizedMax === normalizedMin ? 0 : ((normalizedValue - normalizedMin) / (normalizedMax - normalizedMin)) * 100;
    const progress = Math.round(rawProgress * 1000) / 1000;
    const interactive = Boolean(onValueChange) && !disabled;
    const fieldStyle = { ...style, "--ocean-range-progress": `${progress}%` } as CSSProperties;

    return (
        <label {...props} htmlFor={inputId} className={cn(styles.rangeField, className)} data-ocean-component="range-field" data-disabled={!interactive ? "true" : "false"} style={fieldStyle}>
            <span className={styles.rangeHeader}>
                <span className={styles.rangeCopy}>
                    <strong className={styles.rangeLabel}>{label}</strong>
                    {description ? (
                        <span id={descriptionId} className={styles.rangeDescription}>
                            {description}
                        </span>
                    ) : null}
                </span>
                <output className={styles.rangeValue} htmlFor={inputId}>
                    {formatValue(normalizedValue)}
                </output>
            </span>
            <input
                {...inputProps}
                id={inputId}
                className={styles.rangeInput}
                type="range"
                min={normalizedMin}
                max={normalizedMax}
                step={step}
                value={normalizedValue}
                disabled={!interactive}
                aria-describedby={descriptionId}
                aria-label={typeof label === "string" ? label : undefined}
                onChange={(event) => onValueChange?.(Number(event.target.value))}
            />
        </label>
    );
}

export type OceanSegmentOption<Value extends string = string> = {
    value: Value;
    label: ReactNode;
    description?: ReactNode;
    disabled?: boolean;
};

export type OceanSegmentedControlProps<Value extends string = string> = Omit<HTMLAttributes<HTMLDivElement>, "onChange"> & {
    options: readonly OceanSegmentOption<Value>[];
    value?: Value;
    defaultValue?: Value;
    onValueChange?: (value: Value) => void;
    label?: string;
    orientation?: "horizontal" | "vertical";
    disabled?: boolean;
};

/** Roving-focus single-select control for compact filters and preferences. */
export function OceanSegmentedControl<Value extends string = string>({ options, value, defaultValue, onValueChange, label = "选项", orientation = "horizontal", disabled = false, className, ...props }: OceanSegmentedControlProps<Value>) {
    const id = `ocean-segmented-${useId().replace(/:/g, "")}`;
    const firstEnabled = options.find((option) => !option.disabled)?.value;
    const [internalValue, setInternalValue] = useState<Value | undefined>(defaultValue ?? firstEnabled);
    const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    useEffect(() => {
        if (value !== undefined) setInternalValue(value);
    }, [value]);

    const activeValue = value ?? internalValue ?? firstEnabled;
    const enabledOptions = options.filter((option) => !option.disabled && !disabled && Boolean(onValueChange));
    const focusValue = enabledOptions.some((option) => option.value === activeValue) ? activeValue : enabledOptions[0]?.value;
    const select = (nextValue: Value) => {
        if (value === undefined) setInternalValue(nextValue);
        onValueChange?.(nextValue);
    };
    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentValue: Value) => {
        const enabledValues = enabledOptions.map((option) => option.value);
        const currentIndex = enabledValues.indexOf(currentValue);
        if (currentIndex < 0) return;
        let nextIndex = currentIndex;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (currentIndex + 1) % enabledValues.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (currentIndex - 1 + enabledValues.length) % enabledValues.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = enabledValues.length - 1;
        else return;
        event.preventDefault();
        const nextValue = enabledValues[nextIndex];
        select(nextValue);
        optionRefs.current[nextValue]?.focus();
    };

    return (
        <div
            {...props}
            className={cn(styles.segmented, orientation === "vertical" && styles.segmentedVertical, className)}
            data-ocean-component="segmented-control"
            data-orientation={orientation}
            data-disabled={!onValueChange || disabled ? "true" : "false"}
            role="radiogroup"
            aria-label={label}
            aria-orientation={orientation}
        >
            {options.map((option, index) => {
                const selected = option.value === activeValue;
                const optionDisabled = disabled || option.disabled || !onValueChange;
                return (
                    <button
                        key={option.value}
                        id={`${id}-${index}`}
                        ref={(node) => {
                            optionRefs.current[option.value] = node;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={typeof option.label === "string" ? option.label : undefined}
                        aria-describedby={option.description ? `${id}-${index}-description` : undefined}
                        tabIndex={focusValue === option.value ? 0 : -1}
                        disabled={optionDisabled}
                        className={cn(styles.segment, selected && styles.segmentSelected)}
                        onClick={() => select(option.value)}
                        onKeyDown={(event) => handleKeyDown(event, option.value)}
                    >
                        <span className={styles.segmentLabel}>{option.label}</span>
                        {option.description ? (
                            <span id={`${id}-${index}-description`} className={styles.segmentDescription}>
                                {option.description}
                            </span>
                        ) : null}
                    </button>
                );
            })}
        </div>
    );
}

export type OceanPaginationItem = number | "ellipsis";

export type OceanPaginationProps = Omit<HTMLAttributes<HTMLElement>, "onChange"> & {
    currentPage: number;
    totalPages: number;
    onPageChange?: (page: number) => void;
    siblingCount?: number;
    label?: string;
    disabled?: boolean;
};

/** Compact pagination with bounded DOM and explicit page semantics. */
export function OceanPagination({ currentPage, totalPages, onPageChange, siblingCount = 1, label = "分页", disabled = false, className, ...props }: OceanPaginationProps) {
    const safeTotal = Math.max(0, Math.floor(totalPages));
    if (!safeTotal) return null;
    const page = clamp(Math.floor(currentPage), 1, safeTotal);
    const items = buildPaginationItems(page, safeTotal, siblingCount);
    const interactive = Boolean(onPageChange) && !disabled;
    const go = (nextPage: number) => {
        if (interactive && nextPage !== page) onPageChange?.(nextPage);
    };

    return (
        <nav {...props} className={cn(styles.pagination, className)} data-ocean-component="pagination" data-page={page} data-total-pages={safeTotal} aria-label={label}>
            <button type="button" className={styles.pageButton} aria-label="上一页" disabled={!interactive || page <= 1} onClick={() => go(page - 1)}>
                <ChevronLeft aria-hidden="true" />
            </button>
            <span className={styles.pageList}>
                {items.map((item, index) =>
                    item === "ellipsis" ? (
                        <span key={`ellipsis-${index}`} className={styles.ellipsis} aria-hidden="true">
                            <MoreHorizontal />
                        </span>
                    ) : (
                        <button
                            key={item}
                            type="button"
                            className={cn(styles.pageButton, item === page && styles.pageButtonCurrent)}
                            aria-label={`第 ${item} 页`}
                            aria-current={item === page ? "page" : undefined}
                            disabled={!interactive}
                            onClick={() => go(item)}
                        >
                            {item}
                        </button>
                    ),
                )}
            </span>
            <button type="button" className={styles.pageButton} aria-label="下一页" disabled={!interactive || page >= safeTotal} onClick={() => go(page + 1)}>
                <ChevronRight aria-hidden="true" />
            </button>
        </nav>
    );
}

export function buildPaginationItems(currentPage: number, totalPages: number, siblingCount = 1): OceanPaginationItem[] {
    const total = Math.max(0, Math.floor(totalPages));
    if (!total) return [];
    const current = clamp(Math.floor(currentPage), 1, total);
    const siblings = Math.max(0, Math.floor(siblingCount));
    const visibleCount = siblings * 2 + 5;
    if (total <= visibleCount) return Array.from({ length: total }, (_, index) => index + 1);

    const left = Math.max(current - siblings, 2);
    const right = Math.min(current + siblings, total - 1);
    const showLeftEllipsis = left > 2;
    const showRightEllipsis = right < total - 1;
    const items: OceanPaginationItem[] = [1];
    if (showLeftEllipsis) items.push("ellipsis");
    else for (let index = 2; index < left; index += 1) items.push(index);
    for (let index = left; index <= right; index += 1) items.push(index);
    if (showRightEllipsis) items.push("ellipsis");
    else for (let index = right + 1; index < total; index += 1) items.push(index);
    items.push(total);
    return items;
}

function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}
