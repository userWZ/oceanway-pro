"use client";

import { Button } from "antd";
import { ArrowUpRight, Check } from "lucide-react";
import { useEffect, useState } from "react";

import { CreditSymbol, formatCreditAmount } from "@/constant/credits";
import type { BillingProduct } from "@/services/api/billing";

type BillingPlanGridProps = {
    products: BillingProduct[];
    onSelect: (product: BillingProduct) => void;
    variant?: "modal" | "page";
};

export function BillingPlanGrid({ products, onSelect, variant = "page" }: BillingPlanGridProps) {
    const recommendedId = products.find((product) => productMetadata(product).recommended)?.id || products[Math.min(1, products.length - 1)]?.id;
    const [activeProductId, setActiveProductId] = useState(recommendedId);

    useEffect(() => {
        if (!products.some((product) => product.id === activeProductId)) setActiveProductId(recommendedId);
    }, [activeProductId, products, recommendedId]);

    const activeProduct = products.find((product) => product.id === activeProductId) || products[0];
    const activeProductIndex = Math.max(
        0,
        products.findIndex((product) => product.id === activeProduct?.id),
    );
    return (
        <div className="billing-plan-grid" data-ocean-component="billing-plan-grid" data-ocean-billing-variant={variant}>
            <div className="billing-plan-mobile-tabs mb-2 sm:hidden">
                <div className="billing-plan-mobile-heading mb-2 flex items-center justify-between px-1 text-xs">
                    <span className="billing-plan-muted font-medium">选择方案</span>
                    <span className="billing-plan-quiet tabular-nums">
                        {products.length ? activeProductIndex + 1 : 0} / {products.length}
                    </span>
                </div>
                <div className="-mx-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="flex min-w-full gap-1.5" role="tablist" aria-label="套餐选择">
                        {products.map((product) => {
                            const selected = product.id === activeProduct?.id;
                            const pricing = productPricing(product);
                            return (
                                <button
                                    key={product.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    data-ocean-billing-tab={product.id}
                                    data-active={selected ? "true" : "false"}
                                    className={`billing-plan-tab liquid-glass-control relative min-w-0 overflow-hidden px-2 py-1.5 text-left transition ${products.length === 1 ? "w-full" : "w-36 shrink-0"}`}
                                    onClick={(event) => {
                                        setActiveProductId(product.id);
                                        event.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
                                    }}
                                >
                                    <span className="billing-plan-tab-title block truncate text-sm font-semibold">{product.name}</span>
                                    <span className="billing-plan-tab-meta mt-1 flex min-w-0 items-center gap-1.5 truncate text-xs">
                                        <span>¥ {formatYuan(pricing.saleUnitAmountCents)}</span>
                                        {pricing.discountCents > 0 ? <span className="billing-plan-strike truncate text-[10px] line-through">¥ {formatYuan(pricing.listUnitAmountCents)}</span> : null}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="sm:hidden" data-billing-plan-layout={variant} data-ocean-billing-layout="mobile">
                {activeProduct ? <PlanCard product={activeProduct} index={products.findIndex((item) => item.id === activeProduct.id)} recommended={activeProduct.id === recommendedId} variant={variant} onSelect={onSelect} /> : null}
            </div>

            <div className={`hidden sm:grid ${gridClass(products.length, variant)}`} data-billing-plan-layout={variant} data-ocean-billing-layout="desktop">
                {products.map((product, index) => {
                    return <PlanCard key={product.id} product={product} index={index} recommended={product.id === recommendedId} variant={variant} onSelect={onSelect} />;
                })}
            </div>
        </div>
    );
}

function PlanCard({ product, index, recommended, variant, onSelect }: { product: BillingProduct; index: number; recommended: boolean; variant: "modal" | "page"; onSelect: (product: BillingProduct) => void }) {
    if (variant === "modal") return <CompactPlanCard product={product} recommended={recommended} onSelect={onSelect} />;

    const metadata = productMetadata(product);
    const pricing = productPricing(product);
    const promotion = pricing.discountCents > 0 ? pricing.promotion : undefined;
    const isPointsProduct = product.productKind === "points";
    const features = featureLines(product, metadata.features).slice(0, 4);
    return (
        <article
            data-billing-plan-card={product.id}
            data-ocean-component="billing-plan-card"
            data-ocean-billing-density="regular"
            data-ocean-billing-recommended={recommended ? "true" : "false"}
            className="billing-plan-card relative flex h-full min-w-0 flex-col overflow-hidden p-4 transition sm:p-5"
        >
            <div className="relative flex min-h-7 items-center justify-between gap-3">
                <span className="billing-plan-kicker text-[10px] font-semibold tracking-[0.14em] sm:text-[11px] sm:tracking-[0.16em]">VOZEB PASS · {String(index + 1).padStart(2, "0")}</span>
                {promotion ? (
                    <span className="billing-plan-promotion rounded-full px-2 py-0.5 text-[10px] font-semibold sm:px-3 sm:py-1 sm:text-[11px]">{promotion.label}</span>
                ) : recommended ? (
                    <span className="billing-plan-recommended rounded-full px-2 py-0.5 text-[10px] font-semibold sm:px-3 sm:py-1 sm:text-[11px]">推荐方案</span>
                ) : metadata.highlight ? (
                    <span className="billing-plan-highlight rounded-full px-3 py-1 text-[11px] font-medium">{metadata.highlight}</span>
                ) : null}
            </div>

            <div className="relative mt-4 sm:mt-5">
                <h3 className="billing-plan-title line-clamp-2 text-xl font-semibold leading-tight tracking-tight sm:min-h-[4.25rem] sm:text-[1.7rem]">{product.name}</h3>
                <p className="billing-plan-description mt-2 hidden min-h-12 line-clamp-2 text-sm leading-6 sm:block">{product.description || "适合持续完成多媒体创作与商业项目交付。"}</p>
            </div>

            <div className="billing-plan-divider relative mt-4 flex flex-col gap-4 pt-4 sm:mt-5 sm:flex-row sm:items-end sm:justify-between sm:gap-3 sm:pt-5">
                <div data-billing-plan-price className="flex min-w-0 flex-wrap items-end gap-x-1 gap-y-1">
                    <span className="billing-plan-price-currency pb-1 text-sm font-medium">¥</span>
                    <span className="billing-plan-price min-w-0 break-all text-3xl font-semibold leading-none sm:text-[2.35rem]">{formatYuan(pricing.saleUnitAmountCents)}</span>
                    <span className="billing-plan-period pb-1 text-sm">/ {isPointsProduct ? "一次性" : periodLabel(product.periodDays)}</span>
                </div>
                <Button type="primary" data-billing-plan-action className="billing-plan-action !h-10 w-full shrink-0 px-5 text-sm sm:w-auto sm:min-w-28" onClick={() => onSelect(product)}>
                    <span className="inline-flex items-center gap-2">
                        {isPointsProduct ? "立即充值" : "购买套餐"} <ArrowUpRight className="size-4" />
                    </span>
                </Button>
            </div>

            <div aria-hidden={promotion ? undefined : true} className={`billing-plan-savings relative mt-2 flex min-h-5 flex-wrap items-center gap-x-2 text-xs ${promotion ? "" : "invisible"}`}>
                {promotion ? (
                    <>
                        <span className="line-through">日常价 ¥ {formatYuan(pricing.listUnitAmountCents)}</span>
                        <span className="billing-plan-savings-value font-medium">省 ¥ {formatYuan(pricing.discountCents)}</span>
                    </>
                ) : (
                    <span>标准价格</span>
                )}
            </div>

            <ul className="billing-plan-features relative mt-4 flex-1 space-y-2.5 pt-4 sm:mt-5 sm:pt-5">
                <li className="billing-plan-feature flex gap-2 text-xs leading-5 sm:gap-2.5 sm:text-sm">
                    <span className="billing-plan-feature-icon mt-0.5 grid size-4 shrink-0 place-items-center rounded-full">
                        <CreditSymbol className="text-[10px]" />
                    </span>
                    <span>
                        <strong className="billing-plan-feature-value font-semibold">{formatCreditAmount(product.pointsAmount)}</strong> {isPointsProduct ? "永久积分" : "创作积分"}
                    </span>
                </li>
                {features.map((line) => (
                    <li key={line} className="billing-plan-feature hidden gap-2.5 text-sm leading-5 sm:flex">
                        <span className="billing-plan-feature-icon mt-0.5 grid size-4 shrink-0 place-items-center rounded-full">
                            <Check className="size-3" />
                        </span>
                        <span>{line}</span>
                    </li>
                ))}
            </ul>
        </article>
    );
}

function CompactPlanCard({ product, recommended, onSelect }: { product: BillingProduct; recommended: boolean; onSelect: (product: BillingProduct) => void }) {
    const metadata = productMetadata(product);
    const pricing = productPricing(product);
    const promotion = pricing.discountCents > 0 ? pricing.promotion : undefined;
    const isPointsProduct = product.productKind === "points";
    const features = featureLines(product, metadata.features).slice(0, 2);
    return (
        <article
            data-billing-plan-card={product.id}
            data-billing-plan-density="compact"
            data-ocean-component="billing-plan-card"
            data-ocean-billing-density="compact"
            data-ocean-billing-recommended={recommended ? "true" : "false"}
            className="billing-plan-card billing-plan-card-compact relative min-w-0 overflow-hidden p-3.5 transition sm:p-4"
        >
            <div className="flex min-h-7 items-start justify-between gap-2">
                <h3 className="billing-plan-title line-clamp-1 min-w-0 text-base font-semibold leading-6">{product.name}</h3>
                {promotion ? (
                    <span className="billing-plan-promotion max-w-[60%] truncate rounded-full px-1.5 py-0.5 text-[10px] font-semibold">{promotion.label}</span>
                ) : recommended ? (
                    <span className="billing-plan-recommended rounded-full px-1.5 py-0.5 text-[10px] font-semibold">推荐</span>
                ) : metadata.highlight ? (
                    <span className="billing-plan-highlight max-w-[60%] truncate text-[10px] font-medium">{metadata.highlight}</span>
                ) : null}
            </div>
            <p className="billing-plan-description mt-0.5 line-clamp-2 text-xs leading-[18px]">{product.description || "适合持续完成多媒体创作与项目交付。"}</p>

            <div className="billing-plan-divider billing-plan-compact-price mt-3 flex flex-wrap items-end justify-between gap-3 py-3">
                <div className="min-w-0">
                    <div className="flex min-w-0 flex-wrap items-end gap-x-1 gap-y-1" data-billing-plan-price>
                        <span className="billing-plan-price-currency pb-0.5 text-xs font-medium">¥</span>
                        <span className="billing-plan-price min-w-0 break-all text-2xl font-semibold leading-none">{formatYuan(pricing.saleUnitAmountCents)}</span>
                        <span className="billing-plan-period pb-0.5 text-xs">/ {isPointsProduct ? "一次性" : periodLabel(product.periodDays)}</span>
                    </div>
                    {promotion ? (
                        <div className="billing-plan-savings mt-1 flex flex-wrap items-center gap-x-1.5 text-[10px]">
                            <span className="line-through">¥ {formatYuan(pricing.listUnitAmountCents)}</span>
                            <span className="billing-plan-savings-value font-medium">省 ¥ {formatYuan(pricing.discountCents)}</span>
                        </div>
                    ) : null}
                </div>
                <div className="billing-plan-points flex shrink-0 items-center gap-1.5 text-xs">
                    <span className="billing-plan-feature-icon grid size-5 place-items-center rounded-md">
                        <CreditSymbol className="text-[11px]" />
                    </span>
                    <span className="billing-plan-feature-value whitespace-nowrap font-semibold">{formatCreditAmount(product.pointsAmount)}</span>
                    <span className="billing-plan-period hidden lg:inline">积分</span>
                </div>
            </div>

            <ul className="mt-3 space-y-1.5">
                {features.map((line) => (
                    <li key={line} className="billing-plan-feature flex min-w-0 gap-2 text-xs leading-5">
                        <span className="billing-plan-feature-icon mt-0.5 grid size-4 shrink-0 place-items-center rounded-full">
                            <Check className="size-3" />
                        </span>
                        <span className="line-clamp-1">{line}</span>
                    </li>
                ))}
            </ul>

            <Button type="primary" data-billing-plan-action className="billing-plan-action mt-3 !h-9 w-full text-sm" onClick={() => onSelect(product)}>
                <span className="inline-flex items-center gap-1.5">
                    {isPointsProduct ? "立即充值" : "选择套餐"} <ArrowUpRight className="size-3.5" />
                </span>
            </Button>
        </article>
    );
}

function gridClass(count: number, variant: "modal" | "page") {
    if (variant === "modal") {
        if (count === 1) return "mx-auto max-w-sm items-start gap-3";
        if (count === 2) return "mx-auto w-full grid-cols-2 items-start gap-3";
        if (count === 3) return "mx-auto w-full items-start gap-3 md:grid-cols-3";
        return "mx-auto w-full items-start gap-3 md:grid-cols-2 lg:grid-cols-4";
    }
    if (count === 1) return "mx-auto grid max-w-lg items-stretch gap-5";
    if (count === 2) return "mx-auto grid w-full max-w-[920px] items-stretch gap-5 md:grid-cols-2";
    return "mx-auto grid w-full max-w-6xl items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3";
}

function productMetadata(product: BillingProduct) {
    const metadata = product.metadata && typeof product.metadata === "object" && !Array.isArray(product.metadata) ? (product.metadata as Record<string, unknown>) : {};
    const features = Array.isArray(metadata.features) ? metadata.features.filter((item): item is string => typeof item === "string" && Boolean(item.trim())).slice(0, 6) : [];
    return {
        recommended: metadata.recommended === true,
        highlight: typeof metadata.highlight === "string" ? metadata.highlight.trim().slice(0, 24) : "",
        features,
    };
}

function featureLines(product: BillingProduct, configured: string[]) {
    if (configured.length) return configured;
    if (product.productKind === "points") return ["支付成功后一次性到账", "永久积分不会按日过期", "订单与积分流水可查"];
    return ["图片、视频、音频与 Agent 创作", "适用于个人创作与商业项目交付", "订单、套餐和积分流水统一管理", product.periodDays ? `${product.periodDays} 天完整套餐权益` : "长期有效套餐权益"];
}

function periodLabel(periodDays: number) {
    if (!periodDays) return "长期";
    if (periodDays === 30) return "月";
    if (periodDays === 365) return "年";
    return `${periodDays} 天`;
}

function formatYuan(amountCents: number) {
    return (Math.max(0, amountCents) / 100).toLocaleString("zh-CN", { minimumFractionDigits: amountCents % 100 ? 2 : 0, maximumFractionDigits: 2 });
}

function productPricing(product: BillingProduct): BillingProduct["pricing"] {
    return (
        product.pricing || {
            listUnitAmountCents: product.amountCents,
            saleUnitAmountCents: product.amountCents,
            discountCents: 0,
        }
    );
}
