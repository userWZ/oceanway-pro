import { describe, expect, it } from "vitest";

import { readRetailQuery, retailIdentityBridgeRequiredResponse, runRetailRoute } from "./retail-route-response";

describe("Retail route query boundary", () => {
    it("keeps allowed values, including empty defaults, and rejects unknown or duplicate keys", async () => {
        const allowed = readRetailQuery(new Request("http://localhost/api/retail/portal/models?capability=&limit=24"), ["capability", "limit"]);
        expect(allowed).toBeInstanceOf(URLSearchParams);
        expect((allowed as URLSearchParams).get("capability")).toBe("");

        const unknown = readRetailQuery(new Request("http://localhost/api/retail/portal/models?channel=internal"), ["capability"]);
        expect(unknown).toBeInstanceOf(Response);
        expect((unknown as Response).status).toBe(422);

        const duplicate = readRetailQuery(new Request("http://localhost/api/retail/portal/models?limit=20&limit=40"), ["limit"]);
        expect(duplicate).toBeInstanceOf(Response);
        expect((duplicate as Response).status).toBe(422);
    });

    it("rejects malformed percent escapes before URLSearchParams can normalize them", () => {
        const result = readRetailQuery(new Request("http://localhost/api/retail/portal/models?capability=%ZZ"), ["capability"]);
        expect(result).toBeInstanceOf(Response);
        expect((result as Response).status).toBe(422);
    });

    it("turns unexpected route exceptions into a stable no-store response", async () => {
        const result = await runRetailRoute(new Request("http://localhost/api/retail/portal/models", { headers: { "x-request-id": "ow-route-test" } }), async () => {
            throw new Error("internal detail");
        });
        expect(result.status).toBe(503);
        expect(result.headers.get("cache-control")).toBe("no-store");
        expect(result.headers.get("x-request-id")).toBe("ow-route-test");
        expect(await result.text()).not.toContain("internal detail");
    });

    it("keeps the service boundary out of user-facing identity copy", async () => {
        const result = retailIdentityBridgeRequiredResponse(new Request("http://localhost/api/retail/portal/models"));
        expect(result.status).toBe(503);
        const body = await result.text();
        expect(body).toContain("开发者服务尚未连接，请联系管理员。");
        expect(body).not.toContain("Retail");
    });
});
