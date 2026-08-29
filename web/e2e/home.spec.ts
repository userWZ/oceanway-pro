import { expect, test, type Locator, type Page } from "@playwright/test";

import { expectNoHorizontalOverflow } from "./responsive-helpers";

const USES_POSTGRES = Boolean(process.env.VOZEB_PRO_E2E_DATABASE_URL?.trim());

test("workspace homepage keeps the Agent flow and left navigation usable", async ({ browser }, testInfo) => {
    const context = await browser.newContext({ baseURL: String(testInfo.project.use.baseURL || "http://127.0.0.1:3100"), storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    const browserErrors = collectBrowserErrors(page);
    try {
        await installFileProviderNotificationMock(page);
        await gotoHome(page, page.getByRole("link", { name: "登录", exact: true }).first());

        await expect(page).toHaveTitle(/OceanWay Studio/);
        await expect(page.locator('[data-ocean-component="workspace-shell"]')).toHaveCount(1);
        await expect(page.locator("h1")).toContainText("欢迎回来");
        await expect(page.getByRole("region", { name: "Agent 指令台", exact: true })).toBeVisible();
        await expect(page.locator('[data-ocean-agent-state="ready"]')).toHaveCount(1);
        await expect(page.locator('[data-ocean-background="true"]')).toHaveCount(1);
        await expect(page.getByRole("heading", { name: "最近画布", exact: true })).toBeVisible();
        await expect(page.getByRole("heading", { name: "项目与素材", exact: true })).toBeVisible();

        const prompt = page.getByPlaceholder("输入你的创作想法、脚本或画面要求");
        await expect(prompt).toBeVisible();
        await prompt.fill("首页工作空间测试输入");
        await page.getByRole("button", { name: "生成一张科幻城市概念图", exact: true }).click();
        await expect(prompt).toHaveValue("生成一张科幻城市概念图");
        await page.getByRole("button", { name: "AI 绘图", exact: true }).click();
        await expect(page.getByRole("button", { name: "AI 绘图", exact: true })).toHaveAttribute("aria-pressed", "true");
        await expect(page.getByRole("button", { name: "生成电影感的未来城市概念图", exact: true })).toBeVisible();

        // Signed-out submit keeps the prompt local and opens the existing auth boundary.
        await page.getByRole("button", { name: "开始创作", exact: true }).click();
        const authDialog = page.getByRole("dialog");
        await expect(authDialog).toBeVisible();
        await expect(authDialog.getByRole("heading", { name: "登录后回到刚才的位置", exact: true })).toBeVisible();
        await authDialog.getByRole("button", { name: "Close" }).click();
        await expect(authDialog).toBeHidden();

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
            await expect(page.getByRole("navigation", { name: "工作空间导航", exact: true })).toBeVisible();
            const themeToggle = page.getByRole("button", { name: "切换到深色主题", exact: true });
            await expect(themeToggle).toBeVisible();
            await themeToggle.click();
            await expect(page.locator("html")).toHaveClass(/dark/);
            await page.getByRole("button", { name: "切换到浅色主题", exact: true }).click();
            await expect(page.locator("html")).not.toHaveClass(/dark/);
        }

        await expectNoHorizontalOverflow(page, `${testInfo.project.name} workspace homepage`);
        expect(browserErrors, `${testInfo.project.name} homepage browser errors`).toEqual([]);
    } finally {
        await context.close();
    }
});

test("signed-in homepage routes the selected mode and prompt into the create flow", async ({ page }) => {
    await gotoHome(page, page.getByRole("button", { name: "账户菜单", exact: true }));
    await expect(page.locator("h1")).toContainText("欢迎回来");

    const prompt = page.getByPlaceholder("输入你的创作想法、脚本或画面要求");
    await page.getByRole("button", { name: "AI 绘图", exact: true }).click();
    await prompt.fill("已登录首页图片提示词");
    const send = page.getByRole("button", { name: "开始创作", exact: true });
    await expect(send).toHaveAttribute("data-ready", "true");
    await send.click();

    await expect(page).toHaveURL(/\/\?conversationId=[^#]+$/, { timeout: 30_000 });
    await expect(page.getByTestId("creative-conversation-scroll")).toBeVisible();
    await expect(page.getByText("已登录首页图片提示词", { exact: true })).toBeVisible();
});

test("workspace homepage keeps bounded Agent geometry across desktop and mobile", async ({ page }, testInfo) => {
    await gotoHome(page, page.getByRole("button", { name: "账户菜单", exact: true }));
    await expect.poll(() => page.locator('[data-ocean-background="true"]').getAttribute("data-context-status"), { timeout: 15_000 }).toMatch(/^(?:css-fallback|webgl|active|lost-fallback|restored-fallback)$/);
    const geometry = await page.locator('[data-ocean-component="workspace-shell"]').evaluate(() => {
        const viewport = document.documentElement.clientWidth;
        const agent = document.querySelector<HTMLElement>("[data-ocean-agent-state]")?.getBoundingClientRect();
        const prompt = document.querySelector<HTMLElement>("#home-workspace-prompt")?.getBoundingClientRect();
        const shell = document.querySelector<HTMLElement>('[data-ocean-component="workspace-shell"]')?.getBoundingClientRect();
        return {
            viewport,
            agentWidth: agent?.width || 0,
            agentHeight: agent?.height || 0,
            promptHeight: prompt?.height || 0,
            shellWidth: shell?.width || 0,
            canvasCount: document.querySelectorAll("canvas").length,
        };
    });

    expect(geometry.agentWidth).toBeGreaterThan(0);
    expect(geometry.agentWidth).toBeLessThanOrEqual(820);
    expect(geometry.agentWidth).toBeLessThanOrEqual(geometry.shellWidth);
    expect(geometry.agentHeight).toBeGreaterThan(220);
    expect(geometry.promptHeight).toBeGreaterThan(60);
    expect(geometry.canvasCount).toBe(1);
    if (testInfo.project.name.startsWith("mobile-")) expect(geometry.agentWidth).toBeLessThanOrEqual(geometry.viewport - 24);
    await expectNoHorizontalOverflow(page, `${testInfo.project.name} bounded Agent geometry`);
});

async function installFileProviderNotificationMock(page: Page) {
    if (USES_POSTGRES) return;
    await page.route(/\/api\/notifications\/interactions(?:\?.*)?$/, async (route) => {
        if (route.request().method() !== "GET") {
            await route.continue();
            return;
        }
        await route.fulfill({ json: { code: 0, data: { items: [], unreadCount: 0 }, msg: "OK" } });
    });
}

async function gotoHome(page: Page, ready: Locator) {
    const session = page.waitForResponse((response) => {
        try {
            return new URL(response.url()).pathname === "/api/auth/session" && response.ok();
        } catch {
            return false;
        }
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await session;
    await expect(ready).toBeVisible();
}

function collectBrowserErrors(page: Page) {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
    });
    return errors;
}
