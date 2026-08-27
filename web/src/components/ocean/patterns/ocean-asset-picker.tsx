"use client";

import { Check, Eye, FolderOpen, RefreshCw, Search, Upload } from "lucide-react";
import { type ReactNode } from "react";

import { OceanAnimatedList } from "../motion/ocean-animated-list";
import { Button, EmptyState, Input, LoadingState, MediaFrame, StatusBadge, type MediaFrameKind } from "@/components/ui";
import { cn } from "@/lib/utils";

export type OceanAssetPickerItem = {
    id: string;
    title: string;
    type: MediaFrameKind;
    src?: string;
    poster?: string;
    state?: "empty" | "loading" | "ready" | "error";
    meta?: string;
};

export type OceanAssetPickerState = "idle" | "ready" | "loading" | "refreshing" | "empty" | "error" | "forbidden";

export type OceanAssetPickerFacet = {
    value: "all" | OceanAssetPickerItem["type"];
    label: ReactNode;
    count?: number;
    disabled?: boolean;
};

export type OceanAssetPickerProps = {
    assets: readonly OceanAssetPickerItem[];
    selectedIds?: readonly string[];
    /** Supply off-page selected items when the picker spans multiple pages. */
    selectedItems?: readonly OceanAssetPickerItem[];
    selectionMode?: "single" | "multiple";
    maxSelections?: number;
    state?: OceanAssetPickerState;
    error?: ReactNode;
    forbidden?: ReactNode;
    query?: string;
    onQueryChange?: (query: string) => void;
    facets?: readonly OceanAssetPickerFacet[];
    facet?: OceanAssetPickerFacet["value"];
    onFacetChange?: (facet: OceanAssetPickerFacet["value"]) => void;
    onSelectionChange?: (assets: readonly OceanAssetPickerItem[]) => void;
    onSelectionIdsChange?: (ids: readonly string[]) => void;
    onConfirm?: (assets: readonly OceanAssetPickerItem[]) => void;
    onCancel?: () => void;
    onRetry?: () => void;
    onPreview?: (asset: OceanAssetPickerItem) => void;
    onAdd?: () => void;
    onLoadMore?: () => void;
    hasMore?: boolean;
    loadingMore?: boolean;
    title?: ReactNode;
    confirmLabel?: ReactNode;
    className?: string;
};

/**
 * Selection-only asset surface. Ownership checks, uploads and persistence stay
 * in the page adapter; this component only reports the selected view model.
 */
export function OceanAssetPicker({
    assets,
    selectedIds = [],
    selectedItems = [],
    selectionMode = "multiple",
    maxSelections = 8,
    state,
    error = "素材加载失败，请重试",
    forbidden = "当前账号没有访问这些素材的权限。",
    query = "",
    onQueryChange,
    facets,
    facet = "all",
    onFacetChange,
    onSelectionChange,
    onSelectionIdsChange,
    onConfirm,
    onCancel,
    onRetry,
    onPreview,
    onAdd,
    onLoadMore,
    hasMore = false,
    loadingMore = false,
    title = "选择素材",
    confirmLabel = "加入上下文",
    className,
}: OceanAssetPickerProps) {
    const resolvedState = state ?? (assets.length ? "ready" : "empty");
    const safeMaxSelections = Number.isFinite(maxSelections) ? Math.max(1, Math.floor(maxSelections)) : 8;
    const selectedSet = new Set(selectedIds);
    const assetById = new Map<string, OceanAssetPickerItem>();
    for (const asset of selectedItems) assetById.set(asset.id, asset);
    for (const asset of assets) assetById.set(asset.id, asset);
    const selectedAssets = selectedIds.map((id) => assetById.get(id)).filter((asset): asset is OceanAssetPickerItem => Boolean(asset));
    const selectionResolved = selectedAssets.length === selectedIds.length;
    const normalizedQuery = query.trim().toLocaleLowerCase("zh-CN");
    const visibleAssets = assets.filter((asset) => {
        const matchesFacet = facet === "all" || asset.type === facet;
        const matchesQuery = !normalizedQuery || [asset.title, asset.meta, asset.type].filter(Boolean).join(" ").toLocaleLowerCase("zh-CN").includes(normalizedQuery);
        return matchesFacet && matchesQuery;
    });
    const canRenderCollection = resolvedState === "ready" || resolvedState === "refreshing" || (resolvedState === "loading" && assets.length > 0);
    const isBusy = resolvedState === "loading" || resolvedState === "refreshing" || loadingMore;
    const canChangeSelection = Boolean(onSelectionChange || onSelectionIdsChange);

    const emitSelection = (nextIds: readonly string[]) => {
        const nextSet = new Set(nextIds);
        const nextAssets = Array.from(nextSet, (id) => assetById.get(id)).filter((asset): asset is OceanAssetPickerItem => Boolean(asset));
        onSelectionChange?.(nextAssets);
        onSelectionIdsChange?.(nextIds);
    };

    const toggleAsset = (asset: OceanAssetPickerItem) => {
        if (selectionMode === "single") {
            emitSelection([asset.id]);
            return;
        }
        if (selectedSet.has(asset.id)) {
            emitSelection(selectedIds.filter((id) => id !== asset.id));
            return;
        }
        if (selectedSet.size >= safeMaxSelections) return;
        emitSelection([...selectedIds, asset.id]);
    };

    return (
        <section
            className={cn("grid min-w-0 gap-3 rounded-[24px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_30%,transparent)] p-4", className)}
            data-ocean-pattern="asset-picker"
            data-selection-mode={selectionMode}
            data-picker-state={resolvedState}
            aria-busy={isBusy || undefined}
        >
            <div className="flex min-w-0 items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-[11px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-primary)]">
                        <FolderOpen className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-[var(--ocean-air-text)]">{title}</h3>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--ocean-air-text-quiet)]">
                            {selectedIds.length} 个已选 · 最多 {safeMaxSelections} 个
                        </p>
                    </div>
                </div>
                {selectedIds.length ? <StatusBadge tone="info">已选 {selectedIds.length}</StatusBadge> : null}
            </div>
            <Input leading={<Search />} value={query} onChange={(event) => onQueryChange?.(event.target.value)} placeholder="搜索素材" aria-label="搜索可加入的素材" readOnly={!onQueryChange} disabled={resolvedState === "forbidden"} />
            {facets?.length ? (
                <div className="flex min-w-0 flex-wrap gap-1.5" role="group" aria-label="素材类型筛选">
                    {facets.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            className={cn(
                                "inline-flex min-h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] text-[var(--ocean-air-text-muted)] outline-none transition-[background-color,border-color,color] focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)]",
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
            <p className="sr-only" aria-live="polite">
                已选择 {selectedIds.length} 个素材{resolvedState === "refreshing" ? "，正在刷新" : ""}
            </p>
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
                        <div className="flex flex-wrap justify-center gap-2">
                            {onRetry ? (
                                <Button variant="secondary" size="sm" leadingIcon={<RefreshCw />} onClick={onRetry}>
                                    重试
                                </Button>
                            ) : null}
                            {onAdd ? (
                                <Button variant="ghost" size="sm" leadingIcon={<Upload />} onClick={onAdd}>
                                    添加素材
                                </Button>
                            ) : null}
                        </div>
                    }
                />
            ) : null}
            {resolvedState === "forbidden" ? <EmptyState title="无法访问素材" description={forbidden} /> : null}
            {resolvedState === "empty" ? (
                <EmptyState
                    title={normalizedQuery || facet !== "all" ? "没有匹配素材" : "暂无可选素材"}
                    description="素材加入后会保留在当前创作上下文中。"
                    action={
                        onAdd ? (
                            <Button variant="secondary" size="sm" leadingIcon={<Upload />} onClick={onAdd}>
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
                    renderItem={(asset) => {
                        const selected = selectedSet.has(asset.id);
                        const limitReached = selectionMode === "multiple" && selectedSet.size >= safeMaxSelections && !selected;
                        return (
                            <div className={cn("group relative min-w-0 rounded-[16px]", limitReached && "opacity-45")} data-asset-id={asset.id}>
                                <button
                                    type="button"
                                    className={cn(
                                        "block w-full rounded-[16px] p-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ocean-air-background)]",
                                        limitReached && "cursor-not-allowed",
                                    )}
                                    aria-pressed={selected}
                                    aria-label={`${selected ? "取消选择" : "选择"} ${asset.title}`}
                                    disabled={limitReached || !canChangeSelection || isBusy}
                                    onClick={() => toggleAsset(asset)}
                                >
                                    <div className={cn("relative rounded-[16px] transition-colors duration-200", selected && "bg-[color-mix(in_srgb,var(--ocean-air-primary)_10%,transparent)]")}>
                                        <MediaFrame state={asset.state ?? "ready"} aspectRatio={1.28} kind={asset.type} src={asset.src} poster={asset.poster} mediaLabel={asset.type} className={selected ? "border-[var(--ocean-air-focus)]" : undefined} />
                                        <span
                                            className={cn(
                                                "absolute right-2 top-2 grid size-6 place-items-center rounded-full border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_78%,transparent)] text-[var(--ocean-air-text-quiet)] transition-colors",
                                                selected && "border-transparent bg-[var(--ocean-air-action-fill)] text-[var(--ocean-air-on-primary)]",
                                            )}
                                        >
                                            <Check className="size-3.5" aria-hidden="true" />
                                        </span>
                                    </div>
                                    <span className="mt-1.5 block truncate px-1 text-[11px] font-medium text-[var(--ocean-air-text)]">{asset.title}</span>
                                    <span className="mt-0.5 block truncate px-1 text-[10px] text-[var(--ocean-air-text-quiet)]">{asset.meta ?? asset.type}</span>
                                </button>
                                {onPreview ? (
                                    <Button
                                        variant="secondary"
                                        size="icon"
                                        className="absolute right-2 top-2 size-7 rounded-full opacity-100 shadow-none transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                                        aria-label={`预览 ${asset.title}`}
                                        title={`预览 ${asset.title}`}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            onPreview(asset);
                                        }}
                                    >
                                        <Eye aria-hidden="true" />
                                    </Button>
                                ) : null}
                            </div>
                        );
                    }}
                />
            ) : null}
            {canRenderCollection && !visibleAssets.length ? <EmptyState title="没有匹配素材" description="尝试更换搜索词或筛选条件。" /> : null}
            {selectionMode === "multiple" && selectedSet.size >= safeMaxSelections ? (
                <p className="text-[11px] text-[var(--ocean-air-text-quiet)]" role="status">
                    已达到选择上限（{safeMaxSelections}），取消一个后可继续选择。
                </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--ocean-glass-divider)] pt-3">
                {canRenderCollection && hasMore && onLoadMore ? (
                    <Button variant="ghost" size="sm" loading={loadingMore} disabled={loadingMore || isBusy} onClick={onLoadMore}>
                        {loadingMore ? "正在加载" : "加载更多"}
                    </Button>
                ) : null}
                {onCancel ? (
                    <Button variant="ghost" size="sm" onClick={onCancel}>
                        取消
                    </Button>
                ) : null}
                {onConfirm ? (
                    <Button variant="primary" size="sm" disabled={!selectedIds.length || !selectionResolved || !["ready", "refreshing"].includes(resolvedState)} onClick={() => onConfirm(selectedAssets)}>
                        {confirmLabel}
                    </Button>
                ) : null}
            </div>
        </section>
    );
}
