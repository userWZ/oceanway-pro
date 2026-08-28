"use client";

import { useEffect, useId, useState, type ChangeEvent, type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { OceanSegmentedControl, type OceanSegmentOption } from "./ocean-controls";
import { OceanSwitch } from "./ocean-feedback";
import styles from "./ocean-preference-fields.module.css";

export type OceanVideoQualityOption = {
    value: string;
    label: string;
    shortLabel?: string;
};

export type OceanVideoQualityFieldProps = Omit<HTMLAttributes<HTMLDivElement>, "onChange"> & {
    value: string;
    options: readonly OceanVideoQualityOption[];
    onValueChange?: (value: string) => void;
    label?: ReactNode;
    selectionLabel?: string;
    customLabel?: string;
    customPlaceholder?: string;
    customHint?: ReactNode;
    disabled?: boolean;
};

/**
 * Preset-or-custom quality selector extracted from VOZEB's generation form.
 * It owns only local draft text; model support and validation remain with the adapter.
 */
export function OceanVideoQualityField({
    value,
    options,
    onValueChange,
    label = "清晰度",
    selectionLabel = "选择视频清晰度",
    customLabel = "输入自定义视频清晰度",
    customPlaceholder = "例如 2160 或 4K",
    customHint = "建议值可直接选择",
    disabled = false,
    className,
    ...props
}: OceanVideoQualityFieldProps) {
    const customSelected = !options.some((option) => option.value === value);
    const [draft, setDraft] = useState(customSelected ? value : "");
    const interactive = Boolean(onValueChange) && !disabled;
    const segments: readonly OceanSegmentOption<string>[] = options.map((option) => ({
        value: option.value,
        label: option.shortLabel ?? option.label,
        description: option.shortLabel ? option.label : undefined,
    }));

    useEffect(() => {
        setDraft(options.some((option) => option.value === value) ? "" : value);
    }, [options, value]);

    const handleCustomChange = (event: ChangeEvent<HTMLInputElement>) => {
        const next = event.target.value;
        setDraft(next);
        const normalized = normalizeOceanVideoQuality(next);
        if (normalized) onValueChange?.(normalized);
    };

    return (
        <div {...props} className={cn(styles.field, className)} data-ocean-component="video-quality-field" data-custom-selected={customSelected ? "true" : "false"} data-disabled={!interactive ? "true" : "false"}>
            <span className={styles.fieldLabel}>{label}</span>
            <OceanSegmentedControl label={selectionLabel} value={customSelected ? "__ocean_custom__" : value} options={segments} onValueChange={interactive ? onValueChange : undefined} disabled={!interactive} />
            <label className={cn(styles.inputShell, customSelected && styles.inputShellSelected)}>
                <span className={styles.visuallyHidden}>{customLabel}</span>
                <input aria-label={customLabel} value={draft} placeholder={customPlaceholder} disabled={!interactive} onChange={handleCustomChange} className={styles.textInput} />
                {customHint ? <span className={styles.inputHint}>{customHint}</span> : null}
            </label>
        </div>
    );
}

export type OceanSuggestedIntegerOption = {
    value: number;
    label: string;
};

export type OceanSuggestedPositiveIntegerFieldProps = Omit<HTMLAttributes<HTMLDivElement>, "onChange"> & {
    label: ReactNode;
    ariaLabel: string;
    value: number;
    suffix?: ReactNode;
    options: readonly OceanSuggestedIntegerOption[];
    onValueChange?: (value: number) => void;
    customPlaceholder?: string;
    disabled?: boolean;
};

/** Positive safe-integer input with compact presets and an open custom value. */
export function OceanSuggestedPositiveIntegerField({ label, ariaLabel, value, suffix, options, onValueChange, customPlaceholder = "自定义", disabled = false, className, ...props }: OceanSuggestedPositiveIntegerFieldProps) {
    const customSelected = !options.some((option) => option.value === value);
    const [draft, setDraft] = useState(customSelected ? String(value) : "");
    const interactive = Boolean(onValueChange) && !disabled;
    const segments: readonly OceanSegmentOption<string>[] = options.map((option) => ({ value: String(option.value), label: option.label }));

    useEffect(() => {
        setDraft(options.some((option) => option.value === value) ? "" : String(value));
    }, [options, value]);

    const handleCustomChange = (event: ChangeEvent<HTMLInputElement>) => {
        setDraft(event.target.value);
        const normalized = normalizeOceanPositiveInteger(event.target.value);
        if (normalized) onValueChange?.(normalized);
    };

    return (
        <div {...props} className={cn(styles.field, className)} data-ocean-component="suggested-positive-integer-field" data-custom-selected={customSelected ? "true" : "false"} data-disabled={!interactive ? "true" : "false"}>
            <span className={styles.fieldLabel}>{label}</span>
            <div className={styles.suggestedGrid}>
                <OceanSegmentedControl
                    className={styles.suggestedSegments}
                    label={`${ariaLabel}建议值`}
                    value={customSelected ? "__ocean_custom__" : String(value)}
                    options={segments}
                    onValueChange={interactive ? (next) => onValueChange?.(Number(next)) : undefined}
                    disabled={!interactive}
                />
                <OceanNumberInput ariaLabel={ariaLabel} value={draft} suffix={suffix} placeholder={customPlaceholder} selected={customSelected} integer disabled={!interactive} onChange={handleCustomChange} />
            </div>
        </div>
    );
}

export type OceanPositiveNumberFieldProps = Omit<HTMLAttributes<HTMLLabelElement>, "onChange"> & {
    label: ReactNode;
    ariaLabel: string;
    value: number;
    suffix?: ReactNode;
    onValueChange?: (value: number) => void;
    min?: number;
    step?: number | "any";
    disabled?: boolean;
};

/** Open positive-number field for visual preferences, never for money or ledger values. */
export function OceanPositiveNumberField({ label, ariaLabel, value, suffix, onValueChange, min = 0, step = "any", disabled = false, className, ...props }: OceanPositiveNumberFieldProps) {
    const [draft, setDraft] = useState(String(value));
    const interactive = Boolean(onValueChange) && !disabled;

    useEffect(() => {
        setDraft(String(value));
    }, [value]);

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        setDraft(event.target.value);
        const normalized = normalizeOceanPositiveNumber(event.target.value);
        if (normalized) onValueChange?.(normalized);
    };

    return (
        <label {...props} className={cn(styles.numberField, className)} data-ocean-component="positive-number-field" data-disabled={!interactive ? "true" : "false"}>
            <span className={styles.fieldLabel}>{label}</span>
            <OceanNumberInput ariaLabel={ariaLabel} value={draft} suffix={suffix} min={min} step={step} disabled={!interactive} onChange={handleChange} />
        </label>
    );
}

export type OceanSwitchPreferenceProps = {
    label: ReactNode;
    description?: ReactNode;
    checked: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    className?: string;
};

/** Compact preference row that delegates all switch semantics to OceanSwitch. */
export function OceanSwitchPreference({ label, description, checked, onCheckedChange, disabled = false, className }: OceanSwitchPreferenceProps) {
    return (
        <div className={styles.switchPreferenceRow} data-ocean-component="switch-preference" data-disabled={disabled || !onCheckedChange ? "true" : "false"}>
            <OceanSwitch className={cn(styles.switchPreference, className)} label={label} description={description} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled || !onCheckedChange} />
        </div>
    );
}

export function normalizeOceanVideoQuality(value: unknown) {
    return typeof value === "string" ? value.trim() : "";
}

export function normalizeOceanPositiveInteger(value: unknown) {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 0;
}

export function normalizeOceanPositiveNumber(value: unknown) {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

type OceanNumberInputProps = {
    ariaLabel: string;
    value: string;
    suffix?: ReactNode;
    placeholder?: string;
    selected?: boolean;
    integer?: boolean;
    min?: number;
    step?: number | "any";
    disabled?: boolean;
    onChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

function OceanNumberInput({ ariaLabel, value, suffix, placeholder, selected = false, integer = false, min = 0, step = "any", disabled = false, onChange }: OceanNumberInputProps) {
    const id = `ocean-number-${useId().replace(/:/g, "")}`;
    return (
        <span className={cn(styles.numberInputShell, selected && styles.inputShellSelected)} data-selected={selected ? "true" : "false"}>
            <input
                id={id}
                aria-label={ariaLabel}
                className={styles.numberInput}
                type="number"
                inputMode={integer ? "numeric" : "decimal"}
                min={min}
                step={integer ? 1 : step}
                value={value}
                placeholder={placeholder}
                disabled={disabled}
                onChange={onChange}
            />
            {suffix ? <span className={styles.suffix}>{suffix}</span> : null}
        </span>
    );
}
