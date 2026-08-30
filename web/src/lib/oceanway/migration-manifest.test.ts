import { describe, expect, it } from "vitest";

import { OCEANWAY_MIGRATION_ITEMS, summarizeOceanWayMigration } from "./migration-manifest";

describe("OceanWay migration manifest", () => {
    it("keeps every migration item uniquely addressable", () => {
        expect(new Set(OCEANWAY_MIGRATION_ITEMS.map((item) => item.id)).size).toBe(OCEANWAY_MIGRATION_ITEMS.length);
    });

    it("keeps real-data access blocked while exposing the local wallet candidate", () => {
        expect(OCEANWAY_MIGRATION_ITEMS.find((item) => item.id === "wallet-orders")).toEqual(expect.objectContaining({ status: "adapted" }));
        expect(OCEANWAY_MIGRATION_ITEMS.find((item) => item.id === "real-data")).toEqual(expect.objectContaining({ status: "blocked" }));
    });

    it("summarizes the current first-slice status", () => {
        expect(summarizeOceanWayMigration()).toEqual({ adopted: 1, adapted: 5, planned: 0, blocked: 1 });
    });
});
