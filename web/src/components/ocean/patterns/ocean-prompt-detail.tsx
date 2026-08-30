"use client";

import { BookOpen, Copy, FolderPlus } from "lucide-react";
import { useId, type HTMLAttributes, type ReactNode } from "react";

import { OceanGlareHover } from "../motion/ocean-glare-hover";
import { OceanReveal } from "../motion/ocean-reveal";
import { Badge, Button, MediaFrame, type ButtonVariant } from "@/components/ui";
import { cn } from "@/lib/utils";

import type { OceanPromptCardItem } from "./ocean-prompt-card";
import styles from "./ocean-prompt-detail.module.css";

export type OceanPromptDetailItem = OceanPromptCardItem & {
    createdLabel?: string;
    sourceLabel?: string;
};

export type OceanPromptDetailProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
    prompt: OceanPromptDetailItem;
    onAction?: (prompt: OceanPromptDetailItem) => void;
    actionLabel?: ReactNode;
    actionAriaLabel?: string;
    actionIcon?: ReactNode;
    actionVariant?: ButtonVariant;
    onSave?: (prompt: OceanPromptDetailItem) => void;
    saveLabel?: ReactNode;
    saveIcon?: ReactNode;
    actions?: ReactNode;
    motion?: boolean;
    disabled?: boolean;
};

/** Detail surface only; modal lifecycle, clipboard and persistence stay outside. */
export function OceanPromptDetail({
    prompt,
    onAction,
    actionLabel = "复制提示词",
    actionAriaLabel = "复制提示词",
    actionIcon = <Copy aria-hidden="true" />,
    actionVariant = "primary",
    onSave,
    saveLabel = "加入我的素材",
    saveIcon = <FolderPlus aria-hidden="true" />,
    actions,
    motion = false,
    disabled = false,
    className,
    ...props
}: OceanPromptDetailProps) {
    const titleId = useId();
    const cover = prompt.cover ? (
        <MediaFrame
            state={prompt.cover.state ?? "ready"}
            kind="image"
            src={prompt.cover.src}
            alt={prompt.cover.alt ?? prompt.title}
            aspectRatio={prompt.cover.aspectRatio ?? "4 / 3"}
            mediaLabel={prompt.title}
            imageLoading="lazy"
            imageDecoding="async"
            fit="contain"
            className={styles.mediaFrame}
        />
    ) : (
        <div className={styles.coverFallback} role="img" aria-label={prompt.title}>
            <BookOpen aria-hidden="true" />
            <span>{prompt.title}</span>
        </div>
    );
    const root = (
        <article {...props} className={cn(styles.root, className)} data-ocean-pattern="prompt-detail" data-prompt-id={prompt.id} data-disabled={disabled ? "true" : "false"} aria-labelledby={titleId}>
            <div className={styles.layout}>
                <div className={styles.mediaWrap}>
                    <OceanGlareHover className="rounded-[16px]" disabled={!motion || disabled} intensity={0.08}>
                        {cover}
                    </OceanGlareHover>
                </div>
                <div className={styles.copy}>
                    <div className={styles.heading}>
                        <h3 id={titleId} className={styles.title}>
                            {prompt.title}
                        </h3>
                        {prompt.sourceLabel ? <span className={styles.source}>{prompt.sourceLabel}</span> : null}
                    </div>
                    {prompt.category || prompt.tags?.length ? (
                        <div className={styles.tags} role="list" aria-label="提示词标签">
                            {prompt.category ? (
                                <span role="listitem">
                                    <Badge>{prompt.category}</Badge>
                                </span>
                            ) : null}
                            {prompt.tags?.map((tag, index) => (
                                <span key={`${tag}-${index}`} role="listitem">
                                    <Badge>{tag}</Badge>
                                </span>
                            ))}
                        </div>
                    ) : null}
                    <div className={styles.content} role="region" aria-label={`${prompt.title} 提示词正文`} tabIndex={0}>
                        {prompt.content}
                    </div>
                    {prompt.createdLabel || prompt.updatedLabel ? (
                        <div className={styles.meta}>
                            {prompt.createdLabel ? <span>创建：{prompt.createdLabel}</span> : null}
                            {prompt.updatedLabel ? <span>更新：{prompt.updatedLabel}</span> : null}
                        </div>
                    ) : null}
                </div>
            </div>
            {onAction || onSave || actions ? (
                <div className={styles.actions}>
                    {onAction ? (
                        <Button variant={actionVariant} size="sm" leadingIcon={actionIcon} disabled={disabled} aria-label={`${actionAriaLabel} ${prompt.title}`} onClick={() => onAction(prompt)}>
                            {actionLabel}
                        </Button>
                    ) : null}
                    {onSave ? (
                        <Button variant="secondary" size="sm" leadingIcon={saveIcon} disabled={disabled} onClick={() => onSave(prompt)}>
                            {saveLabel}
                        </Button>
                    ) : null}
                    {actions}
                </div>
            ) : null}
        </article>
    );
    return motion ? (
        <OceanReveal className="min-w-0" distance={9} scale={0.99} disabled={disabled}>
            {root}
        </OceanReveal>
    ) : (
        root
    );
}
