"use client";

import { ArrowUp, Settings2 } from "lucide-react";
import { type ReactNode } from "react";

import { Button, Field, Input } from "@/components/ui";
import { cn } from "@/lib/utils";

export type OceanGenerationField = {
    id: string;
    label: string;
    value: string;
    hint?: string;
    options?: readonly { value: string; label: string }[];
};

export type OceanMediaGenerationPanelProps = {
    capability: "image" | "video" | "audio";
    fields: readonly OceanGenerationField[];
    onChange?: (id: string, value: string) => void;
    onSubmit?: () => void;
    busy?: boolean;
    title?: ReactNode;
    className?: string;
};

/** Capability-driven settings shell. Field normalization and model limits remain outside this component. */
export function OceanMediaGenerationPanel({ capability, fields, onChange, onSubmit, busy = false, title = "生成偏好", className }: OceanMediaGenerationPanelProps) {
    return (
        <section
            className={cn("grid min-w-0 gap-4 rounded-[24px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_34%,transparent)] p-4", className)}
            data-ocean-pattern="media-generation-panel"
            data-capability={capability}
        >
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-[11px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-primary)]">
                        <Settings2 className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-[var(--ocean-air-text)]">{title}</h3>
                        <p className="mt-0.5 text-[11px] text-[var(--ocean-air-text-quiet)]">{capability} · 由页面注入字段</p>
                    </div>
                </div>
                <span className="text-[10px] text-[var(--ocean-air-text-quiet)]">{fields.length} 项</span>
            </div>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                {fields.map((field) =>
                    field.options?.length ? (
                        <fieldset key={field.id} className="grid min-w-0 gap-1.5">
                            <legend className="text-xs font-medium text-[var(--ocean-air-text)]">{field.label}</legend>
                            <div className="flex min-w-0 flex-wrap gap-1.5">
                                {field.options.map((option) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        className={cn(
                                            "min-h-8 rounded-[11px] border px-2.5 text-[11px] text-[var(--ocean-air-text-muted)] transition-colors hover:border-[var(--ocean-glass-control-edge-strong)]",
                                            field.value === option.value && "border-[var(--ocean-air-primary)]/35 bg-[color-mix(in_srgb,var(--ocean-air-primary)_8%,transparent)] text-[var(--ocean-air-text)]",
                                        )}
                                        onClick={() => onChange?.(field.id, option.value)}
                                        aria-pressed={field.value === option.value}
                                        disabled={busy || !onChange}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                            {field.hint ? <p className="text-[11px] leading-4 text-[var(--ocean-air-text-quiet)]">{field.hint}</p> : null}
                        </fieldset>
                    ) : (
                        <Field key={field.id} label={field.label} hint={field.hint} htmlFor={`generation-${field.id}`}>
                            <Input id={`generation-${field.id}`} value={field.value} readOnly={!onChange} disabled={busy} onChange={(event) => onChange?.(field.id, event.target.value)} />
                        </Field>
                    ),
                )}
            </div>
            <div className="flex justify-end border-t border-[var(--ocean-glass-divider)] pt-3">
                <Button variant="primary" size="sm" loading={busy} disabled={!onSubmit} trailingIcon={<ArrowUp />} onClick={onSubmit}>
                    开始生成
                </Button>
            </div>
        </section>
    );
}
