import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const sourceRoot = resolve(process.cwd(), "src/components/admin");

async function readSource(fileName: string) {
    return readFile(resolve(sourceRoot, fileName), "utf8");
}

describe("admin shell Ocean glass contract", () => {
    it("keeps the shell, navigation and overview on the shared material contract", async () => {
        const [dashboard, navigation, overview, elements, styles] = await Promise.all([
            readSource("admin-dashboard.tsx"),
            readSource("admin-section-nav.tsx"),
            readSource("admin-overview.tsx"),
            readSource("admin-dashboard-elements.tsx"),
            readSource("admin-shell.module.css"),
        ]);

        expect(dashboard).toContain('from "./admin-shell.module.css"');
        expect(dashboard).toContain("styles.shell");
        expect(dashboard).toContain("styles.header");
        expect(dashboard).toContain("styles.dialog");
        expect(dashboard).toContain("sectionLoaders");

        expect(navigation).toContain('from "./admin-shell.module.css"');
        expect(navigation).toContain("styles.nav");
        expect(navigation).toContain("styles.navItem");
        expect(navigation).toContain("styles.navItemActive");
        expect(navigation).toContain("onPointerEnter={() => onIntent?.(section.key)}");
        expect(navigation).toContain("canAccessAdminSection");

        expect(overview).toContain('from "./admin-shell.module.css"');
        expect(overview).toContain("styles.overview");
        expect(overview).toContain("styles.metricGrid");
        expect(overview).toContain("styles.resourceGrid");
        expect(overview).toContain("<Metric");
        expect(overview).toContain("<Panel");

        for (const source of [dashboard, navigation, overview, elements]) {
            expect(source).not.toMatch(/(?:text|bg|border)-(?:zinc|stone|cyan|blue|white)-/);
        }

        expect(styles).toContain("var(--ocean-glass");
        expect(styles).toContain("var(--ocean-air-text");
        expect(styles).toContain("@media (prefers-reduced-motion: reduce)");
        expect(styles).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(styles).toContain("@media (forced-colors: active)");
        expect(styles).toContain("@supports not ((backdrop-filter");
        expect(styles).toContain("@media (max-width: 640px)");
        expect(styles).not.toMatch(/::(?:before|after)/);
    });
});
