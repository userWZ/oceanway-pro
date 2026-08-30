import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { guardDeveloperApiRequest, ipMatchesRule } from "./developer-api-guard";

const authentication = { keyId: "key-one", userId: "user-one", ipAllowlist: [] as string[], ipDenylist: [] as string[], requestsPerMinute: 2, maxConcurrency: 1 };

describe("developer API guard", () => {
    beforeEach(() => vi.stubEnv("VOZEB_PRO_TRUSTED_PROXY_HOPS", "1"));
    afterEach(() => vi.unstubAllEnvs());

    it("matches exact and IPv4 CIDR rules", () => {
        expect(ipMatchesRule("203.0.113.8", "203.0.113.8")).toBe(true);
        expect(ipMatchesRule("203.0.113.8", "203.0.113.0/24")).toBe(true);
        expect(ipMatchesRule("203.0.114.8", "203.0.113.0/24")).toBe(false);
    });

    it("fails closed for an allowlist mismatch", async () => {
        const result = await guardDeveloperApiRequest({ ...authentication, keyId: "allow-key", ipAllowlist: ["203.0.113.0/24"] }, new Request("http://localhost/v1/models", { headers: { "x-real-ip": "198.51.100.7" } }));
        expect(result).toMatchObject({ allowed: false, status: 403 });
    });

    it("does not trust forwarded IP headers until the proxy hop count is configured", async () => {
        vi.stubEnv("VOZEB_PRO_TRUSTED_PROXY_HOPS", "0");
        const result = await guardDeveloperApiRequest({ ...authentication, keyId: "spoofed-ip-key", ipAllowlist: ["203.0.113.8"] }, new Request("http://localhost/v1/models", { headers: { "x-real-ip": "203.0.113.8" } }));
        expect(result).toMatchObject({ allowed: false, status: 403 });
    });

    it("enforces the configured per-minute request limit", async () => {
        const request = new Request("http://localhost/v1/models", { headers: { "x-real-ip": "203.0.113.8" } });
        const limited = { ...authentication, keyId: "rpm-key", requestsPerMinute: 1, maxConcurrency: 2 };
        const first = await guardDeveloperApiRequest(limited, request);
        expect(first.allowed).toBe(true);
        if (!first.allowed) throw new Error("expected permit");
        first.permit.release();
        await expect(guardDeveloperApiRequest(limited, request)).resolves.toMatchObject({ allowed: false, status: 429 });
    });

    it("limits concurrency until the streamed response is consumed", async () => {
        const request = new Request("http://localhost/v1/chat/completions", { headers: { "x-real-ip": "203.0.113.8" } });
        const streamingAuthentication = { ...authentication, keyId: "stream-key", requestsPerMinute: 10 };
        const first = await guardDeveloperApiRequest(streamingAuthentication, request);
        expect(first.allowed).toBe(true);
        await expect(guardDeveloperApiRequest(streamingAuthentication, request)).resolves.toMatchObject({ allowed: false, status: 429 });
        if (!first.allowed) throw new Error("expected permit");
        const response = first.permit.wrap(new Response("ok"));
        await response.text();
        expect((await guardDeveloperApiRequest(streamingAuthentication, request)).allowed).toBe(true);
    });
});
