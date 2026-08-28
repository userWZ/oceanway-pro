import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { BillingPlanGrid } from "@/components/billing/billing-plan-grid";
import type { BillingProduct } from "@/services/api/billing";

describe("BillingPlanGrid", () => {
    it("keeps eight modal plans compact and reachable on desktop and mobile", () => {
        const products = Array.from({ length: 8 }, (_, index) => product(index + 1));
        const markup = renderToStaticMarkup(<BillingPlanGrid products={products} variant="modal" onSelect={vi.fn()} />);

        expect(markup.match(/data-billing-plan-card=/g)).toHaveLength(9);
        expect(markup.match(/role="tab"/g)).toHaveLength(8);
        expect(markup).toContain('data-billing-plan-layout="modal"');
        expect(markup).toContain('data-ocean-component="billing-plan-grid"');
        expect(markup).toContain('data-ocean-component="billing-plan-card"');
        expect(markup).toContain("billing-plan-action");
        expect(markup).toContain("liquid-glass-control");
        expect(markup).toContain("lg:grid-cols-4");
        expect(markup).toContain('data-billing-plan-density="compact"');
        expect(markup).not.toContain("text-stone-");
        expect(markup).not.toContain("bg-[#");
    });

    it("keeps the plan picker on the shared Ocean material contract", async () => {
        const [grid, modal, styles] = await Promise.all([
            readFile(resolve(process.cwd(), "src/components/billing/billing-plan-grid.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/billing/billing-plans-modal.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/styles/global-profile-overrides.css"), "utf8"),
        ]);

        expect(grid).toContain('data-ocean-component="billing-plan-grid"');
        expect(grid).toContain('data-ocean-component="billing-plan-card"');
        expect(grid).toContain("liquid-glass-control");
        expect(grid).not.toMatch(/(?:text|bg|border)-(?:stone|zinc|slate|blue|sky)/i);
        expect(modal).toContain('data-ocean-component="billing-plans-modal"');
        expect(modal).toContain("<OceanGlassCard");
        expect(modal).not.toMatch(/(?:text|bg|border)-(?:stone|zinc|slate|blue|sky)/i);
        expect(styles).toContain(".billing-plans-surface");
        expect(styles).toContain("--ocean-glass-blur");
        expect(styles).toContain("prefers-reduced-transparency");
        expect(styles).toContain("forced-colors");
        expect(styles).toContain("--ocean-glass-solid");
    });
});

function product(index: number): BillingProduct {
    return {
        id: `product-${index}`,
        productKind: "plan",
        planId: `plan-${index}`,
        name: `创作套餐 ${index}`,
        description: "适合持续进行图片、视频与 Agent 创作。",
        amountCents: index * 1_000,
        currency: "CNY",
        pointsAmount: index * 1_000,
        dailyPoints: index * 10,
        periodDays: 30,
        enabled: true,
        sortOrder: index,
        metadata: index === 2 ? { recommended: true } : undefined,
        pricing: {
            listUnitAmountCents: index * 1_200,
            saleUnitAmountCents: index * 1_000,
            discountCents: index * 200,
        },
        createdAt: "2026-08-03T00:00:00.000Z",
        updatedAt: "2026-08-03T00:00:00.000Z",
    };
}
