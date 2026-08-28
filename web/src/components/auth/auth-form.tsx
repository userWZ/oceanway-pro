"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Gift, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";
import { App } from "antd";

import { OceanAuthKit, type OceanAuthField, type OceanAuthFieldId, type OceanAuthMode } from "@/components/ocean";
import { SiteLogo } from "@/components/layout/site-logo";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import { type LocalUser, useUserStore } from "@/stores/use-user-store";
import { cn } from "@/lib/utils";

import styles from "./auth-page.module.css";

type AuthFormProps = {
    mode: "login" | "register";
    nextPath?: string;
    registrationEnabled?: boolean;
    emailRegistrationEnabled?: boolean;
    firstUser?: boolean;
    installToken?: string;
    onInstallTokenChange?: (value: string) => void;
    variant?: "page" | "embedded";
    className?: string;
    headerSlot?: ReactNode;
    authError?: string;
    initialReferralCode?: string;
    referralSource?: string;
    inviteError?: string;
};

export type AuthPageFrameProps = {
    siteTitle: string;
    logoUrl: string;
    title: ReactNode;
    description: ReactNode;
    children: ReactNode;
    className?: string;
};

/** Shared standalone auth shell. It owns only presentation; route adapters keep auth semantics. */
export function AuthPageFrame({ siteTitle, logoUrl, title, description, children, className }: AuthPageFrameProps) {
    return (
        <main className={cn(styles.page, "app-scroll-page", className)} data-ocean-page="auth">
            <div className={styles.layout}>
                <section className={styles.brand} aria-label="OceanWay 创作平台">
                    <div className={styles.brandHeader}>
                        <Link href="/" className={styles.brandHeader} aria-label={`${siteTitle} 首页`}>
                            <SiteLogo logoUrl={logoUrl} className={styles.brandLogo} />
                            <span className={styles.brandName}>{siteTitle}</span>
                        </Link>
                    </div>
                    <div className={styles.brandCopy}>
                        <h1 className={styles.brandTitle}>{title}</h1>
                        <p className={styles.brandDescription}>{description}</p>
                    </div>
                    <div>
                        <ul className={styles.featureList}>
                            {["图片、视频与音频统一创作", "画布、短剧和提示词持续保存", "从同一个安全会话继续工作"].map((item) => (
                                <li key={item} className={styles.featureItem}>
                                    <span className={styles.featureDot} aria-hidden="true" />
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                        <div className={styles.brandFooter}>
                            <span>OceanWay Studio</span>
                            <span aria-hidden="true">·</span>
                            <Link href="/" className={styles.homeLink}>
                                <ArrowLeft aria-hidden="true" />
                                返回首页
                            </Link>
                        </div>
                    </div>
                </section>
                <div className={styles.formColumn}>{children}</div>
            </div>
        </main>
    );
}

export function AuthForm({
    mode,
    nextPath = "/create",
    registrationEnabled = true,
    emailRegistrationEnabled = false,
    firstUser = false,
    installToken = "",
    onInstallTokenChange,
    variant = "page",
    className,
    headerSlot,
    authError,
    initialReferralCode = "",
    referralSource = "registration-form",
    inviteError,
}: AuthFormProps) {
    const router = useRouter();
    const { message } = App.useApp();
    const site = usePublicSessionStore((state) => state.payload?.settings?.site) || { title: DEFAULT_SITE_TITLE, logoUrl: "/logo.svg" };
    const siteTitle = resolveSiteTitle(site.title);
    const setUser = useUserStore((state) => state.setUser);
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [emailCode, setEmailCode] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [password, setPassword] = useState("");
    const [totpCode, setTotpCode] = useState("");
    const [mfaRequired, setMfaRequired] = useState(false);
    const [referralCode, setReferralCode] = useState(initialReferralCode);
    const [policyAccepted, setPolicyAccepted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [sendingCode, setSendingCode] = useState(false);
    const isRegister = mode === "register";
    const disabled = isRegister && !registrationEnabled;
    const installTokenReady = !firstUser || installToken.trim().length >= 32;

    useEffect(() => {
        if (isRegister || !mfaRequired) return;
        document.querySelector<HTMLInputElement>('input[name="totpCode"]')?.focus();
    }, [isRegister, mfaRequired]);

    const submit = async () => {
        if (disabled || submitting) return;
        setSubmitting(true);
        try {
            const response = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username,
                    email,
                    emailCode,
                    displayName,
                    password,
                    totpCode: !isRegister && mfaRequired ? totpCode : undefined,
                    referralCode: isRegister && !firstUser ? referralCode : undefined,
                    referralSource,
                    policyAccepted: isRegister && !firstUser ? policyAccepted : undefined,
                    installToken: firstUser ? installToken.trim() : undefined,
                }),
            });
            const payload = (await response.json()) as { user?: LocalUser; error?: string; mfaRequired?: boolean; securityNotice?: { networkChanged: boolean; deviceChanged: boolean } };
            if (!isRegister && payload.mfaRequired) {
                setMfaRequired(true);
                message.info("请输入身份验证器动态码");
                return;
            }
            if (!response.ok || !payload.user) throw new Error(payload.error || (isRegister ? "注册失败" : "登录失败"));
            setUser(payload.user);
            if (!isRegister && payload.securityNotice) {
                const changed = [payload.securityNotice.deviceChanged ? "设备" : "", payload.securityNotice.networkChanged ? "网络" : ""].filter(Boolean).join("和");
                message.warning(`检测到登录${changed}发生变化，请在账户与安全中核对登录记录`);
            } else {
                message.success(isRegister ? "注册成功" : "登录成功");
            }
            router.replace(nextPath);
            router.refresh();
        } catch (error) {
            message.error(error instanceof Error ? error.message : isRegister ? "注册失败" : "登录失败");
        } finally {
            setSubmitting(false);
        }
    };

    const sendEmailCode = async () => {
        setSendingCode(true);
        try {
            const response = await fetch("/api/auth/email-code", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ purpose: "register", email }),
            });
            const payload = (await response.json()) as { error?: string };
            if (!response.ok) throw new Error(payload.error || "验证码发送失败");
            message.success("验证码已发送，请查看邮箱");
        } catch (error) {
            message.error(error instanceof Error ? error.message : "验证码发送失败");
        } finally {
            setSendingCode(false);
        }
    };

    const fields: OceanAuthField[] = [
        {
            id: "username",
            label: isRegister ? "用户名" : "用户名或邮箱",
            value: username,
            placeholder: isRegister ? "设置登录用户名" : "输入用户名或已绑定邮箱",
            autoComplete: "username",
            required: true,
            hint: isRegister ? "用于登录，注册后不可修改；创作昵称可随时调整。" : undefined,
            leading: <UserRound />,
        },
        ...(isRegister && emailRegistrationEnabled
            ? [
                  { id: "email" as const, label: "邮箱", value: email, type: "email" as const, placeholder: "绑定邮箱", autoComplete: "email", required: true, leading: <Mail /> },
                  { id: "emailCode" as const, label: "邮箱验证码", value: emailCode, placeholder: "6 位验证码", autoComplete: "one-time-code", required: true, leading: <ShieldCheck /> },
              ]
            : []),
        ...(isRegister ? [{ id: "displayName" as const, label: "创作昵称", value: displayName, placeholder: "显示在账号菜单，可留空", autoComplete: "name" }] : []),
        ...(isRegister && !firstUser ? [{ id: "referralCode" as const, label: "邀请码（选填）", value: referralCode, placeholder: "通过邀请链接进入时会自动填写", autoComplete: "off", leading: <Gift /> }] : []),
        {
            id: "password",
            label: "密码",
            value: password,
            type: "password",
            placeholder: isRegister ? "至少 8 位" : "请输入密码",
            autoComplete: isRegister ? "new-password" : "current-password",
            required: true,
            leading: <LockKeyhole />,
        },
        ...(!isRegister && mfaRequired ? [{ id: "totpCode" as const, label: "动态验证码", value: totpCode, placeholder: "输入身份验证器动态码", autoComplete: "one-time-code", required: true, leading: <ShieldCheck /> }] : []),
    ];

    const values: Partial<Record<OceanAuthFieldId, string>> = {
        username,
        email,
        emailCode,
        displayName,
        password,
        totpCode,
        referralCode,
        installToken,
    };

    const handleValueChange = (field: OceanAuthFieldId, value: string) => {
        switch (field) {
            case "username":
                setUsername(value);
                setMfaRequired(false);
                setTotpCode("");
                break;
            case "email":
                setEmail(value);
                break;
            case "emailCode":
                setEmailCode(value);
                break;
            case "displayName":
                setDisplayName(value);
                break;
            case "password":
                setPassword(value);
                setMfaRequired(false);
                setTotpCode("");
                break;
            case "totpCode":
                setTotpCode(value);
                break;
            case "referralCode":
                setReferralCode(value.toUpperCase().slice(0, 24));
                break;
            case "installToken":
                onInstallTokenChange?.(value);
                break;
            default:
                break;
        }
    };

    const navigateAuthMode = (nextMode: OceanAuthMode) => {
        if (nextMode !== "login" && nextMode !== "register") return;
        const query = nextPath === "/create" ? "" : `?next=${encodeURIComponent(nextPath)}`;
        router.push(`/${nextMode}${query}`);
    };

    const authKit = (
        <OceanAuthKit
            mode={mode}
            state={submitting ? "submitting" : authError ? "error" : "ready"}
            fields={fields}
            values={values}
            title={firstUser ? "创建首个管理员" : isRegister ? `注册 ${siteTitle}` : `登录 ${siteTitle}`}
            subtitle={isRegister ? "保存创作项目、提示词和常用风格，从同一个入口继续。" : "继续你的电商、短剧、美颜与画布创作。"}
            error={authError}
            registrationEnabled={registrationEnabled}
            emailRegistrationEnabled={emailRegistrationEnabled}
            firstUser={firstUser}
            mfaRequired={mfaRequired}
            inviteError={inviteError}
            policyAccepted={policyAccepted}
            policyLabel={
                <>
                    我已阅读并同意{" "}
                    <a href={site.termsUrl || "/terms"} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>
                        服务条款
                    </a>{" "}
                    和{" "}
                    <a href={site.privacyUrl || "/privacy"} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>
                        隐私政策
                    </a>
                </>
            }
            termsHref={site.termsUrl || "/terms"}
            privacyHref={site.privacyUrl || "/privacy"}
            showModeSwitcher={!firstUser}
            onValueChange={handleValueChange}
            onPolicyChange={setPolicyAccepted}
            onSubmit={() => void submit()}
            onModeChange={!firstUser ? navigateAuthMode : undefined}
            onSendCode={isRegister && emailRegistrationEnabled ? () => void sendEmailCode() : undefined}
            sendingCode={sendingCode}
            submitLabel={firstUser ? "创建管理员并进入后台" : isRegister ? "注册并开始创作" : mfaRequired ? "验证并登录" : "登录并继续"}
            submitDisabled={disabled || !installTokenReady}
            auxiliaryAction={
                !isRegister ? (
                    <Link href="/forgot-password" className="text-xs font-medium text-[var(--ocean-air-text-muted)] underline-offset-2 hover:text-[var(--ocean-air-text)] hover:underline">
                        忘记密码
                    </Link>
                ) : undefined
            }
            brandSlot={<SiteLogo logoUrl={site.logoUrl} className="size-10 rounded-[14px] bg-[var(--ocean-air-primary)]" />}
            className={cn(variant === "embedded" && styles.embeddedKit, className)}
        />
    );

    if (variant === "embedded") {
        return (
            <div className={cn("min-w-0", headerSlot && "grid gap-3", className)}>
                {headerSlot}
                {authKit}
            </div>
        );
    }

    return (
        <AuthPageFrame
            siteTitle={siteTitle}
            logoUrl={site.logoUrl}
            title={firstUser ? "创建首个管理员" : isRegister ? "从一个入口开始视觉创作" : "回到你的视觉创作台"}
            description={isRegister ? "保存创作项目、提示词和常用风格，从同一个入口继续。" : "登录后从首页场景入口继续创作，项目、提示词和常用风格都能随时接着使用。"}
        >
            {authKit}
        </AuthPageFrame>
    );
}
