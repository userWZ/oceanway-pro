"use client";

import { BookOpen, Check, Eye, RefreshCw, Search } from "lucide-react";
import { type ReactNode } from "react";

import { OceanAnimatedList } from "../motion/ocean-animated-list";
import { Badge, Button, EmptyState, Input, LoadingState } from "@/components/ui";
import { cn } from "@/lib/utils";

export type OceanPromptItem = { id: string; title: string; content: string; category?: string; tags?: readonly string[] };

export type OceanPromptFacet = { value: string; label: ReactNode; count?: number; disabled?: boolean };

export type OceanPromptBrowserState = "idle" | "ready" | "loading" | "refreshing" | "empty" | "error" | "forbidden";

export type OceanPromptBrowserProps = {
    prompts: readonly OceanPromptItem[];
    state?: OceanPromptBrowserState;
    error?: ReactNode;
    forbidden?: ReactNode;
    title?: ReactNode;
    onSelect?: (prompt: OceanPromptItem) => void;
    onInsert?: (prompt: OceanPromptItem) => void;
    onPreview?: (prompt: OceanPromptItem) => void;
    selectedId?: string;
    pendingIds?: readonly string[];
    query?: string;
    onQueryChange?: (query: string) => void;
    facets?: readonly OceanPromptFacet[];
    facet?: string;
    onFacetChange?: (facet: string) => void;
    onRetry?: () => void;
    onLoadMore?: () => void;
    hasMore?: boolean;
    loadingMore?: boolean;
    className?: string;
};

export function OceanPromptBrowser({
    prompts,
    state,
    error = "提示词暂时无法加载",
    forbidden = "当前账号没有访问这些提示词的权限。",
    title = "提示词库",
    onSelect,
    onInsert,
    onPreview,
    selectedId,
    pendingIds = [],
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
}: OceanPromptBrowserProps) {
    const resolvedState = state ?? (prompts.length ? "ready" : "empty");
    const normalizedQuery = query.trim().toLocaleLowerCase("zh-CN");
    const visiblePrompts = prompts.filter((prompt) => {
        const matchesFacet = facet === "all" || prompt.category === facet || prompt.tags?.includes(facet);
        const matchesQuery = !normalizedQuery || [prompt.title, prompt.content, prompt.category, ...(prompt.tags ?? [])].filter(Boolean).join(" ").toLocaleLowerCase("zh-CN").includes(normalizedQuery);
        return matchesFacet && matchesQuery;
    });
    const canRenderCollection = resolvedState === "ready" || resolvedState === "refreshing" || (resolvedState === "loading" && prompts.length > 0);
    const insertPrompt = (prompt: OceanPromptItem) => (onInsert ?? onSelect)?.(prompt);
    return (
        <section
            className={cn("grid min-w-0 gap-3 rounded-[24px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_30%,transparent)] p-4", className)}
            data-ocean-pattern="prompt-browser"
            data-prompt-state={resolvedState}
            aria-busy={resolvedState === "loading" || resolvedState === "refreshing" || loadingMore || undefined}
        >
            <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-[11px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-primary)]">
                    <BookOpen className="size-4" aria-hidden="true" />
                </span>
                <div>
                    <h3 className="text-sm font-semibold text-[var(--ocean-air-text)]">{title}</h3>
                    <p className="mt-0.5 text-[11px] text-[var(--ocean-air-text-quiet)]">选择后由页面写入草稿</p>
                </div>
            </div>
            <Input leading={<Search />} value={query} onChange={(event) => onQueryChange?.(event.target.value)} placeholder="搜索提示词" aria-label="搜索提示词" readOnly={!onQueryChange} disabled={resolvedState === "forbidden"} />
            {facets?.length ? (
                <div className="flex min-w-0 flex-wrap gap-1.5" role="group" aria-label="提示词分类筛选">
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
                {resolvedState === "refreshing" ? "正在刷新提示词" : resolvedState === "loading" ? "正在加载提示词" : `${visiblePrompts.length} 条提示词`}
            </p>
            {resolvedState === "idle" ? (
                <p className="text-[11px] text-[var(--ocean-air-text-quiet)]" role="status">
                    等待提示词查询条件…
                </p>
            ) : null}
            {resolvedState === "loading" && !prompts.length ? <LoadingState label="正在加载提示词" /> : null}
            {resolvedState === "loading" && prompts.length ? <LoadingState label="正在同步提示词" compact /> : null}
            {resolvedState === "refreshing" ? <LoadingState label="正在刷新提示词" compact /> : null}
            {resolvedState === "error" ? (
                <EmptyState
                    title="提示词暂不可用"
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
            {resolvedState === "forbidden" ? <EmptyState title="无法访问提示词" description={forbidden} /> : null}
            {resolvedState === "empty" ? <EmptyState title={normalizedQuery || facet !== "all" ? "没有匹配提示词" : "暂无提示词"} description="创建或导入一条提示词后会显示在这里。" /> : null}
            {canRenderCollection && visiblePrompts.length ? (
                <OceanAnimatedList
                    items={visiblePrompts}
                    getKey={(prompt) => prompt.id}
                    className="grid gap-2"
                    maxAnimatedItems={12}
                    renderItem={(prompt) => (
                        <article
                            key={prompt.id}
                            className={cn("rounded-[16px] border border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-glass-subtle)] p-3", selectedId === prompt.id && "border-[color-mix(in_srgb,var(--ocean-air-primary)_42%,transparent)]")}
                            data-prompt-id={prompt.id}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <h4 className="truncate text-xs font-medium text-[var(--ocean-air-text)]">{prompt.title}</h4>
                                    <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-[var(--ocean-air-text-muted)]">{prompt.content}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    {onPreview ? (
                                        <Button variant="ghost" size="icon" aria-label={`预览 ${prompt.title}`} title={`预览 ${prompt.title}`} onClick={() => onPreview(prompt)}>
                                            <Eye aria-hidden="true" />
                                        </Button>
                                    ) : null}
                                    {onInsert || onSelect ? (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label={`${selectedId === prompt.id ? "已插入" : "插入"} ${prompt.title}`}
                                            title={`插入 ${prompt.title}`}
                                            loading={pendingIds.includes(prompt.id)}
                                            onClick={() => insertPrompt(prompt)}
                                        >
                                            <Check aria-hidden="true" />
                                        </Button>
                                    ) : null}
                                </div>
                            </div>
                            {prompt.category || prompt.tags?.length ? (
                                <div className="mt-2 flex flex-wrap gap-1">
                                    {prompt.category ? <Badge>{prompt.category}</Badge> : null}
                                    {prompt.tags?.slice(0, 3).map((tag) => (
                                        <Badge key={tag}>{tag}</Badge>
                                    ))}
                                </div>
                            ) : null}
                        </article>
                    )}
                />
            ) : null}
            {canRenderCollection && !visiblePrompts.length ? <EmptyState title="没有匹配提示词" description="尝试更换搜索词或分类。" /> : null}
            {hasMore && onLoadMore ? (
                <div className="flex justify-center border-t border-[var(--ocean-glass-divider)] pt-3">
                    <Button variant="ghost" size="sm" loading={loadingMore} disabled={!canRenderCollection || loadingMore} onClick={onLoadMore}>
                        {loadingMore ? "正在加载" : "加载更多"}
                    </Button>
                </div>
            ) : null}
        </section>
    );
}
