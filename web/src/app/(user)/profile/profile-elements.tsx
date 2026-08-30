"use client";

import type { ReactNode } from "react";
import { Button, Input, Pagination, Select, Tag } from "antd";
import { CreditCard, History, ReceiptText, RefreshCw, Save, ShieldCheck, TicketPercent, UserCircle, UserPlus, WalletCards } from "lucide-react";

import { CreditSymbol, formatCreditAmount, formatCreditRecordAmount } from "@/constant/credits";
import { BillingPlanGrid } from "@/components/billing/billing-plan-grid";
import { CompactEmptyState } from "@/components/compact-empty-state";
import { OceanContentCard, OceanGlassCard, OceanLoadingShell, OceanUtilityControl } from "@/components/ocean";
import { cn } from "@/lib/utils";
import { type BillingOrder, type BillingOrderStatus, type BillingProduct } from "@/services/api/billing";
import type { PointRecord } from "@/services/api/points";
import { useUserStore } from "@/stores/use-user-store";
import { ProfileAvatarUploader } from "@/components/profile/profile-avatar-uploader";

import styles from "./profile-page.module.css";

export type ProfileSectionKey = "overview" | "profile" | "billing" | "coupons" | "referrals" | "orders" | "consume" | "points" | "security";

export const RECORD_PAGE_SIZE = 8;
export const ORDER_PAGE_SIZE = 8;
export const COUPON_PAGE_SIZE = 8;

export const profileSections: Array<{ key: ProfileSectionKey; label: string; description: string; shortDescription: string; icon: ReactNode }> = [
    { key: "overview", label: "账户概览", description: "查看当前套餐、积分余额、最近订单和最近积分流水。", shortDescription: "资产摘要", icon: <WalletCards className="size-4" /> },
    { key: "profile", label: "个人资料", description: "维护头像、显示昵称和个人简介。", shortDescription: "头像与资料", icon: <UserCircle className="size-4" /> },
    { key: "billing", label: "套餐中心", description: "在个人中心内选择套餐，支付时进入独立安全结算页。", shortDescription: "购买套餐", icon: <CreditCard className="size-4" /> },
    { key: "coupons", label: "我的优惠券", description: "领取优惠券并查看可用、锁定、已使用和过期状态。", shortDescription: "领取与状态", icon: <TicketPercent className="size-4" /> },
    { key: "orders", label: "订单记录", description: "查看所有充值订单、支付状态和开通结果。", shortDescription: "收款状态", icon: <ReceiptText className="size-4" /> },
    { key: "points", label: "积分记录", description: "查看每日积分、充值赠送、退款退回和管理员调整流水。", shortDescription: "余额流水", icon: <CreditSymbol className="text-sm" /> },
    { key: "consume", label: "消费记录", description: "查看模型调用、生成任务和接口消费扣除。", shortDescription: "积分扣除", icon: <History className="size-4" /> },
    { key: "referrals", label: "邀请有礼", description: "复制邀请码和邀请链接，查看注册、首单与奖励进度。", shortDescription: "拉新与奖励", icon: <UserPlus className="size-4" /> },
    { key: "security", label: "账户与安全", description: "管理绑定邮箱、登录密码和个人数据。", shortDescription: "邮箱、密码与 MFA", icon: <ShieldCheck className="size-4" /> },
];

export const profilePrimaryButtonClass = "profile-ocean-primary-button";
export const profileSecondaryButtonClass = "profile-ocean-secondary-button";
export const profileDangerButtonClass = "profile-ocean-danger-button";

export function ProfileSectionNav({ activeKey, onChange, mode }: { activeKey: ProfileSectionKey; onChange: (key: ProfileSectionKey) => void; mode: "mobile" | "desktop" }) {
    if (mode === "mobile") {
        return (
            <OceanGlassCard as="nav" variant="panel" className={cn(styles.mobileNav, "flex items-center gap-2")} aria-label="个人中心分区">
                <span className={styles.mobileNavLabel}>当前分区</span>
                <Select aria-label="切换个人中心分区" className="min-w-0 flex-1" variant="borderless" value={activeKey} options={profileSections.map((section) => ({ label: section.label, value: section.key }))} onChange={onChange} />
            </OceanGlassCard>
        );
    }

    return (
        <OceanGlassCard as="nav" variant="sidebar" className={styles.sectionNav} aria-label="个人中心分区">
            <div className={styles.navList}>
                {profileSections.map((section) => {
                    const active = section.key === activeKey;
                    return (
                        <OceanUtilityControl key={section.key} className={styles.navControl} icon={<span className={styles.navControlIcon}>{section.icon}</span>} active={active} aria-label={section.label} onClick={() => onChange(section.key)}>
                            <span className={styles.navControlCopy}>
                                <span className={styles.navControlTitle}>{section.label}</span>
                                <span className={styles.navControlDescription}>{section.shortDescription}</span>
                            </span>
                        </OceanUtilityControl>
                    );
                })}
            </div>
        </OceanGlassCard>
    );
}

export function BillingCenterSection({ products, productsLoading, onRefresh, onCheckout }: { products: BillingProduct[]; productsLoading: boolean; onRefresh: () => void; onCheckout: (product: BillingProduct) => void }) {
    return (
        <OceanGlassCard as="section" variant="panel" className={styles.billingPanel}>
            <div className={styles.panelHeading}>
                <div className="min-w-0">
                    <h2 className={styles.panelTitle}>套餐中心</h2>
                    <p className={styles.panelDescription}>选择适合当前创作频率的方案，结算时进入独立安全支付页。</p>
                </div>
                <Button className={`${profileSecondaryButtonClass} shrink-0`} icon={<RefreshCw className="size-4" />} onClick={onRefresh} loading={productsLoading}>
                    <span className="hidden sm:inline">刷新</span>
                </Button>
            </div>
            <div className={styles.sectionDivider}>
                <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                        <h3 className={styles.panelTitle}>可选套餐</h3>
                        <p className={styles.panelDescription}>价格、积分与有效期均同步后台已上架商品。</p>
                    </div>
                    {!productsLoading && products.length ? <span className={styles.recordMeta}>共 {products.length} 个方案</span> : null}
                </div>
                <div className="mt-2 sm:mt-4">
                    {productsLoading ? <LoadingBlock /> : products.length ? <BillingPlanGrid products={products} onSelect={onCheckout} /> : <CompactEmptyState title="暂无已上架套餐商品" description="管理员上架商品后会显示在这里。" />}
                </div>
            </div>
        </OceanGlassCard>
    );
}

export function ProfileForm({
    user,
    displayName,
    bio,
    savingProfile,
    onDisplayNameChange,
    onBioChange,
    onSave,
}: {
    user: ReturnType<typeof useUserStore.getState>["user"];
    displayName: string;
    bio: string;
    savingProfile: boolean;
    onDisplayNameChange: (value: string) => void;
    onBioChange: (value: string) => void;
    onSave: () => void;
}) {
    return (
        <div className={styles.form}>
            <ProfileAvatarUploader />
            <div className={styles.formGrid}>
                <label className={styles.field}>
                    <span className={styles.fieldLabel}>登录用户名</span>
                    <Input value={user?.username || ""} disabled />
                </label>
                <label className={styles.field}>
                    <span className={styles.fieldLabel}>显示昵称</span>
                    <Input value={displayName} onChange={(event) => onDisplayNameChange(event.target.value)} />
                </label>
                <label className={cn(styles.field, styles.fieldWide)}>
                    <span className={styles.fieldLabel}>个人简介</span>
                    <Input.TextArea value={bio} maxLength={160} showCount autoSize={{ minRows: 3, maxRows: 5 }} placeholder="介绍你的创作方向、擅长领域或常用风格" onChange={(event) => onBioChange(event.target.value)} />
                </label>
                <Button className={`${profilePrimaryButtonClass} ${styles.formAction}`} type="primary" icon={<Save className="size-4" />} loading={savingProfile} onClick={onSave}>
                    保存资料
                </Button>
            </div>
        </div>
    );
}

export function AccountEmailForm({
    boundEmail,
    emailChanged,
    email,
    emailCode,
    sendingCode,
    savingEmail,
    onEmailChange,
    onEmailCodeChange,
    onSendEmailCode,
    onSave,
}: {
    boundEmail: string;
    emailChanged: boolean;
    email: string;
    emailCode: string;
    sendingCode: boolean;
    savingEmail: boolean;
    onEmailChange: (value: string) => void;
    onEmailCodeChange: (value: string) => void;
    onSendEmailCode: () => void;
    onSave: () => void;
}) {
    return (
        <div className={styles.form}>
            <div>
                <h3 className={styles.panelTitle}>绑定邮箱</h3>
                <p className={styles.panelDescription}>{boundEmail || "绑定邮箱后可用于找回密码和接收验证码。"}</p>
            </div>
            <div className={styles.formGrid}>
                <label className={styles.field}>
                    <span className={styles.fieldLabel}>{boundEmail ? "修改邮箱" : "绑定邮箱"}</span>
                    <Input value={email} onChange={(event) => onEmailChange(event.target.value)} placeholder="请输入邮箱地址" />
                </label>
                <label className={styles.field}>
                    <span className={styles.fieldLabel}>邮箱验证码</span>
                    <Input.Search
                        className="profile-email-code-search"
                        value={emailCode}
                        onChange={(event) => onEmailCodeChange(event.target.value)}
                        placeholder={emailChanged ? "修改邮箱时必填" : "邮箱未变化时无需填写"}
                        enterButton="获取验证码"
                        loading={sendingCode}
                        disabled={!emailChanged}
                        onSearch={onSendEmailCode}
                    />
                </label>
                <Button className={`${profilePrimaryButtonClass} ${styles.formAction}`} type="primary" icon={<Save className="size-4" />} loading={savingEmail} disabled={!emailChanged || !email.trim()} onClick={onSave}>
                    保存邮箱
                </Button>
            </div>
        </div>
    );
}

export function OrderList({ loading, orders, total, page, onPageChange, compact }: { loading: boolean; orders: BillingOrder[]; total: number; page: number; onPageChange: (page: number) => void; compact?: boolean }) {
    if (loading) return <LoadingBlock />;
    if (!orders.length) return <CompactEmptyState title="暂无订单记录" description="购买套餐后可在这里查看支付状态。" />;
    return (
        <div className={styles.orderList} role="list">
            {orders.map((order) => (
                <div key={order.id} role="listitem" className={styles.orderItem}>
                    <div className="min-w-0">
                        <div className={cn(styles.orderSubject, "truncate")}>{order.subject}</div>
                        <div className={styles.orderMeta}>
                            <span className={cn("truncate", compact && "hidden sm:inline")}>{order.orderNo}</span>
                            <span>{formatShortTime(order.createdAt)}</span>
                        </div>
                    </div>
                    <div className={styles.orderAside}>
                        <Tag className="m-0 !px-1 !py-0 text-[10px] leading-[18px] sm:!px-2 sm:text-xs sm:leading-5" color={orderStatusColor(order.status)}>
                            {order.isLegacy ? `历史 · ${orderStatusLabel(order.status)}` : orderStatusLabel(order.status)}
                        </Tag>
                        <div className={styles.orderAmount}>{formatMoney(order.amountCents, order.currency)}</div>
                    </div>
                </div>
            ))}
            {!compact && total > ORDER_PAGE_SIZE ? <Pagination size="small" current={page} pageSize={ORDER_PAGE_SIZE} total={total} showSizeChanger={false} onChange={onPageChange} /> : null}
        </div>
    );
}

export function AccountMetric({ label, value, icon, detail }: { label: string; value: string; icon: ReactNode; detail?: string }) {
    return (
        <OceanContentCard
            className={styles.metricCard}
            title={<span className={styles.metricValue}>{value}</span>}
            description={<span className={styles.metricDescription}>{label}</span>}
            meta={detail ? <span className={styles.metricMeta}>{detail}</span> : undefined}
            media={<span className={styles.metricMedia}>{icon}</span>}
        />
    );
}

export function AccountPanel({ title, description, action, children }: { title: string; description: string; action?: ReactNode; children: ReactNode }) {
    return (
        <OceanGlassCard as="section" variant="panel" className={styles.accountPanel}>
            <div className={styles.panelHeading}>
                <div className="min-w-0">
                    <h2 className={styles.panelTitle}>{title}</h2>
                    <p className={styles.panelDescription}>{description}</p>
                </div>
                {action}
            </div>
            {children}
        </OceanGlassCard>
    );
}

export function LoadingBlock() {
    return <OceanLoadingShell className={styles.loadingShell} label="正在加载…" />;
}

export function RecordList({ records }: { records: PointRecord[] }) {
    return (
        <div className={styles.recordList}>
            {records.map((record) => {
                const positive = record.amount >= 0;
                return (
                    <div key={record.id} className={styles.recordItem}>
                        <div className="flex min-w-0 items-start justify-between gap-3">
                            <div className="min-w-0">
                                <div className={styles.recordTitle}>{record.description || pointRecordTypeLabel(record.type)}</div>
                                <div className={styles.recordMeta}>{formatTime(record.createdAt)}</div>
                            </div>
                            <Tag color={positive ? "green" : "red"} className="m-0 shrink-0">
                                {positive ? "+" : ""}
                                {formatCreditRecordAmount(record.amount)}
                            </Tag>
                        </div>
                        <div className={styles.recordBalance}>余额 {formatCreditAmount(record.balanceAfter)}</div>
                    </div>
                );
            })}
        </div>
    );
}

export function parseProfileSection(value: string | null): ProfileSectionKey {
    return profileSections.some((section) => section.key === value) ? (value as ProfileSectionKey) : "overview";
}

export function pointRecordTypeLabel(type: PointRecord["type"]) {
    if (type === "consume") return "模型消费";
    if (type === "refund") return "消费退款";
    if (type === "credit") return "积分充值";
    return "后台调整";
}

export function orderStatusLabel(status: BillingOrderStatus) {
    if (status === "pending") return "待支付";
    if (status === "paid") return "已开通";
    if (status === "refunding") return "退款处理中";
    if (status === "closed") return "已关闭";
    if (status === "canceled") return "已取消";
    return "已退款";
}

export function orderStatusColor(status: BillingOrderStatus) {
    if (status === "pending") return "gold";
    if (status === "paid") return "green";
    if (status === "refunded") return "blue";
    if (status === "refunding") return "orange";
    return "default";
}

export function formatMoney(cents: number, currency = "CNY") {
    const amount = (Number(cents || 0) / 100).toFixed(2);
    if (currency === "CNY") return `¥${amount}`;
    if (currency === "USD") return `$${amount}`;
    return `${amount} ${currency}`;
}

export function formatTime(value: string) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "-";
    return date.toLocaleString("zh-CN", { hour12: false });
}

export function formatShortTime(value: string) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "-";
    return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}
