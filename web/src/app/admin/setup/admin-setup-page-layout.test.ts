import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const page = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("./admin-setup-page.module.css", import.meta.url), "utf8");

describe("admin setup Ocean Foundation shell", () => {
    it("keeps authentication, permission and setup data boundaries", () => {
        expect(page).toContain('redirect("/install")');
        expect(page).toContain('redirect("/login?next=/admin/setup")');
        expect(page).toContain('hasAnyAdminPermission(currentUser, ["system.manage", "upstream.manage", "commerce.manage", "billing.manage"])');
        expect(page).toContain("getAdminSetupSummary()");
        expect(page).toContain("setup.steps.map");
        expect(page).toContain("href={step.href}");
        expect(page).toContain("href={`#${step.id}`}");
    });

    it("uses glass, admin metrics, status and reveal primitives", () => {
        expect(page).toContain("OceanAdminKit");
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanReveal");
        expect(page).toContain("OceanStatusCluster");
        expect(page).toContain('data-ocean-page="admin-setup"');
        expect(page).toContain('role="progressbar"');
        expect(page).toContain("data-step-status={step.status}");
        expect(styles).toContain("prefers-reduced-motion");
        expect(styles).toContain("prefers-reduced-transparency");
        expect(styles).toContain("forced-colors");
        expect(styles).toMatch(/@media \(max-width: 640px\)[\s\S]*\.status \{[\s\S]*display: none;/);
    });

    it("retains each setup state and action while using tokenized, neutral copy", () => {
        expect(page).toContain('status === "done"');
        expect(page).toContain('status === "attention"');
        expect(page).toContain("statusPending");
        expect(page).toContain("setup.completed");
        expect(page).toContain("setup.enabledChannels");
        expect(page).toContain("setup.enabledProducts");
        expect(styles).toContain("--ocean-air-text");
        expect(styles).not.toMatch(/#[0-9a-f]{3,8}/i);
        expect(styles).not.toContain("rgba(");
    });
});
