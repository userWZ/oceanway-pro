"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { App } from "antd";
import { KeyRound, LockKeyhole, Mail } from "lucide-react";

import { AuthPageFrame } from "@/components/auth/auth-form";
import { OceanAuthKit, type OceanAuthField, type OceanAuthFieldId } from "@/components/ocean";
import { SiteLogo } from "@/components/layout/site-logo";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { usePublicSessionStore } from "@/stores/use-public-session-store";

export default function ForgotPasswordPage() {
    const router = useRouter();
    const { message } = App.useApp();
    const site = usePublicSessionStore((state) => state.payload?.settings?.site) || { title: DEFAULT_SITE_TITLE, logoUrl: "/logo.svg" };
    const siteTitle = resolveSiteTitle(site.title);
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [sendingCode, setSendingCode] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const sendCode = async () => {
        setSendingCode(true);
        try {
            const response = await fetch("/api/auth/email-code", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ purpose: "password-reset", email }),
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

    const resetPassword = async () => {
        setSubmitting(true);
        try {
            const response = await fetch("/api/auth/password/reset", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, code, newPassword }),
            });
            const payload = (await response.json()) as { error?: string };
            if (!response.ok) throw new Error(payload.error || "重置密码失败");
            message.success("密码已重置，请登录");
            window.location.href = "/login";
        } catch (error) {
            message.error(error instanceof Error ? error.message : "重置密码失败");
        } finally {
            setSubmitting(false);
        }
    };

    const fields: OceanAuthField[] = [
        {
            id: "email",
            label: "邮箱",
            value: email,
            type: "email",
            placeholder: "绑定邮箱",
            autoComplete: "email",
            required: true,
            leading: <Mail />,
        },
        {
            id: "verificationCode",
            label: "邮箱验证码",
            value: code,
            placeholder: "6 位验证码",
            autoComplete: "one-time-code",
            required: true,
            leading: <KeyRound />,
        },
        {
            id: "password",
            label: "新密码",
            value: newPassword,
            type: "password",
            placeholder: "新密码，至少 8 位",
            autoComplete: "new-password",
            required: true,
            leading: <LockKeyhole />,
        },
    ];

    const values: Partial<Record<OceanAuthFieldId, string>> = {
        email,
        verificationCode: code,
        password: newPassword,
    };

    const handleValueChange = (field: OceanAuthFieldId, value: string) => {
        if (field === "email") setEmail(value);
        if (field === "verificationCode") setCode(value);
        if (field === "password") setNewPassword(value);
    };

    return (
        <AuthPageFrame siteTitle={siteTitle} logoUrl={site.logoUrl} title="找回你的创作台" description="验证绑定邮箱后设置新密码，项目、提示词与素材仍会保留。">
            <OceanAuthKit
                mode="forgot-password"
                state={submitting ? "submitting" : "ready"}
                fields={fields}
                values={values}
                title="重置密码"
                subtitle="输入绑定邮箱，获取验证码后设置新密码。"
                showModeSwitcher={false}
                onValueChange={handleValueChange}
                onSendCode={() => void sendCode()}
                sendingCode={sendingCode}
                onSubmit={() => void resetPassword()}
                onBack={() => router.push("/login")}
                submitLabel="重置密码"
                brandSlot={<SiteLogo logoUrl={site.logoUrl} className="size-10 rounded-[14px] bg-[var(--ocean-air-primary)]" />}
                footer="验证码仅用于本次密码重置，请勿转发给他人。"
            />
        </AuthPageFrame>
    );
}
