import { describe, expect, it, vi } from "vitest";

import { createRetailCatalogClient } from "./catalog-client";
import type { RetailParser, RetailResult } from "./contracts";
import type { RetailRuntimeTransport, RetailTransportRequest } from "@/lib/server/retail-runtime-transport";

const model = {
    id: "m-1",
    public_name: "ocean-image",
    display_name: "Ocean Image",
    provider_family: "Ocean",
    capabilities: ["image_generation"],
    status: "available",
    parameter_schema: {},
    price_version_id: "22222222-2222-4222-8222-222222222222",
    pricing_summary: "按次计费",
};

describe("Retail catalog client", () => {
    it("keeps capability filters and pagination on the server endpoint", async () => {
        const calls: RetailTransportRequest[] = [];
        const request = vi.fn(async <T>(request: RetailTransportRequest, parse: RetailParser<T>): Promise<RetailResult<T>> => {
            calls.push(request);
            return { ok: true, data: parse({ data: [model], page: { limit: 20, offset: 40, total: 1 } }), requestId: "ow-model" };
        });
        const transport: RetailRuntimeTransport = {
            request: request as unknown as RetailRuntimeTransport["request"],
        };
        const result = await createRetailCatalogClient(transport).listModels({ capability: "image_generation", limit: 20, offset: 40 }, { requestId: "req-model" });
        expect(result.ok && result.data.data[0]?.public_name).toBe("ocean-image");
        expect(calls[0]).toMatchObject({ path: "/portal/v1/models?capability=image_generation&limit=20&offset=40", requestId: "req-model" });
    });

    it("does not send invalid pagination values upstream", async () => {
        const request = vi.fn();
        const transport: RetailRuntimeTransport = { request: request as unknown as RetailRuntimeTransport["request"] };
        const result = await createRetailCatalogClient(transport).listModels({ limit: 0 });
        expect(result).toMatchObject({ ok: false, failure: { code: "invalid_model_query" } });
        expect(request).not.toHaveBeenCalled();
    });
});
