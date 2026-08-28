"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CircleAlert, CircleCheck, Database, Info, KeyRound, ServerCrash, ShieldCheck } from "lucide-react";

import { AuthForm } from "@/components/auth/auth-form";
import { OceanInstallWizardKit, type OceanInstallMetric, type OceanInstallState, type OceanInstallStep, type OceanInstallStepId } from "@/components/ocean";
import { SiteLogo } from "@/components/layout/site-logo";
import { cn } from "@/lib/utils";
import type { InstallStatus } from "@/lib/server/install-status";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import type { SiteSettings } from "@/lib/auth/store";

import { DatabaseConfigBuilder } from "./database-config-builder";
import styles from "./install-page.module.css";

type InstallStepId = OceanInstallStepId;

const steps = [
    { id: "intro" as const, title: "安装说明", description: "确认部署方式和准备事项" },
    { id: "database" as const, title: "配置数据库", description: "生成配置并初始化 PostgreSQL" },
    { id: "admin" as const, title: "创建管理员", description: "创建第一个后台账号" },
];

export function InstallWizard({ install, initialSite }: { install: InstallStatus; initialSite: Pick<SiteSettings, "title" | "logoUrl"> }) {
    const [activeStep, setActiveStep] = useState<InstallStepId>("intro");
    const [currentInstall, setCurrentInstall] = useState(install);
    const [installToken, setInstallToken] = useState("");
    const [initializing, setInitializing] = useState(false);
    const [initializeError, setInitializeError] = useState("");
    const sessionSite = usePublicSessionStore((state) => state.payload?.settings?.site);
    const site = sessionSite || initialSite;
    const databaseReady = currentInstall.database.healthy && currentInstall.database.schemaReady;
    const schemaPending = currentInstall.database.healthy && !currentInstall.database.schemaReady;
    const runtimeReady = databaseReady && currentInstall.security.encryptionReady && currentInstall.security.installTokenReady;
    const status = useMemo(() => installStatusView(currentInstall), [currentInstall]);
    const wizardState = resolveWizardState({ activeStep, currentInstall, initializing, runtimeReady });

    useEffect(() => {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    }, [activeStep]);

    const goStep = (step: InstallStepId) => {
        if (step === "admin" && !runtimeReady) return;
        setActiveStep(step);
    };

    const initializeDatabase = async () => {
        setInitializing(true);
        setInitializeError("");
        try {
            const response = await fetch("/api/install/initialize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ installToken: installToken.trim() }) });
            const payload = (await response.json().catch(() => ({}))) as { data?: { install?: InstallStatus }; msg?: string };
            if (!response.ok || !payload.data?.install) throw new Error(payload.msg || "数据库初始化失败");
            setCurrentInstall(payload.data.install);
        } catch (error) {
            setInitializeError(error instanceof Error ? error.message : "数据库初始化失败");
        } finally {
            setInitializing(false);
        }
    };

    const installSteps: readonly OceanInstallStep[] = steps.map((step) => ({
        ...step,
        status: resolveStepStatus(step.id, activeStep, currentInstall, runtimeReady),
    }));
    const metrics: readonly OceanInstallMetric[] = [
        {
            label: "数据库",
            value: databaseReady ? "已初始化" : schemaPending ? "待初始化" : currentInstall.database.configured ? "连接失败" : "未配置",
            tone: databaseReady ? "success" : schemaPending ? "warning" : currentInstall.database.configured ? "danger" : "neutral",
        },
        { label: "安装令牌", value: currentInstall.security.installTokenReady ? "已就绪" : "未配置", tone: currentInstall.security.installTokenReady ? "success" : "warning" },
        { label: "用户", value: currentInstall.userCount ? `${currentInstall.userCount} 个` : "未创建", tone: currentInstall.userCount ? "neutral" : "warning" },
    ];

    const stepContent =
        activeStep === "intro" ? (
            <IntroStep siteTitle={site.title} />
        ) : activeStep === "database" ? (
            <DatabaseStepContent install={currentInstall} />
        ) : (
            <AdminStepContent install={currentInstall} installToken={installToken} onInstallTokenChange={setInstallToken} runtimeReady={runtimeReady} />
        );

    const sideContent = activeStep === "intro" ? <IntroSideContent install={currentInstall} /> : activeStep === "database" ? <DatabaseSideContent install={currentInstall} initializeError={initializeError} /> : <AdminSideContent />;

    return (
        <div className={styles.container}>
            <OceanInstallWizardKit
                className={styles.kit}
                state={wizardState}
                siteTitle={
                    <span className={styles.kitBrand}>
                        <SiteLogo logoUrl={site.logoUrl} className={styles.kitLogo} />
                        <span>{site.title}</span>
                    </span>
                }
                title={
                    <Link href="/" className={styles.titleLink} aria-label={`${site.title} 安装向导`}>
                        服务器安装向导
                    </Link>
                }
                subtitle="三步完成服务器初始化"
                statusLabel={initializing ? "正在初始化" : status.label}
                steps={installSteps}
                activeStep={activeStep}
                metrics={metrics}
                stepContent={stepContent}
                sideContent={sideContent}
                showInstallToken={activeStep === "database"}
                onInstallTokenChange={setInstallToken}
                onStepChange={goStep}
                onPrevious={activeStep === "database" ? () => setActiveStep("intro") : activeStep === "admin" ? () => setActiveStep("database") : undefined}
                onNext={activeStep === "intro" ? () => setActiveStep("database") : activeStep === "database" ? () => setActiveStep("admin") : undefined}
                onRefresh={activeStep === "database" ? () => window.location.assign("/install") : undefined}
                onConfirm={activeStep === "database" && !currentInstall.database.schemaReady ? () => void initializeDatabase() : undefined}
                nextLabel={activeStep === "intro" ? "下一步：配置数据库" : "下一步：创建管理员"}
                confirmLabel="初始化表结构"
                canNext={activeStep === "intro" || runtimeReady}
                canConfirm={canInitialize(currentInstall, installToken)}
                footer={
                    <div className={styles.footer}>
                        <span className={styles.footerText}>安装令牌、数据库密码和生成密钥只在当前页面内存中处理。</span>
                        <Link href="/" className={styles.footerLink}>
                            返回首页
                        </Link>
                    </div>
                }
            />
        </div>
    );
}

function IntroStep({ siteTitle }: { siteTitle: string }) {
    return (
        <div className={styles.stepContent}>
            <StepHeader step="步骤 1 / 3" title="先确认安装流程" description={`${siteTitle} 面向服务器部署，商业数据会进入 PostgreSQL。安装向导会引导你生成配置、检查初始化状态，并创建第一个管理员账号。`} />
            <div className={styles.processList}>
                <ProcessRow index="01" title="准备 PostgreSQL" text="本机使用 localhost；Docker 内置数据库使用 postgres；宝塔宿主机数据库使用 127.0.0.1；云数据库使用服务商连接地址。" />
                <ProcessRow index="02" title="写入部署配置" text="安装页不会保存数据库密码。复制的环境变量包含彼此隔离的维护令牌与 Worker 令牌，Compose 模板同时包含 App 和生成 Worker。" />
                <ProcessRow index="03" title="让配置生效并初始化" text="根据所选部署方式执行页面给出的重启命令，等待服务恢复后刷新检查；连接成功后手动初始化表结构，再创建管理员。" />
            </div>
            <div className={styles.stepNote} role="note">
                <Info className={cn("size-4", styles.stepNoteIcon)} aria-hidden="true" />
                <span>如果你已经完成数据库配置，本页会直接显示当前初始化状态；所有继续动作都需要你的显式确认。</span>
            </div>
        </div>
    );
}

function DatabaseStepContent({ install }: { install: InstallStatus }) {
    return (
        <div className={styles.databaseContent}>
            <StepHeader step="步骤 2 / 3" title="配置并初始化数据库" description="填写数据库信息后复制配置，写入服务器环境变量并重启 Web 服务。状态检查只验证连接；确认无误后由你显式初始化表结构。" />
            <div className={styles.databaseBuilder}>
                <DatabaseConfigBuilder />
            </div>
            <div className={styles.stepNote} role="note">
                <KeyRound className={cn("size-4", styles.stepNoteIcon)} aria-hidden="true" />
                <span>{install.database.message} 安装令牌不会写入 URL、浏览器持久存储或普通日志。</span>
            </div>
        </div>
    );
}

function AdminStepContent({ install, installToken, onInstallTokenChange, runtimeReady }: { install: InstallStatus; installToken: string; onInstallTokenChange: (value: string) => void; runtimeReady: boolean }) {
    if (!runtimeReady) {
        return (
            <div className={styles.stepContent}>
                <StepHeader step="步骤 3 / 3" title="先完成运行环境配置" description="数据库表结构或敏感配置加密密钥尚未就绪，暂时不能创建管理员账号。" />
                <div className={styles.stepNote} role="status">
                    <CircleAlert className={cn("size-4", styles.stepNoteIcon)} aria-hidden="true" />
                    <span>返回上一步完成数据库连接、表结构和安全密钥配置。</span>
                </div>
            </div>
        );
    }

    if (install.ready) {
        return (
            <div className={styles.stepContent}>
                <StepHeader step="步骤 3 / 3" title="管理员账号已创建" description="站点已经完成初始化，可以进入后台继续配置模型渠道、套餐权益和支付渠道。" />
                <div className={styles.stepNote} role="status">
                    <CircleCheck className={cn("size-4", styles.stepNoteIcon)} aria-hidden="true" />
                    <span>
                        初始化完成。登录后台后可以继续完成站点配置。
                        <Link href="/login?next=/admin" className={styles.completeAction}>
                            登录后台
                            <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                    </span>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.authContent}>
            <AuthForm
                mode="register"
                nextPath="/admin"
                registrationEnabled
                emailRegistrationEnabled={false}
                firstUser
                installToken={installToken}
                onInstallTokenChange={onInstallTokenChange}
                variant="embedded"
                className="!border-0 !bg-transparent !shadow-none"
            />
        </div>
    );
}

function IntroSideContent({ install }: { install: InstallStatus }) {
    return (
        <div className={styles.sideStack}>
            <StatusPanel
                icon={<Database className={styles.sidePanelIcon} aria-hidden="true" />}
                title="当前环境"
                text={install.database.message}
                tone={install.database.healthy ? "success" : install.database.configured ? "danger" : "warning"}
                detail={install.database.detail}
            />
            <ul className={styles.sideChecklist} aria-label="安装前检查">
                <li>
                    <span className={styles.checkIndex}>01</span>
                    <span>准备可访问的 PostgreSQL 或选择本地文件存储。</span>
                </li>
                <li>
                    <span className={styles.checkIndex}>02</span>
                    <span>准备服务器环境变量写入权限和重启权限。</span>
                </li>
                <li>
                    <span className={styles.checkIndex}>03</span>
                    <span>保管安装令牌，不要把它粘贴到 URL 或日志中。</span>
                </li>
            </ul>
        </div>
    );
}

function DatabaseSideContent({ install, initializeError }: { install: InstallStatus; initializeError: string }) {
    const databaseTone = install.database.healthy ? (install.database.schemaReady ? "success" : "warning") : install.database.configured ? "danger" : "warning";
    return (
        <div className={styles.sideStack}>
            <StatusPanel
                icon={install.database.healthy ? <Database className={styles.sidePanelIcon} aria-hidden="true" /> : <ServerCrash className={styles.sidePanelIcon} aria-hidden="true" />}
                title={install.database.healthy ? (install.database.schemaReady ? "数据库已初始化" : "数据库连接成功，等待初始化") : "数据库连接需要处理"}
                text={install.database.message}
                tone={databaseTone}
                detail={install.database.detail}
            />
            <StatusPanel icon={<ShieldCheck className={styles.sidePanelIcon} aria-hidden="true" />} title="敏感配置加密" text={install.security.message} tone={install.security.encryptionReady ? "success" : "danger"} />
            <StatusPanel icon={<KeyRound className={styles.sidePanelIcon} aria-hidden="true" />} title="一次性安装令牌" text={install.security.installTokenMessage} tone={install.security.installTokenReady ? "success" : "danger"} />
            {initializeError ? (
                <p className={styles.errorNotice} role="alert">
                    {initializeError}
                </p>
            ) : null}
            <ul className={styles.sideChecklist} aria-label="数据库配置后的操作顺序">
                <li>
                    <span className={styles.checkIndex}>01</span>
                    <span>按部署方式保存环境变量并重启应用。</span>
                </li>
                <li>
                    <span className={styles.checkIndex}>02</span>
                    <span>等待服务恢复后点击“刷新检查”。</span>
                </li>
                <li>
                    <span className={styles.checkIndex}>03</span>
                    <span>确认连接无误后显式初始化表结构。</span>
                </li>
            </ul>
        </div>
    );
}

function AdminSideContent() {
    return (
        <div className={styles.sideStack}>
            <StatusPanel icon={<ShieldCheck className={styles.sidePanelIcon} aria-hidden="true" />} title="首个管理员需要安装令牌" text="只有安装向导可创建首个管理员。后续公开注册始终创建普通用户，并按后台注册策略控制。" tone="success" />
            <ul className={styles.sideChecklist} aria-label="管理员创建提示">
                <li>
                    <span className={styles.checkIndex}>01</span>
                    <span>使用独立、可长期保管的管理员密码。</span>
                </li>
                <li>
                    <span className={styles.checkIndex}>02</span>
                    <span>创建成功后通过后台继续配置模型与权益。</span>
                </li>
            </ul>
        </div>
    );
}

function StatusPanel({ icon, title, text, tone, detail }: { icon: ReactNode; title: string; text: string; tone: "success" | "warning" | "danger"; detail?: string }) {
    return (
        <div className={styles.sidePanel} data-tone={tone}>
            <div className={styles.sidePanelHeader}>
                {icon}
                <span>{title}</span>
            </div>
            <p className={styles.sidePanelText}>{text}</p>
            {detail ? <p className={styles.sidePanelDetail}>{detail}</p> : null}
        </div>
    );
}

function StepHeader({ step, title, description }: { step: string; title: string; description: string }) {
    return (
        <header className={styles.stepHeader}>
            <p className={styles.stepEyebrow}>{step}</p>
            <h1 className={styles.stepTitle}>{title}</h1>
            <p className={styles.stepDescription}>{description}</p>
        </header>
    );
}

function ProcessRow({ index, title, text }: { index: string; title: string; text: string }) {
    return (
        <div className={styles.processRow}>
            <span className={styles.processIndex}>{index}</span>
            <div>
                <div className={styles.processTitle}>{title}</div>
                <p className={styles.processText}>{text}</p>
            </div>
        </div>
    );
}

function installStatusView(install: InstallStatus) {
    if (install.ready) return { label: "安装完成" };
    if (install.firstAdminRequired) return { label: "等待创建管理员" };
    if (install.database.configured) {
        if (install.database.healthy && !install.database.schemaReady) return { label: "等待初始化" };
        return { label: "数据库需检查" };
    }
    return { label: "等待配置数据库" };
}

function resolveWizardState({ activeStep, currentInstall, initializing, runtimeReady }: { activeStep: InstallStepId; currentInstall: InstallStatus; initializing: boolean; runtimeReady: boolean }): OceanInstallState {
    if (initializing) return "checking";
    if (currentInstall.ready) return "complete";
    if (currentInstall.database.configured && !currentInstall.database.healthy) return "error";
    if (activeStep === "admin" && !runtimeReady) return "blocked";
    return "ready";
}

function resolveStepStatus(step: InstallStepId, activeStep: InstallStepId, install: InstallStatus, runtimeReady: boolean) {
    if (step === activeStep) return "active" as const;
    if (step === "intro") return "complete" as const;
    if (step === "database" && runtimeReady) return "complete" as const;
    if (step === "admin" && install.ready) return "complete" as const;
    if (step === "admin" && !runtimeReady) return "blocked" as const;
    return "pending" as const;
}

function canInitialize(install: InstallStatus, installToken: string) {
    return install.database.configured && install.database.healthy && !install.database.schemaReady && install.security.encryptionReady && install.security.installTokenReady && installToken.trim().length >= 32;
}
