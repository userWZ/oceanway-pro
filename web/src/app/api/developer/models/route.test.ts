import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getCurrentUser: vi.fn(), listDeveloperModels: vi.fn() }));

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/server/developer-model-service", () => ({ listDeveloperModels: mocks.listDeveloperModels }));

import { GET } from "./route";

describe("GET /api/developer/models", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getCurrentUser.mockResolvedValue({ id: "user-one" });
        mocks.listDeveloperModels.mockResolvedValue({ data: [], page: { limit: 24, offset: 0, total: 0 } });
    });

    it("uses the current OceanWay session and local model service", async () => {
        const request = new Request("https://oceanway.tech/api/developer/models?capability=audio_generation&limit=12&offset=24");
        const response = await GET(request);

        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("private, no-store");
        expect(mocks.getCurrentUser).toHaveBeenCalledWith();
        expect(mocks.listDeveloperModels).toHaveBeenCalledWith({ capability: "audio_generation", limit: 12, offset: 24 });
        await expect(response.json()).resolves.toEqual({ code: 0, data: { data: [], page: { limit: 24, offset: 0, total: 0 } }, msg: "OK" });
    });

    it("rejects missing sessions and invalid filters before reading the catalog", async () => {
        mocks.getCurrentUser.mockResolvedValueOnce(null);
        expect((await GET(new Request("https://oceanway.tech/api/developer/models"))).status).toBe(401);

        mocks.getCurrentUser.mockResolvedValueOnce({ id: "user-one" });
        expect((await GET(new Request("https://oceanway.tech/api/developer/models?capability=channel"))).status).toBe(422);
        expect(mocks.listDeveloperModels).not.toHaveBeenCalled();
    });
});
