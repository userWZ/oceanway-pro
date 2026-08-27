import { describe, expect, it } from "vitest";

import { getAntThemeConfig } from "./app-theme";

describe("app Select theme", () => {
    it.each([false, true])("keeps selected items neutral and hover-driven (dark=%s)", (dark) => {
        const config = getAntThemeConfig(dark);
        const select = config.components?.Select;

        expect(select?.optionSelectedBg).toBe("transparent");
        expect(select?.optionSelectedFontWeight).toBe(400);
        expect(select?.controlItemBgActiveHover).toBe(select?.optionSelectedBg);
        expect(select?.activeBorderColor).not.toBe(dark ? "#0a84ff" : "#007aff");
    });

    it("maps Ant Design primary actions to Ocean Air", () => {
        expect(getAntThemeConfig(false).token?.colorPrimary).toBe("#2f7fd3");
        expect(getAntThemeConfig(true).token?.colorPrimary).toBe("#0a84ff");
    });

    it("keeps ordinary link text neutral in both modes", () => {
        expect(getAntThemeConfig(false).token?.colorLink).toBe("#1d2025");
        expect(getAntThemeConfig(true).token?.colorLink).toBe("#f5f7fa");
    });
});
