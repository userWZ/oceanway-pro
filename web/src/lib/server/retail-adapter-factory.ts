import { createRetailCatalogClient, type RetailCatalogClient } from "@/integrations/retail/catalog-client";
import { createRetailKeyClient, type RetailKeyClient } from "@/integrations/retail/key-client";
import { createRetailUsageClient, type RetailUsageClient } from "@/integrations/retail/usage-client";
import { createRetailRuntimeTransport, type RetailRuntimeTransport, type RetailRuntimeTransportOptions } from "@/lib/server/retail-runtime-transport";

export type RetailPortalAdapter = Pick<RetailKeyClient, "listKeys" | "createKey" | "revealKey" | "deleteKey"> & Pick<RetailCatalogClient, "listModels"> & Pick<RetailUsageClient, "listUsage" | "getUsageDetail">;

export interface RetailServerAdapterBundle {
    transport: RetailRuntimeTransport;
    portal: RetailPortalAdapter;
    keys: RetailKeyClient;
    catalog: RetailCatalogClient;
    usage: RetailUsageClient;
}

/**
 * Assemble the Next.js server boundary without importing a second UI runtime.
 * The bundle is deliberately request-scoped because its Portal session and
 * Request ID belong to one incoming BFF request.
 */
export function createRetailServerAdapterBundle(options: RetailRuntimeTransportOptions = {}): RetailServerAdapterBundle {
    const transport = createRetailRuntimeTransport(options);
    const keys = createRetailKeyClient(transport);
    const catalog = createRetailCatalogClient(transport);
    const usage = createRetailUsageClient(transport);
    return {
        transport,
        keys,
        catalog,
        usage,
        portal: {
            listKeys: keys.listKeys,
            createKey: keys.createKey,
            revealKey: keys.revealKey,
            deleteKey: keys.deleteKey,
            listModels: catalog.listModels,
            listUsage: usage.listUsage,
            getUsageDetail: usage.getUsageDetail,
        },
    };
}
