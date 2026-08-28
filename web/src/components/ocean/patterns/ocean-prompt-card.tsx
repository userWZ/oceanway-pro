"use client";

import { BookOpen, Copy, Eye } from "lucide-react";
import { useId, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";

import { OceanGlareHover } from "../motion/ocean-glare-hover";
import { OceanReveal } from "../motion/ocean-reveal";
import { Badge, Button, MediaFrame, type ButtonVariant, type MediaFrameState } from "@/components/ui";
import { cn } from "@/lib/utils";

import styles from "./ocean-prompt-card.module.css";

export type OceanPromptCardCover = {
    src?: string;
    alt?: string;
    state?: MediaFrameState;
    aspectRatio?: number | string;
};

/** Prompt data prepared by a page adapter; no API DTO, date or URL helpers cross this boundary. */
export type OceanPromptCardItem = {
    id: string;
    title: string;
    content: string;
    cover?: OceanPromptCardCover;
    category?: string;
    tags?: readonly string[];
    updatedLabel?: string;
};

export type OceanPromptCardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
    item: OceanPromptCardItem;
    layout?: "card" | "compact";
    selected?: boolean;
    onOpen?: (item: OceanPromptCardItem) => void;
    onPreview?: (item: OceanPromptCardItem) => void;
    onAction?: (item: OceanPromptCardItem) => void;
    actionLabel?: ReactNode;
    actionAriaLabel?: string;
    actionIcon?: ReactNode;
    actionVariant?: ButtonVariant;
    actionLoading?: boolean;
    extraAction?: ReactNode;
    motion?: boolean;
    disabled?: boolean;
};

/** Reusable prompt card with one view-model, explicit actions and local React Bits motion. */
export function OceanPromptCard({
    item,
    layout = "card",
    selected = false,
    onOpen,
    onPreview,
    onAction,
    actionLabel = "复制提示词",
    actionAriaLabel = "执行提示词操作",
    actionIcon = <Copy aria-hidden="true" />,
    actionVariant = "secondary",
    actionLoading = false,
    extraAction,
    motion = false,
    disabled = false,
    className,
    children,
    ...props
}: OceanPromptCardProps) {
    const titleId = useId();
    const body = (
        <>
            <div className={styles.mediaWrap}>
                <OceanGlareHover className="h-full rounded-none" disabled={!motion || disabled} intensity={0.1}>
                    {item.cover ? (
                        <MediaFrame
                            state={item.cover.state ?? "ready"}
                            kind="image"
                            src={item.cover.src}
                            alt={item.cover.alt ?? item.title}
                            aspectRatio={item.cover.aspectRatio ?? "16 / 10"}
                            mediaLabel={item.title}
                            imageLoading="lazy"
                            imageDecoding="async"
                            fit="cover"
                            className={styles.mediaFrame}
                        />
                    ) : (
                        <div className={styles.coverFallback} role="img" aria-label={item.title}>
                            <BookOpen aria-hidden="true" />
                            <span>{item.title}</span>
                        </div>
                    )}
                </OceanGlareHover>
            </div>
            <div className={styles.copy}>
                <div className={styles.heading}>
                    <h3 id={titleId} className={styles.title}>
                        {item.title}
                    </h3>
                    {item.updatedLabel ? <span className={styles.updated}>{item.updatedLabel}</span> : null}
                </div>
                <p className={styles.content}>{item.content}</p>
                {item.category || item.tags?.length ? (
                    <div className={styles.tags} role="list" aria-label="提示词标签">
                        {item.category ? (
                            <span role="listitem">
                                <Badge>{item.category}</Badge>
                            </span>
                        ) : null}
                        {item.tags?.slice(0, layout === "compact" ? 2 : 4).map((tag, index) => (
                            <span key={`${tag}-${index}`} role="listitem">
                                <Badge>{tag}</Badge>
                            </span>
                        ))}
                    </div>
                ) : null}
            </div>
        </>
    );
    const handleBodyKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (!onOpen || disabled) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onOpen(item);
    };
    const bodyElement = onOpen ? (
        <div className={styles.body} role="button" tabIndex={disabled ? -1 : 0} onClick={() => !disabled && onOpen(item)} onKeyDown={handleBodyKeyDown} aria-label={`打开 ${item.title}`} aria-disabled={disabled || undefined}>
            {body}
        </div>
    ) : (
        <div className={cn(styles.body, styles.bodyStatic)}>{body}</div>
    );
    const hasActions = Boolean(onPreview || onAction || extraAction || children);
    const root = (
        <article
            {...props}
            className={cn(styles.root, layout === "compact" && styles.compact, className)}
            data-ocean-pattern="prompt-card"
            data-prompt-id={item.id}
            data-layout={layout}
            data-selected={selected ? "true" : "false"}
            data-disabled={disabled ? "true" : "false"}
            aria-labelledby={titleId}
        >
            {bodyElement}
            {hasActions ? (
                <div className={styles.actions}>
                    {onPreview ? (
                        <Button variant="ghost" size="icon" aria-label={`预览 ${item.title}`} title={`预览 ${item.title}`} disabled={disabled} onClick={() => onPreview(item)}>
                            <Eye aria-hidden="true" />
                        </Button>
                    ) : null}
                    {onAction ? (
                        <Button variant={actionVariant} size="sm" className={styles.actionButton} leadingIcon={actionIcon} loading={actionLoading} disabled={disabled} aria-label={`${actionAriaLabel} ${item.title}`} onClick={() => onAction(item)}>
                            {actionLabel}
                        </Button>
                    ) : null}
                    {children}
                    {extraAction}
                </div>
            ) : null}
        </article>
    );
    return motion ? (
        <OceanReveal className="min-w-0" distance={8} scale={0.99} disabled={disabled}>
            {root}
        </OceanReveal>
    ) : (
        root
    );
}
