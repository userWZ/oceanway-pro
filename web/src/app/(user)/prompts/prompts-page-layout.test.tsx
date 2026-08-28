import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { Prompt } from "@/services/api/prompts";

import { PromptCard } from "@/components/prompts/prompt-card";

describe("prompts Ocean Foundation contract", () => {
    it("keeps the prompt query and asset actions behind an Ocean page shell", async () => {
        const source = await readFile(resolve(process.cwd(), "src/app/(user)/prompts/page.tsx"), "utf8");

        expect(source).toContain('data-ocean-page="prompts"');
        expect(source).toContain("usePromptPage");
        expect(source).toContain("titleKeyword");
        expect(source).toContain("selectedCategory");
        expect(source).toContain("selectedTag");
        expect(source).toContain("Pagination");
        expect(source).toContain("PromptDetailDialog");
        expect(source).toContain("savePromptAsset");
        expect(source).toContain("OceanGlassCard");
        expect(source).toContain("OceanLoadingShell");
        expect(source).toContain("OceanReveal");
        expect(source).toContain("OceanStatusCluster");
        expect(source).toContain("OceanUtilityControl");
        expect(source).not.toContain("OceanAmbientBackground");
        expect(source).not.toContain("CompactEmptyState");
        expect(source).not.toContain("bg-background");
        expect(source).not.toContain("text-blue");
    });

    it("renders prompt cards through the shared content-card contract", () => {
        const prompt: Prompt = {
            id: "prompt-1",
            scope: "library",
            title: "品牌主视觉",
            coverUrl: "",
            prompt: "为新品建立一套克制、清晰的视觉方向",
            tags: ["品牌", "视觉"],
            category: "商业设计",
            preview: "",
            createdAt: "2026-08-28T00:00:00.000Z",
            updatedAt: "2026-08-28T00:00:00.000Z",
        };

        const markup = renderToStaticMarkup(<PromptCard item={prompt} onOpen={() => undefined} onCopy={() => undefined} actionLabel="复制提示词" />);

        expect(markup).toContain('data-ocean-pattern="prompt-card"');
        expect(markup).toContain('data-ocean-component="content-card"');
        expect(markup).toContain('data-prompt-id="prompt-1"');
        expect(markup).toContain('aria-label="查看 品牌主视觉"');
        expect(markup).toContain("复制提示词");
        expect(markup).toContain("商业设计");
        expect(markup).not.toContain("bg-stone");
    });

    it("keeps prompt card and detail styles tokenized with accessibility fallbacks", async () => {
        const css = await Promise.all([
            readFile(resolve(process.cwd(), "src/app/(user)/prompts/prompts-page.module.css"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/prompts/prompt-card.module.css"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/prompts/prompt-detail-dialog.module.css"), "utf8"),
        ]).then((parts) => parts.join("\n"));

        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("@media (max-width: 760px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("#615cff");
        expect(css).not.toContain("linear-gradient");
    });

    it("uses Ocean surfaces for the prompt card and detail dialog without changing their public props", async () => {
        const [card, detail] = await Promise.all([readFile(resolve(process.cwd(), "src/components/prompts/prompt-card.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/components/prompts/prompt-detail-dialog.tsx"), "utf8")]);

        expect(card).toContain("OceanContentCard");
        expect(card).toContain("actionLabel");
        expect(card).toContain("actionIcon");
        expect(card).toContain("extraAction");
        expect(card).not.toContain("<Card");
        expect(card).not.toContain("<Tag");
        expect(detail).toContain("OceanDialog");
        expect(detail).toContain("onCopy");
        expect(detail).toContain("onSaveAsset");
        expect(detail).not.toContain("<Modal");
        expect(detail).not.toContain("<Tag");
    });
});
