import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronRight, Circle, Database, KeyRound, LockKeyhole, PackageCheck, ReceiptText, Server, Settings2, Sparkles } from "lucide-react";

import { AuthUserHydrator } from "@/components/auth/auth-user-hydrator";
import { UserStatusActions } from "@/components/layout/user-status-actions";
import { OceanAdminKit, OceanGlassCard, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { hasAnyAdminPermission } from "@/lib/admin-permissions";
import { getAdminSetupSummary, type AdminSetupStepStatus } from "@/lib/server/admin-setup-status";
import { getAuthenticatedPageAccess } from "@/lib/server/page-access";

import styles from "./admin-setup-page.module.css";

const setupIcons = [Settings2, Sparkles, PackageCheck, ReceiptText, LockKeyhole, Database];

export default async function AdminSetupPage() {
    const access = await getAuthenticatedPageAccess();
    if (!access.user) {
        if (!access.install.database.healthy || access.install.firstAdminRequired) redirect("/install");
        redirect("/login?next=/admin/setup");
    }
    const currentUser = access.user;
    if (!hasAnyAdminPermission(currentUser, ["system.manage", "upstream.manage", "commerce.manage", "billing.manage"])) redirect("/");

    const setup = await getAdminSetupSummary();
    const nextStep = setup.steps.find((step) => step.status !== "done") || setup.steps[setup.steps.length - 1];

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
            <main className={`${styles.page} admin-console-page app-scroll-page`} data-ocean-page="admin-setup">
                <header className={styles.topbar}>
                    <div className={styles.topbarInner}>
                        <Link href="/admin" className={styles.backLink}>
                            <span className={styles.backIcon}>
                                <ArrowLeft className="size-4" />
                            </span>
                            <span className={styles.backLabel}>初始化配置</span>
                        </Link>
                        <div className={styles.topbarActions}>
                            <OceanStatusCluster
                                className={styles.status}
                                label="初始化状态"
                                items={[
                                    { id: "progress", label: "完成度", detail: `${setup.percent}%`, tone: setup.percent === 100 ? "success" : "warning" },
                                    { id: "mode", label: "数据源", detail: setup.databaseProvider === "postgres" ? "PostgreSQL" : "文件模式", tone: "neutral" },
                                ]}
                            />
                            <UserStatusActions initialUser={currentUser} />
                        </div>
                    </div>
                </header>

                <div className={styles.container}>
                    <section className={styles.heroGrid}>
                        <OceanReveal className={styles.heroReveal}>
                            <OceanGlassCard as="section" variant="hero" className={styles.heroSurface} aria-labelledby="admin-setup-title">
                                <div className={styles.heroBadges}>
                                    <span className={styles.siteBadge}>
                                        <Sparkles className="size-4" />
                                        {setup.siteTitle}
                                    </span>
                                    <span className={styles.contextBadge}>安装后初始化中心</span>
                                </div>
                                <h1 id="admin-setup-title" className={styles.title}>
                                    把站点配置到可以上线运营
                                </h1>
                                <p className={styles.description}>集中检查品牌、模型、套餐、支付、邮件安全和存储。每一项都连接到现有后台配置，适合开源用户在服务器安装完成后继续往商业版部署。</p>
                                <div className={styles.progressBlock}>
                                    <div className={styles.progressHeader}>
                                        <span>完成度</span>
                                        <strong>
                                            {setup.completed}/{setup.total} · {setup.percent}%
                                        </strong>
                                    </div>
                                    <div className={styles.progressTrack} role="progressbar" aria-label="初始化完成度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={setup.percent}>
                                        <span className={styles.progressFill} style={{ width: `${setup.percent}%` }} />
                                    </div>
                                </div>
                            </OceanGlassCard>
                        </OceanReveal>

                        <OceanReveal className={styles.nextReveal} delay={70}>
                            <OceanGlassCard as="aside" variant="card" className={styles.nextSurface} aria-labelledby="admin-setup-next-title">
                                <p className={styles.kicker}>下一项</p>
                                <h2 id="admin-setup-next-title" className={styles.nextTitle}>
                                    {nextStep.title}
                                </h2>
                                <p className={styles.nextDescription}>{nextStep.description}</p>
                                <div className={styles.nextActions}>
                                    <a href={`#${nextStep.id}`} className={styles.primaryAction}>
                                        查看下一项
                                        <ArrowRight className="size-4" />
                                    </a>
                                    <Link href={nextStep.href} className={styles.secondaryAction}>
                                        打开配置页
                                        <ChevronRight className="size-4" />
                                    </Link>
                                </div>
                            </OceanGlassCard>
                        </OceanReveal>
                    </section>

                    <OceanReveal className={styles.metricsReveal} delay={110}>
                        <OceanAdminKit
                            className={styles.metricsKit}
                            title="部署状态摘要"
                            description="仅展示当前初始化检查结果；具体保存与权限仍由对应后台分区负责。"
                            metrics={[
                                { label: "数据库", value: setup.databaseProvider === "postgres" ? "PostgreSQL" : "文件模式", detail: "业务数据源", icon: <Server className="size-4" aria-hidden="true" />, tone: "slate" },
                                { label: "模型渠道", value: `${setup.enabledChannels} 个`, detail: `${setup.modelCount} 个模型已登记`, icon: <KeyRound className="size-4" aria-hidden="true" />, tone: "cyan" },
                                { label: "上架商品", value: `${setup.enabledProducts} 个`, detail: `${setup.enabledPlanProducts} 个套餐商品`, icon: <ReceiptText className="size-4" aria-hidden="true" />, tone: "emerald" },
                                { label: "初始化进度", value: `${setup.percent}%`, detail: `${setup.completed}/${setup.total} 项完成`, icon: <PackageCheck className="size-4" aria-hidden="true" />, tone: "amber" },
                            ]}
                        />
                    </OceanReveal>

                    <section className={styles.stepsGrid}>
                        <OceanGlassCard as="aside" variant="sidebar" className={styles.stepNav} aria-label="初始化步骤导航">
                            <p className={styles.kicker}>建议顺序</p>
                            <div className={styles.stepNavList}>
                                {setup.steps.map((step, index) => (
                                    <a key={step.id} href={`#${step.id}`} className={styles.stepNavItem}>
                                        <StepDot status={step.status} />
                                        <span className={styles.stepNavCopy}>
                                            <span className={styles.stepNavTitle}>{step.title}</span>
                                            <span className={styles.stepNavMeta}>
                                                {index + 1}. {step.statusLabel}
                                            </span>
                                        </span>
                                        <ChevronRight className={styles.stepNavArrow} />
                                    </a>
                                ))}
                            </div>
                            <Link href="/admin" className={`${styles.primaryAction} ${styles.fullAction}`}>
                                进入完整后台
                                <ArrowRight className="size-4" />
                            </Link>
                        </OceanGlassCard>

                        <div className={styles.stepCards}>
                            {setup.steps.map((step, index) => {
                                const Icon = setupIcons[index] || Circle;
                                return (
                                    <OceanReveal key={step.id} delay={Math.min(index * 35, 175)} className={styles.stepReveal}>
                                        <OceanGlassCard as="section" id={step.id} role="article" variant="card" className={styles.stepCard} data-step-status={step.status}>
                                            <div className={styles.stepHeader}>
                                                <div className={styles.stepHeading}>
                                                    <span className={styles.stepIcon} data-step-accent={step.accent}>
                                                        <Icon className="size-5" />
                                                    </span>
                                                    <div className={styles.stepHeadingCopy}>
                                                        <p className={styles.stepEyebrow}>{step.eyebrow}</p>
                                                        <h2 className={styles.stepTitle}>{step.title}</h2>
                                                    </div>
                                                </div>
                                                <StatusPill status={step.status} label={step.statusLabel} />
                                            </div>
                                            <p className={styles.stepDescription}>{step.description}</p>
                                            <div className={styles.factList}>
                                                {step.facts.map((fact) => (
                                                    <div key={fact} className={styles.factItem}>
                                                        <span className={styles.factDot} data-step-status={step.status} />
                                                        <span>{fact}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            <Link href={step.href} className={styles.primaryAction}>
                                                {step.actionLabel}
                                                <ArrowRight className="size-4" />
                                            </Link>
                                        </OceanGlassCard>
                                    </OceanReveal>
                                );
                            })}
                        </div>
                    </section>
                </div>
            </main>
        </AuthUserHydrator>
    );
}

function StepDot({ status }: { status: AdminSetupStepStatus }) {
    if (status === "done") {
        return (
            <span className={`${styles.stepDot} ${styles.stepDotDone}`} aria-label="已完成">
                <Check className="size-4" />
            </span>
        );
    }
    return <span className={`${styles.stepDot} ${status === "attention" ? styles.stepDotAttention : styles.stepDotPending}`} aria-label={status === "attention" ? "需要关注" : "待配置"} />;
}

function StatusPill({ status, label }: { status: AdminSetupStepStatus; label: string }) {
    const className = status === "done" ? styles.statusDone : status === "attention" ? styles.statusAttention : styles.statusPending;
    return (
        <span className={`${styles.statusPill} ${className}`} data-status={status}>
            {label}
        </span>
    );
}
