"use client";

import { Eye, Heart, RefreshCw } from "lucide-react";
import { type ReactNode } from "react";

import { OceanAnimatedList } from "../motion/ocean-animated-list";
import { OceanGlareHover } from "../motion/ocean-glare-hover";
import { Badge, Button, EmptyState, LoadingState, MediaFrame, type MediaFrameKind } from "@/components/ui";
import { cn } from "@/lib/utils";

export type OceanWorkGalleryItem = {
    id: string;
    title: string;
    author?: string;
    meta?: string;
    mediaUrl?: string;
    mediaAlt?: string;
    poster?: string;
    mediaState?: "empty" | "loading" | "ready" | "error";
    mediaKind?: MediaFrameKind;
    aspectRatio?: number | string;
    badge?: string;
    likes?: number;
};

export type OceanWorkGalleryState = "idle" | "ready" | "loading" | "refreshing" | "empty" | "error" | "forbidden";

export type OceanWorkGalleryProps = {
    works: readonly OceanWorkGalleryItem[];
    state?: OceanWorkGalleryState;
    error?: ReactNode;
    forbidden?: ReactNode;
    title?: ReactNode;
    onOpen?: (work: OceanWorkGalleryItem) => void;
    onPreview?: (work: OceanWorkGalleryItem) => void;
    onLike?: (work: OceanWorkGalleryItem) => void;
    likedIds?: readonly string[];
    likeBusyIds?: readonly string[];
    onRetry?: () => void;
    onLoadMore?: () => void;
    hasMore?: boolean;
    loadingMore?: boolean;
    className?: string;
};

/**
 * Work collection shell. Pagination, community permissions and visibility
 * rules remain in the route adapter; this layer owns only collection states.
 */
export function OceanWorkGallery({
    works,
    state,
    error = "作品暂时无法加载",
    forbidden = "当前账号没有访问这些作品的权限。",
    title = "作品集",
    onOpen,
    onPreview,
    onLike,
    likedIds = [],
    likeBusyIds = [],
    onRetry,
    onLoadMore,
    hasMore = false,
    loadingMore = false,
    className,
}: OceanWorkGalleryProps) {
    const resolvedState = state ?? (works.length ? "ready" : "empty");
    const isBusy = resolvedState === "loading" || resolvedState === "refreshing" || loadingMore;
    const canRenderCollection = resolvedState === "ready" || resolvedState === "refreshing" || (resolvedState === "loading" && works.length > 0);
    return (
        <section
            className={cn("grid min-w-0 gap-3 rounded-[24px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_30%,transparent)] p-4", className)}
            data-ocean-pattern="work-gallery"
            data-gallery-state={resolvedState}
            aria-busy={isBusy || undefined}
        >
            <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-[var(--ocean-air-text)]">{title}</h3>
                    <p className="mt-0.5 text-[11px] text-[var(--ocean-air-text-quiet)]">{resolvedState === "ready" || resolvedState === "refreshing" ? `${works.length} 个作品 · view model` : "作品状态由页面适配器提供"}</p>
                </div>
                {resolvedState === "ready" || resolvedState === "refreshing" ? <Badge>{works.length} 项</Badge> : null}
            </div>
            <p className="sr-only" aria-live="polite">
                {resolvedState === "refreshing" ? "正在刷新作品" : resolvedState === "loading" ? "正在加载作品" : ""}
            </p>
            {resolvedState === "idle" ? (
                <p className="text-[11px] text-[var(--ocean-air-text-quiet)]" role="status">
                    等待作品查询条件…
                </p>
            ) : null}
            {resolvedState === "loading" && !works.length ? <LoadingState label="正在加载作品" /> : null}
            {resolvedState === "loading" && works.length ? <LoadingState label="正在同步作品" compact /> : null}
            {resolvedState === "refreshing" ? <LoadingState label="正在刷新作品" compact /> : null}
            {resolvedState === "error" ? (
                <EmptyState
                    title="作品暂不可用"
                    description={error}
                    action={
                        onRetry ? (
                            <Button variant="secondary" size="sm" leadingIcon={<RefreshCw />} onClick={onRetry}>
                                重试
                            </Button>
                        ) : undefined
                    }
                />
            ) : null}
            {resolvedState === "forbidden" ? <EmptyState title="无法访问作品" description={forbidden} /> : null}
            {resolvedState === "empty" ? <EmptyState title="还没有作品" description="完成一次创作后，作品会出现在这里。" /> : null}
            {canRenderCollection ? (
                <OceanAnimatedList
                    items={works}
                    getKey={(work) => work.id}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
                    maxAnimatedItems={9}
                    renderItem={(work) => (
                        <article className="min-w-0" data-work-id={work.id}>
                            <WorkGalleryCard work={work} onOpen={onOpen} onPreview={onPreview} onLike={onLike} liked={likedIds.includes(work.id)} likeBusy={likeBusyIds.includes(work.id)} />
                        </article>
                    )}
                />
            ) : null}
            {canRenderCollection && hasMore && onLoadMore ? (
                <div className="flex justify-center border-t border-[var(--ocean-glass-divider)] pt-3">
                    <Button variant="ghost" size="sm" loading={loadingMore} onClick={onLoadMore}>
                        {loadingMore ? "正在加载" : "加载更多"}
                    </Button>
                </div>
            ) : null}
        </section>
    );
}

function WorkGalleryCard({
    work,
    onOpen,
    onPreview,
    onLike,
    liked,
    likeBusy,
}: {
    work: OceanWorkGalleryItem;
    onOpen?: (work: OceanWorkGalleryItem) => void;
    onPreview?: (work: OceanWorkGalleryItem) => void;
    onLike?: (work: OceanWorkGalleryItem) => void;
    liked: boolean;
    likeBusy: boolean;
}) {
    const media = (
        <OceanGlareHover className="rounded-[16px]" intensity={0.11}>
            <MediaFrame state={work.mediaState ?? "ready"} aspectRatio={work.aspectRatio ?? 1.35} kind={work.mediaKind ?? "image"} src={work.mediaUrl} alt={work.mediaAlt ?? ""} poster={work.poster} mediaLabel={work.mediaKind ?? "image"} />
        </OceanGlareHover>
    );
    const cardContent = (
        <>
            {media}
            <div className="grid gap-1.5 p-3">
                <div className="flex items-start justify-between gap-2">
                    <h4 className="line-clamp-2 text-[13px] font-medium text-[var(--ocean-air-text)]">{work.title}</h4>
                    {work.badge ? <Badge>{work.badge}</Badge> : null}
                </div>
                {work.author || work.meta ? <p className="truncate text-[11px] text-[var(--ocean-air-text-quiet)]">{[work.author, work.meta].filter(Boolean).join(" · ")}</p> : null}
            </div>
        </>
    );
    return (
        <article className="group min-w-0 overflow-hidden rounded-[18px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_34%,transparent)]" data-ocean-pattern="work-gallery-card">
            <div className="relative">
                {onOpen ? (
                    <button type="button" className="block w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ocean-air-focus)]" onClick={() => onOpen(work)} aria-label={`打开作品 ${work.title}`}>
                        {cardContent}
                    </button>
                ) : (
                    <div className="block w-full text-left">{cardContent}</div>
                )}
                {onPreview ? (
                    <Button
                        variant="secondary"
                        size="icon"
                        className="absolute right-2 top-2 size-8 rounded-full opacity-100 shadow-none transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                        aria-label={`预览 ${work.title}`}
                        title={`预览 ${work.title}`}
                        onClick={() => onPreview(work)}
                    >
                        <Eye aria-hidden="true" />
                    </Button>
                ) : null}
            </div>
            {onLike ? (
                <div className="flex items-center justify-between border-t border-[var(--ocean-glass-divider)] px-3 py-2">
                    <button
                        type="button"
                        className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ocean-air-text-muted)] transition-colors hover:text-[var(--ocean-air-text)] disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() => onLike(work)}
                        aria-label={`${liked ? "取消喜欢" : "喜欢"} ${work.title}`}
                        aria-pressed={liked}
                        disabled={likeBusy}
                    >
                        <Heart className={cn("size-3.5", liked && "fill-current")} aria-hidden="true" />
                        {liked ? "已喜欢" : "喜欢"} · {work.likes ?? 0}
                    </button>
                </div>
            ) : null}
        </article>
    );
}
