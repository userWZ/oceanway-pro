"use client";

import { Heart } from "lucide-react";

import { Badge, MediaFrame, type MediaFrameKind } from "@/components/ui";
import { cn } from "@/lib/utils";

export type OceanWorkCardProps = {
    title: string;
    author?: string;
    meta?: string;
    mediaUrl?: string;
    mediaAlt?: string;
    mediaKind?: MediaFrameKind;
    poster?: string;
    badge?: string;
    likes?: number;
    onOpen?: () => void;
    onLike?: () => void;
    className?: string;
};

export function OceanWorkCard({ title, author, meta, mediaUrl, mediaAlt = "", mediaKind = "image", poster, badge, likes = 0, onOpen, onLike, className }: OceanWorkCardProps) {
    const cardContent = (
        <>
            <MediaFrame aspectRatio={1.25} kind={mediaKind} src={mediaUrl} alt={mediaAlt} poster={poster} mediaLabel={mediaKind} />
            <div className="grid gap-1.5 p-3">
                <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 text-[13px] font-medium text-[var(--ocean-air-text)]">{title}</h3>
                    {badge ? <Badge>{badge}</Badge> : null}
                </div>
                {author || meta ? <p className="truncate text-[11px] text-[var(--ocean-air-text-quiet)]">{[author, meta].filter(Boolean).join(" · ")}</p> : null}
            </div>
        </>
    );

    return (
        <article className={cn("group min-w-0 overflow-hidden rounded-[18px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_32%,transparent)]", className)} data-ocean-pattern="work-card">
            {onOpen ? (
                <button type="button" className="block w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ocean-air-focus)]" onClick={onOpen}>
                    {cardContent}
                </button>
            ) : (
                <div className="block w-full text-left">{cardContent}</div>
            )}
            {onLike ? (
                <div className="flex items-center justify-between border-t border-[var(--ocean-glass-divider)] px-3 py-2">
                    <button type="button" className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ocean-air-text-muted)] hover:text-[var(--ocean-air-text)]" onClick={onLike} aria-label={`喜欢 ${title}`}>
                        <Heart className="size-3.5" aria-hidden="true" />
                        {likes}
                    </button>
                </div>
            ) : null}
        </article>
    );
}
