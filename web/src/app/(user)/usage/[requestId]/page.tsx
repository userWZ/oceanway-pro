"use client";

import { ArrowLeft, CheckCircle2, Clock3, RefreshCw, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { OceanGlassCard, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { Button, EmptyState, StatusBadge } from "@/components/ui";
import { getDeveloperUsageDetail, DeveloperApiError } from "@/services/api/developer";
import type { DeveloperUsageDetail, DeveloperUsageStatus, DeveloperUsageUnit } from "@/integrations/oceanway/developer-contracts";

export default function UsageDetailPage() {
    const params = useParams<{ requestId: string }>();
    const requestId = typeof params.requestId === "string" ? params.requestId : "";
    const [detail, setDetail] = useState<DeveloperUsageDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadDetail = useCallback(
        async (signal?: AbortSignal) => {
            if (!requestId) return;
            setLoading(true);
            setError(null);
            try {
                setDetail(await getDeveloperUsageDetail(requestId, signal));
            } catch (cause) {
                if (!signal?.aborted) setError(cause instanceof DeveloperApiError ? cause.message : "请求详情暂时无法加载");
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [requestId],
    );

    useEffect(() => {
        const controller = new AbortController();
        void loadDetail(controller.signal);
        return () => controller.abort();
    }, [loadDetail]);

    return (
        <main className="h-full min-h-0 overflow-y-auto px-3 py-4 text-[var(--ocean-air-text)] sm:px-6 sm:py-6 lg:px-8 lg:py-8">
            <div className="mx-auto w-full max-w-[1120px] pb-4">
                <OceanReveal>
                    <Link href="/usage" className="inline-flex items-center gap-1.5 text-xs text-[var(--ocean-air-text-muted)] hover:text-[var(--ocean-air-text)]">
                        <ArrowLeft className="size-3.5" />
                        返回用量中心
                    </Link>
                    <header className="mt-5">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="grid size-9 place-items-center rounded-[13px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-text-muted)]">
                                <ActivityIcon />
                            </span>
                            <h1 className="text-xl font-semibold tracking-[-0.02em] sm:text-2xl">请求详情</h1>
                        </div>
                        <p className="mt-2 break-all font-mono text-xs text-[var(--ocean-air-text-muted)]">{requestId}</p>
                    </header>
                </OceanReveal>
                {error ? (
                    <div
                        className="mt-5 flex items-center justify-between gap-3 rounded-[16px] border border-[color-mix(in_srgb,var(--ocean-air-danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-danger)_8%,transparent)] px-3 py-2.5 text-xs text-[var(--ocean-air-danger-text)]"
                        role="alert"
                    >
                        <span>{error}</span>
                        <button type="button" className="underline underline-offset-2" onClick={() => void loadDetail()}>
                            重试
                        </button>
                    </div>
                ) : null}
                {loading ? (
                    <div className="mt-5 grid gap-4">
                        <div className="h-44 rounded-[22px] bg-[var(--ocean-glass-subtle)] motion-safe:animate-pulse" aria-busy="true" />
                        <div className="h-64 rounded-[22px] bg-[var(--ocean-glass-subtle)] motion-safe:animate-pulse" aria-busy="true" />
                    </div>
                ) : detail ? (
                    <DetailContent detail={detail} />
                ) : (
                    <div className="mt-5">
                        <EmptyState
                            title="找不到这条请求"
                            description="请求不存在、已移除，或不属于当前账号。"
                            action={
                                <Button variant="secondary" leadingIcon={<RefreshCw />} onClick={() => void loadDetail()}>
                                    重新加载
                                </Button>
                            }
                        />
                    </div>
                )}
            </div>
        </main>
    );
}

function DetailContent({ detail }: { detail: DeveloperUsageDetail }) {
    const final = detail.final_consumption;
    const reconciliation = detail.reconciliation;
    return (
        <OceanReveal className="mt-5">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
                <div className="grid gap-4">
                    <OceanGlassCard as="section" variant="panel" className="p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <p className="text-xs text-[var(--ocean-air-text-muted)]">公开模型</p>
                                <h2 className="mt-1 text-lg font-semibold">{detail.model}</h2>
                                <p className="mt-1 text-xs text-[var(--ocean-air-text-muted)]">
                                    {detail.capability} · {detail.source === "api" ? "API" : "网页创作"}
                                </p>
                            </div>
                            <StatusBadge tone={detail.status === "settled" ? "success" : detail.status === "reconciliation_required" ? "warning" : "neutral"}>{statusLabel(detail.status)}</StatusBadge>
                        </div>
                        <div className="mt-5 grid gap-3 sm:grid-cols-3">
                            <Metric label="Key" value={detail.key_name || "网页创作"} />
                            <Metric label="发生时间" value={formatDate(detail.occurred_at)} />
                            <Metric label="最终分配" value={formatFinalConsumption(final, detail.status, reconciliation?.state)} />
                        </div>
                        <div className="mt-4 grid gap-3 border-t border-[var(--ocean-glass-divider)] pt-4 sm:grid-cols-2">
                            <Metric label="请求用量" value={formatUsageQuantity(detail.requested_usage)} />
                            <Metric label="实际用量" value={formatUsageQuantity(detail.actual_usage)} />
                        </div>
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="card" className="p-4 sm:p-5">
                        <h2 className="text-sm font-semibold">请求生命周期</h2>
                        <div className="mt-4 grid gap-3 sm:grid-cols-4">
                            {[
                                ["created_at", "已创建"],
                                ["reserved_at", "已预留"],
                                ["dispatched_at", "已发送"],
                                ["completed_at", "已完成"],
                            ].map(([key, label]) => (
                                <div key={key} className="flex items-start gap-2">
                                    <span className="mt-0.5 grid size-6 place-items-center rounded-full bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-text-muted)]">
                                        <Clock3 className="size-3.5" />
                                    </span>
                                    <div>
                                        <p className="text-xs font-medium">{label}</p>
                                        <p className="mt-1 text-[11px] text-[var(--ocean-air-text-muted)]">
                                            {formatDate(
                                                key === "created_at"
                                                    ? detail.lifecycle.created_at
                                                    : key === "reserved_at"
                                                      ? detail.lifecycle.reserved_at || "—"
                                                      : key === "dispatched_at"
                                                        ? detail.lifecycle.dispatched_at || "—"
                                                        : detail.lifecycle.completed_at || "—",
                                            )}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="card" className="p-4 sm:p-5">
                        <h2 className="text-sm font-semibold">计量明细</h2>
                        <div className="mt-3 divide-y divide-[var(--ocean-glass-divider)]">
                            {detail.meter_items.length ? (
                                detail.meter_items.map((item) => (
                                    <div key={`${item.meter}-${item.unit}`} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                                        <span className="text-[var(--ocean-air-text-muted)]">{item.meter}</span>
                                        <span>{formatUnitAmount(item.quantity, item.unit)}</span>
                                    </div>
                                ))
                            ) : (
                                <p className="py-2 text-xs text-[var(--ocean-air-text-muted)]">暂无计量明细</p>
                            )}
                        </div>
                        <p className="mt-3 text-[11px] leading-5 text-[var(--ocean-air-text-quiet)]">计量明细展示服务端原始数量；最终分配以结算或对账状态为准。</p>
                    </OceanGlassCard>
                </div>
                <aside className="grid content-start gap-4">
                    <OceanGlassCard as="section" variant="card" className="p-4 sm:p-5">
                        <h2 className="text-sm font-semibold">资金分摊</h2>
                        <div className="mt-3 grid gap-3">
                            <Funding title="预留" items={detail.funding.reserved} />
                            <Funding title="已结算" items={detail.funding.settled} />
                            <Funding title="已释放" items={detail.funding.released} />
                        </div>
                    </OceanGlassCard>
                    <OceanGlassCard as="section" variant="card" className="p-4 sm:p-5">
                        {reconciliation?.state === "pending" || detail.status === "reconciliation_required" ? (
                            <div className="flex items-start gap-3">
                                <ShieldAlert className="mt-0.5 size-4 text-[var(--ocean-air-warning-text)]" />
                                <div>
                                    <h2 className="text-sm font-semibold">正在核对</h2>
                                    <p className="mt-1 text-xs leading-5 text-[var(--ocean-air-text-muted)]">该请求的最终消费尚未确认。请等待服务端核对，不要重复执行或手动退款。</p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="mt-0.5 size-4 text-[var(--ocean-air-success-text)]" />
                                <div>
                                    <h2 className="text-sm font-semibold">状态已记录</h2>
                                    <p className="mt-1 text-xs leading-5 text-[var(--ocean-air-text-muted)]">此页面只读展示服务端事实，不会触发重试或扣费。</p>
                                </div>
                            </div>
                        )}
                    </OceanGlassCard>
                    <OceanStatusCluster
                        label="请求详情状态"
                        items={[
                            { id: "lifecycle", label: "当前状态", detail: statusLabel(detail.status), tone: detail.status === "settled" ? "success" : detail.status === "reconciliation_required" ? "warning" : "neutral" },
                            { id: "privacy", label: "仅当前账号可见", detail: "详情接口按用户范围返回", tone: "neutral" },
                        ]}
                    />
                </aside>
            </div>
        </OceanReveal>
    );
}
function Metric({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0">
            <p className="text-[11px] text-[var(--ocean-air-text-quiet)]">{label}</p>
            <p className="mt-1 truncate text-xs font-medium" title={value}>
                {value}
            </p>
        </div>
    );
}
function Funding({ title, items }: { title: string; items: Array<{ source_class: string; unit: string; amount: string }> }) {
    return (
        <div>
            <p className="text-xs text-[var(--ocean-air-text-muted)]">{title}</p>
            {items.length ? (
                <div className="mt-1 grid gap-1">
                    {items.map((item) => (
                        <div key={`${item.source_class}-${item.unit}`} className="flex justify-between gap-2 text-xs">
                            <span className="truncate">{fundingSourceLabel(item.source_class)}</span>
                            <span className="shrink-0">{formatUnitAmount(item.amount, item.unit as DeveloperUsageUnit)}</span>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="mt-1 text-[11px] text-[var(--ocean-air-text-quiet)]">—</p>
            )}
        </div>
    );
}
function statusLabel(status: DeveloperUsageStatus) {
    return { created: "已创建", reserved: "已预留", dispatched: "已发送", settled: "已结算", released: "已释放", reconciliation_required: "核对中" }[status];
}
function formatDate(value: string) {
    const date = new Date(value);
    return value === "—" || Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatFinalConsumption(value: { currency: string; amount: string } | null, status: DeveloperUsageStatus, reconciliationState?: "none" | "pending" | "resolved") {
    if (status === "reconciliation_required" || reconciliationState === "pending") return "核对中";
    if (status === "released") return "已释放 · 未形成最终消费";
    if (!value) return "未形成";
    return value.currency === "POINT" ? `${value.amount} 积分` : `${value.amount} 旧站原始计量`;
}

function formatUsageQuantity(value: { quantity: string; unit: DeveloperUsageUnit } | null) {
    return value ? formatUnitAmount(value.quantity, value.unit) : "未提供";
}

function formatUnitAmount(amount: string, unit: DeveloperUsageUnit | string) {
    return `${amount} ${unitLabel(unit)}`;
}

function unitLabel(unit: DeveloperUsageUnit | string) {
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
        default:
            return unit;
    }
}

function fundingSourceLabel(sourceClass: string) {
    return (
        (
            {
                subscription_image: "订阅图片额度",
                add_on_image: "加购图片额度",
                campaign_image: "活动图片额度",
                subscription_points: "订阅积分",
                add_on_points: "加购积分",
                gift_points: "赠送积分",
                promo_points: "活动积分",
                account_points: "账户积分",
                legacy_balance: "旧站原始计量",
                top_up_points: "充值积分",
                other: "其他额度",
            } as Record<string, string>
        )[sourceClass] || "其他额度"
    );
}
function ActivityIcon() {
    return (
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
            <path d="M4 12h3l2-7 4 14 2-7h5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
    );
}
