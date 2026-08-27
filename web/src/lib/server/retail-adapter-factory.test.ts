import { describe, expect, it, vi } from "vitest";

import { createRetailServerAdapterBundle } from "./retail-adapter-factory";
import type { RetailSafeFetcher } from "./retail-runtime-transport";

describe("Retail adapter factory", () => {
    it("returns one request-scoped Portal bundle with all three domains", async () => {
        const fetcher = vi.fn<RetailSafeFetcher>().mockResolvedValue(new Response(JSON.stringify({ data: [], page: { limit: 20, offset: 0 } }), { status: 200 }));
        const bundle = createRetailServerAdapterBundle({ origin: "https://api.ocean-way.top", portalSessionCookie: "portal-1", requestId: "req-bundle", fetcher });
        expect(bundle.portal.listKeys).toBeTypeOf("function");
        expect(bundle.portal.createKey).toBeTypeOf("function");
        expect(bundle.portal.revealKey).toBeTypeOf("function");
        expect(bundle.portal.deleteKey).toBeTypeOf("function");
        expect(bundle.portal.listModels).toBeTypeOf("function");
        expect(bundle.portal.listUsage).toBeTypeOf("function");
        expect(bundle.portal.getUsageDetail).toBeTypeOf("function");

        const models = await bundle.portal.listModels();
        expect(models).toMatchObject({ ok: true, data: { data: [] }, requestId: "req-bundle" });
        expect(fetcher).toHaveBeenCalledOnce();
    });
});
