"use client";

import { AudioLines, Copy, Download, FileText, Film, ImageIcon, PencilLine, Share2, Trash2 } from "lucide-react";
import { Image, Typography } from "antd";

import { OceanContentCard, OceanDialog, OceanUtilityControl } from "@/components/ocean";
import { formatBytes } from "@/lib/image-utils";
import { imagePreviewUrl } from "@/lib/media-image-url";
import type { Asset } from "@/stores/use-asset-store";

import styles from "./asset-elements.module.css";

export function AssetCard({
    asset,
    onOpen,
    onEdit,
    onCopy,
    onDownload,
    onDelete,
    onPublish,
}: {
    asset: Asset;
    onOpen: () => void;
    onEdit: () => void;
    onCopy: (asset: Asset) => void;
    onDownload: (asset: Asset) => void;
    onDelete: () => void;
    onPublish?: () => void;
}) {
    const cover = asset.coverUrl || (asset.kind === "image" ? asset.data.dataUrl : "");
    const summary = assetSummary(asset);
    const action = (label: string) => `${label} ${asset.title}`;
    const tags = (asset.tags || []).slice(0, 2);
    const meta = (
        <span className={styles.meta}>
            <span className={styles.source}>{asset.source || assetKindLabel(asset.kind)}</span>
            {tags.length ? (
                <span className={styles.tags} aria-label="素材标签">
                    {tags.map((tag) => (
                        <span key={tag} className={styles.tag}>
                            {tag}
                        </span>
                    ))}
                    {asset.tags.length > tags.length ? <span className={styles.tagMore}>+{asset.tags.length - tags.length}</span> : null}
                </span>
            ) : asset.note ? (
                <span className={styles.source}>{asset.note}</span>
            ) : null}
        </span>
    );
    const media = (
        <div className={styles.media} data-asset-kind={asset.kind}>
            {cover ? (
                <img src={imagePreviewUrl(cover, 800)} alt={asset.title} className={styles.mediaImage} />
            ) : (
                <span className={styles.mediaPlaceholder}>
                    <span className={styles.placeholderIcon}>{assetKindIcon(asset.kind)}</span>
                    <span className={styles.placeholderCopy}>{asset.kind === "text" ? asset.data.content : "暂无封面"}</span>
                </span>
            )}
            <span className={styles.kindBadge}>
                {assetKindIcon(asset.kind)}
                <span>{assetKindLabel(asset.kind)}</span>
            </span>
        </div>
    );
    const actions = (
        <div className={styles.actions} aria-label={`${asset.title} 操作`}>
            {asset.kind !== "video" ? <OceanUtilityControl icon={<PencilLine />} aria-label={action("编辑")} title={action("编辑")} onClick={onEdit} /> : null}
            {asset.kind === "text" ? (
                <OceanUtilityControl icon={<Copy />} aria-label={action("复制")} title={action("复制")} onClick={() => void onCopy(asset)} />
            ) : (
                <OceanUtilityControl icon={<Download />} aria-label={action("下载")} title={action("下载")} onClick={() => onDownload(asset)} />
            )}
            {onPublish ? <OceanUtilityControl icon={<Share2 />} aria-label={action("发布")} title={action("发布作品")} onClick={onPublish} /> : null}
            <OceanUtilityControl icon={<Trash2 />} aria-label={action("删除")} title={action("删除")} onClick={onDelete} />
        </div>
    );

    return <OceanContentCard className={styles.card} title={<span aria-label={`查看 ${asset.title}`}>{asset.title}</span>} description={summary} meta={meta} media={media} action={actions} interactive onOpen={onOpen} data-ocean-pattern="asset-card" />;
}

export function AssetPreviewModal({ asset, onClose, onCopy, onDownload }: { asset: Asset | null; onClose: () => void; onCopy: (asset: Asset) => void; onDownload: (asset: Asset) => void }) {
    const cover = asset ? asset.coverUrl || (asset.kind === "image" ? asset.data.dataUrl : "") : "";
    return (
        <OceanDialog title="素材详情" open={Boolean(asset)} width={760} centered footer={null} onCancel={onClose} destroyOnHidden className={styles.previewDialog}>
            {asset ? (
                <div className={styles.previewBody}>
                    {cover ? (
                        <Image src={imagePreviewUrl(cover, 960)} alt={asset.title} className={styles.previewImage} preview={{ src: imagePreviewUrl(cover, 1920) }} />
                    ) : (
                        <div className={styles.previewText}>{asset.kind === "text" ? asset.data.content : "暂无封面"}</div>
                    )}
                    <div className={styles.previewHeading}>
                        <Typography.Title level={4} className="!mb-0 !text-[var(--ocean-air-text)]">
                            {asset.title}
                        </Typography.Title>
                        <div className={styles.previewTags} aria-label="素材标签">
                            <span className={styles.previewTag}>{assetKindLabel(asset.kind)}</span>
                            {(asset.tags || []).map((tag) => (
                                <span key={tag} className={styles.previewTag}>
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div className={styles.previewPanel}>
                        <Typography.Text className={styles.previewLabel}>内容</Typography.Text>
                        {asset.kind === "text" ? (
                            <Typography.Paragraph className="!mb-0 !mt-2 !whitespace-pre-wrap !text-[var(--ocean-air-text-muted)]">{asset.data.content}</Typography.Paragraph>
                        ) : asset.kind === "video" ? (
                            <video src={asset.data.url} controls className={styles.previewVideo} />
                        ) : asset.kind === "audio" ? (
                            <audio src={asset.data.url} controls className={styles.previewAudio} />
                        ) : (
                            <Typography.Text className={styles.previewMeta}>
                                {asset.data.width}x{asset.data.height} · {formatBytes(asset.data.bytes)} · {asset.data.mimeType}
                            </Typography.Text>
                        )}
                    </div>
                    {asset.note ? (
                        <div className={styles.previewNote}>
                            <Typography.Text className={styles.previewLabel}>备注</Typography.Text>
                            <Typography.Paragraph className={styles.previewNoteText}>{asset.note}</Typography.Paragraph>
                        </div>
                    ) : null}
                    <div className={styles.previewActions}>
                        {asset.kind === "text" ? <OceanUtilityControl icon={<Copy />} label="复制文本" aria-label={`复制 ${asset.title}`} onClick={() => onCopy(asset)} /> : null}
                        {asset.kind !== "text" ? (
                            <OceanUtilityControl icon={<Download />} label={asset.kind === "video" ? "下载视频" : asset.kind === "audio" ? "下载音频" : "下载图片"} aria-label={`下载 ${asset.title}`} onClick={() => onDownload(asset)} />
                        ) : null}
                    </div>
                </div>
            ) : null}
        </OceanDialog>
    );
}

export function assetSummary(asset: Asset) {
    if (asset.kind === "text") return asset.data.content;
    if (asset.kind === "audio") return `${formatDuration(asset.data.durationMs)} · ${formatBytes(asset.data.bytes)} · ${asset.data.mimeType}`;
    return `${asset.data.width}x${asset.data.height} · ${formatBytes(asset.data.bytes)} · ${asset.data.mimeType}`;
}

export function assetSearchText(asset: Asset) {
    return [asset.title, asset.source || "", asset.note || "", (asset.tags || []).join(" "), asset.kind === "text" ? asset.data.content : asset.data.mimeType].join(" ").toLowerCase();
}

function assetKindLabel(kind: Asset["kind"]) {
    return kind === "image" ? "图片" : kind === "video" ? "视频" : kind === "audio" ? "音频" : "文本";
}

function assetKindIcon(kind: Asset["kind"]) {
    const className = "size-3.5";
    if (kind === "image") return <ImageIcon className={className} />;
    if (kind === "video") return <Film className={className} />;
    if (kind === "audio") return <AudioLines className={className} />;
    return <FileText className={className} />;
}

function formatDuration(durationMs?: number) {
    if (!durationMs) return "未知时长";
    const seconds = Math.max(1, Math.round(durationMs / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
