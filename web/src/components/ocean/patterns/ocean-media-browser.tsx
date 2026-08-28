"use client";

import { FileText, Film, Image as ImageIcon, Music2 } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";

import { OceanAnimatedList } from "../motion/ocean-animated-list";
import { OceanGlareHover } from "../motion/ocean-glare-hover";
import { OceanReveal } from "../motion/ocean-reveal";
import { MediaFrame, type MediaFrameKind, type MediaFrameState } from "@/components/ui";
import { cn } from "@/lib/utils";

import styles from "./ocean-media-browser.module.css";

export type OceanMediaBrowserItem = {
    /** Stable and unique within `items`; used for active selection and roving focus. */
    id: string;
    kind: MediaFrameKind;
    src?: string;
    thumbnailSrc?: string;
    poster?: string;
    alt?: string;
    label?: string;
    aspectRatio?: number | string;
    state?: MediaFrameState;
};

export type OceanMediaBrowserState = "empty" | "loading" | "ready" | "error";

export type OceanMediaBrowserProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
    items: readonly OceanMediaBrowserItem[];
    activeId?: string;
    defaultActiveId?: string;
    onActiveChange?: (item: OceanMediaBrowserItem) => void;
    title?: ReactNode;
    ariaLabel?: string;
    compact?: boolean;
    controls?: boolean;
    state?: OceanMediaBrowserState;
    emptyLabel?: ReactNode;
    /** Motion is opt-in so a collection does not unexpectedly animate on mount. */
    motion?: boolean;
    disabled?: boolean;
};

/** Responsive image/video/audio/document rail; URL ownership and download stay in the adapter. */
export function OceanMediaBrowser({
    items,
    activeId,
    defaultActiveId,
    onActiveChange,
    title,
    ariaLabel = "媒体浏览器",
    compact = false,
    controls = true,
    state,
    emptyLabel = "暂无可展示的媒体",
    motion = false,
    disabled = false,
    className,
    "aria-label": ariaLabelProp,
    "aria-labelledby": ariaLabelledByProp,
    ...props
}: OceanMediaBrowserProps) {
    const titleId = useId();
    const labelledBy = ariaLabelledByProp ?? (!ariaLabelProp && title ? titleId : undefined);
    const resolvedAriaLabel = labelledBy ? undefined : (ariaLabelProp ?? ariaLabel);
    const requestedState = state ?? (items.length ? "ready" : "empty");
    // A ready collection without an active item is an empty presentation, not a
    // misleading ready state. Loading/error remain explicit even before items arrive.
    const resolvedState = !items.length && requestedState === "ready" ? "empty" : requestedState;
    const firstId = items[0]?.id;
    const itemIds = useMemo(() => items.map((item) => item.id).join("\u001f"), [items]);
    const [internalActiveId, setInternalActiveId] = useState(defaultActiveId ?? firstId);
    const activeItem = items.find((item) => item.id === (activeId ?? internalActiveId)) ?? items[0];
    const activeIndex = activeItem ? items.findIndex((item) => item.id === activeItem.id) : -1;
    const thumbnailRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    useEffect(() => {
        if (activeId !== undefined) return;
        if (!firstId || !items.some((item) => item.id === internalActiveId)) setInternalActiveId(firstId);
        // itemIds is a stable dependency for changing collections; internalActiveId
        // intentionally remains in the dependency list so removed items recover.
    }, [activeId, firstId, internalActiveId, itemIds, items]);

    const select = (item: OceanMediaBrowserItem) => {
        if (disabled) return;
        if (activeId === undefined) setInternalActiveId(item.id);
        onActiveChange?.(item);
    };

    const handleThumbnailKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        if (disabled || !items.length) return;
        let nextIndex = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % items.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + items.length) % items.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = items.length - 1;
        else return;
        event.preventDefault();
        const nextItem = items[nextIndex];
        select(nextItem);
        thumbnailRefs.current[nextItem.id]?.focus();
    };

    if (!activeItem || resolvedState === "empty") {
        const emptyStateLabel = resolvedState === "loading" ? "正在加载媒体…" : resolvedState === "error" ? "媒体暂时无法读取" : emptyLabel;
        return (
            <section {...props} className={cn(className)} data-ocean-pattern="media-browser" data-media-state={resolvedState} aria-label={resolvedAriaLabel} aria-labelledby={labelledBy} aria-busy={resolvedState === "loading" || undefined}>
                {title ? (
                    <span id={titleId} className="sr-only">
                        {title}
                    </span>
                ) : null}
                <div className={styles.empty} role={resolvedState === "empty" ? undefined : "status"} aria-live={resolvedState === "empty" ? undefined : "polite"}>
                    {emptyStateLabel}
                </div>
            </section>
        );
    }

    const busy = resolvedState === "loading";
    const root = (
        <section
            {...props}
            className={cn(styles.root, className)}
            data-ocean-pattern="media-browser"
            data-media-state={resolvedState}
            data-media-count={items.length}
            data-active-media-id={activeItem.id}
            data-layout={compact ? "compact" : "default"}
            aria-label={resolvedAriaLabel}
            aria-labelledby={labelledBy}
            aria-busy={busy || undefined}
        >
            {title ? (
                <span id={titleId} className="sr-only">
                    {title}
                </span>
            ) : null}
            <div className={styles.rail}>
                <OceanAnimatedList
                    items={items}
                    getKey={(item) => item.id}
                    className={styles.thumbnailList}
                    maxAnimatedItems={12}
                    disabled={!motion || disabled}
                    aria-label="媒体缩略图"
                    renderItem={(item, index) => {
                        const active = item.id === activeItem.id;
                        return (
                            <button
                                type="button"
                                ref={(node) => {
                                    thumbnailRefs.current[item.id] = node;
                                }}
                                className={styles.thumbnailButton}
                                data-active={active ? "true" : "false"}
                                aria-pressed={active}
                                aria-label={`查看 ${item.label ?? mediaKindLabel(item.kind)} ${index + 1}`}
                                tabIndex={active ? 0 : -1}
                                disabled={disabled}
                                onClick={() => select(item)}
                                onKeyDown={(event) => handleThumbnailKeyDown(event, index)}
                            >
                                <OceanGlareHover className="rounded-[10px]" disabled={!motion || disabled} intensity={0.08}>
                                    <Thumbnail item={item} className={styles.thumbnailFrame} />
                                </OceanGlareHover>
                                <span className={styles.thumbnailLabel}>{item.label ?? mediaKindLabel(item.kind)}</span>
                            </button>
                        );
                    }}
                />
            </div>
            <div className={styles.main}>
                <div className={styles.mainFrame} style={{ aspectRatio: activeItem.aspectRatio ?? "16 / 10" } as CSSProperties}>
                    <MainMedia item={activeItem} controls={controls} globalState={resolvedState} />
                </div>
                <p className={styles.activeLabel} aria-live="polite">
                    {activeItem.label ?? `${mediaKindLabel(activeItem.kind)} ${activeIndex + 1}`}
                    {busy ? " · 正在加载" : resolvedState === "error" ? " · 无法读取" : ""}
                </p>
            </div>
        </section>
    );
    return motion ? (
        <OceanReveal className="min-w-0" distance={7} scale={0.995} disabled={disabled}>
            {root}
        </OceanReveal>
    ) : (
        root
    );
}

function Thumbnail({ item, className }: { item: OceanMediaBrowserItem; className?: string }) {
    const thumb = item.thumbnailSrc ?? (item.kind === "image" ? item.src : item.poster);
    if (thumb) {
        return <MediaFrame state={item.state ?? "ready"} kind="image" src={thumb} alt={item.alt ?? item.label ?? ""} aspectRatio={item.aspectRatio ?? "16 / 10"} imageLoading="lazy" imageDecoding="async" fit="cover" className={className} />;
    }
    return <MediaFrame state={item.state ?? "empty"} kind={item.kind} mediaLabel={mediaKindLabel(item.kind)} aspectRatio={item.aspectRatio ?? "16 / 10"} className={className} />;
}

function MainMedia({ item, controls, globalState }: { item: OceanMediaBrowserItem; controls: boolean; globalState: OceanMediaBrowserState }) {
    const state = globalState === "error" ? "error" : (item.state ?? "ready");
    if (state !== "ready") return <MediaFrame state={state} kind={item.kind} mediaLabel={item.label ?? mediaKindLabel(item.kind)} aspectRatio="16 / 10" className={styles.fallbackFrame} />;
    if (item.kind === "image" && item.src) {
        // The adapter owns URL validation and preview sizing; this component only lays out the source.
        // eslint-disable-next-line @next/next/no-img-element
        return <img src={item.src} alt={item.alt ?? item.label ?? mediaKindLabel(item.kind)} loading="eager" decoding="async" className={cn(styles.mainMedia, styles.mainImage)} data-media-kind={item.kind} />;
    }
    if (item.kind === "video" && item.src)
        return (
            <video
                key={item.id}
                src={item.src}
                poster={item.poster}
                controls={controls}
                playsInline
                preload="metadata"
                className={cn(styles.mainMedia, styles.mainVideo)}
                aria-label={item.alt ?? item.label ?? mediaKindLabel(item.kind)}
                data-media-kind={item.kind}
            />
        );
    if (item.kind === "audio" && item.src && controls) return <audio key={item.id} src={item.src} controls preload="metadata" className={styles.mainMedia} aria-label={item.alt ?? item.label ?? mediaKindLabel(item.kind)} data-media-kind={item.kind} />;
    return <MediaFrame state="empty" kind={item.kind} mediaLabel={item.label ?? mediaKindLabel(item.kind)} aspectRatio="16 / 10" className={styles.fallbackFrame} />;
}

function mediaKindLabel(kind: MediaFrameKind) {
    if (kind === "video") return "视频";
    if (kind === "audio") return "音频";
    if (kind === "document") return "文档";
    return "图片";
}

export const OCEAN_MEDIA_KIND_ICONS: Record<MediaFrameKind, ReactNode> = {
    image: <ImageIcon aria-hidden="true" />,
    video: <Film aria-hidden="true" />,
    audio: <Music2 aria-hidden="true" />,
    document: <FileText aria-hidden="true" />,
};
