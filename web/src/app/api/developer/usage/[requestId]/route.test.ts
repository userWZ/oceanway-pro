import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getCurrentUser: vi.fn(), detail: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/server/developer-usage-service", () => ({ getDeveloperUsageDetail: mocks.detail }));

import { GET } from "./route";

describe("developer usage detail route", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getCurrentUser.mockResolvedValue({ id: "user-one" });
        mocks.detail.mockResolvedValue({ request_id: "usage-request-one" });
    });

    it("uses both user and request identity and returns private data", async () => {
        const response = await GET(new Request("https://oceanway.tech/api/developer/usage/usage-request-one"), { params: Promise.resolve({ requestId: "usage-request-one" }) });
        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("private, no-store");
        expect(mocks.detail).toHaveBeenCalledWith("user-one", "usage-request-one");
    });

    it("returns the same not-found response for missing and unowned records", async () => {
        mocks.detail.mockResolvedValueOnce(null);
        const response = await GET(new Request("https://oceanway.tech/api/developer/usage/private-request"), { params: Promise.resolve({ requestId: "private-request" }) });
        expect(response.status).toBe(404);
        await expect(response.json()).resolves.toEqual({ code: 404, data: null, msg: "找不到这条用量记录" });
    });
});
