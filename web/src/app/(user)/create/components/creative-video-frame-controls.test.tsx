import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { CreativeAsset } from "@/lib/creative-runtime-contract";

import { CreativeVideoFrameControls } from "./creative-video-frame-controls";

describe("CreativeVideoFrameControls", () => {
    it("keeps first/last frame roles in glass slots with a mobile-safe picker", () => {
        const markup = renderToStaticMarkup(
            <CreativeVideoFrameControls
                mode="first_last"
                images={[asset("cover-a", 1), asset("cover-b", 2)]}
                firstFrameAssetId="cover-a"
                uploading={false}
                placement="topLeft"
                onSelect={() => undefined}
                onUpload={() => undefined}
                onRemove={() => undefined}
            />,
        );

        expect(markup).toContain('data-testid="creative-video-frame-controls"');
        expect(markup).toContain('aria-label="视频首尾帧"');
        expect(markup).toContain("frameSlot");
        expect(markup).toContain("mediaFallback");
        expect(markup).toContain("mediaOverlay");
        expect(markup).not.toContain("rotate-");
        expect(markup).not.toContain("text-[#");
        expect(markup).not.toContain("bg-[#");
    });

    it("does not render frame controls for ordinary video references", () => {
        const markup = renderToStaticMarkup(<CreativeVideoFrameControls mode="reference" images={[]} uploading={false} placement="bottomLeft" onSelect={() => undefined} onUpload={() => undefined} onRemove={() => undefined} />);

        expect(markup).toBe("");
    });
});

function asset(id: string, ordinal: number): CreativeAsset {
    return {
        id,
        userId: "user",
        conversationId: "conversation",
        ordinal,
        type: "image",
        status: "ready",
        title: `参考图 ${ordinal}`,
        serverUrl: `/media/${id}.webp`,
        metadata: {},
        createdAt: ordinal,
        updatedAt: ordinal,
    };
}
