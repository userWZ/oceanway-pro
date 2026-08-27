"use client";

import { AudioLines, Image as ImageIcon, Sparkles, Video, type LucideIcon } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

export type OceanCapability = "agent" | "image" | "video" | "audio";

export type OceanCapabilityOption = {
    id: OceanCapability;
    label: string;
    description?: string;
    icon: LucideIcon;
    disabled?: boolean;
};

export const OCEAN_CAPABILITY_OPTIONS: readonly OceanCapabilityOption[] = [
    { id: "agent", label: "Agent", description: "智能编排", icon: Sparkles },
    { id: "image", label: "图片", description: "视觉生成", icon: ImageIcon },
    { id: "video", label: "视频", description: "镜头与动画", icon: Video },
    { id: "audio", label: "音频", description: "旁白与声音", icon: AudioLines },
];

export type OceanCapabilityToolbarProps = {
    value: OceanCapability;
    options?: readonly OceanCapabilityOption[];
    onChange?: (value: OceanCapability) => void;
    disabled?: boolean;
    className?: string;
};

export function OceanCapabilityToolbar({ value, options = OCEAN_CAPABILITY_OPTIONS, onChange, disabled = false, className }: OceanCapabilityToolbarProps) {
    const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    // A controlled toolbar without a change boundary is a preview, not an
    // actionable control. Keep the selected visual state readable while
    // preventing keyboard/click affordances from silently doing nothing.
    const enabledOptions = options.filter((option) => Boolean(onChange) && !disabled && !option.disabled);
    const rovingValue = enabledOptions.some((option) => option.id === value) ? value : enabledOptions[0]?.id;

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentId: OceanCapability) => {
        const enabledIds = enabledOptions.map((option) => option.id);
        const currentIndex = enabledIds.indexOf(currentId);
        if (currentIndex < 0) return;

        let nextIndex = currentIndex;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (currentIndex + 1) % enabledIds.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (currentIndex - 1 + enabledIds.length) % enabledIds.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = enabledIds.length - 1;
        else return;

        event.preventDefault();
        const nextId = enabledIds[nextIndex];
        onChange?.(nextId);
        optionRefs.current[nextId]?.focus();
    };

    return (
        <div
            className={cn("flex min-w-0 gap-1 overflow-x-auto rounded-[16px] border border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-glass-subtle)] p-1", className)}
            role="radiogroup"
            aria-orientation="horizontal"
            aria-label="创作能力"
            data-ocean-pattern="capability-toolbar"
        >
            {options.map((option) => {
                const Icon = option.icon;
                const selected = value === option.id;
                return (
                    <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={option.description ? `${option.label} · ${option.description}` : option.label}
                        disabled={disabled || option.disabled || !onChange}
                        tabIndex={rovingValue === option.id ? 0 : -1}
                        onClick={() => onChange?.(option.id)}
                        onKeyDown={(event) => handleKeyDown(event, option.id)}
                        ref={(node) => {
                            optionRefs.current[option.id] = node;
                        }}
                        className={cn(
                            "group inline-flex min-h-9 shrink-0 items-center gap-2 rounded-[12px] px-3 text-xs font-medium text-[var(--ocean-air-text-muted)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ocean-air-focus)_30%,transparent)] disabled:cursor-not-allowed disabled:opacity-45",
                            selected && "bg-[color-mix(in_srgb,var(--ocean-air-surface)_82%,transparent)] text-[var(--ocean-air-text)] shadow-[0_2px_8px_var(--ocean-air-shadow-soft)]",
                        )}
                    >
                        <Icon className={cn("size-4", selected ? "text-[var(--ocean-air-primary)]" : "text-[var(--ocean-air-text-quiet)] group-hover:text-[var(--ocean-air-text-muted)]")} aria-hidden="true" />
                        <span>{option.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
