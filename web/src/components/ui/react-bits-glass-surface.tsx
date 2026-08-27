"use client";

/*
 * Adapted from React Bits' GlassSurface component:
 * https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Components/GlassSurface/GlassSurface.tsx
 *
 * React Bits components are intentionally copied into the application rather
 * than imported as a library. Keep the upstream license notice in
 * THIRD_PARTY_NOTICES.md.
 */

import { forwardRef, useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

import styles from "./react-bits-glass-surface.module.css";

type Channel = "R" | "G" | "B";

export type ReactBitsGlassSurfaceProps = Omit<HTMLAttributes<HTMLDivElement>, "className" | "style"> & {
    children?: ReactNode;
    width?: number | string;
    height?: number | string;
    borderRadius?: number;
    borderWidth?: number;
    brightness?: number;
    opacity?: number;
    blur?: number;
    displace?: number;
    backgroundOpacity?: number;
    saturation?: number;
    distortionScale?: number;
    redOffset?: number;
    greenOffset?: number;
    blueOffset?: number;
    xChannel?: Channel;
    yChannel?: Channel;
    mixBlendMode?: CSSProperties["mixBlendMode"];
    /**
     * SVG displacement is opt-in at the surface boundary. The CSS path is
     * the stable baseline for Safari/Firefox and for large translucent panels;
     * callers can enable the React Bits channel split when it is appropriate.
     */
    enableSvgDistortion?: boolean;
    className?: string;
    style?: CSSProperties;
};

export const ReactBitsGlassSurface = forwardRef<HTMLDivElement, ReactBitsGlassSurfaceProps>(function ReactBitsGlassSurface(
    {
        children,
        width = "100%",
        height = "100%",
        borderRadius = 28,
        borderWidth = 0.04,
        brightness = 100,
        opacity = 0.84,
        blur = 20,
        displace = 0,
        backgroundOpacity = 0.16,
        saturation = 1.12,
        distortionScale = -28,
        redOffset = 0,
        greenOffset = 2,
        blueOffset = 4,
        xChannel = "R",
        yChannel = "G",
        mixBlendMode = "screen",
        enableSvgDistortion = true,
        className,
        style,
        ...rest
    },
    forwardedRef,
) {
    const uniqueId = useId().replace(/:/g, "-");
    const filterId = `ocean-glass-filter-${uniqueId}`;
    const redGradientId = `ocean-glass-red-${uniqueId}`;
    const blueGradientId = `ocean-glass-blue-${uniqueId}`;
    const [svgSupported, setSvgSupported] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const feImageRef = useRef<SVGFEImageElement>(null);
    const redChannelRef = useRef<SVGFEDisplacementMapElement>(null);
    const greenChannelRef = useRef<SVGFEDisplacementMapElement>(null);
    const blueChannelRef = useRef<SVGFEDisplacementMapElement>(null);
    const gaussianBlurRef = useRef<SVGFEGaussianBlurElement>(null);

    useEffect(() => {
        if (!enableSvgDistortion) return;

        const updateDisplacementMap = () => {
            const rect = containerRef.current?.getBoundingClientRect();
            const actualWidth = rect?.width || 400;
            const actualHeight = rect?.height || 200;
            const edgeSize = Math.min(actualWidth, actualHeight) * (borderWidth * 0.5);
            const svgContent = `<svg viewBox="0 0 ${actualWidth} ${actualHeight}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${redGradientId}" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="red"/></linearGradient><linearGradient id="${blueGradientId}" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="blue"/></linearGradient></defs><rect width="${actualWidth}" height="${actualHeight}" fill="black"/><rect width="${actualWidth}" height="${actualHeight}" rx="${borderRadius}" fill="url(#${redGradientId})"/><rect width="${actualWidth}" height="${actualHeight}" rx="${borderRadius}" fill="url(#${blueGradientId})" style="mix-blend-mode:${mixBlendMode}"/><rect x="${edgeSize}" y="${edgeSize}" width="${Math.max(0, actualWidth - edgeSize * 2)}" height="${Math.max(0, actualHeight - edgeSize * 2)}" rx="${borderRadius}" fill="hsl(0 0% ${brightness}% / ${opacity})" style="filter:blur(${blur}px)"/></svg>`;
            feImageRef.current?.setAttribute("href", `data:image/svg+xml,${encodeURIComponent(svgContent)}`);
        };

        updateDisplacementMap();
        const channels: Array<{ ref: typeof redChannelRef; offset: number }> = [
            { ref: redChannelRef, offset: redOffset },
            { ref: greenChannelRef, offset: greenOffset },
            { ref: blueChannelRef, offset: blueOffset },
        ];
        channels.forEach(({ ref, offset }) => {
            ref.current?.setAttribute("scale", String(distortionScale + Number(offset)));
            ref.current?.setAttribute("xChannelSelector", xChannel);
            ref.current?.setAttribute("yChannelSelector", yChannel);
        });
        gaussianBlurRef.current?.setAttribute("stdDeviation", String(displace));

        let frame = 0;
        const resizeObserver =
            typeof ResizeObserver === "function"
                ? new ResizeObserver(() => {
                      if (frame) window.cancelAnimationFrame(frame);
                      frame = window.requestAnimationFrame(() => {
                          frame = 0;
                          updateDisplacementMap();
                      });
                  })
                : null;
        if (containerRef.current) resizeObserver?.observe(containerRef.current);

        return () => {
            if (frame) window.cancelAnimationFrame(frame);
            resizeObserver?.disconnect();
        };
    }, [blueGradientId, blueOffset, blur, borderRadius, borderWidth, brightness, displace, distortionScale, enableSvgDistortion, greenOffset, mixBlendMode, opacity, redGradientId, redOffset, xChannel, yChannel]);

    useEffect(() => {
        if (!enableSvgDistortion) {
            setSvgSupported(false);
            return;
        }
        setSvgSupported(supportsSvgFilters(filterId));
    }, [enableSvgDistortion, filterId]);

    const setContainerRef = (node: HTMLDivElement | null) => {
        containerRef.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
    };

    const useSvgDistortion = svgSupported && enableSvgDistortion;
    const containerStyle = {
        ...style,
        width: typeof width === "number" ? `${width}px` : width,
        height: typeof height === "number" ? `${height}px` : height,
        borderRadius: `${borderRadius}px`,
        // Keep the upstream API's 0..1 value, but expose it as a percentage
        // so the Ocean Air color-mix remains valid across light/dark themes.
        "--glass-frost": `${Math.max(0, Math.min(1, backgroundOpacity)) * 100}%`,
        "--glass-blur": `${Math.max(0, blur)}px`,
        "--glass-saturation": String(saturation),
        "--glass-brightness": `${Math.max(0, brightness)}%`,
        "--filter-id": `url(#${filterId})`,
    } as CSSProperties;

    return (
        <div
            {...rest}
            ref={setContainerRef}
            className={[styles.surface, useSvgDistortion ? styles.svg : styles.fallback, className].filter(Boolean).join(" ")}
            style={containerStyle}
            data-react-bits-glass-surface="true"
            data-react-bits-glass-mode={useSvgDistortion ? "svg" : "css"}
        >
            {enableSvgDistortion ? (
                <svg className={styles.filter} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <filter id={filterId} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
                            <feImage ref={feImageRef} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map" />
                            <feDisplacementMap ref={redChannelRef} in="SourceGraphic" in2="map" result="dispRed" />
                            <feColorMatrix in="dispRed" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="red" />
                            <feDisplacementMap ref={greenChannelRef} in="SourceGraphic" in2="map" result="dispGreen" />
                            <feColorMatrix in="dispGreen" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="green" />
                            <feDisplacementMap ref={blueChannelRef} in="SourceGraphic" in2="map" result="dispBlue" />
                            <feColorMatrix in="dispBlue" type="matrix" values="0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 0 0 1 0" result="blue" />
                            <feBlend in="red" in2="green" mode="screen" result="rg" />
                            <feBlend in="rg" in2="blue" mode="screen" result="output" />
                            <feGaussianBlur ref={gaussianBlurRef} in="output" stdDeviation="0" />
                        </filter>
                    </defs>
                </svg>
            ) : null}
            <div className={styles.content}>{children}</div>
        </div>
    );
});

function supportsSvgFilters(filterId: string) {
    if (typeof window === "undefined" || typeof document === "undefined") return false;
    const userAgent = navigator.userAgent;
    if (/Safari/.test(userAgent) && !/Chrome/.test(userAgent)) return false;
    if (/Firefox/.test(userAgent)) return false;
    const probe = document.createElement("div");
    probe.style.backdropFilter = `url(#${filterId})`;
    return probe.style.backdropFilter !== "";
}
