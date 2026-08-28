import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("admin help liquid glass surface", () => {
    it("keeps the existing search, article selection, scroll, and link contracts", async () => {
        const source = await readFile(resolve(process.cwd(), "src/components/admin/admin-help-section.tsx"), "utf8");

        expect(source).toContain('data-ocean-component="admin-help-section"');
        expect(source).toContain("searchAdminHelpArticles(deferredQuery)");
        expect(source).toContain("window.requestAnimationFrame");
        expect(source).toContain('scrollIntoView({ behavior: "smooth", block: "start" })');
        expect(source).toContain("onOpenSection(link.section)");
        expect(source).toContain("<Link href={link.href}");
        expect(source).toContain("admin-help-mobile-section");
    });

    it("routes visual color through Ocean tokens instead of legacy utility palettes", async () => {
        const [source, styles] = await Promise.all([readFile(resolve(process.cwd(), "src/components/admin/admin-help-section.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/components/admin/admin-help-section.module.css"), "utf8")]);

        expect(source).not.toMatch(/(?:text|bg|border)-(?:cyan|sky|zinc|white|rose|amber|violet|teal|orange|emerald)(?:[-/]|\b)/);
        expect(styles).toContain("var(--ocean-air-text)");
        expect(styles).toContain("var(--ocean-glass)");
        expect(styles).toContain("backdrop-filter");
        expect(styles).toContain("prefers-reduced-transparency");
        expect(styles).toContain("prefers-reduced-motion");
        expect(styles).toContain("forced-colors: active");
        expect(styles).toContain("var(--ocean-glass-solid)");
    });
});
