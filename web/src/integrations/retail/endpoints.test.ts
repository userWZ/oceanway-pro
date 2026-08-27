import { describe, expect, it } from "vitest";

import { retailKeyPath, retailKeySecretPath, retailModelsPath, retailUsageDetailPath, retailUsagePath } from "./endpoints";

describe("Retail endpoint builders", () => {
    it("encodes key and request identifiers as one path segment", () => {
        expect(retailKeyPath("key/one")).toBe("/portal/v1/keys/key%2Fone");
        expect(retailKeySecretPath("key one")).toBe("/portal/v1/keys/key%20one/secret");
        expect(retailUsageDetailPath("req:one")).toBe("/portal/v1/usage/req%3Aone");
    });

    it("serializes only allow-listed model and usage query fields", () => {
        expect(retailModelsPath({ capability: "image_generation", limit: 20, offset: 40 })).toBe("/portal/v1/models?capability=image_generation&limit=20&offset=40");
        expect(retailUsagePath({ model: "ocean text", q: "req/1", status: "settled", limit: 10 })).toBe("/portal/v1/usage?model=ocean+text&q=req%2F1&status=settled&limit=10");
        expect(retailUsagePath()).toBe("/portal/v1/usage");
    });

    it("rejects empty or control-character identifiers", () => {
        expect(() => retailKeyPath(" ")).toThrow();
        expect(() => retailUsageDetailPath("req\n1234567")).toThrow();
    });
});
