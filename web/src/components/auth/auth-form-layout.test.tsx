import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { OceanAuthKit } from "@/components/ocean";

describe("M17 auth Ocean Foundation contract", () => {
    it("keeps login and registration mutations at the existing adapter boundary", async () => {
        const source = await readFile(resolve(process.cwd(), "src/components/auth/auth-form.tsx"), "utf8");

        expect(source).toContain("AuthPageFrame");
        expect(source).toContain("OceanAuthKit");
        expect(source).toContain('isRegister ? "/api/auth/register" : "/api/auth/login"');
        expect(source).toContain('"/api/auth/email-code"');
        expect(source).toContain('purpose: "register"');
        expect(source).toContain("policyAccepted");
        expect(source).toContain("installToken");
        expect(source).toContain("totpCode");
        expect(source).toContain("slice(0, 24)");
        expect(source).toContain('input[name="totpCode"]');
        expect(source).toContain("router.replace(nextPath)");
        expect(source).toContain("router.refresh()");
        expect(source).toContain("onInstallTokenChange");
        expect(source).toContain("headerSlot");
        expect(source).not.toContain("OceanAmbientBackground");
        expect(source).not.toContain("text-blue");
        expect(source).not.toContain("auth-page-bg");
        expect(source).not.toContain("auth-panel");
    });

    it("keeps password reset fields and request semantics while using the shared kit", async () => {
        const source = await readFile(resolve(process.cwd(), "src/app/forgot-password/page.tsx"), "utf8");

        expect(source).toContain("AuthPageFrame");
        expect(source).toContain("OceanAuthKit");
        expect(source).toContain('purpose: "password-reset"');
        expect(source).toContain('"/api/auth/password/reset"');
        expect(source).toContain("verificationCode");
        expect(source).toContain("newPassword");
        expect(source).toContain('window.location.href = "/login"');
        expect(source).not.toContain("auth-reset-card");
        expect(source).not.toContain("<Input");
        expect(source).not.toContain("<Button");
        expect(source).not.toContain("OceanAmbientBackground");
        expect(source).not.toContain("text-blue");
    });

    it("renders the reset code action with stable field names and keyboard form semantics", () => {
        const markup = renderToStaticMarkup(
            <OceanAuthKit
                mode="forgot-password"
                fields={[
                    { id: "email", label: "邮箱", value: "", type: "email", autoComplete: "email", required: true },
                    { id: "verificationCode", label: "邮箱验证码", value: "", autoComplete: "one-time-code", required: true },
                    { id: "password", label: "新密码", value: "", type: "password", autoComplete: "new-password", required: true },
                ]}
                onValueChange={() => undefined}
                onSendCode={() => undefined}
                onSubmit={() => undefined}
            />,
        );

        expect(markup).toContain('data-ocean-pattern="auth-kit"');
        expect(markup).toContain('name="email"');
        expect(markup).toContain('name="verificationCode"');
        expect(markup).toContain('name="password"');
        expect(markup).toContain("获取验证码");
        expect(markup).toContain('type="submit"');
        expect(markup).toContain('autoComplete="one-time-code"');
    });

    it("uses Ocean tokens and accessibility fallbacks for the standalone shell", async () => {
        const css = await readFile(resolve(process.cwd(), "src/components/auth/auth-page.module.css"), "utf8");

        expect(css).toContain("--ocean-air-background");
        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-blur");
        expect(css).toContain("backdrop-filter");
        expect(css).toContain("border-radius: 30px");
        expect(css).toContain("@media (max-width: 760px)");
        expect(css).toContain("@media (max-width: 420px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("forced-colors: active");
        expect(css).not.toContain("text-blue");
    });
});
