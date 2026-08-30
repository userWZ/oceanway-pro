"use client";

import { Button, Tag } from "antd";
import { ArrowLeft, CheckCircle2, Clock3, ReceiptText, RefreshCw, RotateCcw, ShieldCheck, XCircle } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { OceanContentCard, OceanGlassCard, OceanLoadingShell, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { cancelBillingOrder, getBillingOrder, subscribeBillingOrder, type BillingOrder } from "@/services/api/billing";
import { useUserStore, type LocalUser } from "@/stores/use-user-store";

import styles from "./billing-result-page.module.css";

export function BillingResultPage({ mode, orderId }: { mode: "success" | "cancel"; orderId: string }) {
    const [order, setOrder] = useState<BillingOrder | null>(null);
    const [loading, setLoading] = useState(true);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState("");
    const setUser = useUserStore((state) => state.setUser);
    const refreshedPaidOrderId = useRef("");

    const refreshUser = useCallback(async () => {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        const payload = (await response.json().catch(() => ({}))) as { user?: LocalUser | null };
        if (payload.user) setUser(payload.user);
    }, [setUser]);

    const applyOrder = useCallback(
        (nextOrder: BillingOrder) => {
            setOrder(nextOrder);
            setLoading(false);
            setError("");
            if (nextOrder.status === "paid" && refreshedPaidOrderId.current !== nextOrder.id) {
                refreshedPaidOrderId.current = nextOrder.id;
                void refreshUser();
            }
        },
        [refreshUser],
    );

    useEffect(() => {
        let active = true;
        if (!orderId) {
            setError("支付结果缺少订单编号");
            setLoading(false);
            return;
        }
        if (mode === "success") {
            const unsubscribe = subscribeBillingOrder(
                orderId,
                (nextOrder) => {
                    if (active) applyOrder(nextOrder);
                },
                () => {
                    if (!active) return;
                    setLoading(false);
                    setError("实时状态连接暂时中断，正在自动恢复，也可以手动检查订单。");
                },
            );
            return () => {
                active = false;
                unsubscribe();
            };
        }
        void (async () => {
            try {
                const payload = await cancelBillingOrder(orderId);
                if (active) applyOrder(payload.order);
            } catch (value) {
                if (!active) return;
                setError(value instanceof Error ? value.message : "支付结果加载失败");
                setLoading(false);
            }
        })();
        return () => {
            active = false;
        };
    }, [applyOrder, mode, orderId]);

    const checkOrder = async () => {
        if (!orderId || checking) return;
        setChecking(true);
        try {
            applyOrder((await getBillingOrder(orderId)).order);
        } catch (value) {
            setError(value instanceof Error ? value.message : "支付结果加载失败");
        } finally {
            setChecking(false);
        }
    };

    const paid = order?.status === "paid";
    const canceled = mode === "cancel" || order?.status === "canceled" || order?.status === "closed";
    const refunded = order?.status === "refunding" || order?.status === "refunded";
    const pending = !order || order.status === "pending";
    const Icon = paid ? CheckCircle2 : canceled ? XCircle : refunded ? RotateCcw : Clock3;
    const title = paid ? "支付成功" : order?.status === "closed" ? "订单已关闭" : canceled ? "支付已取消" : order?.status === "refunded" ? "订单已退款" : order?.status === "refunding" ? "订单退款中" : "支付结果确认中";
    const description = paid
        ? "套餐权益和积分已经更新。"
        : order?.status === "closed"
          ? "订单已超过支付有效期，你可以重新选择套餐和支付方式。"
          : canceled
            ? "订单已取消，你可以重新选择套餐和支付方式。"
            : order?.status === "refunded"
              ? "该订单已经完成退款。"
              : order?.status === "refunding"
                ? "退款正在处理中，可前往订单记录查看进度。"
                : "正在等待支付回调，可随时离开并在订单记录中查看最终状态。";
    const statusLabel = paid ? "已支付" : order?.status === "closed" ? "已关闭" : canceled ? "已取消" : order?.status === "refunded" ? "已退款" : order?.status === "refunding" ? "退款中" : "待确认";
    const statusTone = paid ? "success" : refunded ? "info" : canceled ? "danger" : "warning";

    return (
        <main className={`${styles.page} profile-page-scroll`} data-ocean-page="billing-result" data-ocean-result-mode={mode} data-ocean-result-state={loading ? "loading" : paid ? "paid" : canceled ? "canceled" : refunded ? "refunded" : "pending"}>
            <div className={styles.container}>
                {loading ? (
                    <OceanLoadingShell className={styles.loadingShell} label="正在确认支付结果" />
                ) : (
                    <OceanReveal>
                        <OceanGlassCard as="section" variant="hero" className={styles.resultCard} aria-labelledby="billing-result-title">
                            <div className={`${styles.resultIcon} ${paid ? styles.resultIconSuccess : canceled ? styles.resultIconDanger : refunded ? styles.resultIconInfo : styles.resultIconWarning}`} aria-hidden="true">
                                <Icon className="size-8" />
                            </div>
                            <h1 id="billing-result-title" className={styles.title}>
                                {title}
                            </h1>
                            <p className={styles.description} role={error ? "alert" : undefined}>
                                {error || description}
                            </p>

                            <OceanStatusCluster
                                className={styles.status}
                                label="支付结果状态"
                                live
                                items={[
                                    { id: "order", label: "订单状态", detail: statusLabel, tone: statusTone, icon: <ShieldCheck className="size-4" /> },
                                    { id: "sync", label: "账户同步", detail: paid ? "权益已更新" : "以订单记录为准", tone: paid ? "success" : "neutral" },
                                ]}
                            />

                            {mode === "success" && pending ? (
                                <Button className={styles.refreshButton} icon={<RefreshCw className="size-4" />} loading={checking} onClick={() => void checkOrder()}>
                                    重新检查
                                </Button>
                            ) : null}

                            {order ? (
                                <OceanContentCard
                                    className={styles.orderCard}
                                    title={
                                        <span className={styles.orderLabel}>
                                            订单号 <span className={styles.orderNo}>{order.orderNo}</span>
                                        </span>
                                    }
                                    description={order.subject}
                                    meta={
                                        <span className={styles.orderMeta}>
                                            <span>当前状态</span>
                                            <Tag color={statusTagColor(statusTone)}>{statusLabel}</Tag>
                                        </span>
                                    }
                                    media={
                                        <span className={styles.orderIcon} aria-hidden="true">
                                            <ReceiptText className="size-4" />
                                        </span>
                                    }
                                />
                            ) : null}

                            <div className={styles.actions}>
                                <Link href="/billing" className={styles.secondaryAction}>
                                    <ArrowLeft className="size-4" aria-hidden="true" />
                                    返回充值中心
                                </Link>
                                <Link href="/profile?section=orders" className={styles.primaryAction}>
                                    <ReceiptText className="size-4" aria-hidden="true" />
                                    查看订单记录
                                </Link>
                            </div>
                        </OceanGlassCard>
                    </OceanReveal>
                )}
            </div>
        </main>
    );
}

function statusTagColor(tone: "success" | "info" | "danger" | "warning") {
    if (tone === "success") return "green";
    if (tone === "danger") return "red";
    if (tone === "warning") return "gold";
    return "default";
}
