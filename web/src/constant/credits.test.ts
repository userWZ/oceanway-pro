import { describe, expect, it } from "vitest";
import { formatCreditAmount, formatCreditRecordAmount, requestCreditCost } from "./credits";

describe("requestCreditCost", () => {
    it("calculates system-channel image cost and keeps custom channels free", () => {
        const options = { model: "gpt-image", modelPointCosts: { "gpt-image": 2 }, kind: "image" as const, count: 3 };
        expect(requestCreditCost({ ...options, apiSource: "system" })).toBe(6);
        expect(requestCreditCost({ ...options, apiSource: "custom" })).toBe(0);
    });

    it("keeps eight-decimal request costs while displaying wallet totals with two decimals", () => {
        expect(requestCreditCost({ model: "api-model", modelPointCosts: { "api-model": 0.00000001 }, apiSource: "system" })).toBe(0.00000001);
        expect(formatCreditAmount(12.3456789)).toBe("12.35");
        expect(formatCreditAmount(12)).toBe("12.00");
        expect(formatCreditRecordAmount(0.00000001)).toBe("0.00000001");
        expect(formatCreditRecordAmount(-1.2)).toBe("-1.20");
    });
});
