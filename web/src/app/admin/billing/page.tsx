import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowLeft, ReceiptText } from "lucide-react";

import { AuthUserHydrator } from "@/components/auth/auth-user-hydrator";
import { UserStatusActions } from "@/components/layout/user-status-actions";
import { OceanGlassCard, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { ADMIN_BILLING_TABS, resolveAdminBillingTab, type AdminBillingTab } from "@/lib/admin-permissions";
import { getAuthenticatedPageAccess } from "@/lib/server/page-access";
import { getPaymentConfigSummary } from "@/lib/server/payment-config-status";
import { getTrustedProxyHops } from "@/lib/server/trusted-proxy";

import { BillingOperations } from "./components/billing-operations";
import styles from "./admin-billing-page.module.css";

type AdminBillingPageProps = {
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminBillingPage({ searchParams }: AdminBillingPageProps) {
    const params = searchParams ? await searchParams : {};
    const requestedTab = parseBillingTab(params.tab);
    const access = await getAuthenticatedPageAccess();
    if (!access.user) {
        if (!access.install.database.healthy || access.install.firstAdminRequired) redirect("/install");
        redirect("/login?next=/admin/billing");
    }
    const currentUser = access.user;
    const initialTab = resolveAdminBillingTab(currentUser, requestedTab);
    if (!initialTab) redirect("/");

    const paymentConfig = initialTab === "payments" ? await getPaymentConfigSummary(await resolveRequestOrigin()) : undefined;

    return (
        <AuthUserHydrator
            user={{
                id: currentUser.id,
                accountId: currentUser.accountId,
                username: currentUser.username,
                email: currentUser.email,
                displayName: currentUser.displayName,
                bio: currentUser.bio,
                role: currentUser.role,
                adminPermissions: currentUser.adminPermissions,
                status: currentUser.status,
                planId: currentUser.planId,
                planName: currentUser.planName,
                hasActivePlan: currentUser.hasActivePlan,
                pointsBalance: currentUser.pointsBalance,
                mfaEnabled: currentUser.mfaEnabled,
            }}
        >
            <main className={`${styles.page} admin-console-page app-scroll-page`} data-ocean-page="admin-billing">
                <header className={styles.topbar}>
                    <div className={styles.topbarInner}>
                        <Link href="/admin" className={styles.backLink}>
                            <span className={styles.backIcon}>
                                <ArrowLeft className="size-4" />
                            </span>
                            <span className={styles.backLabel}>财务钱包</span>
                        </Link>
                        <div className={styles.topbarActions}>
                            <OceanStatusCluster
                                className={styles.status}
                                label="财务运营状态"
                                items={[
                                    { id: "access", label: "管理员权限", detail: "已验证", tone: "success" },
                                    { id: "tab", label: "当前分区", detail: initialTab === "orders" ? "订单运营" : initialTab === "payments" ? "支付配置" : "运营管理", tone: "neutral" },
                                ]}
                            />
                            <UserStatusActions initialUser={currentUser} />
                        </div>
                    </div>
                </header>

                <div className={styles.container}>
                    <OceanReveal className={styles.heroReveal}>
                        <OceanGlassCard as="section" variant="hero" className={styles.heroSurface} aria-labelledby="admin-billing-title">
                            <div className={styles.heroContent}>
                                <div className={styles.heroIcon}>
                                    <ReceiptText className="size-5" />
                                </div>
                                <div className={styles.heroText}>
                                    <h1 id="admin-billing-title" className={styles.title}>
                                        财务钱包
                                    </h1>
                                    <p className={styles.description}>管理套餐商品、限时促销、优惠券、支付配置、订单收款和退款对账。</p>
                                </div>
                            </div>
                            <Link href="/admin" className={styles.backAction}>
                                <ArrowLeft className="size-4" />
                                返回后台
                            </Link>
                        </OceanGlassCard>
                    </OceanReveal>

                    <OceanReveal className={styles.operationsReveal} delay={60}>
                        <OceanGlassCard as="section" variant="card" className={styles.operationsSurface}>
                            <BillingOperations initialTab={initialTab} initialPaymentConfig={paymentConfig} />
                        </OceanGlassCard>
                    </OceanReveal>
                </div>
            </main>
        </AuthUserHydrator>
    );
}

function parseBillingTab(value: string | string[] | undefined): AdminBillingTab {
    const tab = Array.isArray(value) ? value[0] : value;
    return ADMIN_BILLING_TABS.includes(tab as AdminBillingTab) ? (tab as AdminBillingTab) : "orders";
}

async function resolveRequestOrigin() {
    const requestHeaders = await headers();
    const trustForwarded = getTrustedProxyHops() > 0;
    const host = (trustForwarded ? requestHeaders.get("x-forwarded-host")?.split(",")[0]?.trim() : "") || requestHeaders.get("host") || "localhost:3000";
    const protocol = (trustForwarded ? requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim() : "") || (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
    return `${protocol}://${host}`;
}
