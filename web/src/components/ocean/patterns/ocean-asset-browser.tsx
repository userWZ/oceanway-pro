"use client";

import { Eye, FolderOpen, Plus, RefreshCw, Search } from "lucide-react";
import { type ReactNode } from "react";

import { OceanAnimatedList } from "../motion/ocean-animated-list";
import { OceanGlareHover } from "../motion/ocean-glare-hover";
import { Button, EmptyState, Input, LoadingState, MediaFrame, type MediaFrameKind, type MediaFrameState } from "@/components/ui";
import { cn } from "@/lib/utils";

export type OceanAssetItem = {
    id: string;
    title: string;
    type: MediaFrameKind;
    src?: string;
    poster?: string;
    state?: MediaFrameState;
    meta?: string;
};

export type OceanAssetBrowserState = "idle" | "ready" | "loading" | "refreshing" | "empty" | "error" | "forbidden";
export type OceanAssetBrowserFacet = { value: "all" | OceanAssetItem["type"]; label: ReactNode; count?: number; disabled?: boolean };

export type OceanAssetBrowserProps = {
    assets: readonly OceanAssetItem[];
    state?: OceanAssetBrowserState;
    error?: ReactNode;
    forbidden?: ReactNode;
    selectedId?: string;
    onSelect?: (asset: OceanAssetItem) => void;
    onPreview?: (asset: OceanAssetItem) => void;
    onAdd?: () => void;
    query?: string;
    onQueryChange?: (query: string) => void;
    facets?: readonly OceanAssetBrowserFacet[];
    facet?: "all" | OceanAssetItem["type"];
    onFacetChange?: (facet: "all" | OceanAssetItem["type"]) => void;
    onRetry?: () => void;
    onLoadMore?: () => void;
    hasMore?: boolean;
    loadingMore?: boolean;
    className?: string;
};

export function OceanAssetBrowser({
    assets,
    state,
    error = "素材暂时无法加载",
    forbidden = "当前账号没有访问这些素材的权限。",
    selectedId,
    onSelect,
    onPreview,
    onAdd,
    query = "",
    onQueryChange,
    facets,
    facet = "all",
    onFacetChange,
    onRetry,
    onLoadMore,
    hasMore = false,
    loadingMore = false,
    className,
}: OceanAssetBrowserProps) {
    const resolvedState = state ?? (assets.length ? "ready" : "empty");
    const normalizedQuery = query.trim().toLocaleLowerCase("zh-CN");
    const visibleAssets = assets.filter((asset) => {
        const matchesFacet = facet === "all" || asset.type === facet;
        const matchesQuery = !normalizedQuery || [asset.title, asset.meta, asset.type].filter(Boolean).join(" ").toLocaleLowerCase("zh-CN").includes(normalizedQuery);
        return matchesFacet && matchesQuery;
    });
    const canRenderCollection = resolvedState === "ready" || resolvedState === "refreshing" || (resolvedState === "loading" && assets.length > 0);
    return (
        <section
            className={cn("grid min-w-0 gap-3 rounded-[24px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_30%,transparent)] p-4", className)}
            data-ocean-pattern="asset-browser"
            data-browser-state={resolvedState}
            aria-busy={resolvedState === "loading" || resolvedState === "refreshing" || loadingMore || undefined}
        >
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-[11px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-primary)]">
                        <FolderOpen className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                        <h3 className="text-sm font-semibold text-[var(--ocean-air-text)]">素材库</h3>
                        <p className="mt-0.5 text-[11px] text-[var(--ocean-air-text-quiet)]">{assets.length} 个素材 · view model</p>
                    </div>
                </div>
                {onAdd && resolvedState !== "forbidden" ? (
                    <Button variant="ghost" size="sm" leadingIcon={<Plus />} onClick={onAdd}>
                        添加
                    </Button>
                ) : null}
            </div>
            <Input leading={<Search />} value={query} onChange={(event) => onQueryChange?.(event.target.value)} placeholder="搜索素材" aria-label="搜索素材" readOnly={!onQueryChange} disabled={resolvedState === "forbidden"} />
            {facets?.length ? (
                <div className="flex min-w-0 flex-wrap gap-1.5" role="group" aria-label="素材类型筛选">
                    {facets.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            className={cn(
                                "inline-flex min-h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] text-[var(--ocean-air-text-muted)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)]",
                                facet === item.value && "border-[var(--ocean-glass-control-edge-strong)] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-text)]",
                            )}
                            aria-pressed={facet === item.value}
                            disabled={item.disabled || !onFacetChange || resolvedState === "forbidden"}
                            onClick={() => onFacetChange?.(item.value)}
                        >
                            {item.label}
                            {typeof item.count === "number" ? <span className="text-[10px] text-[var(--ocean-air-text-quiet)]">{item.count}</span> : null}
                        </button>
                    ))}
                </div>
            ) : null}
            {resolvedState === "idle" ? (
                <p className="text-[11px] text-[var(--ocean-air-text-quiet)]" role="status">
                    等待素材查询条件…
                </p>
            ) : null}
            {resolvedState === "loading" && !assets.length ? <LoadingState label="正在读取素材" /> : null}
            {resolvedState === "loading" && assets.length ? <LoadingState label="正在同步素材" compact /> : null}
            {resolvedState === "refreshing" ? <LoadingState label="正在刷新素材" compact /> : null}
            {resolvedState === "error" ? (
                <EmptyState
                    title="素材暂不可用"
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
            {resolvedState === "forbidden" ? <EmptyState title="无法访问素材" description={forbidden} /> : null}
            {resolvedState === "empty" ? (
                <EmptyState
                    title={normalizedQuery || facet !== "all" ? "没有匹配素材" : "暂无素材"}
                    description="添加图片、视频或音频后会显示在这里。"
                    action={
                        onAdd ? (
                            <Button size="sm" variant="secondary" leadingIcon={<Plus />} onClick={onAdd}>
                                添加素材
                            </Button>
                        ) : undefined
                    }
                />
            ) : null}
            {canRenderCollection && visibleAssets.length ? (
                <OceanAnimatedList
                    items={visibleAssets}
                    getKey={(asset) => asset.id}
                    className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                    maxAnimatedItems={9}
                    renderItem={(asset) => (
                        <div className="group relative min-w-0" data-asset-id={asset.id}>
                            {onSelect ? (
                                <button
                                    type="button"
                                    className={cn(
                                        "block w-full min-w-0 rounded-[14px] text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)]",
                                        selectedId === asset.id && "bg-[color-mix(in_srgb,var(--ocean-air-primary)_8%,transparent)]",
                                    )}
                                    aria-pressed={selectedId === asset.id}
                                    aria-label={`${selectedId === asset.id ? "取消选择" : "选择"} ${asset.title}`}
                                    onClick={() => onSelect(asset)}
                                >
                                    <OceanGlareHover className="rounded-[14px]" intensity={0.1}>
                                        <MediaFrame
                                            state={asset.state ?? "ready"}
                                            aspectRatio={1.28}
                                            kind={asset.type}
                                            src={asset.src}
                                            poster={asset.poster}
                                            mediaLabel={asset.type}
                                            className={selectedId === asset.id ? "border-[var(--ocean-air-focus)]" : undefined}
                                        />
                                    </OceanGlareHover>
                                    <span className="mt-1.5 block truncate text-[11px] font-medium text-[var(--ocean-air-text)]">{asset.title}</span>
                                    <span className="mt-0.5 block truncate text-[10px] text-[var(--ocean-air-text-quiet)]">{asset.meta ?? asset.type}</span>
                                </button>
                            ) : (
                                <div className="block min-w-0">
                                    <OceanGlareHover className="rounded-[14px]" intensity={0.1}>
                                        <MediaFrame state={asset.state ?? "ready"} aspectRatio={1.28} kind={asset.type} src={asset.src} poster={asset.poster} mediaLabel={asset.type} />
                                    </OceanGlareHover>
                                    <span className="mt-1.5 block truncate text-[11px] font-medium text-[var(--ocean-air-text)]">{asset.title}</span>
                                </div>
                            )}
                            {onPreview ? (
                                <Button
                                    variant="secondary"
                                    size="icon"
                                    className="absolute right-2 top-2 size-7 rounded-full opacity-100 shadow-none transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                                    aria-label={`预览 ${asset.title}`}
                                    title={`预览 ${asset.title}`}
                                    onClick={() => onPreview(asset)}
                                >
                                    <Eye aria-hidden="true" />
                                </Button>
                            ) : null}
                        </div>
                    )}
                />
            ) : null}
            {canRenderCollection && !visibleAssets.length ? <EmptyState title="没有匹配素材" description="尝试更换搜索词或筛选条件。" /> : null}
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
