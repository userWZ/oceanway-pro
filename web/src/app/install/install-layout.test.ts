import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("install Ocean foundation layout", () => {
    it("uses the shared install kit while keeping the server-side status boundary", async () => {
        const [page, wizard, builder, styles] = await Promise.all([
            readFile(resolve(process.cwd(), "src/app/install/page.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/install/install-wizard.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/install/database-config-builder.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/install/install-page.module.css"), "utf8"),
        ]);

        expect(page).toContain('data-ocean-page="install"');
        expect(page).toContain("app-scroll-page");
        expect(page).toContain("getInstallStatus");
        expect(page).toContain("InstallScrollUnlock");
        expect(page).not.toContain("radial-gradient(circle_at_20%");
        expect(wizard).toContain("OceanInstallWizardKit");
        expect(wizard).toContain("aria-label={`${site.title} 内部运行初始化`}");
        expect(wizard).toContain('subtitle="三步完成 OceanWay 工作区初始化"');
        expect(wizard).toContain("内部运行初始化");
        expect(wizard).not.toContain("服务器安装向导");
        expect(wizard).not.toContain("公开发布");
        expect(wizard).not.toContain("支付渠道");
        expect(wizard).toContain("data-tone={tone}");
        expect(wizard).toContain('fetch("/api/install/initialize"');
        expect(wizard).toContain('window.location.assign("/install")');
        expect(wizard).toContain("installToken={installToken}");
        expect(wizard).toContain('showInstallToken={activeStep === "database"}');
        expect(wizard).toContain('nextPath="/admin"');
        expect(wizard).not.toContain("localStorage");
        expect(wizard).not.toContain("sessionStorage");
        expect(builder).toContain('data-ocean-pattern="database-config-builder"');
        expect(builder).toContain("styles.databaseInput");
        expect(builder).toContain("styles.snippetPanel");
        expect(builder).toContain("复制运行配置");
        expect(builder).not.toContain("databaseDeployment");
        expect(builder).not.toContain("部署操作顺序");
        expect(builder).not.toMatch(/#[0-9a-f]{3,8}/i);
        expect(styles).toContain("--ocean-air-background");
        expect(styles).toContain("backdrop-filter");
        expect(styles).toContain(".databaseSurface");
        expect(styles).toContain(".snippetPanel");
        expect(styles).toContain("prefers-reduced-motion");
        expect(styles).toContain("prefers-reduced-transparency");
        expect(styles).toContain("forced-colors");
        expect(styles).not.toContain("text-blue");
        expect(styles).not.toMatch(/#[0-9a-f]{3,8}/i);
    });
});
