import { expect, test, type Page } from "@playwright/test";

import { expectNoHorizontalOverflow } from "./responsive-helpers";

const MOTION_MARKERS = [
    "blur-text",
    "click-spark",
    "dia-text-reveal",
    "glare-hover",
    "animated-list",
    "count-up",
    "gradient-text",
    "gradual-blur",
    "logo-loop",
    "pixel-swap",
    "rotating-text",
    "scroll-expand",
    "shiny-text",
    "spotlight",
    "tilt",
    "magnetic",
    "reveal",
] as const;

const BACKGROUND_STATUSES = /^(?:css-fallback|webgl|active|lost-fallback|restored-fallback)$/;
const USES_POSTGRES = Boolean(process.env.VOZEB_PRO_E2E_DATABASE_URL?.trim());

test.beforeEach(async ({ page }) => {
    if (USES_POSTGRES) return;
    // The file provider intentionally does not implement community notifications (409).
    // Keep the Foundation smoke focused on the visual shell while preserving the real
    // endpoint for PostgreSQL-backed runs.
    await page.route(/\/api\/notifications\/interactions(?:\?.*)?$/, async (route) => {
        if (route.request().method() !== "GET") {
            await route.continue();
            return;
        }
        await route.fulfill({ json: { code: 0, data: { items: [], unreadCount: 0 }, msg: "OK" } });
    });
});

test.describe("Foundation v1 candidate smoke", () => {
    test("home shell keeps the Agent flow and responsive navigation usable", async ({ page }, testInfo) => {
        const browserErrors = collectBrowserErrors(page);
        await page.goto("/", { waitUntil: "domcontentloaded" });

        await expect(page).toHaveTitle(/OceanWay Studio/);
        await expect(page.locator('[data-ocean-component="workspace-shell"]')).toHaveCount(1);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page.getByRole("region", { name: "Agent 指令台", exact: true })).toBeVisible();

        const background = page.locator('[data-ocean-background="true"]');
        await expect(background).toHaveCount(1);
        await expect.poll(() => background.getAttribute("data-context-status"), { timeout: 15_000 }).toMatch(BACKGROUND_STATUSES);
        await expectNoHorizontalOverflow(page, "Foundation v1 home");

        const prompt = page.getByPlaceholder("输入你的创作想法、脚本或画面要求");
        await expect(prompt).toBeVisible();
        await prompt.fill("Foundation smoke input");
        await page.getByRole("button", { name: "生成一张科幻城市概念图", exact: true }).click();
        await expect(prompt).toHaveValue("生成一张科幻城市概念图");
        await page.getByRole("button", { name: "AI 绘图", exact: true }).click();
        await expect(page.getByRole("button", { name: "AI 绘图", exact: true })).toHaveAttribute("aria-pressed", "true");

        const viewportWidth = page.viewportSize()?.width ?? 1280;
        const sidebar = page.locator('[data-ocean-component="sidebar"]');
        if (viewportWidth < 768) {
            await expect(sidebar).toBeHidden();
            await page.getByRole("button", { name: "打开导航菜单", exact: true }).click();
            const drawer = page.locator(".ant-drawer-open").last();
            await expect(drawer).toBeVisible();
            await expect(drawer.getByText("OceanWay", { exact: true }).first()).toBeVisible();
            await drawer.locator(".ant-drawer-close").click();
            await expect(drawer).toBeHidden();
        } else {
            await expect(sidebar).toBeVisible();
        }

        expect(browserErrors, `${testInfo.project.name} home browser errors`).toEqual([]);
    });

    test("component lab exposes the manifest, motion adapters and overlay contracts", async ({ page }, testInfo) => {
        const browserErrors = collectBrowserErrors(page);
        await page.goto("/components", { waitUntil: "domcontentloaded" });

        await expect(page).toHaveTitle(/组件实验室/);
        await expect(page.getByRole("heading", { level: 1 })).toContainText("组件实验室");
        await expect(page.locator('[data-ocean-pattern="foundation-lab"]')).toBeVisible();
        await expect(page.getByText("231", { exact: true })).toBeVisible();
        await expect(page.getByText("DESIGN_CANDIDATE · REVIEW_REQUIRED · NOT_FROZEN", { exact: true })).toBeVisible();
        await expectNoHorizontalOverflow(page, "Foundation v1 component lab");

        const background = page.locator('[data-ocean-background="molten-metal"]');
        await expect(background).toHaveCount(1);
        await expect.poll(() => background.getAttribute("data-context-status"), { timeout: 15_000 }).toMatch(BACKGROUND_STATUSES);
        await expect.poll(() => page.locator("[data-ocean-motion]").count(), { timeout: 15_000 }).toBeGreaterThan(10);
        const markers = await page.locator("[data-ocean-motion]").evaluateAll((elements) => Array.from(new Set(elements.map((element) => element.getAttribute("data-ocean-motion")).filter(Boolean))));
        expect(markers).toEqual(expect.arrayContaining(MOTION_MARKERS));
        const replayButtons = page.getByRole("button", { name: "重播动效", exact: true });
        await expect(replayButtons).toHaveCount(2);
        await replayButtons.first().click();
        await expect(page.locator('[data-ocean-motion="dia-text-reveal"]')).toHaveCount(1);

        await page.getByRole("button", { name: "打开 Dialog", exact: true }).click();
        const dialog = page.getByRole("dialog", { name: "Ocean Dialog" });
        await expect(dialog).toBeVisible();
        await dialog.getByRole("button", { name: "完成", exact: true }).click();
        await expect(dialog).toBeHidden();

        await page.getByRole("button", { name: "模拟加载", exact: true }).click();
        await expect(page.getByRole("button", { name: "停止加载", exact: true })).toBeVisible();
        await page.getByRole("button", { name: "停止加载", exact: true }).click();
        await expect(page.getByRole("button", { name: "模拟加载", exact: true })).toBeVisible();

        if ((page.viewportSize()?.width ?? 1280) >= 768) {
            const themeToggle = page.getByRole("button", { name: "切换到深色主题", exact: true });
            await expect(themeToggle).toBeVisible();
            const canvasCount = await page.locator("canvas").count();
            await themeToggle.click();
            await expect(page.locator("html")).toHaveClass(/dark/);
            await expect(page.locator("canvas")).toHaveCount(canvasCount);
            await page.getByRole("button", { name: "切换到浅色主题", exact: true }).click();
            await expect(page.locator("html")).not.toHaveClass(/dark/);
        }

        expect(browserErrors, `${testInfo.project.name} component lab browser errors`).toEqual([]);
    });

    test("reduced motion keeps content readable and skips the WebGL renderer", async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== "chromium", "Run the preference fallback once on the desktop project.");
        await page.emulateMedia({ reducedMotion: "reduce" });

        await page.goto("/", { waitUntil: "domcontentloaded" });
        const homeBackground = page.locator('[data-ocean-background="true"]');
        await expect(homeBackground).toHaveAttribute("data-context-status", "css-fallback");
        await expect(homeBackground).toHaveAttribute("data-renderer", "css");
        await expect(page.getByRole("region", { name: "Agent 指令台", exact: true })).toBeVisible();

        await page.goto("/components", { waitUntil: "domcontentloaded" });
        const labBackground = page.locator('[data-ocean-background="molten-metal"]');
        await expect(labBackground).toHaveAttribute("data-context-status", "css-fallback");
        await expect(labBackground.locator("canvas")).toHaveCount(0);
        await expect(page.getByRole("heading", { level: 1 })).toContainText("组件实验室");
        await expectNoHorizontalOverflow(page, "Foundation v1 reduced motion");
    });
});

function collectBrowserErrors(page: Page) {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
    });
    return errors;
}
