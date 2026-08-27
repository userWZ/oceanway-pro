"use client";

import { useEffect, useState, type CSSProperties, type HTMLAttributes } from "react";

import styles from "./ocean-logo-loop.module.css";

export type OceanLogoLoopProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    items: readonly string[];
    gap?: number;
    durationSeconds?: number;
    disabled?: boolean;
};

/** CSS-only LogoLoop adaptation for model/provider or brand strips; duplicate items are hidden from AT. */
export function OceanLogoLoop({ items, gap = 28, durationSeconds = 28, disabled = false, className, style, "aria-label": ariaLabel, ...props }: OceanLogoLoopProps) {
    const safeItems = items.filter(Boolean).slice(0, 20);
    const safeGap = Number.isFinite(gap) ? Math.max(12, Math.min(72, gap)) : 28;
    const safeDuration = Number.isFinite(durationSeconds) ? Math.max(12, Math.min(90, durationSeconds)) : 28;
    const [pageVisible, setPageVisible] = useState(true);

    useEffect(() => {
        const sync = () => setPageVisible(document.visibilityState === "visible");
        sync();
        document.addEventListener("visibilitychange", sync);
        return () => document.removeEventListener("visibilitychange", sync);
    }, []);

    const effectDisabled = disabled || !pageVisible;
    return (
        <div
            {...props}
            className={[styles.root, className].filter(Boolean).join(" ")}
            style={{ ...style, "--ocean-logo-loop-gap": `${safeGap}px`, "--ocean-logo-loop-speed": `${safeDuration}s` } as CSSProperties}
            role={props.role ?? "group"}
            aria-label={ariaLabel ?? (props["aria-labelledby"] ? undefined : "品牌与模型")}
            data-ocean-motion="logo-loop"
            data-ocean-effect-disabled={effectDisabled ? "true" : "false"}
            data-ocean-page-visible={pageVisible ? "true" : "false"}
        >
            <span className={styles.srOnly}>{safeItems.join("、")}</span>
            <div className={styles.viewport}>
                <div className={styles.track} style={effectDisabled ? { animation: "none", transform: "none" } : undefined}>
                    <div className={styles.set} aria-hidden="true">
                        {safeItems.map((item, index) => (
                            <span className={styles.item} key={`primary-${index}`}>
                                {item}
                            </span>
                        ))}
                    </div>
                    <div className={styles.set} aria-hidden="true">
                        {safeItems.map((item, index) => (
                            <span className={styles.item} key={`duplicate-${index}`}>
                                {item}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
