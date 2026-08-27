import { describe, expect, it, vi } from "vitest";

import { createRetailRuntimeTransport, type RetailSafeFetcher } from "./retail-runtime-transport";

describe("Retail runtime transport", () => {
    it("requires a Portal session and never calls the network without one", async () => {
        const fetcher = vi.fn<RetailSafeFetcher>();
        const result = await createRetailRuntimeTransport({ origin: "https://api.ocean-way.top", fetcher }).request({ path: "/portal/v1/models" }, (payload) => payload);
        expect(result).toMatchObject({ ok: false, failure: { kind: "session_required", code: "retail_session_required" } });
        expect(fetcher).not.toHaveBeenCalled();
    });

    it("returns a safe configuration failure when the origin is absent", async () => {
        const fetcher = vi.fn<RetailSafeFetcher>();
        const result = await createRetailRuntimeTransport({ origin: "", portalSessionCookie: "session-1", fetcher }).request({ path: "/portal/v1/models" }, (payload) => payload);
        expect(result).toMatchObject({ ok: false, failure: { kind: "not_configured", code: "retail_origin_not_configured" } });
        expect(fetcher).not.toHaveBeenCalled();
    });

    it("forwards only oceanway_session and the stable request ID", async () => {
        const fetcher = vi.fn<RetailSafeFetcher>().mockResolvedValue(new Response(JSON.stringify({ data: [{ ok: true }] }), { status: 200, headers: { "content-type": "application/json", "set-cookie": "should-not-forward=1" } }));
        const transport = createRetailRuntimeTransport({ origin: "https://api.ocean-way.top", cookie: "vozeb_pro_session=local; oceanway_session=portal-1; other=ignored", requestId: "req-retail-1", fetcher });
        const result = await transport.request({ path: "/portal/v1/models" }, (payload) => payload);
        expect(result).toMatchObject({ ok: true, requestId: "req-retail-1", data: { data: [{ ok: true }] } });
        const [url, init, options] = fetcher.mock.calls[0] || [];
        expect(url).toBe("https://api.ocean-way.top/portal/v1/models");
        expect(new Headers(init?.headers).get("cookie")).toBe("oceanway_session=portal-1");
        expect(new Headers(init?.headers).get("x-request-id")).toBe("req-retail-1");
        expect(new Headers(init?.headers).get("set-cookie")).toBeNull();
        expect(options).toEqual({ allowCredentials: false });
    });

    it("maps upstream errors without exposing the upstream body", async () => {
        const fetcher = vi.fn<RetailSafeFetcher>().mockResolvedValue(new Response(JSON.stringify({ request_id: "upstream-secret", error: { code: "key_not_found", message: "internal details" } }), { status: 404 }));
        const result = await createRetailRuntimeTransport({ origin: "https://api.ocean-way.top", portalSessionCookie: "portal-1", fetcher }).request({ path: "/portal/v1/keys/k/secret", method: "POST" }, (payload) => payload);
        expect(result).toMatchObject({ ok: false, failure: { kind: "not_found", code: "key_not_found", status: 404 } });
        expect(result.ok ? "" : result.failure.message).not.toContain("internal details");
        expect(result.ok ? "" : result.failure.message).not.toContain("upstream-secret");
    });

    it("normalizes unknown upstream error codes to a safe HTTP classification", async () => {
        const fetcher = vi.fn<RetailSafeFetcher>().mockResolvedValue(new Response(JSON.stringify({ error: { code: "internal_database_stack_trace" } }), { status: 502 }));
        const result = await createRetailRuntimeTransport({ origin: "https://api.ocean-way.top", portalSessionCookie: "portal-1", fetcher }).request({ path: "/portal/v1/models" }, (payload) => payload);
        expect(result).toMatchObject({ ok: false, failure: { kind: "service_unavailable", code: "retail_http_502", status: 502 } });
    });

    it("rejects malformed JSON and oversized responses before parsing", async () => {
        const malformed = vi.fn<RetailSafeFetcher>().mockResolvedValue(new Response("not-json", { status: 200 }));
        const invalid = await createRetailRuntimeTransport({ origin: "https://api.ocean-way.top", portalSessionCookie: "portal-1", fetcher: malformed }).request({ path: "/portal/v1/models" }, (payload) => payload);
        expect(invalid).toMatchObject({ ok: false, failure: { kind: "invalid_response", code: "retail_response_not_json" } });

        const oversized = vi.fn<RetailSafeFetcher>().mockResolvedValue(new Response("{}", { status: 200, headers: { "content-length": String(9 * 1024 * 1024) } }));
        const tooLarge = await createRetailRuntimeTransport({ origin: "https://api.ocean-way.top", portalSessionCookie: "portal-1", fetcher: oversized }).request({ path: "/portal/v1/models" }, (payload) => payload);
        expect(tooLarge).toMatchObject({ ok: false, failure: { kind: "response_too_large", code: "retail_response_too_large" } });
    });

    it("allows only the documented Portal paths and query keys", async () => {
        const fetcher = vi.fn<RetailSafeFetcher>();
        const transport = createRetailRuntimeTransport({ origin: "https://api.ocean-way.top", portalSessionCookie: "portal-1", fetcher });

        const path = await transport.request({ path: "/portal/v1/admin/users" }, (payload) => payload);
        expect(path).toMatchObject({ ok: false, failure: { code: "retail_endpoint_not_allowed" } });
        const query = await transport.request({ path: "/portal/v1/models?unknown=value" }, (payload) => payload);
        expect(query).toMatchObject({ ok: false, failure: { code: "retail_query_invalid" } });
        expect(fetcher).not.toHaveBeenCalled();
    });

    it("pins the origin and HTTP method to the Retail boundary", async () => {
        const fetcher = vi.fn<RetailSafeFetcher>();
        const unapproved = await createRetailRuntimeTransport({ origin: "https://evil.example", portalSessionCookie: "portal-1", fetcher }).request({ path: "/portal/v1/models" }, (payload) => payload);
        expect(unapproved).toMatchObject({ ok: false, failure: { code: "retail_origin_invalid" } });

        const transport = createRetailRuntimeTransport({ origin: "https://api.ocean-way.top", portalSessionCookie: "portal-1", fetcher });
        const wrongMethod = await transport.request({ path: "/portal/v1/models", method: "POST" }, (payload) => payload);
        const wrongPathMethod = await transport.request({ path: "/portal/v1/keys/key-1", method: "GET" }, (payload) => payload);
        expect(wrongMethod).toMatchObject({ ok: false, failure: { code: "retail_method_not_allowed" } });
        expect(wrongPathMethod).toMatchObject({ ok: false, failure: { code: "retail_method_not_allowed" } });
        expect(fetcher).not.toHaveBeenCalled();
    });

    it("honors an expected status and classifies an aborted request", async () => {
        const fetcher = vi.fn<RetailSafeFetcher>().mockResolvedValue(new Response(null, { status: 200 }));
        const transport = createRetailRuntimeTransport({ origin: "https://api.ocean-way.top", portalSessionCookie: "portal-1", fetcher });
        const mismatch = await transport.request({ path: "/portal/v1/keys/id", method: "DELETE", expectedStatus: 204 }, () => null);
        expect(mismatch).toMatchObject({ ok: false, failure: { code: "retail_unexpected_status", status: 200 } });

        const controller = new AbortController();
        controller.abort();
        const rejected = vi.fn<RetailSafeFetcher>().mockRejectedValue(new DOMException("aborted", "AbortError"));
        const aborted = await createRetailRuntimeTransport({ origin: "https://api.ocean-way.top", portalSessionCookie: "portal-1", signal: controller.signal, fetcher: rejected }).request({ path: "/portal/v1/models" }, (payload) => payload);
        expect(aborted).toMatchObject({ ok: false, failure: { code: "retail_request_aborted" } });
    });
});
