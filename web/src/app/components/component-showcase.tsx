"use client";

import { ArrowUpRight, Check, Code2, Gauge, Layers3, MousePointer2, Palette, RotateCcw, Sparkles, Waves } from "lucide-react";
import Link from "next/link";
import { useState, type ChangeEvent } from "react";

import {
    OceanAgentComposer,
    OceanBlurText,
    OceanCountUp,
    OceanGlassCard,
    OceanGlassSurface,
    OceanGradientText,
    OceanLogoLoop,
    OceanMagnetic,
    OceanReveal,
    OceanRotatingText,
    OceanShinyText,
    OceanSpotlight,
    OceanTilt,
    type OceanAgentMode,
    type OceanGlassMaterial,
} from "@/components/ocean";

import { ComponentCatalog } from "./component-catalog";
import styles from "./component-showcase.module.css";

const INITIAL_MATERIAL: OceanGlassMaterial = {
    blurAmount: 0.55,
    saturation: 112,
    chromaticAberration: 0.12,
    elasticity: 0.2,
};

const MATERIAL_FIELDS: ReadonlyArray<{
    key: keyof OceanGlassMaterial;
    label: string;
    description: string;
    min: number;
    max: number;
    step: number;
    format: (value: number) => string;
}> = [
    { key: "blurAmount", label: "Blur Amount", description: "背景柔化程度", min: 0, max: 1, step: 0.01, format: (value) => `${Math.round(value * 100)}%` },
    { key: "saturation", label: "Saturation", description: "颜色饱和度", min: 80, max: 140, step: 1, format: (value) => `${Math.round(value)}%` },
    { key: "chromaticAberration", label: "Chromatic Aberration", description: "边缘色散强度", min: 0, max: 1, step: 0.01, format: (value) => value.toFixed(2) },
    { key: "elasticity", label: "Elasticity", description: "指针弹性响应", min: 0, max: 1, step: 0.01, format: (value) => value.toFixed(2) },
];

const INVENTORY = [
    { name: "OceanGlassSurface", type: "Surface", detail: "React Bits GlassSurface 适配层" },
    { name: "OceanGlassCard", type: "Surface", detail: "统一 panel / card / control 容器" },
    { name: "OceanAgentComposer", type: "Composer", detail: "Agent、图片、视频、音频指令台" },
    { name: "MoltenMetal", type: "Background", detail: "React Bits OGL 液态流场" },
    { name: "OceanSpotlight", type: "Motion", detail: "低成本指针聚光层" },
    { name: "OceanTilt · Magnetic", type: "Motion", detail: "媒体倾斜与动作吸附" },
    { name: "OceanReveal · ShinyText · DiaTextReveal", type: "Motion", detail: "入场、装饰性流光与中性扫光" },
    { name: "OceanCountUp · RotatingText", type: "Motion", detail: "非账务摘要与副文案" },
    { name: "OceanGradientText · LogoLoop", type: "Motion", detail: "短标签与品牌模型条" },
] as const;

export function ComponentShowcase() {
    const [material, setMaterial] = useState(INITIAL_MATERIAL);
    const [distortion, setDistortion] = useState(false);
    const [prompt, setPrompt] = useState("");
    const [mode, setMode] = useState<OceanAgentMode>("agent");
    const [eventMessage, setEventMessage] = useState("等待组件事件");
    const [motionReplayKey, setMotionReplayKey] = useState(0);

    const updateMaterial = (key: keyof OceanGlassMaterial, event: ChangeEvent<HTMLInputElement>) => {
        const nextValue = Number(event.target.value);
        setMaterial((current) => ({ ...current, [key]: nextValue }));
    };

    const resetMaterial = () => {
        setMaterial(INITIAL_MATERIAL);
        setDistortion(false);
    };

    return (
        <main className={styles.root} data-ocean-showcase="true">
            <div className={styles.content}>
                <header className={styles.header}>
                    <div className={styles.headingCopy}>
                        <OceanReveal distance={12}>
                            <OceanShinyText className={styles.eyebrow} tone="quiet" speed={7}>
                                OCEANWAY COMPONENT LAB
                            </OceanShinyText>
                            <h1>
                                <OceanBlurText key={`showcase-title-${motionReplayKey}`} text="组件实验室" animateBy="letters" />
                            </h1>
                            <p>把材质、动效与多模态交互固化为可复用的 OceanWay 组件。</p>
                        </OceanReveal>
                    </div>
                    <Link href="/" className={styles.backLink}>
                        回到首页 <ArrowUpRight aria-hidden="true" />
                    </Link>
                </header>

                <section className={styles.heroGrid} aria-labelledby="showcase-material-title">
                    <OceanGlassCard as="section" variant="panel" className={styles.introCard}>
                        <div className={styles.sectionLabel}>
                            <span className={styles.labelIcon}>
                                <Layers3 aria-hidden="true" />
                            </span>
                            <span>
                                <small>FOUNDATION</small>
                                <strong id="showcase-material-title">Ocean Air 材质</strong>
                            </span>
                        </div>
                        <p>所有玻璃表面都从同一组 token 读取，避免不同页面出现不同的边框、阴影和透明度。</p>
                        <div className={styles.tokenRow}>
                            <TokenChip label="sRGB" value="稳定色彩" />
                            <TokenChip label="34px" value="基准模糊" />
                            <TokenChip label="1px" value="hairline" />
                        </div>
                        <div className={styles.statusLine}>
                            <span className={styles.statusDot} />
                            React Bits MoltenMetal · 单实例背景
                        </div>
                    </OceanGlassCard>

                    <OceanGlassSurface surfaceId="showcase-material" className={styles.materialPreview} material={material} enableDistortion={distortion} width="100%" height="100%" aria-label="实时玻璃材质预览">
                        <OceanSpotlight className={styles.previewSpotlight} spotlightColor="var(--ocean-air-spotlight)" radius={300}>
                            <div className={styles.previewContent}>
                                <div className={styles.previewOrb}>
                                    <Waves aria-hidden="true" />
                                </div>
                                <div>
                                    <small>LIVE MATERIAL PREVIEW</small>
                                    <strong>Liquid glass surface</strong>
                                    <p>移动指针，观察聚光与弹性如何叠加在同一层材质上。</p>
                                </div>
                                <div className={styles.previewValue}>
                                    {Math.round(material.blurAmount * 100)}
                                    <span>% blur</span>
                                </div>
                            </div>
                        </OceanSpotlight>
                    </OceanGlassSurface>
                </section>

                <section className={styles.workspaceGrid} aria-label="组件交互展示">
                    <OceanGlassCard as="section" variant="panel" className={styles.controlCard}>
                        <div className={styles.cardHeader}>
                            <div>
                                <span className={styles.cardEyebrow}>
                                    <Palette aria-hidden="true" /> MATERIAL TOKENS
                                </span>
                                <h2>材质参数</h2>
                            </div>
                            <button type="button" className={styles.resetButton} onClick={resetMaterial}>
                                <RotateCcw aria-hidden="true" /> 重置
                            </button>
                        </div>
                        <div className={styles.fields}>
                            {MATERIAL_FIELDS.map((field) => (
                                <label key={field.key} className={styles.field}>
                                    <span className={styles.fieldTopline}>
                                        <span>
                                            <strong>{field.label}</strong>
                                            <small>{field.description}</small>
                                        </span>
                                        <output>{field.format(material[field.key])}</output>
                                    </span>
                                    <input type="range" min={field.min} max={field.max} step={field.step} value={material[field.key]} onChange={(event) => updateMaterial(field.key, event)} />
                                </label>
                            ))}
                        </div>
                        <label className={styles.switchRow}>
                            <span>
                                <strong>SVG channel split</strong>
                                <small>仅用于局部焦点表面</small>
                            </span>
                            <input type="checkbox" checked={distortion} onChange={(event) => setDistortion(event.target.checked)} />
                            <span className={styles.switchVisual} aria-hidden="true" />
                        </label>
                    </OceanGlassCard>

                    <OceanGlassCard as="section" variant="panel" className={styles.motionCard}>
                        <div className={styles.cardHeader}>
                            <div>
                                <span className={styles.cardEyebrow}>
                                    <MousePointer2 aria-hidden="true" /> MOTION PRIMITIVES
                                </span>
                                <h2>动效试验场</h2>
                            </div>
                            <div className={styles.motionControls}>
                                <span className={styles.motionHint}>移动指针</span>
                                <button type="button" className={styles.motionReplay} aria-label="重播动效" onClick={() => setMotionReplayKey((value) => value + 1)}>
                                    <RotateCcw aria-hidden="true" /> 重播
                                </button>
                            </div>
                        </div>
                        <div className={styles.motionGrid}>
                            <OceanSpotlight key={`spotlight-${motionReplayKey}`} className={styles.motionTile}>
                                <div className={styles.motionTileInner}>
                                    <Sparkles aria-hidden="true" />
                                    <strong>Spotlight</strong>
                                    <small>径向聚光</small>
                                </div>
                            </OceanSpotlight>
                            <OceanTilt key={`tilt-${motionReplayKey}`} className={styles.motionTile}>
                                <div className={styles.motionTileInner}>
                                    <Layers3 aria-hidden="true" />
                                    <strong>Tilt</strong>
                                    <small>低幅倾斜</small>
                                </div>
                            </OceanTilt>
                            <OceanMagnetic key={`magnetic-${motionReplayKey}`} className={styles.motionTile}>
                                <div className={styles.motionTileInner}>
                                    <MousePointer2 aria-hidden="true" />
                                    <strong>Magnetic</strong>
                                    <small>动作吸附</small>
                                </div>
                            </OceanMagnetic>
                            <OceanReveal key={`reveal-${motionReplayKey}`} className={styles.motionTile} delay={120} distance={10}>
                                <div className={styles.motionTileInner}>
                                    <Gauge aria-hidden="true" />
                                    <strong>Reveal</strong>
                                    <small>进入视口</small>
                                </div>
                            </OceanReveal>
                        </div>
                        <div className={styles.shinyDemo}>
                            <OceanShinyText key={`shiny-${motionReplayKey}`} tone="quiet" speed={4.8}>
                                one material · many surfaces
                            </OceanShinyText>
                        </div>
                        <div className={styles.bitsMiniRow} role="group" aria-label="React Bits 轻量动效">
                            <OceanGradientText key={`gradient-${motionReplayKey}`}>OCEAN AIR</OceanGradientText>
                            <OceanRotatingText key={`rotating-${motionReplayKey}`} items={["短文案", "轻动效", "静态可读"]} />
                            <span className={styles.bitsMetric}>
                                <OceanCountUp key={`count-${motionReplayKey}`} to={24} /> assets
                            </span>
                            <OceanLogoLoop key={`logo-${motionReplayKey}`} items={["OceanWay", "VOZEB", "Creative Space"]} aria-label="品牌条预览" />
                        </div>
                    </OceanGlassCard>
                </section>

                <section className={styles.composerSection} aria-labelledby="showcase-composer-title">
                    <div className={styles.sectionHeading}>
                        <div>
                            <span className={styles.cardEyebrow}>
                                <Sparkles aria-hidden="true" /> COMPOSER
                            </span>
                            <h2 id="showcase-composer-title">多模态 Agent 指令台</h2>
                        </div>
                        <span className={styles.eventMessage} role="status">
                            {eventMessage}
                        </span>
                    </div>
                    <OceanAgentComposer
                        value={prompt}
                        mode={mode}
                        onChange={setPrompt}
                        onModeChange={setMode}
                        onSubmit={(value, nextMode) => setEventMessage(`已触发 ${nextMode} · ${value.slice(0, 18)}${value.length > 18 ? "…" : ""}`)}
                        onAddReference={() => setEventMessage("已触发素材引用入口")}
                        material={{ ...material, elasticity: Math.min(material.elasticity, 0.35) }}
                        className={styles.composer}
                        surfaceId="showcase-composer"
                        aria-label="组件实验室 Agent 指令台"
                    />
                </section>

                <section className={styles.inventorySection} aria-labelledby="showcase-inventory-title">
                    <div className={styles.sectionHeading}>
                        <div>
                            <span className={styles.cardEyebrow}>
                                <Code2 aria-hidden="true" /> REUSABLE API
                            </span>
                            <h2 id="showcase-inventory-title">可复用组件清单</h2>
                        </div>
                        <code>import &#123; ... &#125; from &quot;@/components/ocean&quot;</code>
                    </div>
                    <div className={styles.inventoryGrid}>
                        {INVENTORY.map((item) => (
                            <OceanGlassCard key={item.name} variant="card" interactive className={styles.inventoryItem}>
                                <span className={styles.inventoryCheck}>
                                    <Check aria-hidden="true" />
                                </span>
                                <span className={styles.inventoryCopy}>
                                    <strong>{item.name}</strong>
                                    <small>{item.detail}</small>
                                </span>
                                <span className={styles.inventoryType}>{item.type}</span>
                            </OceanGlassCard>
                        ))}
                    </div>
                </section>

                <ComponentCatalog />
            </div>
        </main>
    );
}

function TokenChip({ label, value }: { label: string; value: string }) {
    return (
        <span className={styles.tokenChip}>
            <strong>{label}</strong>
            <small>{value}</small>
        </span>
    );
}
