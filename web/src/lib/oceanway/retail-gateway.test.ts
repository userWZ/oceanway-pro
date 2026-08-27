import { afterEach, describe, expect, it, vi } from "vitest";

import { isAllowedRetailGatewayOrigin, resolveRetailGatewayUrl } from "./retail-gateway";

afterEach(() => vi.unstubAllEnvs());

describe("OceanWay Retail gateway boundary", () => {
    it("builds a URL for the single HTTPS Retail origin", () => {
        expect(resolveRetailGatewayUrl("/v1/models", "https://api.ocean-way.top")).toBe("https://api.ocean-way.top/v1/models");
    });

    it("allows explicit loopback development", () => {
        expect(resolveRetailGatewayUrl("/api/session", "http://127.0.0.1:8080")).toBe("http://127.0.0.1:8080/api/session");
        expect(resolveRetailGatewayUrl("/api/session", "http://[::1]:8080")).toBe("http://[::1]:8080/api/session");
    });

    it("rejects loopback origins in production", () => {
        vi.stubEnv("NODE_ENV", "production");
        expect(isAllowedRetailGatewayOrigin("http://127.0.0.1:8080")).toBe(false);
        expect(isAllowedRetailGatewayOrigin("https://api.ocean-way.top")).toBe(true);
    });

    it.each(["http://api.ocean-way.top", "https://evil.example", "https://api.ocean-way.top:8443", "https://user:secret@api.ocean-way.top", "https://api.ocean-way.top/internal", "javascript:alert(1)"])("rejects unsafe origin %s", (origin) => {
        expect(() => resolveRetailGatewayUrl("/v1/models", origin)).toThrow();
    });

    it.each(["v1/models", "//other.example/v1/models", "/\\evil.example/v1/models"])("rejects unsafe path %s", (path) => {
        expect(() => resolveRetailGatewayUrl(path, "https://api.ocean-way.top")).toThrow();
    });
});
