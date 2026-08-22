import { describe, expect, it } from "vitest";

import { OCEANWAY_MIGRATION_ITEMS, summarizeOceanWayMigration } from "./migration-manifest";

describe("OceanWay migration manifest", () => {
    it("keeps every migration item uniquely addressable", () => {
        expect(new Set(OCEANWAY_MIGRATION_ITEMS.map((item) => item.id)).size).toBe(OCEANWAY_MIGRATION_ITEMS.length);
    });

    it("keeps protected financial and real-data domains blocked", () => {
        expect(OCEANWAY_MIGRATION_ITEMS.filter((item) => ["wallet-orders", "real-data"].includes(item.id))).toEqual([expect.objectContaining({ status: "blocked" }), expect.objectContaining({ status: "blocked" })]);
    });

    it("summarizes the current first-slice status", () => {
        expect(summarizeOceanWayMigration()).toEqual({ adopted: 1, adapted: 2, planned: 2, blocked: 2 });
    });
});
