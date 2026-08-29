"use client";

import { App } from "antd";
import type { TextAreaRef } from "antd/es/input/TextArea";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { useCreateAgent } from "@/app/(user)/create/use-create-agent";
import { CreativeComposer } from "@/app/(user)/create/components/creative-composer";
import { applyAgentGenerationCapability, shouldShowVideoFrameControls } from "@/app/(user)/create/components/creative-composer-video-mode";
import { createConversationHref } from "@/app/(user)/create/create-conversation-navigation";
import { CREATIVE_UPLOAD_MAX_BYTES, isCreativeUploadMimeType } from "@/lib/creative-upload";
import { createAgentDraftFromHash } from "@/lib/create-agent-prompt";
import type { CreativeGenerationMode, CreativeGenerationPreferences } from "@/lib/creative-runtime-contract";
import { optimizePrompt } from "@/services/api/prompt-optimization";
import { listAgentSkills, type AgentSkillSummary } from "@/services/api/agent-skills";
import { useCreativeAgentModels } from "@/hooks/use-creative-agent-options";
import { cn } from "@/lib/utils";
import { useHomeActions } from "./home-actions";
import styles from "./home-workspace.module.css";

const PRESET_PROMPTS = ["生成一张科技城市概念图", "制作一段产品宣传视频", "整理一份品牌内容方案", "在画布里继续完善这个想法"] as const;

/**
 * The home surface is the single Agent entry point. It deliberately reuses
 * the production composer used by the Agent result surface; the home route
 * remains the single launch point for both input and conversation history.
 */
export function HomeAgentPanel() {
    const { message } = App.useApp();
    const router = useRouter();
    const { authenticated, startCreating } = useHomeActions();
    const inputRef = useRef<TextAreaRef>(null);
    const attachmentInputRef = useRef<HTMLInputElement>(null);
    const frameInputRef = useRef<HTMLInputElement>(null);
    const frameUploadRoleRef = useRef<FrameRole | undefined>(undefined);
    const promptValueRef = useRef("");
    const promptRevisionRef = useRef(0);
    const optimizingRef = useRef(false);
    const pendingConversationNavigationRef = useRef(false);
    const initialDraftRestoredRef = useRef(false);
    const [prompt, setPrompt] = useState("");
    const [optimizingPrompt, setOptimizingPrompt] = useState(false);
    const [skills, setSkills] = useState<AgentSkillSummary[]>([]);
    const [skillsLoading, setSkillsLoading] = useState(true);
    const [selectedSkillId, setSelectedSkillId] = useState<string>();
    const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
    const [smartPlanning, setSmartPlanning] = useState(true);
    const [creationMode, setCreationMode] = useState<"agent" | CreativeGenerationMode>("agent");
    const [generationPreferences, setGenerationPreferences] = useState<CreativeGenerationPreferences>({});
    const agent = useCreateAgent();
    const modelOptions = useCreativeAgentModels();
    const selectedSkill = skills.find((skill) => skill.id === selectedSkillId);
    const selectedModels = modelOptions.filter((model) => selectedModelIds.includes(model.id));

    useEffect(() => {
        let active = true;
        void listAgentSkills("all")
            .then((items) => {
                if (active) setSkills(items);
            })
            .catch(() => {
                if (active) setSkills([]);
            })
            .finally(() => {
                if (active) setSkillsLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!pendingConversationNavigationRef.current || !agent.conversationId) return;
        pendingConversationNavigationRef.current = false;
        router.push(createConversationHref(agent.conversationId));
    }, [agent.conversationId, router]);

    const updatePrompt = useCallback((value: string) => {
        promptValueRef.current = value;
        promptRevisionRef.current += 1;
        setPrompt(value);
    }, []);

    useEffect(() => {
        if (initialDraftRestoredRef.current) return;
        initialDraftRestoredRef.current = true;
        const incomingDraft = createAgentDraftFromHash(window.location.hash);
        if (!incomingDraft || (!incomingDraft.prompt && !incomingDraft.mode)) return;
        if (incomingDraft.prompt) updatePrompt(incomingDraft.prompt);
        if (incomingDraft.mode) {
            setCreationMode(incomingDraft.mode);
            setGenerationPreferences(incomingDraft.mode === "agent" ? {} : { mode: incomingDraft.mode });
        }
        router.replace("/", { scroll: false });
        window.requestAnimationFrame(() => inputRef.current?.focus());
        message.success(incomingDraft.prompt ? "已填入创作需求" : "已选择创作类型");
    }, [message, router, updatePrompt]);

    const uploadAttachments = async (files: File[]) => {
        if (!files.length) return [];
        const unsupported = files.find((file) => !isCreativeUploadMimeType(file.type));
        if (unsupported) {
            message.error(`${unsupported.name} 不是支持的图片、视频或音频格式`);
            return [];
        }
        const oversized = files.find((file) => file.size > CREATIVE_UPLOAD_MAX_BYTES);
        if (oversized) {
            message.error(`${oversized.name} 超过 20MB`);
            return [];
        }
        try {
            const items = await agent.uploadAttachments(files);
            if (items.length) message.success(`已添加 ${items.length} 份素材`);
            return items;
        } catch (error) {
            message.error(error instanceof Error ? error.message : "素材上传失败");
            return [];
        }
    };

    const optimizeCurrentPrompt = async () => {
        const source = promptValueRef.current.trim();
        if (!source || optimizingRef.current) return;
        const revision = promptRevisionRef.current;
        optimizingRef.current = true;
        setOptimizingPrompt(true);
        try {
            const optimized = await optimizePrompt({ requestId: `prompt-${crypto.randomUUID()}`, prompt: source, mode: creationMode });
            if (promptRevisionRef.current !== revision) {
                message.info("输入内容已变化，未覆盖当前提示词");
                return;
            }
            updatePrompt(optimized);
            window.requestAnimationFrame(() => inputRef.current?.focus());
            message.success("提示词已优化");
        } catch (error) {
            message.error(error instanceof Error ? error.message : "提示词优化失败");
        } finally {
            optimizingRef.current = false;
            setOptimizingPrompt(false);
        }
    };

    const submit = async () => {
        if (!prompt.trim()) {
            message.warning("请先描述你的创作需求");
            inputRef.current?.focus();
            return;
        }
        if (!authenticated) {
            startCreating(prompt, creationMode);
            return;
        }
        if (!smartPlanning && !selectedModelIds.length) {
            message.warning("请选择至少一个模型，或重新开启智能规划");
            return;
        }
        const videoPreference = generationPreferences.video;
        const videoFrameModeActive = shouldShowVideoFrameControls(creationMode, generationPreferences);
        if (videoFrameModeActive && videoPreference?.referenceMode === "first_frame" && !videoPreference.firstFrameAssetId) {
            message.warning("请先选择视频首帧图片");
            return;
        }
        if (videoFrameModeActive && videoPreference?.referenceMode === "first_last" && (!videoPreference.firstFrameAssetId || !videoPreference.lastFrameAssetId)) {
            message.warning("请先同时选择视频首帧和尾帧图片");
            return;
        }
        const preferences = { ...generationPreferences, ...(creationMode !== "agent" ? { mode: creationMode } : {}) };
        pendingConversationNavigationRef.current = true;
        const started = await agent.submit(prompt, {
            publicPrompt: prompt,
            assetIds: agent.selectedAssetIds,
            skillIds: selectedSkillId ? [selectedSkillId] : [],
            ...(!smartPlanning && selectedModelIds.length ? { modelIds: selectedModelIds } : {}),
            ...(Object.keys(preferences).length ? { preferences } : {}),
        });
        if (started) {
            updatePrompt("");
            setSelectedSkillId(undefined);
            setGenerationPreferences((current) => (current.video ? { ...current, video: { ...current.video, firstFrameAssetId: undefined, lastFrameAssetId: undefined } } : current));
        } else {
            pendingConversationNavigationRef.current = false;
        }
    };

    const toggleModel = (model: (typeof modelOptions)[number]) => {
        setSelectedModelIds((current) => {
            const next = current.includes(model.id) ? current.filter((id) => id !== model.id) : [...current, model.id];
            setSmartPlanning(next.length === 0);
            return next;
        });
        window.requestAnimationFrame(() => inputRef.current?.focus());
    };

    const changeCreationMode = (mode: "agent" | CreativeGenerationMode) => {
        setCreationMode(mode);
        setGenerationPreferences((current) => {
            const automaticPreferences = { ...current };
            delete automaticPreferences.mode;
            const next: CreativeGenerationPreferences = mode === "agent" ? automaticPreferences : { ...current, mode };
            if (mode === "video" || !next.video) return next;
            return { ...next, video: { ...next.video, referenceMode: "reference", firstFrameAssetId: undefined, lastFrameAssetId: undefined } };
        });
        setSelectedModelIds([]);
        setSmartPlanning(true);
    };

    const changeGenerationCapability = (capability: CreativeGenerationMode) => {
        setGenerationPreferences((current) => {
            const next = { ...current, mode: capability };
            if (capability === "video" || !current.video) return next;
            return { ...next, video: { ...current.video, referenceMode: "reference", firstFrameAssetId: undefined, lastFrameAssetId: undefined } };
        });
    };

    const changeGenerationPreference = (capability: "image" | "video" | "audio", patch: Record<string, string | number | boolean>) => {
        setGenerationPreferences((current) => {
            const activePreferences = applyAgentGenerationCapability(creationMode, capability, current);
            if (capability !== "video") return { ...activePreferences, [capability]: { ...activePreferences[capability], ...patch } };
            const nextVideo = { ...activePreferences.video, ...patch };
            if (patch.referenceMode === "reference") return { ...activePreferences, video: { ...nextVideo, firstFrameAssetId: undefined, lastFrameAssetId: undefined } };
            if (patch.referenceMode === "first_frame") return { ...activePreferences, video: { ...nextVideo, lastFrameAssetId: undefined } };
            return { ...activePreferences, video: nextVideo };
        });
    };

    const selectVideoFrame = (role: FrameRole, assetId: string) => {
        const otherId = role === "first_frame" ? generationPreferences.video?.lastFrameAssetId : generationPreferences.video?.firstFrameAssetId;
        if (otherId === assetId) {
            message.warning("首帧和尾帧不能使用同一张图片");
            return;
        }
        setGenerationPreferences((current) => ({
            ...current,
            video: {
                ...(current.video || {}),
                referenceMode: role === "last_frame" ? "first_last" : current.video?.referenceMode === "first_last" ? "first_last" : "first_frame",
                ...(role === "first_frame" ? { firstFrameAssetId: assetId } : { lastFrameAssetId: assetId }),
            },
        }));
    };

    const removeVideoFrame = (role: FrameRole) => {
        setGenerationPreferences((current) => (current.video ? { ...current, video: { ...current.video, ...(role === "first_frame" ? { firstFrameAssetId: undefined } : { lastFrameAssetId: undefined }) } } : current));
    };

    return (
        <div data-testid="home-agent-composer" className="w-full">
            <CreativeComposer
                inputRef={inputRef}
                value={prompt}
                busy={agent.sending}
                optimizing={optimizingPrompt}
                onChange={updatePrompt}
                onOptimize={() => void optimizeCurrentPrompt()}
                onSubmit={() => void submit()}
                onCancel={() => void agent.cancel().catch((error) => message.error(error instanceof Error ? error.message : "停止任务失败"))}
                attachments={agent.selectedAssets}
                referenceAssets={agent.assets}
                selectedAssetIds={agent.selectedAssetIds}
                skills={skills}
                skillsLoading={skillsLoading}
                selectedSkill={selectedSkill}
                models={modelOptions}
                selectedModels={selectedModels}
                smartPlanning={smartPlanning}
                creationMode={creationMode}
                generationPreferences={generationPreferences}
                uploading={agent.uploading}
                onRemoveAttachment={agent.removeAttachment}
                onReferenceAsset={agent.selectAsset}
                onSelectSkill={(skill) => {
                    setSelectedSkillId(skill.id);
                    window.requestAnimationFrame(() => inputRef.current?.focus());
                }}
                onRemoveSkill={() => setSelectedSkillId(undefined)}
                onToggleModel={toggleModel}
                onClearModels={() => {
                    setSelectedModelIds([]);
                    setSmartPlanning(true);
                }}
                onToggleSmartPlanning={() => {
                    setSmartPlanning((enabled) => {
                        if (!enabled) setSelectedModelIds([]);
                        return !enabled;
                    });
                }}
                onChangeCreationMode={changeCreationMode}
                onChangeGenerationCapability={changeGenerationCapability}
                onChangeGenerationPreference={changeGenerationPreference}
                onSelectVideoFrame={selectVideoFrame}
                onUploadVideoFrame={(role) => {
                    frameUploadRoleRef.current = role;
                    frameInputRef.current?.click();
                }}
                onRemoveVideoFrame={removeVideoFrame}
                onAttachment={() => attachmentInputRef.current?.click()}
                onPasteImages={(files) => void uploadAttachments(files)}
                centered
            />
            <div className={styles.presetRail} aria-label="预设内容">
                <span className={styles.presetLabel}>
                    <i aria-hidden="true" />
                    预设灵感
                </span>
                <div className={styles.presetItems}>
                    {PRESET_PROMPTS.map((preset) => (
                        <button
                            key={preset}
                            type="button"
                            className={cn(styles.presetItem, prompt === preset && styles.presetItemActive)}
                            onClick={() => {
                                updatePrompt(preset);
                                window.requestAnimationFrame(() => inputRef.current?.focus());
                            }}
                        >
                            {preset}
                        </button>
                    ))}
                </div>
            </div>
            <input
                ref={attachmentInputRef}
                type="file"
                multiple
                accept="image/*,video/*,audio/*"
                className="hidden"
                onChange={(event) => {
                    const files = Array.from(event.target.files || []);
                    event.target.value = "";
                    void uploadAttachments(files);
                }}
            />
            <input
                ref={frameInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                    const role = frameUploadRoleRef.current;
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (!role || !file) return;
                    void uploadAttachments([file]).then((items) => {
                        const image = items.find((asset) => asset.type === "image");
                        if (image) selectVideoFrame(role, image.id);
                    });
                }}
            />
        </div>
    );
}

type FrameRole = "first_frame" | "last_frame";
