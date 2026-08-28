import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const page = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("./admin-page.module.css", import.meta.url), "utf8");

describe("admin page Ocean Foundation shell", () => {
    it("keeps the server access and section-resolution boundary", () => {
        expect(page).toContain("getAuthenticatedPageAccess");
        expect(page).toContain('redirect("/install")');
        expect(page).toContain('redirect("/login?next=/admin")');
        expect(page).toContain('if (currentUser.role !== "admin") redirect("/")');
        expect(page).toContain("parseAdminSection(params.section)");
        expect(page).toContain("resolveAdminSection(currentUser, requestedSection)");
        expect(page).toContain("<AdminDashboard");
    });

    it("uses the shared glass/status/reveal primitives without a second renderer", () => {
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanReveal");
        expect(page).toContain("OceanStatusCluster");
        expect(page).toContain('data-ocean-page="admin"');
        expect(page).not.toContain("OceanAmbientBackground");
        expect(page).not.toContain("<canvas");
        expect(styles).toContain("backdrop-filter: blur");
        expect(styles).toContain("prefers-reduced-transparency");
        expect(styles).toContain("forced-colors");
        expect(styles).toContain(".statusSurface {");
        expect(styles).toMatch(/@media \(max-width: 640px\)[\s\S]*\.statusSurface \{[\s\S]*display: none;/);
    });

    it("keeps all header actions owned by the existing admin/session components", () => {
        expect(page).toContain("<AdminReturnButton />");
        expect(page).toContain("<UserStatusActions initialUser={currentUser} />");
        expect(page).toContain("setupSummary={setup}");
        expect(page).toContain("initialSettings={serializeAdminSettingsForUser(settings, currentUser)}");
    });
});
