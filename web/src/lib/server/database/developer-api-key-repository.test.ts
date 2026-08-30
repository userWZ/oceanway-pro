import { describe, expect, it, vi } from "vitest";

import type { QueryExecutor } from "./postgres";
import { DeveloperApiKeyRepository } from "./developer-api-key-repository";

describe("DeveloperApiKeyRepository", () => {
    it("always scopes owner reads and revocation while retaining the row", async () => {
        const query = vi.fn(async (_text: string, _values?: unknown[]) => ({ rows: [], rowCount: 0 }));
        const repository = new DeveloperApiKeyRepository({ query } as unknown as QueryExecutor);

        await repository.getForUser("key-one", "user-one");
        await repository.revoke("key-one", "user-one", "2026-08-30T00:00:00.000Z");

        expect(query.mock.calls[0]).toEqual([expect.stringContaining("id = $1 AND user_id = $2 AND revoked_at IS NULL"), ["key-one", "user-one"]]);
        expect(query.mock.calls[1][0]).toContain("status = 'disabled'");
        expect(query.mock.calls[1][0]).toContain("revoked_at = $3");
        expect(query.mock.calls[1][1]).toEqual(["key-one", "user-one", "2026-08-30T00:00:00.000Z"]);
    });
});
