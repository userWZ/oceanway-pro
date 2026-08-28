"use client";

import { Copy } from "lucide-react";
import type { ReactNode } from "react";

import { OceanContentCard } from "@/components/ocean";
import { Button } from "@/components/ui";
import { LazyMediaImage } from "@/components/media/lazy-media-image";
import { imagePreviewUrl } from "@/lib/media-image-url";
import { formatPromptDate, type Prompt } from "@/services/api/prompts";

import styles from "./prompt-card.module.css";

export function PromptCard({
    item,
    onOpen,
    onCopy,
    actionLabel = "复制",
    actionIcon = <Copy className="size-3.5" />,
    actionType = "text",
    extraAction,
}: {
    item: Prompt;
    onOpen: (previewUrl?: string) => void;
    onCopy: () => void;
    actionLabel?: string;
    actionIcon?: ReactNode;
    actionType?: "text" | "primary";
    extraAction?: ReactNode;
}) {
    const previewUrl = item.coverUrl ? imagePreviewUrl(item.coverUrl, 640) : undefined;
    const visibleTags = item.tags.slice(0, 3);
    const media = (
        <div className={styles.mediaFrame}>
            {previewUrl ? <LazyMediaImage src={previewUrl} alt={item.title} containerClassName={styles.mediaImageContainer} imageClassName={styles.mediaImage} /> : <span className={styles.mediaPlaceholder}>{item.title}</span>}
        </div>
    );
    const meta = (
        <span className={styles.meta}>
            {item.category ? <span className={styles.category}>{item.category}</span> : null}
            <span className={styles.date}>{formatPromptDate(item.updatedAt)}</span>
            {visibleTags.length ? (
                <span className={styles.tagRail} aria-label="提示词标签">
                    {visibleTags.map((tag) => (
                        <span key={tag} className={styles.tag}>
                            {tag}
                        </span>
                    ))}
                    {item.tags.length > visibleTags.length ? <span className={styles.tag}>+{item.tags.length - visibleTags.length}</span> : null}
                </span>
            ) : null}
        </span>
    );
    const actions = (
        <div className={styles.actions} aria-label={`${item.title} 操作`}>
            <Button variant={actionType === "primary" ? "primary" : "secondary"} size="sm" leadingIcon={actionIcon} onClick={onCopy}>
                {actionLabel}
            </Button>
            {extraAction ? <span className={styles.extraAction}>{extraAction}</span> : null}
        </div>
    );

    return (
        <OceanContentCard
            className={styles.card}
            title={<span aria-label={`查看 ${item.title}`}>{item.title}</span>}
            description={item.prompt}
            meta={meta}
            media={media}
            action={actions}
            interactive
            onOpen={() => onOpen(previewUrl)}
            data-ocean-pattern="prompt-card"
            data-prompt-id={item.id}
        />
    );
}
