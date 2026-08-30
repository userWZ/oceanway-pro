"use client";

import { Button } from "antd";
import { ArrowLeftRight, ImagePlus, Upload, X } from "lucide-react";
import { useState } from "react";

import type { CreativeAsset } from "@/lib/creative-runtime-contract";
import { imagePreviewUrl } from "@/lib/media-image-url";
import type { CreativeVideoReferenceMode, VideoReferenceRole } from "@/lib/video-reference-contract";
import { cn } from "@/lib/utils";
import { OceanPopover } from "@/components/ocean";

import styles from "../create-page.module.css";

type FrameRole = Extract<VideoReferenceRole, "first_frame" | "last_frame">;
type FramePopoverPlacement = "topLeft" | "topRight" | "bottomLeft" | "bottomRight";

export function CreativeVideoFrameControls({
    mode,
    images,
    firstFrameAssetId,
    lastFrameAssetId,
    uploading,
    placement,
    onSelect,
    onUpload,
    onRemove,
}: {
    mode: CreativeVideoReferenceMode;
    images: CreativeAsset[];
    firstFrameAssetId?: string;
    lastFrameAssetId?: string;
    uploading: boolean;
    placement: "topLeft" | "bottomLeft";
    onSelect: (role: FrameRole, assetId: string) => void;
    onUpload: (role: FrameRole) => void;
    onRemove: (role: FrameRole) => void;
}) {
    if (mode === "reference") return null;
    return (
        <div className="flex shrink-0 items-start gap-1" aria-label={mode === "first_last" ? "视频首尾帧" : "视频首帧"} data-testid="creative-video-frame-controls">
            <FrameSlot role="first_frame" label="首帧" assetId={firstFrameAssetId} images={images} uploading={uploading} placement={placement === "bottomLeft" ? "bottomLeft" : "topLeft"} onSelect={onSelect} onUpload={onUpload} onRemove={onRemove} />
            {mode === "first_last" ? (
                <>
                    <ArrowLeftRight className={cn("mt-7 size-3.5 shrink-0", styles.quietText)} aria-hidden="true" />
                    <FrameSlot
                        role="last_frame"
                        label="尾帧"
                        assetId={lastFrameAssetId}
                        images={images}
                        uploading={uploading}
                        placement={placement === "bottomLeft" ? "bottomRight" : "topRight"}
                        onSelect={onSelect}
                        onUpload={onUpload}
                        onRemove={onRemove}
                    />
                </>
            ) : null}
        </div>
    );
}

function FrameSlot({
    role,
    label,
    assetId,
    images,
    uploading,
    placement,
    onSelect,
    onUpload,
    onRemove,
}: {
    role: FrameRole;
    label: string;
    assetId?: string;
    images: CreativeAsset[];
    uploading: boolean;
    placement: FramePopoverPlacement;
    onSelect: (role: FrameRole, assetId: string) => void;
    onUpload: (role: FrameRole) => void;
    onRemove: (role: FrameRole) => void;
}) {
    const [open, setOpen] = useState(false);
    const asset = images.find((item) => item.id === assetId);
    const url = assetUrl(asset);
    return (
        <div className="relative h-16 w-14 shrink-0">
            <OceanPopover
                trigger="click"
                placement={placement}
                arrow={false}
                destroyOnHidden
                open={open}
                onOpenChange={setOpen}
                autoAdjustOverflow={{ adjustX: 1, adjustY: 1 }}
                styles={{ container: { padding: 0, borderRadius: 16, overflow: "hidden" } }}
                content={
                    <div className={cn("hide-scrollbar w-[min(20rem,calc(100vw-24px))] max-w-full overflow-x-hidden rounded-2xl py-1", styles.popoverSurface)}>
                        <p className={cn("px-2 pb-2 text-xs font-semibold", styles.neutralText)}>选择{label}图片</p>
                        <div className="hide-scrollbar grid max-h-[min(13rem,calc(100dvh-7rem))] grid-cols-3 gap-1.5 overflow-y-auto px-1.5">
                            {images.map((item) => {
                                const itemUrl = assetUrl(item);
                                const selected = item.id === assetId;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        disabled={!itemUrl}
                                        data-selected={selected ? "true" : "false"}
                                        className={cn("relative aspect-square min-w-0 overflow-hidden rounded-xl border-2 transition disabled:opacity-40", styles.mediaTile, selected && styles.assetSelected)}
                                        onClick={() => {
                                            onSelect(role, item.id);
                                            setOpen(false);
                                        }}
                                        aria-label={`设为${label}：${item.title}`}
                                    >
                                        {itemUrl ? <img src={imagePreviewUrl(itemUrl, 320)} alt="" className="size-full object-cover" /> : <ImagePlus className={cn("absolute inset-0 m-auto size-4", styles.quietText)} />}
                                    </button>
                                );
                            })}
                        </div>
                        {!images.length ? <p className={cn("px-2 py-4 text-center text-xs", styles.quietText)}>本轮还没有图片素材</p> : null}
                        <Button
                            type="text"
                            block
                            className={cn("mt-2 !h-9 !justify-start !rounded-xl !px-2 !text-xs", styles.glassControl)}
                            icon={<Upload className="size-3.5" />}
                            loading={uploading}
                            onClick={() => {
                                setOpen(false);
                                onUpload(role);
                            }}
                        >
                            上传新图片
                        </Button>
                    </div>
                }
            >
                <button type="button" data-selected={asset ? "true" : "false"} className={cn("relative grid size-14 place-items-center overflow-hidden", styles.frameSlot)} aria-label={asset ? `更换视频${label}` : `添加视频${label}`}>
                    {url ? (
                        <img src={imagePreviewUrl(url, 320)} alt={asset?.title || label} className="size-full object-cover" />
                    ) : (
                        <span className={cn("grid size-full place-items-center", styles.mediaFallback)}>
                            <ImagePlus className="size-5" />
                        </span>
                    )}
                    <span className={cn("absolute inset-x-0 bottom-0 rounded-b-[15px] px-1 py-0.5 text-center text-[9px] font-medium", styles.mediaOverlay)}>{asset ? label : `添加${label}`}</span>
                </button>
            </OceanPopover>
            {asset ? (
                <button type="button" className={styles.frameRemove} onClick={() => onRemove(role)} aria-label={`移除视频${label}`}>
                    <X className="size-3.5" />
                </button>
            ) : null}
        </div>
    );
}

function assetUrl(asset: CreativeAsset | undefined) {
    return asset?.serverUrl || asset?.remoteUrl || "";
}
