"use client";

import { Activity, ChevronLeft, ChevronRight, ExternalLink, RefreshCw, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { OceanFilterBar, OceanGlassCard, OceanGlassSurface, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { Button, EmptyState, Input, StatusBadge } from "@/components/ui";
import { listDeveloperUsage, DeveloperApiError } from "@/services/api/developer";
import type { DeveloperUsageItem, DeveloperUsageListQuery, DeveloperUsageReport, DeveloperUsageStatus, DeveloperUsageUnit } from "@/integrations/oceanway/developer-contracts";

const statusOptions: Array<{ value: "all" | DeveloperUsageStatus; label: string }> = [
    { value: "all", label: "全部状态" },
    { value: "created", label: "已创建" },
    { value: "reserved", label: "已预留" },
    { value: "dispatched", label: "已发送" },
    { value: "settled", label: "已结算" },
    { value: "released", label: "已释放" },
    { value: "reconciliation_required", label: "核对中" },
];

export default function UsagePage() {
    const [report, setReport] = useState<DeveloperUsageReport | null>(null);
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<"all" | DeveloperUsageStatus>("all");
    const [source, setSource] = useState<"all" | "web" | "api">("all");
    const [offset, setOffset] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const limit = 20;

    const loadUsage = useCallback(
        async (signal?: AbortSignal) => {
            setLoading(true);
            setError(null);
            const filters: DeveloperUsageListQuery = { limit, offset, ...(search.trim() ? { q: search.trim() } : {}), ...(status === "all" ? {} : { status }), ...(source === "all" ? {} : { source }), sort: "occurred_at_desc" };
            try {
                setReport(await listDeveloperUsage(filters, signal));
            } catch (cause) {
                if (signal?.aborted) return;
                setError(cause instanceof DeveloperApiError ? cause.message : "用量暂时无法加载");
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [offset, search, source, status],
    );

    useEffect(() => {
        const controller = new AbortController();
        void loadUsage(controller.signal);
        return () => controller.abort();
    }, [loadUsage]);

    const items = useMemo(() => report?.items || [], [report]);
    const total = report?.page.total;
    const hasPrevious = offset > 0;
    const hasNext = typeof total === "number" ? offset + items.length < total : items.length >= limit;
    const requestSearch = () => {
        setSearch(query);
        setOffset(0);
    };

    return (
        <main className="h-full min-h-0 overflow-y-auto px-3 py-4 text-[var(--ocean-air-text)] sm:px-6 sm:py-6 lg:px-8 lg:py-8" data-ocean-page="usage">
            <div className="mx-auto w-full max-w-[1440px] pb-4">
                <OceanReveal>
                    <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ocean-air-text-muted)]">
                                <Activity className="size-4" aria-hidden="true" />
                                开发者接入
                            </div>
                            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">用量中心</h1>
                            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ocean-air-text-muted)]">查看当前站点的网页创作、API 请求与已迁移历史。新站积分和旧站原始计量分开标注，不会混算。</p>
                        </div>
                        <Button className="self-start lg:self-auto" variant="ghost" size="icon" leadingIcon={<RefreshCw />} aria-label="刷新用量" title="刷新用量" onClick={() => void loadUsage()} />
                    </header>
                </OceanReveal>

                <OceanReveal delay={55}>
                    <div className="mt-6 grid gap-4 sm:grid-cols-3">
                        <SummaryCard label="当前页计量记录" value={report ? `${report.items.length} 条` : "—"} loading={loading && !report} />
                        <SummaryCard label="当前页待核对" value={report ? String(report.items.filter((item) => item.status === "reconciliation_required").length) : "—"} loading={loading && !report} />
                        <SummaryCard label="数据范围" value={report ? `${formatDate(report.from)} – ${formatDate(report.to)}` : "—"} loading={loading && !report} />
                    </div>
                </OceanReveal>

                <OceanGlassSurface surfaceId="usage-toolbar" borderRadius={24} className="mt-4 p-3 sm:p-4" aria-label="用量筛选工具栏">
                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
                            <Input
                                className="min-w-0 sm:max-w-[320px]"
                                leading={<Search />}
                                placeholder="搜索请求 ID、模型或 Key 名称"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") requestSearch();
                                }}
                                aria-label="搜索用量"
                            />
                            <Button variant="secondary" onClick={requestSearch}>
                                搜索
                            </Button>
                        </div>
                        <div className="flex min-w-0 flex-col gap-2 xl:items-end">
                            <div className="flex flex-wrap gap-2">
                                <label className="sr-only" htmlFor="usage-source">
                                    来源
                                </label>
                                <select
                                    id="usage-source"
                                    className="liquid-glass-control h-10 max-w-full rounded-[14px] px-3 text-xs outline-none"
                                    value={source}
                                    onChange={(event) => {
                                        setSource(event.target.value as typeof source);
                                        setOffset(0);
                                    }}
                                >
                                    <option value="all">全部来源</option>
                                    <option value="web">网页创作</option>
                                    <option value="api">API</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    <div className="mt-3 border-t border-[var(--ocean-glass-divider)] pt-3">
                        <OceanFilterBar
                            options={statusOptions.map((item) => ({ value: item.value, label: item.label }))}
                            value={status}
                            onValueChange={(value) => {
                                setStatus(value as typeof status);
                                setOffset(0);
                            }}
                            label="用量状态"
                        />
                    </div>
                </OceanGlassSurface>

                {error ? (
                    <div
                        className="mt-4 flex items-center justify-between gap-3 rounded-[16px] border border-[color-mix(in_srgb,var(--ocean-air-danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-danger)_8%,transparent)] px-3 py-2.5 text-xs text-[var(--ocean-air-danger-text)]"
                        role="alert"
                    >
                        <span>{error}</span>
                        <button type="button" className="underline underline-offset-2" onClick={() => void loadUsage()}>
                            重试
                        </button>
                    </div>
                ) : null}
                <OceanStatusCluster
                    className="mt-4"
                    label="用量状态摘要"
                    items={[
                        { id: "accounting", label: "OceanWay 账本", detail: "网页与 API 共用本项目用量事实", tone: "neutral" },
                        { id: "precision", label: "精确计量", detail: "Decimal 字符串原样展示", tone: "neutral" },
                        { id: "reconciliation", label: "对账语义", detail: "核对中不等于最终消费", tone: "warning" },
                    ]}
                />
                <section className="mt-4" aria-live="polite">
                    {loading && !report ? (
                        <div className="h-[360px] rounded-[22px] bg-[var(--ocean-glass-subtle)] motion-safe:animate-pulse" aria-busy="true" aria-label="正在加载用量" />
                    ) : items.length ? (
                        <OceanReveal>
                            <UsageTable items={items} />
                        </OceanReveal>
                    ) : (
                        <EmptyState title="暂无用量记录" description={search || status !== "all" || source !== "all" ? "换一个筛选条件后再试。" : "完成一次创作或 API 请求后，用量会显示在这里。"} />
                    )}
                </section>
                {!loading && report && (items.length || total) ? (
                    <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[var(--ocean-air-text-quiet)]">
                        <span>{typeof total === "number" ? `${Math.min(total, offset + 1)}–${Math.min(total, offset + items.length)} / ${total}` : `${offset + 1}–${offset + items.length}`}</span>
                        <div className="flex gap-2">
                            <Button variant="secondary" size="sm" disabled={!hasPrevious} leadingIcon={<ChevronLeft />} onClick={() => setOffset((value) => Math.max(0, value - limit))}>
                                上一页
                            </Button>
                            <Button variant="secondary" size="sm" disabled={!hasNext} trailingIcon={<ChevronRight />} onClick={() => setOffset((value) => value + limit)}>
                                下一页
                            </Button>
                        </div>
                    </div>
                ) : null}
            </div>
        </main>
    );
}

function SummaryCard({ label, value, loading }: { label: string; value: string; loading: boolean }) {
    return (
        <OceanGlassCard as="section" variant="card" className="p-4">
            <p className="text-xs text-[var(--ocean-air-text-muted)]">{label}</p>
            {loading ? (
                <div className="mt-3 h-6 w-2/3 rounded bg-[var(--ocean-glass-subtle)] motion-safe:animate-pulse" />
            ) : (
                <p className="mt-2 truncate text-lg font-semibold tracking-[-0.02em]" title={value}>
                    {value}
                </p>
            )}
        </OceanGlassCard>
    );
}

function UsageTable({ items }: { items: readonly DeveloperUsageItem[] }) {
    return (
        <OceanGlassCard as="section" variant="panel" className="overflow-hidden p-0" aria-label="用量记录">
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                    <caption className="sr-only">用量记录</caption>
                    <thead className="border-b border-[var(--ocean-glass-divider)] text-[var(--ocean-air-text-quiet)]">
                        <tr>
                            <th className="px-4 py-3 font-medium">请求</th>
                            <th className="px-4 py-3 font-medium">模型 / 能力</th>
                            <th className="px-4 py-3 font-medium">来源</th>
                            <th className="px-4 py-3 font-medium">用量 / 状态</th>
                            <th className="px-4 py-3 text-right font-medium">时间</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--ocean-glass-divider)]">
                        {items.map((item) => (
                            <tr key={item.request_id} className="text-[var(--ocean-air-text-muted)] transition-colors hover:bg-[var(--ocean-glass-subtle)]">
                                <td className="max-w-[220px] px-4 py-3">
                                    <Link href={`/usage/${encodeURIComponent(item.request_id)}`} className="group inline-flex max-w-full items-center gap-1.5 font-mono text-[var(--ocean-air-text)] hover:underline">
                                        <span className="truncate">{item.request_id}</span>
                                        <ExternalLink className="size-3 shrink-0 text-[var(--ocean-air-text-quiet)]" />
                                    </Link>
                                    <span className="mt-1 block truncate text-[11px]">{item.key_name}</span>
                                </td>
                                <td className="px-4 py-3">
                                    <span className="block font-medium text-[var(--ocean-air-text)]">{item.model}</span>
                                    <span className="mt-1 block text-[11px]">{item.capability}</span>
                                </td>
                                <td className="px-4 py-3">{item.key_id ? "API Key" : "网页创作"}</td>
                                <td className="px-4 py-3">
                                    <span className="block">{formatUnitAmount(item.quantity, item.unit)}</span>
                                    <StatusBadge tone={statusTone(item.status)}>{statusLabel(item.status)}</StatusBadge>
                                    {item.status === "reconciliation_required" ? <span className="mt-1 block text-[var(--ocean-air-warning-text)]">最终分配核对中</span> : null}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-right">{formatDate(item.occurred_at)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="grid gap-2 p-3 md:hidden">
                {items.map((item) => (
                    <article key={item.request_id} className="rounded-[16px] border border-[var(--ocean-glass-divider)] bg-[var(--ocean-glass-subtle)] p-3">
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <Link href={`/usage/${encodeURIComponent(item.request_id)}`} className="block truncate font-mono text-xs font-medium text-[var(--ocean-air-text)]">
                                    {item.request_id}
                                </Link>
                                <p className="mt-1 truncate text-[11px] text-[var(--ocean-air-text-muted)]">
                                    {item.model} · {item.capability}
                                </p>
                            </div>
                            <StatusBadge tone={statusTone(item.status)}>{statusLabel(item.status)}</StatusBadge>
                        </div>
                        <dl className="mt-3 grid gap-1.5 text-[11px]">
                            <div className="flex justify-between gap-3">
                                <dt className="text-[var(--ocean-air-text-quiet)]">用量</dt>
                                <dd>{formatUnitAmount(item.quantity, item.unit)}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-[var(--ocean-air-text-quiet)]">状态</dt>
                                <dd>{item.status === "reconciliation_required" ? "核对中" : statusLabel(item.status)}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-[var(--ocean-air-text-quiet)]">时间</dt>
                                <dd>{formatDate(item.occurred_at)}</dd>
                            </div>
                        </dl>
                    </article>
                ))}
            </div>
        </OceanGlassCard>
    );
}

function statusLabel(status: DeveloperUsageStatus) {
    return statusOptions.find((item) => item.value === status)?.label || status;
}
function statusTone(status: DeveloperUsageStatus): "neutral" | "success" | "warning" | "danger" {
    if (status === "settled") return "success";
    if (status === "reconciliation_required") return "warning";
    if (status === "released") return "neutral";
    return "neutral";
}
function formatDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatUnitAmount(amount: string, unit: DeveloperUsageUnit) {
    return `${amount} ${unitLabel(unit)}`;
}

function unitLabel(unit: DeveloperUsageUnit) {
    switch (unit) {
        case "POINT":
            return "积分";
        case "LEGACY_CREDIT":
            return "旧站原始计量";
        case "IMAGE_GENERATION":
            return "图片次数";
        case "VIDEO_GENERATION":
            return "视频次数";
        case "VIDEO_SECONDS":
            return "视频秒数";
        case "SEARCH_CALL":
            return "搜索调用";
        case "TOKEN":
            return "Token";
        case "AUDIO_GENERATION":
            return "音频次数";
    }
}
