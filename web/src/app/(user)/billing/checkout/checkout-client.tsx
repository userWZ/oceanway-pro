"use client";

import { App, Button, Popover, QRCode, Tag } from "antd";
import { ArrowLeft, Check, CheckCircle2, ChevronDown, Copy, CreditCard, ExternalLink, FileText, Landmark, LockKeyhole, Minus, Plus, QrCode, ReceiptText, RefreshCw, ShieldCheck, TicketPercent, WalletCards } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { OceanContentCard, OceanGlassCard, OceanLoadingShell, OceanReveal, OceanStatusCluster, OceanUtilityControl } from "@/components/ocean";
import { CreditSymbol, formatCreditAmount } from "@/constant/credits";
import { useCopyText } from "@/hooks/use-copy-text";
import { createBillingOrder, createPaymentCheckout, listBillingCoupons, listBillingProducts, quoteBillingOrder, type BillingProduct, type BillingQuote, type PaymentCheckout, type UserCoupon } from "@/services/api/billing";
import { openPaymentCheckoutWindow } from "./payment-checkout-window";

import styles from "./checkout-page.module.css";

const providers = [
    { label: "Stripe", value: "stripe", icon: CreditCard, description: "国际银行卡与数字钱包" },
    { label: "支付宝", value: "alipay", icon: Landmark, description: "支付宝安全支付" },
    { label: "微信支付", value: "wechat", icon: QrCode, description: "微信扫码支付" },
    { label: "PayPly", value: "payply", icon: WalletCards, description: "自定义支付接口" },
    { label: "人工确认", value: "manual", icon: FileText, description: "线下转账或人工开通" },
] as const;

export function BillingCheckoutPage({ productId }: { productId: string }) {
    const { message } = App.useApp();
    const copyText = useCopyText();
    const [product, setProduct] = useState<BillingProduct | null>(null);
    const [paymentProviders, setPaymentProviders] = useState<string[]>([]);
    const [provider, setProvider] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [coupons, setCoupons] = useState<UserCoupon[]>([]);
    const [selectedCouponId, setSelectedCouponId] = useState("");
    const [couponOpen, setCouponOpen] = useState(false);
    const [couponsLoading, setCouponsLoading] = useState(false);
    const [quote, setQuote] = useState<BillingQuote | null>(null);
    const [quoteLoading, setQuoteLoading] = useState(false);
    const [quoteError, setQuoteError] = useState("");
    const [mobileSection, setMobileSection] = useState<"summary" | "payment">("payment");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [checkout, setCheckout] = useState<PaymentCheckout | null>(null);
    const quoteRequest = useRef(0);
    const availableProviders = useMemo(() => providers.filter((item) => paymentProviders.includes(item.value)), [paymentProviders]);
    const selectedCoupon = useMemo(() => coupons.find((coupon) => coupon.id === selectedCouponId), [coupons, selectedCouponId]);

    const loadCoupons = useCallback(async () => {
        setCouponsLoading(true);
        try {
            const payload = await listBillingCoupons({ productId, quantity, pageSize: 50, includeTemplates: false });
            setCoupons(payload.coupons || []);
            setSelectedCouponId((current) => (current && payload.coupons.some((coupon) => coupon.id === current && coupon.applicable) ? current : ""));
            return payload.coupons || [];
        } catch (error) {
            message.error(error instanceof Error ? error.message : "优惠券加载失败");
            return [];
        } finally {
            setCouponsLoading(false);
        }
    }, [message, productId, quantity]);

    useEffect(() => {
        let active = true;
        void listBillingProducts()
            .then((payload) => {
                if (!active) return;
                const nextProduct = payload.products.find((item) => item.id === productId) || null;
                const nextProviders = payload.paymentProviders?.length ? payload.paymentProviders : ["manual"];
                setProduct(nextProduct);
                setPaymentProviders(nextProviders);
                setProvider(nextProviders[0] || "manual");
            })
            .catch((error) => message.error(error instanceof Error ? error.message : "支付信息加载失败"))
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [message, productId]);

    useEffect(() => {
        void loadCoupons();
    }, [loadCoupons]);

    useEffect(() => {
        if (!product) return;
        const requestId = ++quoteRequest.current;
        setQuoteLoading(true);
        setQuoteError("");
        void quoteBillingOrder({ productId: product.id, quantity, userCouponId: selectedCouponId || undefined })
            .then((payload) => {
                if (quoteRequest.current === requestId) setQuote(payload.quote);
            })
            .catch((error) => {
                if (quoteRequest.current !== requestId) return;
                setQuote(null);
                setQuoteError(error instanceof Error ? error.message : "结算价格加载失败");
            })
            .finally(() => {
                if (quoteRequest.current === requestId) setQuoteLoading(false);
            });
    }, [product, quantity, selectedCouponId]);

    const fallbackUnitAmountCents = product?.pricing?.saleUnitAmountCents ?? product?.amountCents ?? 0;
    const pricing = quote || {
        productId: product?.id || "",
        quantity,
        listAmountCents: (product?.pricing?.listUnitAmountCents ?? product?.amountCents ?? 0) * quantity,
        promotionDiscountCents: (product?.pricing?.discountCents ?? 0) * quantity,
        couponDiscountCents: 0,
        payableAmountCents: fallbackUnitAmountCents * quantity,
        promotion: product?.pricing?.promotion,
        pricingSnapshot: null,
    };

    const submit = async () => {
        if (!product || !provider) return;
        setSubmitting(true);
        try {
            const order = await createBillingOrder({ productId: product.id, provider, quantity, userCouponId: selectedCouponId || undefined });
            const result = await createPaymentCheckout(order.order.id, { provider });
            setCheckout(result.checkout);
        } catch (error) {
            message.error(error instanceof Error ? error.message : "创建支付订单失败");
            await loadCoupons();
        } finally {
            setSubmitting(false);
        }
    };

    const openCheckout = () => {
        if (!checkout) return;
        const result = openPaymentCheckoutWindow(checkout);
        if (result.status === "opened") return;
        if (result.status === "manual") {
            message.info("该订单需要管理员人工确认");
            return;
        }
        if (result.fallbackValue) copyText(result.fallbackValue, result.status === "blocked" ? "支付信息已复制，请粘贴到浏览器打开" : "支付信息已复制");
        message.warning(result.status === "blocked" ? "浏览器阻止了支付窗口，已复制支付信息。" : "支付地址无效或无法打开，请复制支付信息后手动打开。");
    };

    if (loading) {
        return (
            <main className={styles.page} data-ocean-page="billing-checkout" data-ocean-checkout-state="loading">
                <div className={styles.container}>
                    <OceanLoadingShell className={styles.loadingShell} label="正在准备安全结算" />
                </div>
            </main>
        );
    }

    if (!product) {
        return (
            <main className={styles.page} data-ocean-page="billing-checkout" data-ocean-checkout-state="missing">
                <div className={styles.container}>
                    <OceanReveal disabled>
                        <OceanGlassCard as="section" variant="panel" className={styles.emptyCard} aria-labelledby="billing-product-missing-title">
                            <span className={styles.stateIcon} aria-hidden="true">
                                <ReceiptText className="size-5" />
                            </span>
                            <h1 id="billing-product-missing-title" className={styles.stateTitle}>
                                套餐不存在或已下架
                            </h1>
                            <p className={styles.stateCopy}>当前商品不可用，请返回套餐中心重新选择。</p>
                            <Link href="/profile?section=billing" className={styles.primaryLink}>
                                返回套餐中心
                            </Link>
                        </OceanGlassCard>
                    </OceanReveal>
                </div>
            </main>
        );
    }

    return (
        <main
            className={styles.page}
            data-ocean-page="billing-checkout"
            data-ocean-checkout-state={checkout ? "checkout-created" : submitting ? "submitting" : quoteError ? "quote-error" : quoteLoading ? "quote-loading" : "ready"}
            data-ocean-payment-kind={checkout?.kind ?? "selection"}
        >
            <div className={styles.container}>
                <OceanReveal>
                    <header className={styles.header}>
                        <div className={styles.headerCopy}>
                            <div className={styles.eyebrow}>
                                <span className={styles.eyebrowIcon} aria-hidden="true">
                                    <CreditCard className="size-4" />
                                </span>
                                安全结算
                            </div>
                            <h1 className={styles.title}>确认订单</h1>
                            <p className={styles.description}>确认套餐、数量与支付方式，订单创建后再前往对应支付页面。</p>
                        </div>
                        <OceanStatusCluster
                            className={styles.status}
                            label="结算状态"
                            items={[
                                { id: "quote", label: "价格核算", detail: quoteLoading ? "更新中" : quoteError ? "需要重试" : "已同步", tone: quoteError ? "danger" : quoteLoading ? "info" : "success", loading: quoteLoading },
                                { id: "secure", label: "支付安全", detail: "订单创建后跳转", tone: "neutral", icon: <ShieldCheck className="size-4" /> },
                            ]}
                        />
                    </header>
                </OceanReveal>

                <div className={styles.toolbar}>
                    <Link href="/profile?section=billing" className={styles.backLink}>
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        返回套餐中心
                    </Link>
                    <span className={styles.securityNote}>
                        <LockKeyhole className="size-3.5" aria-hidden="true" />
                        VOZEB 安全结算
                    </span>
                </div>

                <div className={styles.mobileTabs} role="tablist" aria-label="结算步骤">
                    <OceanUtilityControl
                        role="tab"
                        aria-selected={mobileSection === "summary"}
                        active={mobileSection === "summary"}
                        className={styles.mobileTab}
                        icon={<ReceiptText className="size-4" aria-hidden="true" />}
                        label="订单明细"
                        onClick={() => setMobileSection("summary")}
                    />
                    <OceanUtilityControl
                        role="tab"
                        aria-selected={mobileSection === "payment"}
                        active={mobileSection === "payment"}
                        className={styles.mobileTab}
                        icon={<CreditCard className="size-4" aria-hidden="true" />}
                        label="支付方式"
                        onClick={() => setMobileSection("payment")}
                    />
                </div>

                <div className={styles.checkoutGrid}>
                    <OceanReveal className={`${styles.summaryReveal} ${mobileSection === "summary" ? styles.mobileVisible : ""}`}>
                        <OceanGlassCard as="section" variant="hero" className={styles.summaryPanel} aria-label="订单明细">
                            <div className={styles.summaryAccent} aria-hidden="true" />
                            <div className={styles.summaryHeader}>
                                <div>
                                    <span className={styles.sectionKicker}>VOZEB CHECKOUT</span>
                                    <h2 className={styles.productTitle}>{product.name}</h2>
                                </div>
                                <span className={styles.summaryBadge}>
                                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                                    安全订单
                                </span>
                            </div>
                            <p className={styles.productDescription}>{product.description}</p>

                            <div className={styles.priceRow} aria-label="应付金额">
                                <span className={styles.currency}>¥</span>
                                <span className={styles.price}>{formatYuan(pricing.payableAmountCents)}</span>
                                <span className={styles.priceHint}>今日需支付</span>
                            </div>

                            <div className={styles.summaryRows}>
                                <SummaryRow label="日常价" value={`¥ ${formatYuan(pricing.listAmountCents)}`} />
                                <SummaryRow label="购买数量" value={`× ${quantity}`} />
                                {pricing.promotionDiscountCents > 0 ? <SummaryRow label={pricing.promotion?.label || "活动优惠"} value={`- ¥ ${formatYuan(pricing.promotionDiscountCents)}`} /> : null}
                                {pricing.couponDiscountCents > 0 ? <SummaryRow label="优惠券" value={`- ¥ ${formatYuan(pricing.couponDiscountCents)}`} /> : null}
                                <SummaryRow label="应付金额" value={`¥ ${formatYuan(pricing.payableAmountCents)}`} emphasized />
                            </div>

                            <OceanContentCard
                                className={styles.entitlementCard}
                                title={product.productKind === "points" ? "充值积分" : "创作积分"}
                                description={`${formatCreditAmount(product.pointsAmount * quantity)} 积分`}
                                meta={`权益周期 · ${product.productKind === "points" ? "一次性到账" : product.periodDays ? `${product.periodDays * quantity} 天` : "长期有效"} · 支付成功后自动更新`}
                                media={
                                    <span className={styles.entitlementIcon} aria-hidden="true">
                                        <CreditSymbol />
                                    </span>
                                }
                            />

                            <p className={styles.summaryFootnote}>
                                <ReceiptText className="size-4 shrink-0" aria-hidden="true" />
                                订单创建后可在个人中心查看状态；支付成功后套餐与积分自动更新。
                            </p>
                        </OceanGlassCard>
                    </OceanReveal>

                    <OceanReveal className={`${styles.paymentReveal} ${mobileSection === "payment" ? styles.mobileVisible : ""}`} delay={60}>
                        <OceanGlassCard as="section" variant="panel" className={styles.paymentPanel} aria-label="支付方式">
                            <div className={styles.mobileOrderSummary}>
                                <div className={styles.mobileOrderCopy}>
                                    <span>当前订单</span>
                                    <strong>{product.name}</strong>
                                </div>
                                <div className={styles.mobileOrderPrice}>
                                    <span>应付金额</span>
                                    <strong>¥ {formatYuan(pricing.payableAmountCents)}</strong>
                                </div>
                            </div>

                            {!checkout ? (
                                <>
                                    <div className={styles.paymentHeading}>
                                        <div>
                                            <span className={styles.sectionKicker}>PAYMENT</span>
                                            <h2 className={styles.sectionTitle}>选择支付方式</h2>
                                        </div>
                                        <Tag color="green" className={styles.secureTag}>
                                            <span className="inline-flex items-center gap-1">
                                                <LockKeyhole className="size-3" /> 安全加密
                                            </span>
                                        </Tag>
                                    </div>

                                    <div className={styles.providerList}>
                                        {availableProviders.map((item) => {
                                            const Icon = item.icon;
                                            const selected = provider === item.value;
                                            return (
                                                <button key={item.value} type="button" aria-pressed={selected} className={`${styles.providerOption} ${selected ? styles.providerSelected : ""}`} onClick={() => setProvider(item.value)}>
                                                    <span className={styles.providerIcon} aria-hidden="true">
                                                        <Icon className="size-5" />
                                                    </span>
                                                    <span className={styles.providerCopy}>
                                                        <span className={styles.providerTitle}>{item.label}</span>
                                                        <span className={styles.providerDescription}>{item.description}</span>
                                                    </span>
                                                    <span className={styles.providerCheck} aria-hidden="true">
                                                        {selected ? <Check className="size-3.5" strokeWidth={2.5} /> : null}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className={styles.purchaseOptions}>
                                        <div className={styles.couponHeading}>
                                            <div className={styles.couponLabel}>
                                                <TicketPercent className="size-4" aria-hidden="true" />
                                                <span>优惠券</span>
                                                {!couponsLoading ? <span className={styles.couponCount}>{coupons.filter(isCouponAvailable).length} 张可用</span> : null}
                                            </div>
                                            <Popover
                                                trigger="click"
                                                placement="bottomRight"
                                                open={couponOpen}
                                                onOpenChange={setCouponOpen}
                                                styles={{ container: { padding: 8 } }}
                                                content={
                                                    <CouponPickerMenu
                                                        coupons={coupons}
                                                        selectedCouponId={selectedCouponId}
                                                        loading={couponsLoading}
                                                        onRefresh={() => void loadCoupons()}
                                                        onSelect={(value) => {
                                                            setSelectedCouponId(value);
                                                            setCouponOpen(false);
                                                        }}
                                                    />
                                                }
                                            >
                                                <button type="button" className={styles.couponTrigger} aria-label="选择优惠券" aria-expanded={couponOpen}>
                                                    <span className="truncate">{selectedCoupon ? `${selectedCoupon.template?.name || "优惠券"} · ${couponDiscountLabel(selectedCoupon)}` : couponsLoading ? "读取中" : "选择"}</span>
                                                    <ChevronDown className={`${styles.couponChevron} ${couponOpen ? styles.couponChevronOpen : ""}`} aria-hidden="true" />
                                                </button>
                                            </Popover>
                                        </div>
                                        {quoteLoading ? <p className={styles.quoteMessage}>正在核算最新应付金额...</p> : quoteError ? <p className={styles.quoteError}>{quoteError}，请刷新后重试。</p> : null}

                                        <div className={styles.quantityRow}>
                                            <div>
                                                <span className={styles.quantityLabel}>购买数量</span>
                                                <span className={styles.quantityHint}>积分和权益按数量累计</span>
                                            </div>
                                            <div className={styles.quantityControlGroup} aria-label="购买数量">
                                                <OceanUtilityControl
                                                    type="button"
                                                    className={styles.quantityControl}
                                                    icon={<Minus className="size-3.5" />}
                                                    aria-label="减少购买数量"
                                                    title="减少数量"
                                                    disabled={quantity <= 1}
                                                    onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                                                />
                                                <span className={styles.quantityValue} aria-live="polite">
                                                    {quantity}
                                                </span>
                                                <OceanUtilityControl
                                                    type="button"
                                                    className={styles.quantityControl}
                                                    icon={<Plus className="size-3.5" />}
                                                    aria-label="增加购买数量"
                                                    title="增加数量"
                                                    disabled={quantity >= 24}
                                                    onClick={() => setQuantity((current) => Math.min(24, current + 1))}
                                                />
                                            </div>
                                        </div>

                                        <div className={styles.submitBlock}>
                                            <Button block type="primary" size="large" className={styles.primaryButton} loading={submitting} disabled={!provider || quoteLoading || Boolean(quoteError)} onClick={() => void submit()}>
                                                <span className="inline-flex items-center gap-2">
                                                    <LockKeyhole className="size-4" /> 确认订单并继续支付
                                                </span>
                                            </Button>
                                            <p>仅创建支付订单，支付成功后才会开通权益。</p>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className={styles.checkoutComplete}>
                                    <span className={styles.completeIcon} aria-hidden="true">
                                        <CheckCircle2 className="size-8" />
                                    </span>
                                    <h2 className={styles.sectionTitle}>支付订单已创建</h2>
                                    <p className={styles.completeOrder}>订单号 {checkout.orderNo}</p>
                                    {checkout.qrContent ? <QRCode className={styles.qrCode} value={checkout.qrContent} size={190} /> : null}
                                    <OceanContentCard
                                        className={styles.orderCard}
                                        title="支付信息"
                                        description={checkout.kind === "manual" ? "该订单需要人工确认" : "准备好后前往支付页面完成付款"}
                                        meta={checkout.expiresAt ? `有效期至 ${formatDateTime(checkout.expiresAt)}` : "请勿重复创建订单"}
                                        media={
                                            <span className={styles.orderCardIcon} aria-hidden="true">
                                                <ReceiptText className="size-4" />
                                            </span>
                                        }
                                    />
                                    <div className={styles.checkoutActions}>
                                        <Button icon={<Copy className="size-4" />} onClick={() => copyText(checkout.qrContent || checkout.url || checkout.orderNo, "支付信息已复制")}>
                                            复制支付信息
                                        </Button>
                                        <Button type="primary" className={styles.primaryButton} icon={<ExternalLink className="size-4" />} onClick={openCheckout}>
                                            {checkout.kind === "manual" ? "查看订单说明" : "前往支付"}
                                        </Button>
                                    </div>
                                    <Link href="/profile?section=orders" className={styles.ordersLink}>
                                        返回个人中心查看订单
                                    </Link>
                                </div>
                            )}
                        </OceanGlassCard>
                    </OceanReveal>
                </div>
            </div>
        </main>
    );
}

function SummaryRow({ label, value, icon, emphasized = false }: { label: string; value: string; icon?: ReactNode; emphasized?: boolean }) {
    return (
        <div className={`${styles.summaryRow} ${emphasized ? styles.summaryRowEmphasized : ""}`}>
            <span>{label}</span>
            <span className={styles.summaryRowValue}>
                {icon}
                {value}
            </span>
        </div>
    );
}

function formatYuan(amountCents: number) {
    return (Math.max(0, amountCents) / 100).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDateTime(value: string) {
    const timestamp = Date.parse(value);
    if (!Number.isFinite(timestamp)) return value;
    return new Intl.DateTimeFormat("zh-CN", { dateStyle: "short", timeStyle: "short" }).format(timestamp);
}

function CouponPickerMenu({ coupons, selectedCouponId, loading, onRefresh, onSelect }: { coupons: UserCoupon[]; selectedCouponId: string; loading: boolean; onRefresh: () => void; onSelect: (value: string) => void }) {
    const hasOptions = coupons.length > 0 || Boolean(selectedCouponId);
    return (
        <div className={styles.couponMenu}>
            <div className={styles.couponMenuHeader}>
                <p>选择优惠券</p>
                <Button type="text" shape="circle" size="small" className={styles.couponRefresh} icon={<RefreshCw className="size-3.5" />} loading={loading} onClick={onRefresh} aria-label="刷新优惠券" />
            </div>
            <div className={styles.couponMenuList}>
                {hasOptions ? <CouponPickerItem selected={!selectedCouponId} title="不使用优惠券" detail="按当前活动价格结算" onClick={() => onSelect("")} /> : null}
                {coupons.map((coupon) => (
                    <CouponPickerItem key={coupon.id} selected={selectedCouponId === coupon.id} disabled={!isCouponAvailable(coupon)} title={coupon.template?.name || "优惠券"} detail={couponDiscountLabel(coupon)} onClick={() => onSelect(coupon.id)} />
                ))}
                {!loading && !coupons.length ? <p className={styles.couponEmpty}>当前没有可用优惠券</p> : null}
            </div>
        </div>
    );
}

function CouponPickerItem({ selected, disabled = false, title, detail, onClick }: { selected: boolean; disabled?: boolean; title: string; detail: string; onClick: () => void }) {
    return (
        <button type="button" disabled={disabled} className={`${styles.couponItem} ${selected ? styles.couponItemSelected : ""}`} onClick={onClick}>
            <span className={styles.couponItemCopy}>
                <span>{title}</span>
                <small>{detail}</small>
            </span>
            <span className={styles.couponItemCheck}>{selected ? <Check className="size-3" /> : null}</span>
        </button>
    );
}

function isCouponAvailable(coupon: UserCoupon) {
    return coupon.status === "available" && coupon.applicable !== false;
}

function couponDiscountLabel(coupon: UserCoupon) {
    const template = coupon.template;
    if (!template) return coupon.unavailableReason || "规则不可用";
    const discount = template.discountType === "fixed" ? `减 ¥${formatYuan(template.discountValue)}` : `${(template.discountValue / 100).toLocaleString("zh-CN", { maximumFractionDigits: 2 })}% 优惠`;
    return coupon.unavailableReason ? `${discount} · ${coupon.unavailableReason}` : discount;
}
