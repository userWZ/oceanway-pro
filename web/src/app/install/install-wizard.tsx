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
    { id: "intro" as const, title: "运行准备", description: "确认内部工作区需要的配置" },
    { id: "database" as const, title: "数据存储", description: "连接并初始化工作区数据" },
    { id: "admin" as const, title: "内部管理员", description: "创建第一个管理员账号" },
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
                    <Link href="/" className={styles.titleLink} aria-label={`${site.title} 内部运行初始化`}>
                        内部运行初始化
                    </Link>
                }
                subtitle="三步完成 OceanWay 工作区初始化"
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
                nextLabel={activeStep === "intro" ? "下一步：配置数据" : "下一步：创建管理员"}
                confirmLabel="初始化表结构"
                canNext={activeStep === "intro" || runtimeReady}
                canConfirm={canInitialize(currentInstall, installToken)}
                footer={
                    <div className={styles.footer}>
                        <span className={styles.footerText}>安装令牌、数据库密码和服务密钥只在当前页面内存中处理。</span>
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
            <StepHeader step="步骤 1 / 3" title="先准备内部运行环境" description={`${siteTitle} 当前仅供内部使用。向导只负责准备数据存储、服务密钥和管理员账号。`} />
            <div className={styles.processList}>
                <ProcessRow index="01" title="准备数据存储" text="选择当前实例可读写的数据存储，并填写连接信息。" />
                <ProcessRow index="02" title="设置服务密钥" text="在服务端环境变量中配置加密密钥和安装令牌；页面不会保存明文。" />
                <ProcessRow index="03" title="创建内部管理员" text="初始化表结构后创建第一个后台账号，完成后直接进入 OceanWay 后台。" />
            </div>
            <div className={styles.stepNote} role="note">
                <Info className={cn("size-4", styles.stepNoteIcon)} aria-hidden="true" />
                <span>已完成的配置会在刷新后继续保留；敏感值始终只在当前页面内存中处理。</span>
            </div>
        </div>
    );
}

function DatabaseStepContent({ install }: { install: InstallStatus }) {
    return (
        <div className={styles.databaseContent}>
            <StepHeader step="步骤 2 / 3" title="配置工作区数据" description="填写当前实例的数据连接信息并复制环境变量；连接成功后显式初始化表结构。" />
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
                <StepHeader step="步骤 3 / 3" title="先完成本地运行配置" description="数据库表结构或敏感配置加密密钥尚未就绪，暂时不能创建管理员账号。" />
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
                <StepHeader step="步骤 3 / 3" title="管理员账号已创建" description="工作区已完成初始化，可以进入后台配置模型能力、API Key 和用量查看。" />
                <div className={styles.stepNote} role="status">
                    <CircleCheck className={cn("size-4", styles.stepNoteIcon)} aria-hidden="true" />
                    <span>
                        初始化完成。登录后台后即可开始内部创作。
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
            <ul className={styles.sideChecklist} aria-label="内部运行检查">
                <li>
                    <span className={styles.checkIndex}>01</span>
                    <span>确认数据存储可读写。</span>
                </li>
                <li>
                    <span className={styles.checkIndex}>02</span>
                    <span>确认服务端加密密钥已配置。</span>
                </li>
                <li>
                    <span className={styles.checkIndex}>03</span>
                    <span>仅创建内部管理员账号。</span>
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
            <ul className={styles.sideChecklist} aria-label="数据初始化后的操作顺序">
                <li>
                    <span className={styles.checkIndex}>01</span>
                    <span>保存当前实例的环境变量并重启应用。</span>
                </li>
                <li>
                    <span className={styles.checkIndex}>02</span>
                    <span>等待服务恢复后刷新状态。</span>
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
            <StatusPanel icon={<ShieldCheck className={styles.sidePanelIcon} aria-hidden="true" />} title="创建内部管理员" text="只有初始化向导可以创建第一个管理员，后续账号按现有权限策略处理。" tone="success" />
            <ul className={styles.sideChecklist} aria-label="管理员创建提示">
                <li>
                    <span className={styles.checkIndex}>01</span>
                    <span>使用独立管理员密码。</span>
                </li>
                <li>
                    <span className={styles.checkIndex}>02</span>
                    <span>创建成功后进入后台配置模型能力。</span>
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
