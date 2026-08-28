import { Database } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import {
    OceanAdminKit,
    OceanAdminTable,
    OceanAgentConversation,
    OceanAuthKit,
    OceanAssetBrowser,
    OceanAssetPicker,
    OceanCapabilityToolbar,
    OceanCanvasKit,
    OceanDramaEditor,
    OceanInstallWizardKit,
    OceanMediaGenerationPanel,
    OceanMediaBrowser,
    OceanPromptCard,
    OceanPromptDetail,
    OceanPromptBrowser,
    OceanWorkCard,
    OceanWorkGallery,
} from "./index";

describe("Ocean reusable product kits", () => {
    it("renders presentation-only patterns with stable data hooks", () => {
        const markup = renderToStaticMarkup(
            <div>
                <OceanCapabilityToolbar value="image" />
                <OceanAgentConversation messages={[{ id: "message", role: "assistant", content: "完成" }]} />
                <OceanMediaGenerationPanel capability="image" fields={[{ id: "ratio", label: "比例", value: "1:1", options: [{ value: "1:1", label: "1:1" }] }]} />
                <OceanAssetBrowser assets={[{ id: "asset", title: "参考", type: "image" }]} />
                <OceanAssetPicker assets={[{ id: "asset", title: "参考", type: "image" }]} selectedIds={["asset"]} onConfirm={() => undefined} />
                <OceanPromptBrowser prompts={[{ id: "prompt", title: "提示词", content: "清透海岸" }]} />
                <OceanPromptCard item={{ id: "prompt-card", title: "提示卡", content: "清透海岸" }} />
                <OceanPromptDetail prompt={{ id: "prompt-detail", title: "提示详情", content: "清透海岸" }} />
                <OceanMediaBrowser items={[{ id: "media", kind: "image", label: "海浪" }]} />
                <OceanWorkCard title="作品" />
                <OceanWorkGallery works={[{ id: "work", title: "作品" }]} />
                <OceanAdminKit metrics={[{ label: "任务", value: 1, detail: "刚刚", icon: <Database />, tone: "cyan" }]} />
                <OceanAdminTable columns={[{ key: "name", label: "名称" }]} rows={[{ id: "row", cells: { name: "任务" } }]} />
                <OceanCanvasKit nodes={[{ id: "node", title: "节点", kind: "text", position: { x: 50, y: 50 } }]} />
                <OceanDramaEditor scenes={[{ id: "scene", title: "场景", shots: [{ id: "shot", title: "镜头" }] }]} />
                <OceanAuthKit mode="login" fields={[{ id: "identifier", label: "邮箱", value: "" }]} />
                <OceanInstallWizardKit stepContent="配置状态" />
            </div>,
        );

        for (const pattern of [
            "capability-toolbar",
            "agent-conversation",
            "media-generation-panel",
            "asset-browser",
            "asset-picker",
            "prompt-browser",
            "prompt-card",
            "prompt-detail",
            "media-browser",
            "work-card",
            "work-gallery",
            "admin-kit",
            "admin-table",
            "canvas-kit",
            "canvas-node-shell",
            "canvas-control-dock",
            "drama-editor",
            "drama-storyboard-card",
            "auth-kit",
            "install-wizard-kit",
        ]) {
            expect(markup).toContain(`data-ocean-pattern="${pattern}"`);
        }
    });

    it("keeps callbacks at the boundary instead of inventing service behavior", () => {
        const onChange = vi.fn();
        const onSelect = vi.fn();
        const markup = renderToStaticMarkup(<OceanCapabilityToolbar value="agent" onChange={onChange} />);
        const assetMarkup = renderToStaticMarkup(<OceanAssetBrowser assets={[]} onSelect={onSelect} />);

        expect(markup).toContain('role="radiogroup"');
        expect(markup).toContain('aria-orientation="horizontal"');
        expect(markup).toContain('role="radio"');
        expect(markup).toContain('tabindex="0"');
        expect(markup).toContain('tabindex="-1"');
        expect(assetMarkup).toContain("暂无素材");
        expect(onChange).not.toHaveBeenCalled();
        expect(onSelect).not.toHaveBeenCalled();
    });

    it("marks view-model-only actions read-only when no callback boundary exists", () => {
        const markup = renderToStaticMarkup(
            <div>
                <OceanCapabilityToolbar value="agent" />
                <OceanMediaGenerationPanel capability="image" fields={[{ id: "ratio", label: "比例", value: "1:1", options: [{ value: "1:1", label: "1:1" }] }]} />
                <OceanPromptBrowser prompts={[{ id: "prompt", title: "提示词", content: "清透海岸" }]} facets={[{ value: "all", label: "全部" }]} />
                <OceanAssetPicker assets={[{ id: "asset", title: "素材", type: "image" }]} />
                <OceanCanvasKit nodes={[{ id: "node", title: "节点", kind: "text" }]} />
                <OceanDramaEditor scenes={[{ id: "scene", title: "场景", shots: [] }]} />
            </div>,
        );

        expect(markup).toContain('readOnly=""');
        expect(markup).toContain('data-ocean-pattern="canvas-control-dock"');
        expect(markup).toMatch(/data-ocean-pattern="capability-toolbar"[\s\S]*disabled=""/);
        expect(markup).toMatch(/data-ocean-pattern="prompt-browser"[\s\S]*readOnly=""/);
        expect(markup).toMatch(/data-ocean-pattern="asset-picker"[\s\S]*disabled=""/);
        expect(markup).toMatch(/data-ocean-pattern="drama-editor"[\s\S]*disabled=""/);
    });

    it("exposes the selected asset and leaves a work card static without callbacks", () => {
        const selectedAssetMarkup = renderToStaticMarkup(<OceanAssetBrowser assets={[{ id: "asset", title: "参考", type: "image" }]} selectedId="asset" onSelect={() => undefined} />);
        const staticWorkCardMarkup = renderToStaticMarkup(<OceanWorkCard title="静态作品" />);
        const interactiveWorkCardMarkup = renderToStaticMarkup(<OceanWorkCard title="可打开作品" onOpen={() => undefined} />);

        expect(selectedAssetMarkup).toContain('aria-pressed="true"');
        expect(staticWorkCardMarkup).not.toContain("<button");
        expect(interactiveWorkCardMarkup).toContain("<button");
    });

    it("keeps the new kits in view-model-only states without invoking callbacks during render", () => {
        const onRetry = vi.fn();
        const pickerMarkup = renderToStaticMarkup(<OceanAssetPicker assets={[]} state="empty" onConfirm={onRetry} />);
        const galleryMarkup = renderToStaticMarkup(<OceanWorkGallery works={[]} state="error" onRetry={onRetry} />);
        const tableMarkup = renderToStaticMarkup(<OceanAdminTable columns={[{ key: "name", label: "名称" }]} rows={[]} state="empty" onRetry={onRetry} />);
        const canvasMarkup = renderToStaticMarkup(<OceanCanvasKit nodes={[]} state="error" onRetry={onRetry} />);
        const dramaMarkup = renderToStaticMarkup(<OceanDramaEditor scenes={[]} state="error" onRetry={onRetry} />);
        const authMarkup = renderToStaticMarkup(<OceanAuthKit mode="login" state="error" error="凭据无效" onRetry={onRetry} />);
        const installMarkup = renderToStaticMarkup(<OceanInstallWizardKit state="blocked" />);

        expect(pickerMarkup).toContain('data-selection-mode="multiple"');
        expect(pickerMarkup).toContain("暂无可选素材");
        expect(galleryMarkup).toContain('data-gallery-state="error"');
        expect(tableMarkup).toContain('data-table-state="empty"');
        expect(canvasMarkup).toContain('data-canvas-state="error"');
        expect(dramaMarkup).toContain('data-drama-state="error"');
        expect(authMarkup).toContain('data-auth-state="error"');
        expect(authMarkup).toContain("凭据无效");
        expect(installMarkup).toContain('data-install-state="blocked"');
        expect(onRetry).not.toHaveBeenCalled();
    });

    it("isolates generated ids and makes preview-only auth/install controls honest", () => {
        const markup = renderToStaticMarkup(
            <div>
                <OceanAuthKit mode="login" onModeChange={() => undefined} fields={[{ id: "identifier", label: "邮箱", value: "preview@example.com", hint: "仅展示字段语义" }]} />
                <OceanAuthKit mode="login" fields={[{ id: "identifier", label: "邮箱", value: "preview@example.com", hint: "仅展示字段语义" }]} />
                <OceanInstallWizardKit showInstallToken />
                <OceanInstallWizardKit showInstallToken />
            </div>,
        );
        const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
        expect(new Set(ids).size).toBe(ids.length);
        expect(markup).toContain('aria-readonly="true"');
        expect(markup).toContain('disabled=""');
        expect(markup).toContain('role="tablist"');
        expect(markup).toContain('aria-describedby="ocean-auth-');
        expect(markup).toContain('name="installToken"');
    });

    it("maps original auth gates, email verification and MFA to explicit view-model fields", () => {
        const registerMarkup = renderToStaticMarkup(
            <OceanAuthKit
                mode="register"
                firstUser
                emailRegistrationEnabled
                mfaRequired
                registrationEnabled={false}
                inviteError="邀请码无效"
                onValueChange={() => undefined}
                onSubmit={() => undefined}
                onPolicyChange={() => undefined}
                onSendCode={() => undefined}
            />,
        );
        const loginMarkup = renderToStaticMarkup(<OceanAuthKit mode="login" mfaRequired onValueChange={() => undefined} onSubmit={() => undefined} />);

        expect(registerMarkup).toContain('name="installToken"');
        expect(registerMarkup).toContain('name="emailCode"');
        expect(registerMarkup).toContain("当前站点已关闭注册");
        expect(registerMarkup).toContain("邀请码无效");
        expect(registerMarkup).toContain("获取验证码");
        expect(loginMarkup).toContain('name="totpCode"');
        expect(registerMarkup).toMatch(/<input[^>]*required=""[^>]*name="email"/);
    });

    it("does not render a disabled consent control when policy ownership is absent", () => {
        const noticeMarkup = renderToStaticMarkup(<OceanAuthKit mode="register" policyLabel="注册需接受组织政策" onSubmit={() => undefined} />);
        const consentMarkup = renderToStaticMarkup(<OceanAuthKit mode="register" policyLabel="我已阅读并同意服务条款" onPolicyChange={() => undefined} onSubmit={() => undefined} />);
        const forgotMarkup = renderToStaticMarkup(<OceanAuthKit mode="forgot-password" policyLabel="不应显示注册条款" />);

        expect(noticeMarkup).toContain('role="note"');
        expect(noticeMarkup).not.toContain('type="checkbox"');
        expect(consentMarkup).toContain('type="checkbox"');
        expect(consentMarkup).toContain('required=""');
        expect(forgotMarkup).not.toContain('role="tabpanel"');
        expect(forgotMarkup).not.toContain('aria-labelledby="undefined"');
    });

    it("exposes bounded state, selection and preview contracts without nested controls", () => {
        const onSelect = vi.fn();
        const onPreview = vi.fn();
        const pickerMarkup = renderToStaticMarkup(
            <OceanAssetPicker
                assets={[{ id: "asset", title: "参考", type: "image" }]}
                selectedIds={[]}
                facets={[{ value: "all", label: "全部", count: 1 }]}
                onSelectionIdsChange={onSelect}
                onPreview={onPreview}
                onRetry={() => undefined}
                state="refreshing"
            />,
        );
        const galleryMarkup = renderToStaticMarkup(<OceanWorkGallery works={[{ id: "work", title: "作品", mediaState: "loading" }]} state="refreshing" onPreview={() => undefined} />);
        const promptMarkup = renderToStaticMarkup(<OceanPromptBrowser prompts={[{ id: "prompt", title: "提示词", content: "清透海岸" }]} facets={[{ value: "all", label: "全部" }]} onPreview={() => undefined} onInsert={() => undefined} />);
        const tableMarkup = renderToStaticMarkup(<OceanAdminTable columns={[{ key: "name", label: "名称" }]} rows={[{ id: "row", cells: { name: "任务" } }]} selectable selectedRowIds={["row"]} />);
        const canvasMarkup = renderToStaticMarkup(
            <OceanCanvasKit
                nodes={[
                    { id: "one", title: "一", kind: "text", position: { x: 20, y: 30 } },
                    { id: "two", title: "二", kind: "image", position: { x: 70, y: 60 } },
                ]}
                connections={[{ id: "edge", from: "one", to: "two", label: "引用" }]}
            />,
        );
        const dramaMarkup = renderToStaticMarkup(<OceanDramaEditor scenes={[]} state="not_found" />);
        const authMarkup = renderToStaticMarkup(<OceanAuthKit mode="register" state="ready" onValueChange={() => undefined} onSubmit={() => undefined} onPolicyChange={() => undefined} onModeChange={() => undefined} />);
        const installMarkup = renderToStaticMarkup(<OceanInstallWizardKit state="ready" activeStep="database" showInstallToken onInstallTokenChange={() => undefined} />);

        expect(pickerMarkup).toContain('data-picker-state="refreshing"');
        expect(pickerMarkup).toContain('aria-live="polite"');
        expect(pickerMarkup).toContain("预览 参考");
        expect(galleryMarkup).toContain('data-gallery-state="refreshing"');
        expect(galleryMarkup).toContain('data-ocean-motion="glare-hover"');
        expect(promptMarkup).toContain('data-prompt-state="ready"');
        expect(promptMarkup).toContain("插入 提示词");
        expect(tableMarkup).toContain('data-table-state="ready"');
        expect(tableMarkup).toContain('type="checkbox"');
        expect(canvasMarkup).toContain('data-ocean-canvas-scene="true"');
        expect(canvasMarkup).toContain("stroke-dasharray");
        expect(canvasMarkup).toContain("引用");
        expect(dramaMarkup).toContain('data-drama-state="not_found"');
        expect(authMarkup).toContain('data-auth-mode="register"');
        expect(authMarkup).toContain('type="checkbox"');
        expect(authMarkup).toContain('role="tablist"');
        expect(authMarkup).toContain('role="tabpanel"');
        expect(installMarkup).toContain('data-install-step="database"');
        expect(installMarkup).toContain("一次性安装令牌");
        expect(installMarkup).toContain('name="installToken"');
        expect(onSelect).not.toHaveBeenCalled();
        expect(onPreview).not.toHaveBeenCalled();

        const selectionButton = pickerMarkup.indexOf('aria-label="选择 参考"');
        const previewButton = pickerMarkup.indexOf('aria-label="预览 参考"');
        expect(selectionButton).toBeGreaterThan(-1);
        expect(previewButton).toBeGreaterThan(selectionButton);
    });

    it("keeps multimodal collection previews explicit", () => {
        const browserMarkup = renderToStaticMarkup(
            <OceanAssetBrowser
                assets={[
                    { id: "video", title: "片段", type: "video", src: "/clip.mp4" },
                    { id: "audio", title: "旁白", type: "audio", src: "/voice.mp3" },
                    { id: "document", title: "方案", type: "document" },
                ]}
            />,
        );
        const galleryMarkup = renderToStaticMarkup(<OceanWorkGallery works={[{ id: "video-work", title: "短片", mediaKind: "video", mediaUrl: "/clip.mp4" }]} />);

        expect(browserMarkup).toContain('<video src="/clip.mp4"');
        expect(browserMarkup).toContain('data-media-kind="audio"');
        expect(browserMarkup).toContain('data-media-kind="document"');
        expect(galleryMarkup).toContain('<video src="/clip.mp4"');
        expect(browserMarkup).not.toContain('<img src="/voice.mp3"');
    });

    it("keeps off-page picker selections addressable by id", () => {
        const markup = renderToStaticMarkup(
            <OceanAssetPicker assets={[{ id: "current", title: "当前页", type: "image" }]} selectedIds={["off-page"]} selectedItems={[{ id: "off-page", title: "上一页素材", type: "document" }]} onConfirm={() => undefined} />,
        );

        expect(markup).toContain("1 个已选");
        expect(markup).not.toMatch(/<button[^>]*disabled=""[^>]*>加入上下文/);
    });
});
