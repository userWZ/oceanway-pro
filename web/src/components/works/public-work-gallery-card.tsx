"use client";

import { Eye, GalleryVerticalEnd, Star, Video } from "lucide-react";
import Link from "next/link";

import { LazyMediaImage } from "@/components/media/lazy-media-image";
import { imagePreviewUrl } from "@/lib/media-image-url";
import { userAvatarFallback } from "@/lib/user-avatar";
import { cn } from "@/lib/utils";
import type { PublicGalleryItem } from "@/services/api/work-governance";
import { PublicWorkCardTitle } from "./public-work-card-title";
import { PublicWorkLikeButton } from "./public-work-like-button";

import styles from "./public-work-surfaces.module.css";

export function PublicWorkGalleryCard({ item, nextPath, onOpen, onOpenAuthor }: { item: PublicGalleryItem; nextPath: string; onOpen: () => void; onOpenAuthor?: (username: string) => void }) {
    const authorUsername = item.authorUsername;
    const author = (
        <>
            <span className={cn("grid size-5 shrink-0 place-items-center overflow-hidden rounded-full text-[8px] font-semibold", styles.authorAvatar)}>
                {item.authorAvatarUrl ? <img src={item.authorAvatarUrl} alt="" className="size-full object-cover" loading="lazy" /> : userAvatarFallback(item.authorName || "匿名作者")}
            </span>
            <span className="truncate">{item.authorName || "匿名作者"}</span>
        </>
    );

    return (
        <article className={cn("group w-full min-w-0 overflow-hidden text-left text-foreground", styles.galleryCard)} data-ocean-public-work-card>
            <button
                type="button"
                className={cn("relative block w-full overflow-hidden rounded-lg bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", styles.galleryMediaButton)}
                onClick={onOpen}
                aria-label={`查看作品：${item.title}`}
                aria-haspopup="dialog"
            >
                {item.preview?.mediaType === "image" ? (
                    <LazyMediaImage src={imagePreviewUrl(item.preview.url, 640)} alt={item.title} containerClassName="w-full rounded-lg" imageClassName="block h-auto w-full group-hover:scale-[1.015]" />
                ) : item.preview?.mediaType === "video" ? (
                    <>
                        <video src={item.preview.url} muted playsInline preload="metadata" className="aspect-video w-full object-cover transition duration-300 group-hover:scale-[1.015]" />
                        <span className={cn("absolute right-2 top-2 grid size-7 place-items-center", styles.mediaBadge)} title="视频作品">
                            <Video className="size-3.5" />
                        </span>
                    </>
                ) : (
                    <div className={cn("grid place-items-center text-muted-foreground", styles.galleryPlaceholder)}>
                        <div className="flex flex-col items-center gap-2 text-xs">
                            <GalleryVerticalEnd className="size-7" />
                            公开作品
                        </div>
                    </div>
                )}
                {item.isFeatured ? (
                    <span className={cn("absolute left-2 top-2", styles.featuredBadge)}>
                        <Star className="size-3 fill-current" />
                        精选
                    </span>
                ) : null}
                <PublicWorkCardTitle title={item.title} className={styles.cardTitle} />
            </button>
            <div className="min-w-0 px-0.5 pb-1 pt-2">
                <div className={cn("flex min-w-0 items-center justify-between gap-2 text-[11px] text-muted-foreground", styles.authorMeta)}>
                    {authorUsername && onOpenAuthor ? (
                        <button
                            type="button"
                            className={cn("flex min-w-0 items-center gap-1.5 rounded-sm text-left hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", styles.authorLink)}
                            aria-label={`查看 ${item.authorName || authorUsername} 的主页`}
                            aria-haspopup="dialog"
                            onClick={() => onOpenAuthor(authorUsername)}
                        >
                            {author}
                        </button>
                    ) : authorUsername ? (
                        <Link
                            href={`/u/${encodeURIComponent(authorUsername)}`}
                            className={cn("flex min-w-0 items-center gap-1.5 rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", styles.authorLink)}
                            aria-label={`查看 ${item.authorName || authorUsername} 的主页`}
                        >
                            {author}
                        </Link>
                    ) : (
                        <span className="flex min-w-0 items-center gap-1.5">{author}</span>
                    )}
                    <span className={cn("flex shrink-0 items-center gap-2 tabular-nums", styles.cardStats)}>
                        <span className="inline-flex items-center gap-1" title="访问">
                            <Eye className="size-3" /> {item.viewCount}
                        </span>
                        <PublicWorkLikeButton slug={item.slug} initialCount={item.likeCount} compact nextPath={nextPath} />
                    </span>
                </div>
            </div>
        </article>
    );
}
