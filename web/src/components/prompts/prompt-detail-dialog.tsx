"use client";

import { Copy, FolderPlus } from "lucide-react";
import { OceanDialog } from "@/components/ocean";
import { Button } from "@/components/ui";

import { LazyMediaImage } from "@/components/media/lazy-media-image";
import { imagePreviewUrl } from "@/lib/media-image-url";
import { formatPromptDate, type Prompt } from "@/services/api/prompts";

import styles from "./prompt-detail-dialog.module.css";

export function PromptDetailDialog({ prompt, previewUrl, onClose, onCopy, onSaveAsset }: { prompt: Prompt | null; previewUrl?: string; onClose: () => void; onCopy: (prompt: string) => void; onSaveAsset?: (prompt: Prompt) => void }) {
    return (
        <OceanDialog title={prompt?.title} open={Boolean(prompt)} onCancel={onClose} footer={null} width={1000} centered destroyOnHidden className={styles.dialog}>
            {prompt ? (
                <div className={styles.body} data-ocean-pattern="prompt-detail">
                    <div className={styles.mediaColumn}>
                        <div className={styles.mediaFrame}>
                            {prompt.coverUrl ? (
                                <LazyMediaImage src={imagePreviewUrl(prompt.coverUrl, 960)} placeholderSrc={previewUrl} loading="eager" alt={prompt.title} containerClassName="h-full w-full" imageClassName={styles.mediaImage} />
                            ) : (
                                <div className={styles.mediaPlaceholder}>{prompt.title}</div>
                            )}
                        </div>
                    </div>
                    <div className={styles.copy}>
                        {prompt.tags.length ? (
                            <div className={styles.tags} aria-label="提示词标签">
                                {prompt.tags.map((tag) => (
                                    <span key={tag} className={styles.tag}>
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        ) : null}
                        <p className={styles.promptText}>{prompt.prompt}</p>
                        <div className={styles.dates}>
                            创建：{formatPromptDate(prompt.createdAt)} · 更新：{formatPromptDate(prompt.updatedAt)}
                        </div>
                        <div className={styles.actions}>
                            <Button variant="primary" size="md" leadingIcon={<Copy className="size-4" />} onClick={() => onCopy(prompt.prompt)}>
                                复制提示词
                            </Button>
                            {onSaveAsset ? (
                                <Button variant="secondary" size="md" leadingIcon={<FolderPlus className="size-4" />} onClick={() => onSaveAsset(prompt)}>
                                    加入我的素材
                                </Button>
                            ) : null}
                        </div>
                    </div>
                </div>
            ) : null}
        </OceanDialog>
    );
}
