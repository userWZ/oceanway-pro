"use client";

import { Boxes, ChevronLeft, ChevronRight, RefreshCw, Search, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { OceanFilterBar, OceanGlassCard } from "@/components/ocean";
import { Button, EmptyState, Input, StatusBadge } from "@/components/ui";
import { listRetailModels, RetailApiError } from "@/services/api/retail";
import type { RetailCapability, RetailModelPage, RetailPublicModel } from "@/integrations/retail/contracts";

const capabilities: Array<{ value: RetailCapability | "all"; label: string }> = [
    { value: "all", label: "全部能力" },
    { value: "chat", label: "对话" },
    { value: "responses", label: "响应" },
    { value: "messages", label: "消息" },
    { value: "image_generation", label: "图片生成" },
    { value: "image_edit", label: "图片编辑" },
    { value: "video_generation", label: "视频生成" },
    { value: "video_poll", label: "视频查询" },
    { value: "embeddings", label: "向量" },
    { value: "search", label: "搜索" },
];

export default function ModelsPage() {
    const [capability, setCapability] = useState<RetailCapability | "all">("all");
    const [query, setQuery] = useState("");
    const [submittedQuery, setSubmittedQuery] = useState("");
    const [page, setPage] = useState<RetailModelPage>({ data: [], page: { limit: 24, offset: 0 } });
    const [offset, setOffset] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const limit = 24;

    const loadModels = useCallback(
        async (signal?: AbortSignal) => {
            setLoading(true);
            setError(null);
            try {
                const result = await listRetailModels({ capability: capability === "all" ? undefined : capability, limit, offset }, signal);
                setPage(result);
            } catch (cause) {
                if (signal?.aborted) return;
                setError(cause instanceof RetailApiError ? cause.message : "模型目录暂时无法加载");
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [capability, offset],
    );

    useEffect(() => {
        const controller = new AbortController();
        void loadModels(controller.signal);
        return () => controller.abort();
    }, [loadModels]);

    const filteredModels = useMemo(() => {
        const needle = submittedQuery.trim().toLocaleLowerCase();
        if (!needle) return page.data;
        return page.data.filter((model) => [model.display_name, model.public_name, model.provider_family].some((value) => value.toLocaleLowerCase().includes(needle)));
    }, [page.data, submittedQuery]);
    const total = page.page.total;
    const hasNext = typeof total === "number" ? offset + page.data.length < total : page.data.length >= limit;
    const hasPrevious = offset > 0;

    const selectCapability = (value: string) => {
        setCapability(value as RetailCapability | "all");
        setOffset(0);
    };

    return (
        <main className="h-full min-h-0 overflow-y-auto px-3 py-4 text-[var(--ocean-air-text)] sm:px-6 sm:py-6 lg:px-8 lg:py-8">
            <div className="mx-auto w-full max-w-[1440px]">
                <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-medium text-[var(--ocean-air-text-muted)]">
                            <Boxes className="size-4" aria-hidden="true" />
                            开发者接入
                        </div>
                        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">模型广场</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ocean-air-text-muted)]">浏览已发布、已验证且当前可用的公开模型。这里展示的是零售目录，不包含渠道、账号或内部绑定信息。</p>
                    </div>
                    <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                        <Input
                            className="sm:w-[280px]"
                            leading={<Search />}
                            placeholder="搜索模型名称"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    setSubmittedQuery(query);
                                    setOffset(0);
                                }
                            }}
                            aria-label="搜索模型名称"
                        />
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setSubmittedQuery(query);
                                setOffset(0);
                            }}
                            leadingIcon={<SlidersHorizontal />}
                        >
                            筛选
                        </Button>
                        <Button variant="ghost" size="icon" aria-label="刷新模型目录" title="刷新模型目录" onClick={() => void loadModels()}>
                            <RefreshCw />
                        </Button>
                    </div>
                </header>

                <OceanGlassCard as="section" variant="panel" className="mt-6 p-3 sm:p-4" aria-label="模型能力筛选">
                    <OceanFilterBar options={capabilities.map((item) => ({ value: item.value, label: item.label }))} value={capability} onValueChange={selectCapability} label="模型能力" />
                </OceanGlassCard>

                <section className="mt-4" aria-live="polite">
                    {error ? (
                        <div
                            className="mb-4 flex items-center justify-between gap-3 rounded-[16px] border border-[color-mix(in_srgb,var(--ocean-air-danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-danger)_8%,transparent)] px-3 py-2.5 text-xs text-[var(--ocean-air-danger-text)]"
                            role="alert"
                        >
                            <span>{error}</span>
                            <button type="button" className="underline underline-offset-2" onClick={() => void loadModels()}>
                                重试
                            </button>
                        </div>
                    ) : null}
                    {loading ? (
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {Array.from({ length: 6 }, (_, index) => (
                                <div key={index} className="h-[208px] animate-pulse rounded-[22px] bg-[var(--ocean-glass-subtle)]" />
                            ))}
                        </div>
                    ) : filteredModels.length ? (
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {filteredModels.map((model) => (
                                <ModelCard key={model.id} model={model} />
                            ))}
                        </div>
                    ) : (
                        <EmptyState
                            title="没有匹配的模型"
                            description={submittedQuery ? "换一个名称或清除搜索条件后再试。" : "当前目录没有可用模型，请稍后刷新。"}
                            action={
                                submittedQuery ? (
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => {
                                            setQuery("");
                                            setSubmittedQuery("");
                                        }}
                                    >
                                        清除搜索
                                    </Button>
                                ) : undefined
                            }
                        />
                    )}
                </section>

                {!loading && (page.data.length || total) ? (
                    <div className="mt-5 flex items-center justify-between gap-3 text-xs text-[var(--ocean-air-text-quiet)]">
                        <span>{typeof total === "number" ? `${Math.min(total, offset + 1)}–${Math.min(total, offset + page.data.length)} / ${total}` : `${offset + 1}–${offset + page.data.length}`}</span>
                        <div className="flex gap-2">
                            <Button variant="secondary" size="sm" disabled={!hasPrevious || loading} leadingIcon={<ChevronLeft />} onClick={() => setOffset((value) => Math.max(0, value - limit))}>
                                上一页
                            </Button>
                            <Button variant="secondary" size="sm" disabled={!hasNext || loading} trailingIcon={<ChevronRight />} onClick={() => setOffset((value) => value + limit)}>
                                下一页
                            </Button>
                        </div>
                    </div>
                ) : null}
            </div>
        </main>
    );
}

function ModelCard({ model }: { model: RetailPublicModel }) {
    return (
        <OceanGlassCard as="section" variant="card" className="flex min-h-[208px] flex-col p-4 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--ocean-glass-control-edge-strong)] sm:p-5">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="grid size-9 shrink-0 place-items-center rounded-[13px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-text-muted)]">
                            <Boxes className="size-4" />
                        </span>
                        <div className="min-w-0">
                            <h2 className="truncate text-sm font-semibold">{model.display_name}</h2>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--ocean-air-text-quiet)]">{model.public_name}</p>
                        </div>
                    </div>
                </div>
                <StatusBadge tone="success">可用</StatusBadge>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
                {model.capabilities.map((item) => (
                    <span key={item} className="rounded-full border border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-glass-subtle)] px-2 py-1 text-[10px] text-[var(--ocean-air-text-muted)]">
                        {capabilityLabel(item)}
                    </span>
                ))}
            </div>
            <p className="mt-4 line-clamp-2 text-xs leading-5 text-[var(--ocean-air-text-muted)]">{model.pricing_summary}</p>
            <div className="mt-auto flex items-end justify-between gap-3 pt-4 text-[11px] text-[var(--ocean-air-text-quiet)]">
                <span>{model.provider_family}</span>
                <span>{model.context_window ? `上下文 ${model.context_window.toLocaleString()}` : "公开目录"}</span>
            </div>
        </OceanGlassCard>
    );
}

function capabilityLabel(value: RetailCapability) {
    return capabilities.find((item) => item.value === value)?.label || value;
}
