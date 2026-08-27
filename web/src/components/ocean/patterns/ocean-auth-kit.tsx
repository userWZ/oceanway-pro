"use client";

import { ArrowLeft, ArrowRight, Check, CheckCircle2, Circle, Database, Eye, EyeOff, KeyRound, LockKeyhole, Mail, RefreshCw, ShieldAlert, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { type FormEvent, type ReactNode, useId, useRef, useState } from "react";

import { Button, EmptyState, Field, Input, LoadingState, StatusBadge } from "@/components/ui";
import { cn } from "@/lib/utils";

import { OceanGlassCard } from "../surfaces/ocean-glass-card";
import { OceanReveal } from "../motion/ocean-reveal";

/**
 * Auth and installation are intentionally view-model-only kits. They mirror
 * the original VOZEB field/step semantics while keeping session, policy,
 * database and install writes at the route adapter boundary.
 */

export type OceanAuthMode = "login" | "register" | "forgot-password" | "reset-password";
export type OceanAuthState = "idle" | "ready" | "submitting" | "success" | "error" | "forbidden" | "locked";

export type OceanAuthFieldId = "identifier" | "username" | "email" | "emailCode" | "displayName" | "password" | "confirmPassword" | "verificationCode" | "totpCode" | "installToken" | "referralCode";

export type OceanAuthField = {
    id: OceanAuthFieldId;
    label: ReactNode;
    value: string;
    type?: "text" | "email" | "password" | "number";
    placeholder?: string;
    hint?: ReactNode;
    error?: ReactNode;
    required?: boolean;
    disabled?: boolean;
    autoComplete?: string;
    leading?: ReactNode;
};

export type OceanAuthKitProps = {
    mode: OceanAuthMode;
    state?: OceanAuthState;
    fields?: readonly OceanAuthField[];
    values?: Partial<Record<OceanAuthFieldId, string>>;
    title?: ReactNode;
    subtitle?: ReactNode;
    eyebrow?: ReactNode;
    error?: ReactNode;
    success?: ReactNode;
    locked?: ReactNode;
    forbidden?: ReactNode;
    /** Mirrors the original VOZEB registration gate without owning policy state. */
    registrationEnabled?: boolean;
    /** Adds the email-code field to the register view when the route enables it. */
    emailRegistrationEnabled?: boolean;
    /** Renders the first-admin/install-token context and adjusts copy/fields. */
    firstUser?: boolean;
    /** Adds the MFA code field to login when the server asks for a second factor. */
    mfaRequired?: boolean;
    inviteError?: ReactNode;
    policyAccepted?: boolean;
    policyLabel?: ReactNode;
    termsHref?: string;
    privacyHref?: string;
    showModeSwitcher?: boolean;
    onValueChange?: (field: OceanAuthFieldId, value: string) => void;
    onPolicyChange?: (accepted: boolean) => void;
    onSubmit?: () => void;
    onModeChange?: (mode: OceanAuthMode) => void;
    onSendCode?: () => void;
    onResendCode?: () => void;
    sendingCode?: boolean;
    onRetry?: () => void;
    onBack?: () => void;
    submitLabel?: ReactNode;
    submitDisabled?: boolean;
    resendLabel?: ReactNode;
    sendCodeLabel?: ReactNode;
    auxiliaryAction?: ReactNode;
    brandSlot?: ReactNode;
    footer?: ReactNode;
    className?: string;
};

const AUTH_MODE_LABELS: Record<OceanAuthMode, string> = {
    login: "登录",
    register: "注册",
    "forgot-password": "找回密码",
    "reset-password": "重置密码",
};

const DEFAULT_AUTH_FIELDS: Record<OceanAuthMode, readonly OceanAuthField[]> = {
    login: [
        { id: "identifier", label: "用户名或邮箱", value: "", placeholder: "输入用户名或已绑定邮箱", autoComplete: "username", leading: <UserRound /> },
        { id: "password", label: "密码", value: "", type: "password", placeholder: "请输入密码", autoComplete: "current-password", leading: <LockKeyhole /> },
    ],
    register: [
        { id: "username", label: "用户名", value: "", placeholder: "设置登录用户名", autoComplete: "username", leading: <UserRound />, required: true },
        { id: "email", label: "邮箱", value: "", type: "email", placeholder: "name@example.com", autoComplete: "email", leading: <Mail /> },
        { id: "displayName", label: "创作昵称", value: "", placeholder: "显示在账号菜单，可留空", autoComplete: "name" },
        { id: "password", label: "密码", value: "", type: "password", placeholder: "至少 8 位", autoComplete: "new-password", leading: <LockKeyhole />, required: true },
        { id: "confirmPassword", label: "确认密码", value: "", type: "password", placeholder: "再次输入密码", autoComplete: "new-password", leading: <ShieldCheck />, required: true },
    ],
    "forgot-password": [{ id: "email", label: "邮箱", value: "", type: "email", placeholder: "输入注册邮箱", autoComplete: "email", leading: <Mail />, required: true }],
    "reset-password": [
        { id: "verificationCode", label: "验证码", value: "", placeholder: "输入邮箱验证码", autoComplete: "one-time-code", leading: <KeyRound />, required: true },
        { id: "password", label: "新密码", value: "", type: "password", placeholder: "至少 8 位", autoComplete: "new-password", leading: <LockKeyhole />, required: true },
        { id: "confirmPassword", label: "确认新密码", value: "", type: "password", placeholder: "再次输入新密码", autoComplete: "new-password", leading: <ShieldCheck />, required: true },
    ],
};

function authModeTitle(mode: OceanAuthMode) {
    if (mode === "register") return "创建创作账号";
    if (mode === "forgot-password") return "找回账号密码";
    if (mode === "reset-password") return "设置新密码";
    return "回到你的创作台";
}

function authSubmitLabel(mode: OceanAuthMode) {
    if (mode === "register") return "注册并开始创作";
    if (mode === "forgot-password") return "发送找回链接";
    if (mode === "reset-password") return "保存新密码";
    return "登录并继续";
}

function defaultField(field: OceanAuthField, values?: Partial<Record<OceanAuthFieldId, string>>) {
    const value = values?.[field.id];
    return value === undefined ? field : { ...field, value };
}

function authFieldIcon(field: OceanAuthField) {
    if (field.leading) return field.leading;
    if (field.id === "email") return <Mail />;
    if (field.id === "password" || field.id === "confirmPassword" || field.id === "installToken") return <LockKeyhole />;
    if (field.id === "verificationCode" || field.id === "emailCode" || field.id === "totpCode") return <KeyRound />;
    return <UserRound />;
}

const AUTH_FIELD_LABELS: Partial<Record<OceanAuthFieldId, string>> = {
    identifier: "用户名或邮箱",
    username: "用户名",
    email: "邮箱",
    emailCode: "邮箱验证码",
    displayName: "创作昵称",
    password: "密码",
    confirmPassword: "确认密码",
    verificationCode: "验证码",
    totpCode: "动态验证码",
    installToken: "一次性安装令牌",
    referralCode: "邀请码",
};

function authFieldLabel(field: OceanAuthField) {
    return typeof field.label === "string" || typeof field.label === "number" ? String(field.label) : (AUTH_FIELD_LABELS[field.id] ?? "字段");
}

function resolveAuthFields({ mode, fields, values, firstUser, emailRegistrationEnabled, mfaRequired }: Pick<OceanAuthKitProps, "mode" | "fields" | "values" | "firstUser" | "emailRegistrationEnabled" | "mfaRequired">) {
    const resolved = [...(fields ?? DEFAULT_AUTH_FIELDS[mode])];
    const has = (id: OceanAuthFieldId) => resolved.some((field) => field.id === id);

    if (mode === "register" && firstUser && !has("installToken")) {
        resolved.unshift({ id: "installToken", label: "一次性安装令牌", value: "", type: "password", placeholder: "从服务器环境变量粘贴令牌", autoComplete: "off", leading: <KeyRound />, required: true });
    }
    if (mode === "register" && emailRegistrationEnabled) {
        const emailIndex = resolved.findIndex((field) => field.id === "email");
        if (emailIndex < 0) {
            resolved.unshift({ id: "email", label: "邮箱", value: "", type: "email", placeholder: "name@example.com", autoComplete: "email", leading: <Mail />, required: true });
        } else {
            resolved[emailIndex] = { ...resolved[emailIndex], required: true };
        }
        if (!has("emailCode")) {
            const nextEmailIndex = resolved.findIndex((field) => field.id === "email");
            const emailCode: OceanAuthField = { id: "emailCode", label: "邮箱验证码", value: "", placeholder: "输入 6 位验证码", autoComplete: "one-time-code", leading: <KeyRound />, required: true };
            resolved.splice(nextEmailIndex + 1, 0, emailCode);
        }
    }
    if (mode === "login" && mfaRequired && !has("totpCode")) {
        resolved.push({ id: "totpCode", label: "动态验证码", value: "", placeholder: "输入身份验证器动态码", autoComplete: "one-time-code", leading: <ShieldCheck />, required: true });
    }

    return resolved.map((field) => defaultField(field, values));
}

/** Ocean Air auth surface. All mutations are explicit callbacks owned by the page. */
export function OceanAuthKit({
    mode,
    state = "ready",
    fields,
    values,
    title,
    subtitle,
    eyebrow = "OCEANWAY ACCOUNT",
    error,
    success,
    locked,
    forbidden,
    registrationEnabled = true,
    emailRegistrationEnabled = false,
    firstUser = false,
    mfaRequired = false,
    inviteError,
    policyAccepted = false,
    policyLabel,
    termsHref = "/terms",
    privacyHref = "/privacy",
    showModeSwitcher = true,
    onValueChange,
    onPolicyChange,
    onSubmit,
    onModeChange,
    onSendCode,
    onResendCode,
    sendingCode = false,
    onRetry,
    onBack,
    submitLabel,
    submitDisabled = false,
    resendLabel = "重新发送验证码",
    sendCodeLabel = "获取验证码",
    auxiliaryAction,
    brandSlot,
    footer,
    className,
}: OceanAuthKitProps) {
    const [visiblePasswords, setVisiblePasswords] = useState<Set<OceanAuthFieldId>>(() => new Set());
    const authId = useId().replace(/:/g, "");
    const resolvedFields = resolveAuthFields({ mode, fields, values, firstUser, emailRegistrationEnabled, mfaRequired });
    const busy = state === "submitting";
    const blocked = state === "forbidden" || state === "locked";
    const isRegister = mode === "register";
    const registrationBlocked = isRegister && !registrationEnabled;
    const showPolicy = isRegister && !firstUser && Boolean(onPolicyChange);
    const policyNoticeOnly = isRegister && !firstUser && !onPolicyChange && Boolean(policyLabel);
    const policyRequired = showPolicy;
    const installTokenField = firstUser ? resolvedFields.find((field) => field.id === "installToken") : undefined;
    const installTokenReady = !firstUser || Boolean(installTokenField?.value.trim().length && installTokenField.value.trim().length >= 32);
    const submitLocked = submitDisabled || !onSubmit || registrationBlocked || (policyRequired && !policyAccepted) || !installTokenReady;
    const panelId = `ocean-auth-panel-${authId}`;
    const tabRefs = useRef<Partial<Record<"login" | "register", HTMLButtonElement | null>>>({});
    const activeTabId = showModeSwitcher && onModeChange && (mode === "login" || mode === "register") ? `ocean-auth-tab-${authId}-${mode}` : undefined;

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!busy && !blocked && !submitLocked) onSubmit?.();
    };

    const togglePassword = (fieldId: OceanAuthFieldId) => {
        setVisiblePasswords((current) => {
            const next = new Set(current);
            if (next.has(fieldId)) next.delete(fieldId);
            else next.add(fieldId);
            return next;
        });
    };

    return (
        <OceanReveal className={cn("min-w-0", className)} distance={10}>
            <OceanGlassCard as="section" variant="panel" className="grid min-w-0 gap-5 p-5 sm:p-7" data-ocean-pattern="auth-kit" data-auth-mode={mode} data-auth-state={state} aria-busy={busy || undefined}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                        {brandSlot ? (
                            <div className="shrink-0">{brandSlot}</div>
                        ) : (
                            <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-primary)]">
                                <Sparkles className="size-5" aria-hidden="true" />
                            </span>
                        )}
                        <div className="min-w-0">
                            <p className="text-[10px] font-semibold tracking-[0.16em] text-[var(--ocean-air-text-quiet)]">{eyebrow}</p>
                            <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[var(--ocean-air-text)]">{title ?? authModeTitle(mode)}</h2>
                            <p className="mt-1 max-w-xl text-xs leading-5 text-[var(--ocean-air-text-muted)]">{subtitle ?? "身份、项目与创作结果由同一个安全会话连接。"}</p>
                        </div>
                    </div>
                    {state === "success" ? <StatusBadge tone="success">已完成</StatusBadge> : state === "locked" ? <StatusBadge tone="warning">暂时锁定</StatusBadge> : state === "forbidden" ? <StatusBadge tone="danger">无权限</StatusBadge> : null}
                </div>

                {showModeSwitcher && onModeChange ? (
                    <div className="flex max-w-full flex-wrap gap-1 rounded-[15px] border border-[var(--ocean-glass-divider)] bg-[var(--ocean-glass-subtle)] p-1" role="tablist" aria-label="账户操作">
                        {(["login", "register"] as const).map((item) => (
                            <button
                                key={item}
                                type="button"
                                role="tab"
                                aria-selected={mode === item}
                                aria-controls={panelId}
                                id={`ocean-auth-tab-${authId}-${item}`}
                                tabIndex={mode === item ? 0 : -1}
                                ref={(element) => {
                                    tabRefs.current[item] = element;
                                }}
                                className={cn(
                                    "min-h-8 flex-1 rounded-[11px] px-3 text-xs font-medium text-[var(--ocean-air-text-muted)] outline-none transition-[background-color,color,box-shadow] focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)]",
                                    mode === item && "bg-[var(--ocean-air-surface)] text-[var(--ocean-air-text)] shadow-[0_3px_12px_color-mix(in_srgb,var(--ocean-air-text)_8%,transparent)]",
                                )}
                                disabled={busy || blocked || (item === "register" && !registrationEnabled)}
                                onClick={() => onModeChange(item)}
                                onKeyDown={(event) => {
                                    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
                                    event.preventDefault();
                                    const next = event.key === "Home" ? "login" : event.key === "End" ? "register" : item === "login" ? "register" : "login";
                                    if (next === "register" && !registrationEnabled) return;
                                    onModeChange(next);
                                    tabRefs.current[next]?.focus();
                                }}
                            >
                                {AUTH_MODE_LABELS[item]}
                            </button>
                        ))}
                    </div>
                ) : null}

                {state === "error" ? (
                    <div
                        className="flex items-start gap-3 rounded-[15px] border border-[color-mix(in_srgb,var(--ocean-air-danger)_24%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-danger)_8%,transparent)] px-3.5 py-3 text-xs text-[var(--ocean-air-danger-text)]"
                        role="alert"
                    >
                        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                            <p>{error ?? "操作暂时失败，请检查输入后重试。"}</p>
                            {onRetry ? (
                                <Button className="mt-2" variant="danger" size="sm" leadingIcon={<RefreshCw />} onClick={onRetry}>
                                    重试
                                </Button>
                            ) : null}
                        </div>
                    </div>
                ) : null}
                {registrationBlocked ? (
                    <div className="rounded-[15px] border border-[var(--ocean-glass-divider)] bg-[var(--ocean-glass-subtle)] px-3.5 py-3 text-xs leading-5 text-[var(--ocean-air-text-muted)]" role="status">
                        当前站点已关闭注册，请联系管理员开通账号。
                    </div>
                ) : null}
                {isRegister && inviteError ? (
                    <div
                        className="rounded-[15px] border border-[color-mix(in_srgb,var(--ocean-air-warning)_24%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-warning)_8%,transparent)] px-3.5 py-3 text-xs leading-5 text-[var(--ocean-air-warning-text)]"
                        role="alert"
                    >
                        {inviteError}
                    </div>
                ) : null}
                {state === "forbidden" ? <EmptyState title="暂时无法继续" description={forbidden ?? "当前账号没有执行此操作的权限。"} icon={<ShieldAlert className="size-4" aria-hidden="true" />} /> : null}
                {state === "locked" ? <EmptyState title="操作暂时锁定" description={locked ?? "为保护账号安全，请稍后再试。"} icon={<LockKeyhole className="size-4" aria-hidden="true" />} /> : null}
                {state === "success" ? (
                    <div
                        className="flex items-start gap-3 rounded-[15px] border border-[color-mix(in_srgb,var(--ocean-air-success)_24%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-success)_8%,transparent)] px-3.5 py-3 text-xs text-[var(--ocean-air-text)]"
                        role="status"
                    >
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--ocean-air-success)]" aria-hidden="true" />
                        <span>{success ?? "操作已完成。"}</span>
                    </div>
                ) : null}
                {busy ? <LoadingState label="正在安全提交" compact /> : null}

                {!blocked && state !== "success" ? (
                    <form id={panelId} role={activeTabId ? "tabpanel" : undefined} aria-labelledby={activeTabId} tabIndex={activeTabId ? -1 : undefined} className="grid min-w-0 gap-4" onSubmit={submit}>
                        {resolvedFields.map((field) => {
                            const isPassword = field.type === "password";
                            const passwordVisible = visiblePasswords.has(field.id);
                            const inputType = isPassword && passwordVisible ? "text" : (field.type ?? "text");
                            const inputId = `ocean-auth-${authId}-${field.id}`;
                            const hintId = field.hint && !field.error ? `${inputId}-hint` : undefined;
                            const errorId = field.error ? `${inputId}-error` : undefined;
                            const fieldLabel = authFieldLabel(field);
                            const canSendCode = Boolean(onSendCode) && (field.id === "emailCode" || field.id === "verificationCode");
                            return (
                                <Field key={field.id} label={field.label} hint={field.hint} error={field.error} hintId={hintId} errorId={errorId} htmlFor={inputId} required={field.required}>
                                    <Input
                                        id={inputId}
                                        name={field.id}
                                        type={inputType}
                                        value={field.value}
                                        placeholder={field.placeholder}
                                        autoComplete={field.autoComplete}
                                        required={field.required}
                                        disabled={busy || sendingCode || registrationBlocked || field.disabled}
                                        readOnly={!onValueChange}
                                        aria-readonly={!onValueChange || undefined}
                                        aria-describedby={errorId ?? hintId}
                                        invalid={Boolean(field.error)}
                                        leading={authFieldIcon(field)}
                                        trailing={
                                            isPassword ? (
                                                <button
                                                    type="button"
                                                    className="rounded-md p-1 text-[var(--ocean-air-text-quiet)] outline-none hover:text-[var(--ocean-air-text)] focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)]"
                                                    aria-label={passwordVisible ? `隐藏${fieldLabel}` : `显示${fieldLabel}`}
                                                    aria-pressed={passwordVisible}
                                                    aria-controls={inputId}
                                                    onClick={() => togglePassword(field.id)}
                                                >
                                                    {passwordVisible ? <EyeOff /> : <Eye />}
                                                </button>
                                            ) : canSendCode ? (
                                                <button
                                                    type="button"
                                                    className="rounded-md px-1.5 py-1 text-[11px] font-medium text-[var(--ocean-air-text-muted)] outline-none hover:text-[var(--ocean-air-text)] focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)] disabled:cursor-not-allowed disabled:opacity-50"
                                                    aria-label={String(sendCodeLabel)}
                                                    onClick={onSendCode}
                                                    disabled={busy || sendingCode}
                                                >
                                                    {sendingCode ? "发送中" : sendCodeLabel}
                                                </button>
                                            ) : undefined
                                        }
                                        onChange={(event) => onValueChange?.(field.id, event.target.value)}
                                    />
                                </Field>
                            );
                        })}

                        {showPolicy ? (
                            <label htmlFor={`ocean-auth-policy-${authId}`} className="flex min-w-0 items-start gap-2 text-xs leading-5 text-[var(--ocean-air-text-muted)]">
                                <input
                                    id={`ocean-auth-policy-${authId}`}
                                    name="policyAccepted"
                                    type="checkbox"
                                    className="mt-1 accent-[var(--ocean-air-primary)]"
                                    checked={policyAccepted}
                                    required={policyRequired}
                                    disabled={busy}
                                    onChange={(event) => onPolicyChange?.(event.target.checked)}
                                />
                                <span>
                                    {policyLabel ?? (
                                        <>
                                            我已阅读并同意{" "}
                                            <a className="font-medium text-[var(--ocean-air-text)] underline-offset-2 hover:underline" href={termsHref} target="_blank" rel="noreferrer">
                                                服务条款
                                            </a>{" "}
                                            和{" "}
                                            <a className="font-medium text-[var(--ocean-air-text)] underline-offset-2 hover:underline" href={privacyHref} target="_blank" rel="noreferrer">
                                                隐私政策
                                            </a>
                                        </>
                                    )}
                                </span>
                            </label>
                        ) : null}
                        {policyNoticeOnly ? (
                            <div className="text-xs leading-5 text-[var(--ocean-air-text-muted)]" role="note">
                                {policyLabel}
                            </div>
                        ) : null}

                        <div className="flex flex-wrap items-center gap-2">
                            <Button className="min-w-40" type="submit" variant="primary" size="lg" loading={busy} disabled={submitLocked} trailingIcon={<ArrowRight />}>
                                {submitLabel ?? authSubmitLabel(mode)}
                            </Button>
                            {onResendCode && (mode === "forgot-password" || mode === "reset-password") ? (
                                <Button type="button" variant="ghost" size="sm" onClick={onResendCode} disabled={busy || sendingCode} leadingIcon={<Mail />}>
                                    {resendLabel}
                                </Button>
                            ) : null}
                            {auxiliaryAction}
                        </div>
                    </form>
                ) : null}

                {onBack || (mode !== "login" && onModeChange) ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ocean-glass-divider)] pt-3 text-xs text-[var(--ocean-air-text-muted)]">
                        {onBack ? (
                            <Button variant="ghost" size="sm" leadingIcon={<ArrowLeft />} onClick={onBack} disabled={busy}>
                                返回
                            </Button>
                        ) : (
                            <span />
                        )}
                        {mode !== "login" && onModeChange ? (
                            <Button variant="ghost" size="sm" onClick={() => onModeChange("login")} disabled={busy}>
                                回到登录
                            </Button>
                        ) : null}
                    </div>
                ) : null}
                {footer ? <div className="border-t border-[var(--ocean-glass-divider)] pt-3 text-xs text-[var(--ocean-air-text-quiet)]">{footer}</div> : null}
            </OceanGlassCard>
        </OceanReveal>
    );
}

export type OceanInstallStepId = "intro" | "database" | "admin";
export type OceanInstallStepStatus = "pending" | "active" | "complete" | "blocked";
export type OceanInstallState = "idle" | "ready" | "checking" | "error" | "blocked" | "complete";
export type OceanInstallStep = { id: OceanInstallStepId; title: ReactNode; description: ReactNode; status?: OceanInstallStepStatus };
export type OceanInstallMetric = { label: ReactNode; value: ReactNode; tone?: "neutral" | "success" | "warning" | "danger" };

export type OceanInstallWizardKitProps = {
    state?: OceanInstallState;
    siteTitle?: ReactNode;
    title?: ReactNode;
    subtitle?: ReactNode;
    statusLabel?: ReactNode;
    steps?: readonly OceanInstallStep[];
    activeStep?: OceanInstallStepId;
    metrics?: readonly OceanInstallMetric[];
    stepContent?: ReactNode;
    sideContent?: ReactNode;
    /** Show a client-memory-only token input; the actual secret never arrives as a prop. */
    showInstallToken?: boolean;
    installTokenLabel?: ReactNode;
    installTokenHint?: ReactNode;
    onInstallTokenChange?: (value: string) => void;
    onStepChange?: (step: OceanInstallStepId) => void;
    onPrevious?: () => void;
    onNext?: () => void;
    onRefresh?: () => void;
    onRetry?: () => void;
    onConfirm?: () => void;
    nextLabel?: ReactNode;
    confirmLabel?: ReactNode;
    canNext?: boolean;
    canConfirm?: boolean;
    footer?: ReactNode;
    className?: string;
};

const DEFAULT_INSTALL_STEPS: readonly OceanInstallStep[] = [
    { id: "intro", title: "安装说明", description: "确认部署方式和准备事项", status: "complete" },
    { id: "database", title: "配置数据库", description: "生成配置并初始化 PostgreSQL", status: "active" },
    { id: "admin", title: "创建管理员", description: "创建第一个后台账号", status: "blocked" },
];

function installStateTone(state: OceanInstallState) {
    if (state === "complete") return "success" as const;
    if (state === "error") return "danger" as const;
    if (state === "blocked") return "warning" as const;
    if (state === "checking") return "warning" as const;
    return "neutral" as const;
}

/** Presentation shell for the original three-step install flow. No writes or polling live here. */
export function OceanInstallWizardKit({
    state = "ready",
    siteTitle = "OceanWay",
    title = "安装向导",
    subtitle = "三步完成服务器初始化；检查、写入和管理员创建由页面适配器负责。",
    statusLabel,
    steps = DEFAULT_INSTALL_STEPS,
    activeStep = "database",
    metrics = [],
    stepContent,
    sideContent,
    showInstallToken = false,
    installTokenLabel = "一次性安装令牌",
    installTokenHint = "令牌只由调用方保存在当前页面内存中，不进入组件存储。",
    onInstallTokenChange,
    onStepChange,
    onPrevious,
    onNext,
    onRefresh,
    onRetry,
    onConfirm,
    nextLabel = "下一步",
    confirmLabel = "确认并继续",
    canNext = true,
    canConfirm = true,
    footer,
    className,
}: OceanInstallWizardKitProps) {
    const installId = useId().replace(/:/g, "");
    const [installTokenValue, setInstallTokenValue] = useState("");
    const busy = state === "checking";
    const tone = installStateTone(state);
    const status = statusLabel ?? (state === "complete" ? "安装完成" : state === "checking" ? "检查中" : state === "error" ? "需要处理" : state === "blocked" ? "等待配置" : "运行环境就绪");

    return (
        <OceanReveal className={cn("min-w-0", className)} distance={10}>
            <OceanGlassCard as="section" variant="panel" className="grid min-w-0 gap-5 p-4 sm:p-6" data-ocean-pattern="install-wizard-kit" data-install-state={state} data-install-step={activeStep} aria-busy={busy || undefined}>
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-[10px] font-semibold tracking-[0.16em] text-[var(--ocean-air-text-quiet)]">{siteTitle}</p>
                        <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[var(--ocean-air-text)]">{title}</h2>
                        <p className="mt-1 max-w-2xl text-xs leading-5 text-[var(--ocean-air-text-muted)]">{subtitle}</p>
                    </div>
                    <StatusBadge tone={tone}>{status}</StatusBadge>
                </header>

                <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(180px,0.34fr)_minmax(0,1fr)]">
                    <aside className="grid content-start gap-3 rounded-[18px] border border-[var(--ocean-glass-divider)] bg-[var(--ocean-glass-subtle)] p-2" aria-label="安装步骤">
                        {steps.map((step, index) => {
                            const current = activeStep === step.id;
                            const stepStatus = step.status ?? (current ? "active" : "pending");
                            const locked = stepStatus === "blocked";
                            return (
                                <button
                                    key={step.id}
                                    type="button"
                                    className={cn(
                                        "flex min-w-0 items-center gap-2.5 rounded-[14px] px-2.5 py-2.5 text-left outline-none transition-[background-color,color,box-shadow] focus-visible:ring-2 focus-visible:ring-[var(--ocean-air-focus)]",
                                        current && "bg-[var(--ocean-air-surface)] text-[var(--ocean-air-text)] shadow-[0_4px_14px_color-mix(in_srgb,var(--ocean-air-text)_8%,transparent)]",
                                        !current && locked && "cursor-not-allowed text-[var(--ocean-air-text-quiet)] opacity-60",
                                        !current && !locked && "text-[var(--ocean-air-text-muted)] hover:bg-[var(--ocean-air-surface)]",
                                    )}
                                    onClick={() => !locked && !busy && onStepChange?.(step.id)}
                                    disabled={locked || busy || !onStepChange}
                                    aria-current={current ? "step" : undefined}
                                >
                                    <span
                                        className={cn(
                                            "grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold",
                                            stepStatus === "complete"
                                                ? "bg-[color-mix(in_srgb,var(--ocean-air-success)_16%,transparent)] text-[var(--ocean-air-success)]"
                                                : current
                                                  ? "bg-[var(--ocean-air-action-fill)] text-[var(--ocean-air-on-primary)]"
                                                  : "bg-[var(--ocean-glass-subtle)] text-[var(--ocean-air-text-quiet)]",
                                        )}
                                    >
                                        {stepStatus === "complete" ? <Check className="size-3.5" aria-hidden="true" /> : stepStatus === "blocked" ? <Circle className="size-3.5" aria-hidden="true" /> : index + 1}
                                    </span>
                                    <span className="min-w-0">
                                        <strong className="block break-words text-xs font-medium">{step.title}</strong>
                                        <small className="mt-0.5 block break-words text-[10px] text-[var(--ocean-air-text-quiet)]">{step.description}</small>
                                    </span>
                                </button>
                            );
                        })}
                        {metrics.length ? (
                            <div className="mt-1 grid gap-2 border-t border-[var(--ocean-glass-divider)] px-2.5 pt-3">
                                {metrics.map((metric) => (
                                    <div key={String(metric.label)} className="flex min-w-0 items-center justify-between gap-2 text-[11px]">
                                        <span className="min-w-0 break-words text-[var(--ocean-air-text-quiet)]">{metric.label}</span>
                                        <span
                                            className={cn(
                                                "min-w-0 break-all text-right font-medium text-[var(--ocean-air-text)]",
                                                metric.tone === "success" && "text-[var(--ocean-air-success)]",
                                                metric.tone === "warning" && "text-[var(--ocean-air-warning-text)]",
                                                metric.tone === "danger" && "text-[var(--ocean-air-danger-text)]",
                                            )}
                                        >
                                            {metric.value}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : null}
                    </aside>

                    <div className="grid min-w-0 content-start gap-4">
                        {state === "checking" ? <LoadingState label="正在检查运行环境" /> : null}
                        {state === "error" ? (
                            <EmptyState
                                role="alert"
                                aria-live="assertive"
                                title="安装检查失败"
                                description="请检查配置后重试，原始错误由页面适配器提供。"
                                icon={<ShieldAlert className="size-4" aria-hidden="true" />}
                                action={
                                    onRetry ? (
                                        <Button variant="secondary" size="sm" leadingIcon={<RefreshCw />} onClick={onRetry}>
                                            重试
                                        </Button>
                                    ) : undefined
                                }
                            />
                        ) : null}
                        {state === "blocked" ? <EmptyState role="status" aria-live="polite" title="等待前置配置" description="完成数据库、加密或权限配置后才能继续下一步。" icon={<ShieldCheck className="size-4" aria-hidden="true" />} /> : null}
                        {state === "complete" ? (
                            <div
                                className="flex items-start gap-3 rounded-[15px] border border-[color-mix(in_srgb,var(--ocean-air-success)_24%,transparent)] bg-[color-mix(in_srgb,var(--ocean-air-success)_8%,transparent)] px-3.5 py-3 text-xs text-[var(--ocean-air-text)]"
                                role="status"
                            >
                                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--ocean-air-success)]" aria-hidden="true" />
                                <span>环境已完成初始化，可以进入后台继续配置。</span>
                            </div>
                        ) : null}
                        {stepContent ? <div className="min-w-0 rounded-[16px] border border-[var(--ocean-glass-divider)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_26%,transparent)] p-4">{stepContent}</div> : null}
                        {showInstallToken ? (
                            <Field label={installTokenLabel} hint={installTokenHint} hintId={`ocean-install-${installId}-token-hint`} htmlFor={`ocean-install-${installId}-token`}>
                                <Input
                                    id={`ocean-install-${installId}-token`}
                                    name="installToken"
                                    type="password"
                                    value={installTokenValue}
                                    autoComplete="off"
                                    placeholder="从服务器环境变量粘贴令牌"
                                    leading={<KeyRound />}
                                    disabled={busy || !onInstallTokenChange}
                                    readOnly={!onInstallTokenChange}
                                    aria-readonly={!onInstallTokenChange || undefined}
                                    aria-describedby={`ocean-install-${installId}-token-hint`}
                                    onChange={(event) => {
                                        setInstallTokenValue(event.target.value);
                                        onInstallTokenChange?.(event.target.value);
                                    }}
                                />
                            </Field>
                        ) : null}
                        {sideContent ? <div className="min-w-0">{sideContent}</div> : null}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ocean-glass-divider)] pt-3">
                            <div className="flex flex-wrap gap-1.5">
                                {onPrevious ? (
                                    <Button variant="ghost" size="sm" leadingIcon={<ArrowLeft />} onClick={onPrevious} disabled={busy}>
                                        上一步
                                    </Button>
                                ) : null}
                                {onRefresh ? (
                                    <Button variant="ghost" size="sm" leadingIcon={<RefreshCw />} onClick={onRefresh} disabled={busy}>
                                        刷新检查
                                    </Button>
                                ) : null}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {onNext ? (
                                    <Button variant="secondary" size="sm" trailingIcon={<ArrowRight />} onClick={onNext} disabled={!canNext || busy}>
                                        {nextLabel}
                                    </Button>
                                ) : null}
                                {onConfirm ? (
                                    <Button variant="primary" size="sm" leadingIcon={<Database />} onClick={onConfirm} disabled={!canConfirm || busy} loading={busy}>
                                        {confirmLabel}
                                    </Button>
                                ) : null}
                            </div>
                        </div>
                    </div>
                </div>
                {footer ? <footer className="border-t border-[var(--ocean-glass-divider)] pt-3 text-[11px] leading-5 text-[var(--ocean-air-text-quiet)]">{footer}</footer> : null}
            </OceanGlassCard>
        </OceanReveal>
    );
}

export type { OceanAuthKitProps as OceanAuthProps, OceanInstallWizardKitProps as OceanInstallWizardProps };
