"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import styles from "./ocean-blur-text.module.css";

export type OceanBlurTextProps = Omit<HTMLMotionProps<"span">, "children"> & {
    text: string;
    animateBy?: "words" | "letters";
    direction?: "top" | "bottom";
    delay?: number;
    threshold?: number;
    disabled?: boolean;
    onAnimationComplete?: () => void;
};

/**
 * Ocean token adaptation of React Bits BlurText. It is intentionally limited
 * to short headings and keeps an unanimated accessible text node for
 * assistive technology.
 */
export function OceanBlurText({ text, animateBy = "words", direction = "bottom", delay = 55, threshold = 0.1, disabled = false, className, onAnimationComplete, ...props }: OceanBlurTextProps) {
    const rootRef = useRef<HTMLSpanElement>(null);
    const [inView, setInView] = useState(disabled);
    const [mounted, setMounted] = useState(false);
    const reducedMotion = useReducedMotion();
    const [reducedTransparency, setReducedTransparency] = useState(false);
    const [forcedColors, setForcedColors] = useState(false);
    const segments = useMemo(() => splitText(text, animateBy), [animateBy, text]);

    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
        const query = window.matchMedia("(prefers-reduced-transparency: reduce)");
        const forcedColorsQuery = window.matchMedia("(forced-colors: active)");
        const sync = () => {
            setReducedTransparency(query.matches);
            setForcedColors(forcedColorsQuery.matches);
        };
        sync();
        query.addEventListener?.("change", sync);
        forcedColorsQuery.addEventListener?.("change", sync);
        return () => {
            query.removeEventListener?.("change", sync);
            forcedColorsQuery.removeEventListener?.("change", sync);
        };
    }, []);

    const reducedVisuals = Boolean(reducedMotion || reducedTransparency || forcedColors);

    useEffect(() => {
        setMounted(true);
        if (disabled || reducedVisuals || typeof IntersectionObserver === "undefined") {
            setInView(true);
            return;
        }
        const element = rootRef.current;
        if (!element) return;
        const safeThreshold = Number.isFinite(threshold) ? Math.min(1, Math.max(0, threshold)) : 0.1;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setInView(true);
                    observer.disconnect();
                }
            },
            { threshold: safeThreshold },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [disabled, reducedVisuals, threshold]);

    const safeDelay = Number.isFinite(delay) ? Math.max(0, Math.min(1200, delay)) : 55;
    const animate = disabled || reducedVisuals || !mounted ? undefined : inView ? "visible" : "hidden";
    const initial = disabled || reducedVisuals || !mounted ? false : "hidden";

    return (
        <motion.span {...props} ref={rootRef} className={[styles.root, className].filter(Boolean).join(" ")} data-ocean-motion="blur-text">
            <span className={styles.srOnly}>{text}</span>
            {segments.map((segment, index) => (
                <motion.span
                    key={`${segment}-${index}`}
                    className={styles.segment}
                    aria-hidden="true"
                    initial={initial}
                    animate={animate}
                    variants={{
                        hidden: { filter: "blur(9px)", opacity: 0, y: direction === "top" ? -14 : 14 },
                        visible: { filter: "blur(0px)", opacity: 1, y: 0 },
                    }}
                    transition={{ duration: 0.62, delay: (index * safeDelay) / 1000, ease: [0.16, 1, 0.3, 1] }}
                    onAnimationComplete={index === segments.length - 1 && animate === "visible" ? onAnimationComplete : undefined}
                >
                    {segment}
                    {animateBy === "words" && index < segments.length - 1 ? " " : null}
                </motion.span>
            ))}
        </motion.span>
    );
}

function splitText(text: string, animateBy: "words" | "letters"): ReactNode[] {
    if (animateBy === "words") return text.trim().split(/\s+/).filter(Boolean);
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
        const Segmenter = Intl.Segmenter;
        return Array.from(new Segmenter(undefined, { granularity: "grapheme" }).segment(text), (part) => part.segment);
    }
    return Array.from(text);
}
