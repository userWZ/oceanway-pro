import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getCurrentUser: vi.fn(), list: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/server/developer-usage-service", () => ({ listDeveloperUsage: mocks.list }));

import { GET } from "./route";

describe("developer usage list route", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getCurrentUser.mockResolvedValue({ id: "user-one" });
        mocks.list.mockResolvedValue({ from: "2026-01-01T00:00:00.000Z", to: "2026-01-01T00:00:00.000Z", totals: [], items: [], page: { limit: 20, offset: 0, total: 0 } });
    });

    it("scopes the report to the OceanWay session and disables caching", async () => {
        const response = await GET(new Request("https://oceanway.tech/api/developer/usage?source=api&status=settled&limit=10&offset=2"));

        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("private, no-store");
        expect(mocks.list).toHaveBeenCalledWith("user-one", { source: "api", status: "settled", limit: 10, offset: 2 });
    });

    it("rejects invalid filters before reading usage and requires login", async () => {
        expect((await GET(new Request("https://oceanway.tech/api/developer/usage?source=channel"))).status).toBe(422);
        expect(mocks.list).not.toHaveBeenCalled();
        mocks.getCurrentUser.mockResolvedValueOnce(null);
        expect((await GET(new Request("https://oceanway.tech/api/developer/usage"))).status).toBe(401);
    });
});
