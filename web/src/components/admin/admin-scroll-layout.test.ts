import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("admin dashboard scroll and recovery contracts", () => {
    it("keeps the dashboard inside the viewport and scrolls the content column", async () => {
        const styles = await readFile(resolve(process.cwd(), "src/app/styles/global-admin-theme.css"), "utf8");

        expect(styles).toContain(".admin-console-page");
        expect(styles).toContain("height: 100dvh;");
        expect(styles).toContain("min-height: 0;");
        expect(styles).toContain(".admin-console-page .admin-dashboard-shell > div.w-full.min-w-0.max-w-full");
        expect(styles).toContain("overflow-y: auto;");
        expect(styles).toContain("overscroll-behavior-y: contain;");
    });

    it("only retries actual module/chunk failures and caps the retry to one per tab", async () => {
        const source = await readFile(resolve(process.cwd(), "src/components/layout/app-providers.tsx"), "utf8");

        expect(source).toContain("dynamically imported module");
        expect(source).toContain("importing a module script failed");
        expect(source).toContain('sessionStorage.getItem(key) === "1"');
        expect(source).not.toContain("|failed to fetch");
    });
});
