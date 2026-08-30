import { AudioLines, FileText, Image as ImageIcon, ImageOff, Video } from "lucide-react";
import { type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type MediaFrameState = "empty" | "loading" | "ready" | "error";
export type MediaFrameKind = "image" | "video" | "audio" | "document";

export type MediaFrameProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    state?: MediaFrameState;
    aspectRatio?: number | string;
    children?: ReactNode;
    kind?: MediaFrameKind;
    src?: string;
    alt?: string;
    poster?: string;
    controls?: boolean;
    mediaLabel?: ReactNode;
    overlay?: ReactNode;
    emptyLabel?: ReactNode;
    errorLabel?: ReactNode;
    imageLoading?: "eager" | "lazy";
    imageDecoding?: "async" | "auto" | "sync";
    fit?: "cover" | "contain";
};

export function MediaFrame({
    state = "ready",
    aspectRatio = 1,
    children,
    kind,
    src,
    alt = "",
    poster,
    controls = false,
    mediaLabel,
    overlay,
    emptyLabel = "暂无预览",
    errorLabel = "媒体无法预览",
    imageLoading = "eager",
    imageDecoding = "async",
    fit = "cover",
    className,
    style,
    ...props
}: MediaFrameProps) {
    const frameStyle = { ...style, aspectRatio: typeof aspectRatio === "number" ? `${aspectRatio}` : aspectRatio } as CSSProperties;
    const content = children !== undefined ? children : kind ? <MediaFrameContent kind={kind} src={src} alt={alt} poster={poster} controls={controls} label={mediaLabel} imageLoading={imageLoading} imageDecoding={imageDecoding} fit={fit} /> : null;
    return (
        <div
            {...props}
            style={frameStyle}
            className={cn("relative min-w-0 overflow-hidden rounded-[18px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_54%,transparent)]", className)}
            data-ui="media-frame"
            data-state={state}
            data-media-kind={kind}
            aria-busy={state === "loading" || undefined}
        >
            {state === "ready" ? (
                content
            ) : (
                <div className="absolute inset-0 grid place-items-center px-3 text-center text-xs text-[var(--ocean-air-text-quiet)]">
                    {state === "error" ? (
                        <span className="flex flex-col items-center gap-2">
                            <ImageOff className="size-5" aria-hidden="true" />
                            {errorLabel}
                        </span>
                    ) : state === "loading" ? (
                        <span className="animate-pulse">加载预览…</span>
                    ) : (
                        <span>{emptyLabel}</span>
                    )}
                </div>
            )}
            {overlay ? <div className="pointer-events-none absolute inset-0">{overlay}</div> : null}
        </div>
    );
}

function MediaFrameContent({
    kind,
    src,
    alt,
    poster,
    controls,
    label,
    imageLoading,
    imageDecoding,
    fit,
}: {
    kind: MediaFrameKind;
    src?: string;
    alt: string;
    poster?: string;
    controls: boolean;
    label?: ReactNode;
    imageLoading: "eager" | "lazy";
    imageDecoding: "async" | "auto" | "sync";
    fit: "cover" | "contain";
}) {
    if (kind === "image" && src) {
        // Media URLs may be blob/data/cross-origin values owned by the page adapter;
        // Next Image optimization is not a safe assumption for this low-level frame.
        // eslint-disable-next-line @next/next/no-img-element
        return <img src={src} alt={alt} loading={imageLoading} decoding={imageDecoding} className={cn("absolute inset-0 size-full", fit === "contain" ? "object-contain" : "object-cover")} data-media-kind={kind} />;
    }
    if (kind === "video" && src) {
        return (
            <video
                src={src}
                poster={poster}
                controls={controls}
                muted={!controls}
                playsInline
                preload="metadata"
                aria-label={alt || undefined}
                aria-hidden={!alt && !controls ? true : undefined}
                className="absolute inset-0 size-full object-cover"
                data-media-kind={kind}
            />
        );
    }
    if (kind === "audio" && src && controls) return <audio src={src} controls preload="metadata" aria-label={alt || undefined} className="absolute inset-x-3 bottom-3 w-[calc(100%_-_1.5rem)]" data-media-kind={kind} />;

    const Icon = kind === "video" ? Video : kind === "audio" ? AudioLines : kind === "document" ? FileText : ImageIcon;
    const fallbackLabel = label ?? (kind === "video" ? "视频" : kind === "audio" ? "音频" : kind === "document" ? "文档" : "图片");
    const accessibleLabel = alt || (typeof label === "string" ? label : undefined);
    return (
        <div
            className="absolute inset-0 grid place-items-center bg-[linear-gradient(135deg,color-mix(in_srgb,var(--ocean-air-primary)_18%,transparent),color-mix(in_srgb,var(--ocean-air-sky)_9%,transparent))] px-3 text-center text-[var(--ocean-air-text-muted)]"
            role={accessibleLabel ? "img" : undefined}
            aria-label={accessibleLabel}
            aria-hidden={accessibleLabel ? undefined : true}
            data-media-kind={kind}
        >
            <span className="grid justify-items-center gap-2 text-xs">
                <Icon className="size-6" aria-hidden="true" />
                <span className="line-clamp-2">{fallbackLabel}</span>
            </span>
        </div>
    );
}
