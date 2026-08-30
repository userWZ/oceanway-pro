import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getCurrentUser: vi.fn(), readJsonBodyResult: vi.fn(), list: vi.fn(), create: vi.fn() }));

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/auth/request", () => ({ readJsonBodyResult: mocks.readJsonBodyResult }));
vi.mock("@/lib/server/developer-api-key-service", () => ({
    DeveloperApiKeyServiceError: class DeveloperApiKeyServiceError extends Error {},
    listDeveloperApiKeysForUser: mocks.list,
    createDeveloperApiKeyForUser: mocks.create,
}));

import { GET, POST } from "./route";

describe("developer API Key collection route", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getCurrentUser.mockResolvedValue({ id: "user-one" });
        mocks.list.mockResolvedValue([]);
        mocks.readJsonBodyResult.mockResolvedValue({ ok: true, data: { name: "本地工具", expires_at: null } });
        mocks.create.mockResolvedValue({ id: "key-one", secret: "ow_live_secret" });
    });

    it("uses only the current OceanWay user and never caches the list", async () => {
        const response = await GET();

        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("private, no-store");
        expect(mocks.list).toHaveBeenCalledWith("user-one");
        await expect(response.json()).resolves.toEqual({ code: 0, data: [], msg: "OK" });
    });

    it("creates a Key for the current user and rejects missing sessions", async () => {
        const request = new Request("https://oceanway.tech/api/developer/keys", { method: "POST", body: "{}" });
        const response = await POST(request);

        expect(response.status).toBe(201);
        expect(mocks.create).toHaveBeenCalledWith("user-one", { name: "本地工具", expires_at: null });

        mocks.getCurrentUser.mockResolvedValueOnce(null);
        const unauthorized = await POST(request);
        expect(unauthorized.status).toBe(401);
        expect(mocks.create).toHaveBeenCalledTimes(1);
    });
});
