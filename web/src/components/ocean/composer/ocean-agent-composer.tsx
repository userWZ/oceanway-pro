"use client";

import { ArrowUp, AudioLines, Image as ImageIcon, Paperclip, Sparkles, Video, type LucideIcon } from "lucide-react";
import { forwardRef, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from "react";

import { OceanGlassSurface } from "../surfaces/ocean-glass-surface";
import type { OceanGlassMaterial } from "../../layout/ocean-liquid-glass-material";
import { OceanClickSpark } from "../motion/ocean-click-spark";
import { OceanReveal } from "../motion/ocean-reveal";
import { OceanSpotlight } from "../motion/ocean-spotlight";
import type { CreateAgentMode } from "@/lib/create-agent-prompt";

import styles from "./ocean-agent-composer.module.css";

/** Keep the reusable UI mode union aligned with the existing create flow. */
export type OceanAgentMode = CreateAgentMode;

export type OceanAgentModeOption = {
    id: OceanAgentMode;
    label: string;
    description: string;
    icon: LucideIcon;
};

export const OCEAN_AGENT_MODE_OPTIONS: readonly OceanAgentModeOption[] = [
    { id: "agent", label: "智能模式", description: "自动拆解需求并匹配创作能力", icon: Sparkles },
    { id: "image", label: "AI 绘图", description: "生成、改绘与视觉探索", icon: ImageIcon },
    { id: "video", label: "AI 视频", description: "从脚本到动态镜头", icon: Video },
    { id: "audio", label: "AI 音频", description: "旁白、配音与声音内容", icon: AudioLines },
];

export const OCEAN_AGENT_EXAMPLES: Readonly<Record<OceanAgentMode, readonly string[]>> = {
    agent: ["把零散灵感整理成一套创作方案", "生成一张科幻城市概念图", "制作一段产品宣传视频", "在画布里继续完善这个想法"],
    image: ["生成电影感的未来城市概念图", "为美妆新品制作竖版宣传海报", "为电商产品生成详情页", "把参考图改成清透夏日广告"],
    video: ["制作一段 10 秒新品发布短片", "生成竖屏咖啡品牌氛围广告", "让镜头缓慢向前推进", "制作一段产品功能演示视频"],
    audio: ["生成温暖自然的品牌介绍旁白", "制作沉稳的发布会开场音频", "将文案转换为轻快女声配音", "为短片生成自然男声旁白"],
};

export type OceanAgentComposerProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "className" | "style" | "onChange" | "onSubmit"> & {
    children?: ReactNode;
    value?: string;
    defaultValue?: string;
    mode?: OceanAgentMode;
    defaultMode?: OceanAgentMode;
    onChange?: (value: string) => void;
    onModeChange?: (mode: OceanAgentMode) => void;
    onSubmit?: (prompt: string, mode: OceanAgentMode) => void;
    onAddReference?: () => void;
    examples?: Partial<Record<OceanAgentMode, readonly string[]>>;
    modeOptions?: readonly OceanAgentModeOption[];
    placeholder?: string;
    maxLength?: number;
    disabled?: boolean;
    busy?: boolean;
    textareaId?: string;
    surfaceId?: string;
    material?: Partial<OceanGlassMaterial>;
    enableDistortion?: boolean;
    width?: number | string;
    height?: number | string;
    borderRadius?: number;
    className?: string;
    style?: CSSProperties;
};

/**
 * Shared OceanWay command surface. It owns prompt/mode interaction only;
 * callers decide what an operation means and how it is billed or routed.
 */
export const OceanAgentComposer = forwardRef<HTMLTextAreaElement, OceanAgentComposerProps>(function OceanAgentComposer(
    {
        children,
        value,
        defaultValue = "",
        mode,
        defaultMode = "agent",
        onChange,
        onModeChange,
        onSubmit,
        onAddReference,
        examples,
        modeOptions = OCEAN_AGENT_MODE_OPTIONS,
        placeholder = "输入你的创作想法、脚本或画面要求",
        maxLength = 4000,
        disabled = false,
        busy = false,
        textareaId,
        surfaceId = "agent",
        material,
        enableDistortion = false,
        width = "100%",
        height = "auto",
        borderRadius = 30,
        className,
        style,
        ...props
    },
    forwardedRef,
) {
    const generatedId = useId();
    const internalTextareaRef = useRef<HTMLTextAreaElement>(null);
    const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
    const [uncontrolledMode, setUncontrolledMode] = useState<OceanAgentMode>(defaultMode);
    const resolvedMaxLength = Number.isFinite(maxLength) ? Math.max(1, Math.floor(maxLength)) : 4000;
    const prompt = value ?? uncontrolledValue;
    const activeMode = mode ?? uncontrolledMode;
    const selectedMode = modeOptions.find((item) => item.id === activeMode) ?? modeOptions[0] ?? OCEAN_AGENT_MODE_OPTIONS[0];
    const activeExamples = examples?.[activeMode] ?? OCEAN_AGENT_EXAMPLES[activeMode];
    const resolvedTextareaId = textareaId ?? `ocean-agent-prompt-${generatedId.replace(/:/g, "-")}`;

    const setTextareaRef = (node: HTMLTextAreaElement | null) => {
        internalTextareaRef.current = node;
        assignRef(forwardedRef, node);
    };

    const updateValue = (nextValue: string) => {
        if (value === undefined) setUncontrolledValue(nextValue);
        onChange?.(nextValue);
    };

    const updateMode = (nextMode: OceanAgentMode) => {
        if (mode === undefined) setUncontrolledMode(nextMode);
        onModeChange?.(nextMode);
    };

    const submit = () => {
        if (disabled || busy) return;
        if (!prompt.trim()) {
            internalTextareaRef.current?.focus();
            return;
        }
        onSubmit?.(prompt, activeMode);
    };

    return (
        <OceanGlassSurface
            {...props}
            width={width}
            height={height}
            borderRadius={borderRadius}
            material={material}
            enableDistortion={enableDistortion}
            surfaceId={surfaceId}
            className={[styles.surface, className].filter(Boolean).join(" ")}
            style={style}
            data-mode={activeMode}
            data-ocean-agent-state={busy ? "busy" : disabled ? "disabled" : "ready"}
            aria-busy={busy || undefined}
        >
            <section className={styles.content} aria-label="Agent 指令台内容">
                <OceanReveal className={styles.headingReveal} distance={10} disabled={disabled}>
                    <div className={styles.heading}>
                        <span className={styles.identity}>
                            <span className={styles.glyph}>
                                <Sparkles aria-hidden="true" />
                            </span>
                            <span className={styles.identityCopy}>
                                <strong>Agent 指令台</strong>
                                <small>{selectedMode.description}</small>
                            </span>
                        </span>
                        <span className={styles.status}>
                            <i aria-hidden="true" />
                            {busy ? "处理中" : "智能路由"}
                        </span>
                    </div>
                </OceanReveal>

                <OceanSpotlight className={styles.spotlight} spotlightColor="var(--ocean-air-spotlight)" radius={340} intensity={0.72} disabled={disabled || busy}>
                    <div className={styles.composer}>
                        <div className={styles.promptRow}>
                            <label htmlFor={resolvedTextareaId} className={styles.srOnly}>
                                描述你想创作的内容
                            </label>
                            <textarea
                                ref={setTextareaRef}
                                id={resolvedTextareaId}
                                value={prompt}
                                maxLength={resolvedMaxLength}
                                disabled={disabled || busy}
                                onChange={(event) => updateValue(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.nativeEvent.isComposing || event.shiftKey || event.key !== "Enter") return;
                                    event.preventDefault();
                                    submit();
                                }}
                                placeholder={placeholder}
                                rows={3}
                            />
                            <span className={styles.promptHint}>{prompt ? `${prompt.length} / ${resolvedMaxLength}` : "Enter 发送 · Shift + Enter 换行"}</span>
                        </div>

                        {activeExamples.length ? (
                            <div className={styles.examples} aria-label="示例提示词">
                                {activeExamples.map((example) => (
                                    <button key={example} type="button" disabled={disabled || busy} onClick={() => updateValue(example)}>
                                        {example}
                                    </button>
                                ))}
                            </div>
                        ) : null}

                        <div className={styles.footer}>
                            <div className={styles.modeBar} role="group" aria-label="创作模式">
                                {modeOptions.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <button key={item.id} type="button" disabled={disabled || busy} className={activeMode === item.id ? styles.modeActive : undefined} onClick={() => updateMode(item.id)} aria-pressed={activeMode === item.id}>
                                            <span className={styles.modeIcon}>
                                                <Icon aria-hidden="true" />
                                            </span>
                                            <span>{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            <div className={styles.actions}>
                                <button type="button" className={styles.reference} disabled={disabled || busy} onClick={onAddReference} aria-label="从素材库添加参考" title="从素材库添加参考">
                                    <Paperclip aria-hidden="true" />
                                    <span>添加参考</span>
                                </button>
                                <OceanClickSpark className={styles.clickSpark} disabled={disabled || busy}>
                                    <button type="button" className={styles.send} data-ready={prompt.trim() ? "true" : "false"} disabled={disabled || busy} onClick={submit} aria-label={busy ? "处理中" : "开始创作"} title={busy ? "处理中" : "开始创作"}>
                                        <ArrowUp aria-hidden="true" />
                                    </button>
                                </OceanClickSpark>
                            </div>
                        </div>
                    </div>
                </OceanSpotlight>
                {children}
            </section>
        </OceanGlassSurface>
    );
});

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
    if (typeof ref === "function") ref(value);
    else if (ref) ref.current = value;
}
