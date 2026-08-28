import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const client = readFileSync(new URL("./generation-operations-client.tsx", import.meta.url), "utf8");
const details = readFileSync(new URL("./generation-operation-task-details.tsx", import.meta.url), "utf8");
const channels = readFileSync(new URL("./generation-channel-status.tsx", import.meta.url), "utf8");
const theme = readFileSync(new URL("./generation-operations-theme.ts", import.meta.url), "utf8");
const adminStyles = readFileSync(new URL("../../admin-page.module.css", import.meta.url), "utf8");

describe("generation operations Ocean Foundation surface", () => {
    it("keeps the operational data and action contracts while adding scoped surfaces", () => {
        expect(client).toContain("/api/admin/generation-operations?");
        expect(client).toContain("/api/admin/generation-operations/${reviewingTask.type}/");
        expect(client).toContain('data-ocean-section="generation-operations"');
        expect(client).toContain("data-ocean-generation-table");
        expect(client).toContain("data-ocean-generation-task-card");
        expect(details).toContain('data-ocean-generation-detail="planner"');
        expect(details).toContain('data-ocean-generation-detail="runtime"');
        expect(channels).toContain("groupAdminGenerationChannels");
        expect(channels).toContain("data-ocean-generation-channel-card");
    });

    it("uses one neutral token surface with accessible fallbacks", () => {
        expect(theme).not.toMatch(/(?:text|bg|border)-(?:stone|zinc|sky|blue|amber|red|emerald|rose|violet|cyan)/i);
        expect(adminStyles).toContain('[data-ocean-section="generation-operations"]');
        expect(adminStyles).toContain("--ocean-glass-saturation");
        expect(adminStyles).toContain("prefers-reduced-transparency");
        expect(adminStyles).toContain("prefers-reduced-motion");
        expect(adminStyles).toContain("forced-colors");
        expect(adminStyles).toContain("--ocean-glass-solid");
    });
});
