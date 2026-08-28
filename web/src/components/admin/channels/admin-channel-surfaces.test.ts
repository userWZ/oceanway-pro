import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const channelRoot = resolve(process.cwd(), "src/components/admin/channels");

const readSources = () =>
    Promise.all(
        ["admin-channel-status-badge.tsx", "admin-channel-workspace.tsx", "admin-channel-onboarding-drawer.tsx", "admin-channel-detail-drawer.tsx", "admin-channel-surfaces.module.css"].map(
            async (file) => [file, await readFile(resolve(channelRoot, file), "utf8")] as const,
        ),
    ).then((entries) => Object.fromEntries(entries) as Record<string, string>);

describe("admin channel Ocean surface contract", () => {
    it("keeps the channel workspace on shared Ocean adapters", async () => {
        const files = await readSources();

        expect(files["admin-channel-workspace.tsx"]).toContain("OceanGlassCard");
        expect(files["admin-channel-workspace.tsx"]).toContain("OceanDataTable");
        expect(files["admin-channel-onboarding-drawer.tsx"]).toContain("OceanDrawer");
        expect(files["admin-channel-detail-drawer.tsx"]).toContain("OceanDrawer");
        expect(files["admin-channel-status-badge.tsx"]).toContain("data-ocean-tone");
        expect(files["admin-channel-workspace.tsx"]).toContain('data-ocean-pattern="admin-channel-workspace"');
        expect(files["admin-channel-onboarding-drawer.tsx"]).toContain("rootClassName={styles.drawerRoot}");
        expect(files["admin-channel-detail-drawer.tsx"]).toContain("rootClassName={styles.drawerRoot}");

        for (const source of Object.values(files).slice(0, 4)) {
            expect(source).not.toMatch(/\b(?:Drawer|Table)\s*,/);
            expect(source).not.toMatch(/\b(?:color|statusColor)=\s*["'](?:blue|green|red|orange|gold)/i);
        }
    });

    it("retains the channel callbacks and semantic material fallbacks", async () => {
        const files = await readSources();
        const combined = Object.values(files).join("\n");
        const styles = files["admin-channel-surfaces.module.css"];

        for (const contract of ["onPersist", "onFetchModels", "onDeleteChannel", "updateChannelInWorkspace", "channelProtocolDefinitions", "AdminChannelProtocolSetup", "SystemChannelEditor"]) {
            expect(combined).toContain(contract);
        }
        for (const token of ["--ocean-air-text", "--ocean-glass-edge", "--ocean-glass-blur", "--ocean-glass-solid", "--ocean-air-focus"]) {
            expect(styles).toContain(token);
        }
        expect(styles).toContain("prefers-reduced-transparency: reduce");
        expect(styles).toContain("prefers-reduced-motion: reduce");
        expect(styles).toContain("forced-colors: active");
        expect(styles).toContain("backdrop-filter: none");
        expect(styles).toContain("@supports not");
        expect(styles).toContain("@supports (backdrop-filter: blur(1px))");
        expect(styles).toContain("@supports (-webkit-backdrop-filter: blur(1px))");
        expect(styles).toContain("@supports not (backdrop-filter: blur(1px))");
        expect(styles).toContain("@supports not (-webkit-backdrop-filter: blur(1px))");
        expect(styles).not.toMatch(/backdrop-filter:[^;{}]+;\s*-webkit-backdrop-filter:/);
        expect(styles).not.toMatch(/-webkit-backdrop-filter:[^;{}]+;\s*backdrop-filter:/);
        expect(styles).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    });
});
