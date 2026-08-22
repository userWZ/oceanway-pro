import { describe, expect, it } from "vitest";

import { resolveRetailGatewayUrl } from "./retail-gateway";

describe("OceanWay Retail gateway boundary", () => {
    it("builds a URL for the single HTTPS Retail origin", () => {
        expect(resolveRetailGatewayUrl("/v1/models", "https://api.ocean-way.top")).toBe("https://api.ocean-way.top/v1/models");
    });

    it("allows explicit loopback development", () => {
        expect(resolveRetailGatewayUrl("/api/session", "http://127.0.0.1:8080")).toBe("http://127.0.0.1:8080/api/session");
    });

    it.each(["http://api.ocean-way.top", "https://user:secret@api.ocean-way.top", "https://api.ocean-way.top/internal", "javascript:alert(1)"])("rejects unsafe origin %s", (origin) => {
        expect(() => resolveRetailGatewayUrl("/v1/models", origin)).toThrow();
    });

    it.each(["v1/models", "//other.example/v1/models"])("rejects unsafe path %s", (path) => {
        expect(() => resolveRetailGatewayUrl(path, "https://api.ocean-way.top")).toThrow();
    });
});
