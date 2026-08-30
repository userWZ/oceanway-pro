"use client";

import { App, Empty, Modal, Spin } from "antd";
import { BadgeCheck, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";

import { BillingPlanGrid } from "@/components/billing/billing-plan-grid";
import { OceanGlassCard } from "@/components/ocean";
import { listBillingProducts, type BillingProduct } from "@/services/api/billing";

export function BillingPlansModal({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (product: BillingProduct) => void }) {
    const { message } = App.useApp();
    const [products, setProducts] = useState<BillingProduct[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!open || products.length || loading) return;
        setLoading(true);
        void listBillingProducts()
            .then((payload) => setProducts(payload.products || []))
            .catch((error) => message.error(error instanceof Error ? error.message : "套餐加载失败"))
            .finally(() => setLoading(false));
    }, [loading, message, open, products.length]);

    return (
        <Modal
            rootClassName="billing-plans-modal profile-page-scroll"
            title={null}
            open={open}
            width={modalWidth(products.length)}
            centered
            footer={null}
            closable={false}
            onCancel={onClose}
            styles={{ container: { padding: 0, overflow: "hidden" }, body: { padding: 0, maxHeight: "calc(100dvh - 32px)", overflowY: "auto" } }}
        >
            <div className="billing-plans-surface" data-ocean-component="billing-plans-modal">
                <div className="billing-plans-header relative px-4 py-3 sm:px-5">
                    <button
                        type="button"
                        className="billing-plans-close liquid-glass-control absolute right-3 top-3 z-10 grid size-8 place-items-center transition disabled:cursor-not-allowed disabled:opacity-45"
                        aria-label="关闭套餐选择"
                        title="关闭"
                        onClick={onClose}
                    >
                        <X className="size-4" />
                    </button>
                    <div className="mx-auto flex max-w-[1060px] items-center justify-between gap-4 pr-11">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <span className="billing-plans-brand-mark grid size-8 shrink-0 place-items-center">
                                <Sparkles className="size-4" />
                            </span>
                            <div className="min-w-0">
                                <div className="billing-plans-title text-sm font-semibold">升级创作套餐</div>
                                <div className="billing-plans-subtitle mt-0.5 truncate text-xs">选择方案后进入安全结算</div>
                            </div>
                        </div>
                        <span className="billing-plans-success hidden items-center gap-1.5 text-xs font-medium sm:inline-flex">
                            <BadgeCheck className="size-4" /> 支付成功自动到账
                        </span>
                    </div>
                </div>

                <div className="billing-plans-body px-2.5 py-2.5 sm:px-4 sm:py-4">
                    {loading ? (
                        <div className="grid min-h-32 place-items-center">
                            <Spin />
                        </div>
                    ) : products.length ? (
                        <div className="mx-auto max-w-[1060px]">
                            <BillingPlanGrid
                                variant="modal"
                                products={products}
                                onSelect={(product) => {
                                    onClose();
                                    onSelect(product);
                                }}
                            />
                        </div>
                    ) : (
                        <OceanGlassCard as="section" variant="panel" className="billing-plans-empty mx-auto max-w-3xl py-8" aria-label="套餐列表为空">
                            <Empty description="暂无已上架套餐" />
                        </OceanGlassCard>
                    )}
                </div>
            </div>
        </Modal>
    );
}

function modalWidth(productCount: number) {
    if (productCount <= 1) return "min(94vw, 520px)";
    if (productCount === 2) return "min(94vw, 860px)";
    if (productCount === 3) return "min(96vw, 1040px)";
    return "min(96vw, 1180px)";
}
