"use client";

import { useEffect, useRef, type Ref } from "react";

import { oceanAirPalette } from "@/lib/ocean-air-theme";

import styles from "./ocean-ambient-background.module.css";

type OglRenderer = import("ogl").Renderer;
type OglProgram = import("ogl").Program;
type OglMesh = import("ogl").Mesh;

export type OceanAmbientBackgroundProps = {
    canvasRef?: Ref<HTMLCanvasElement>;
    className?: string;
    speed?: number;
    intensity?: number;
    scale?: number;
    enablePointer?: boolean;
    paused?: boolean;
};

type OceanAmbientContextFallbackReason = "lost" | "restored";

/**
 * Keep the context-loss transition independently testable. A restored
 * context deliberately stays on the CSS fallback for the lifetime of this
 * mount; remounting is the only path that can allocate a fresh renderer.
 */
export function observeOceanAmbientContextLoss(target: EventTarget, onFallback: (reason: OceanAmbientContextFallbackReason) => void) {
    let state: "available" | OceanAmbientContextFallbackReason = "available";
    const handleContextLost = (event: Event) => {
        event.preventDefault();
        if (state !== "available") return;
        state = "lost";
        onFallback("lost");
    };
    const handleContextRestored = () => {
        if (state !== "lost") return;
        state = "restored";
        onFallback("restored");
    };

    target.addEventListener("webglcontextlost", handleContextLost, { passive: false });
    target.addEventListener("webglcontextrestored", handleContextRestored);

    return () => {
        target.removeEventListener("webglcontextlost", handleContextLost);
        target.removeEventListener("webglcontextrestored", handleContextRestored);
    };
}

const VERTEX_SHADER = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

// The field is adapted from React Bits SoftAurora and tuned for OceanWay's
// pale Ocean Air palette: a single fullscreen pass replaces the old particle
// canvas, so all glass surfaces sample one coherent moving light source.
const FRAGMENT_SHADER = `
precision highp float;

uniform float uTime;
uniform vec3 uResolution;
uniform float uSpeed;
uniform float uScale;
uniform float uIntensity;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec2 uMouse;
uniform float uMouseInfluence;
uniform bool uEnableMouse;

#define TAU 6.28318530718

vec3 gradientHash(vec3 p) {
  p = vec3(
    dot(p, vec3(127.1, 311.7, 234.6)),
    dot(p, vec3(269.5, 183.3, 198.3)),
    dot(p, vec3(169.5, 283.3, 156.9))
  );
  vec3 h = fract(sin(p) * 43758.5453123);
  float phi = acos(2.0 * h.x - 1.0);
  float theta = TAU * h.y;
  return vec3(cos(theta) * sin(phi), sin(theta) * cos(phi), cos(phi));
}

float quinticSmooth(float t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float perlin3D(float amplitude, float frequency, vec3 point) {
  vec3 cell = floor(point * frequency);
  vec3 local = fract(point * frequency);
  vec3 smooth = vec3(quinticSmooth(local.x), quinticSmooth(local.y), quinticSmooth(local.z));
  vec3 p000 = cell;
  vec3 p100 = cell + vec3(1.0, 0.0, 0.0);
  vec3 p010 = cell + vec3(0.0, 1.0, 0.0);
  vec3 p110 = cell + vec3(1.0, 1.0, 0.0);
  vec3 p001 = cell + vec3(0.0, 0.0, 1.0);
  vec3 p101 = cell + vec3(1.0, 0.0, 1.0);
  vec3 p011 = cell + vec3(0.0, 1.0, 1.0);
  vec3 p111 = cell + vec3(1.0, 1.0, 1.0);
  float n000 = dot(gradientHash(p000), local);
  float n100 = dot(gradientHash(p100), local - vec3(1.0, 0.0, 0.0));
  float n010 = dot(gradientHash(p010), local - vec3(0.0, 1.0, 0.0));
  float n110 = dot(gradientHash(p110), local - vec3(1.0, 1.0, 0.0));
  float n001 = dot(gradientHash(p001), local - vec3(0.0, 0.0, 1.0));
  float n101 = dot(gradientHash(p101), local - vec3(1.0, 0.0, 1.0));
  float n011 = dot(gradientHash(p011), local - vec3(0.0, 1.0, 1.0));
  float n111 = dot(gradientHash(p111), local - vec3(1.0, 1.0, 1.0));
  float nx00 = mix(n000, n100, smooth.x);
  float nx10 = mix(n010, n110, smooth.x);
  float nx01 = mix(n001, n101, smooth.x);
  float nx11 = mix(n011, n111, smooth.x);
  return amplitude * mix(mix(nx00, nx10, smooth.y), mix(nx01, nx11, smooth.y), smooth.z);
}

float ribbon(vec2 uv, float offset, float frequency, float speed, float width, float time) {
  float noise = perlin3D(0.75, 1.7, vec3(uv.x * frequency, uv.y * 0.42, time * speed));
  float center = offset + sin(uv.x * frequency + time * speed) * 0.095 + noise * 0.12;
  return exp(-pow((uv.y - center) / width, 2.0));
}

float sparkle(vec2 uv, float time) {
  vec2 grid = floor(uv * vec2(46.0, 26.0));
  vec2 cell = fract(uv * vec2(46.0, 26.0)) - 0.5;
  float hash = fract(sin(dot(grid, vec2(127.1, 311.7))) * 43758.5453);
  float pulse = 0.5 + 0.5 * sin(time * (1.8 + hash * 2.6) + hash * TAU);
  return smoothstep(0.045, 0.0, length(cell)) * step(0.965, hash) * pulse;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution.xy;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 field = vec2((uv.x - 0.5) * aspect, uv.y);
  float time = uTime * uSpeed;
  vec2 shift = uEnableMouse ? (uMouse - 0.5) * uMouseInfluence : vec2(0.0);
  field += shift * vec2(0.12, 0.08);

  float upper = ribbon(field, 0.22, uScale * 1.5, 0.24, 0.18, time);
  float middle = ribbon(field, 0.43, uScale * 1.1, -0.17, 0.21, time + 2.0);
  float lower = ribbon(field, 0.68, uScale * 0.86, 0.13, 0.25, time + 4.5);
  float veil = smoothstep(0.92, 0.12, uv.y) * (upper * 0.86 + middle * 0.62 + lower * 0.34);
  float glint = sparkle(uv + shift * 0.22, time) * smoothstep(0.95, 0.2, uv.y);

  vec3 ocean = mix(uColor1, uColor2, clamp(uv.x * 0.74 + upper * 0.34, 0.0, 1.0));
  ocean = mix(ocean, vec3(0.92, 0.98, 1.0), 0.16 * middle);
  vec3 color = ocean * veil * uIntensity + vec3(0.84, 0.95, 1.0) * glint * uIntensity * 0.72;
  float alpha = clamp(veil * 0.72 + glint * 0.22, 0.0, 0.82) * uIntensity;
  gl_FragColor = vec4(color, alpha);
}
`;

const LIGHT_COLORS: readonly [string, string] = [oceanAirPalette.light.sky, oceanAirPalette.light.primary];
const DARK_COLORS: readonly [string, string] = [oceanAirPalette.dark.sky, oceanAirPalette.dark.primary];

export function OceanAmbientBackground({ canvasRef: externalCanvasRef, className, speed = 0.62, intensity = 0.82, scale = 1.18, enablePointer = true, paused = false }: OceanAmbientBackgroundProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const syncRunningRef = useRef<(() => void) | null>(null);
    const propsRef = useRef({ speed, intensity, scale, enablePointer, paused });
    propsRef.current = { speed, intensity, scale, enablePointer, paused };

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const canvas = document.createElement("canvas");
        canvas.className = styles.canvas;
        canvas.setAttribute("aria-hidden", "true");
        container.appendChild(canvas);
        assignRef(externalCanvasRef, canvas);
        container.dataset.contextStatus = "css-fallback";
        setRenderer(container, "css");

        const getPreference = (query: string) => (typeof window.matchMedia === "function" ? window.matchMedia(query) : { matches: false, addEventListener: undefined, removeEventListener: undefined });
        const motionQuery = getPreference("(prefers-reduced-motion: reduce)");
        const transparencyQuery = getPreference("(prefers-reduced-transparency: reduce)");
        const forcedColorsQuery = getPreference("(forced-colors: active)");
        let renderer: OglRenderer | null = null;
        let program: OglProgram | null = null;
        let mesh: OglMesh | null = null;
        let frame = 0;
        let bootFrame = 0;
        let lastFrame = 0;
        let disposed = false;
        let running = false;
        let contextLost = false;
        let targetMouse = [0.5, 0.5];
        const currentMouse = [0.5, 0.5];

        const isRunning = () => !disposed && !contextLost && !document.hidden && !motionQuery.matches && !transparencyQuery.matches && !forcedColorsQuery.matches && !propsRef.current.paused;
        let booted = false;
        const scheduleBoot = () => {
            if (booted || disposed) return;
            booted = true;
            // Let the shell complete its first paint before loading the optional
            // OGL chunk, without introducing an arbitrary wall-clock delay.
            bootFrame = window.requestAnimationFrame(() => {
                bootFrame = 0;
                if (isRunning()) void boot();
                else booted = false;
            });
        };
        const syncRunning = () => {
            const next = isRunning();
            if (next && !booted) {
                scheduleBoot();
            }
            if (next === running) return;
            running = next;
            if (running && !frame) frame = window.requestAnimationFrame(render);
            if (!running) {
                if (frame) window.cancelAnimationFrame(frame);
                frame = 0;
                render(performance.now(), true);
            }
        };
        syncRunningRef.current = syncRunning;
        const resize = () => {
            if (!renderer || !program) return;
            const bounds = container.getBoundingClientRect();
            const compact = bounds.width < 760;
            renderer.dpr = Math.min(window.devicePixelRatio || 1, compact ? 1.05 : 1.25);
            renderer.setSize(Math.max(1, bounds.width), Math.max(1, bounds.height));
            program.uniforms.uResolution.value = [renderer.gl.canvas.width, renderer.gl.canvas.height, renderer.gl.canvas.width / Math.max(renderer.gl.canvas.height, 1)];
        };
        const handlePointerMove = (event: PointerEvent) => {
            if (!propsRef.current.enablePointer || (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen")) return;
            targetMouse = [event.clientX / Math.max(window.innerWidth, 1), 1 - event.clientY / Math.max(window.innerHeight, 1)];
        };
        const handlePointerLeave = () => {
            targetMouse = [0.5, 0.5];
        };
        const cleanupRenderer = (releaseWebglContext = true) => {
            if (bootFrame) window.cancelAnimationFrame(bootFrame);
            bootFrame = 0;
            if (frame) window.cancelAnimationFrame(frame);
            frame = 0;
            running = false;
            lastFrame = 0;
            const rendererToDispose = renderer;
            const programToDispose = program;
            renderer = null;
            program = null;
            mesh = null;
            if (!releaseWebglContext) return;
            try {
                programToDispose?.remove();
            } catch {
                // Context loss may invalidate GL objects before React unmounts.
            }
            try {
                rendererToDispose?.gl?.getExtension("WEBGL_lose_context")?.loseContext();
            } catch {
                // Cleanup is best-effort when the browser has already reset the GPU.
            }
        };
        const render = (timestamp: number, force = false) => {
            frame = 0;
            if (!renderer || !program || !mesh || (!running && !force)) return;
            if (!force && timestamp - lastFrame < 24) {
                frame = window.requestAnimationFrame(render);
                return;
            }
            lastFrame = timestamp;
            const current = propsRef.current;
            program.uniforms.uTime.value = timestamp * 0.001;
            program.uniforms.uSpeed.value = current.speed;
            program.uniforms.uScale.value = current.scale;
            program.uniforms.uIntensity.value = current.intensity;
            program.uniforms.uEnableMouse.value = current.enablePointer;
            currentMouse[0] += (targetMouse[0] - currentMouse[0]) * 0.055;
            currentMouse[1] += (targetMouse[1] - currentMouse[1]) * 0.055;
            program.uniforms.uMouse.value[0] = currentMouse[0];
            program.uniforms.uMouse.value[1] = currentMouse[1];
            renderer.render({ scene: mesh });
            if (running) frame = window.requestAnimationFrame(render);
        };

        const boot = async () => {
            try {
                if (!isRunning()) {
                    booted = false;
                    return;
                }
                const { Renderer, Program, Mesh, Triangle } = await import("ogl");
                if (disposed || !isRunning()) {
                    booted = false;
                    return;
                }
                renderer = new Renderer({ canvas, alpha: true, depth: false, antialias: false, premultipliedAlpha: false, powerPreference: "low-power", webgl: 2 });
                if (!renderer.isWebgl2) throw new Error("WebGL2 is unavailable");
                if (disposed || contextLost || !isRunning()) {
                    cleanupRenderer(!contextLost);
                    booted = !disposed && !contextLost ? false : true;
                    return;
                }
                const dark = document.documentElement.classList.contains("dark");
                const colors = dark ? DARK_COLORS : LIGHT_COLORS;
                const gl = renderer.gl;
                gl.clearColor(0, 0, 0, 0);
                program = new Program(gl, {
                    vertex: VERTEX_SHADER,
                    fragment: FRAGMENT_SHADER,
                    uniforms: {
                        uTime: { value: 0 },
                        uResolution: { value: [1, 1, 1] },
                        uSpeed: { value: propsRef.current.speed },
                        uScale: { value: propsRef.current.scale },
                        uIntensity: { value: propsRef.current.intensity },
                        uColor1: { value: hexToVec3(colors[0]) },
                        uColor2: { value: hexToVec3(colors[1]) },
                        uMouse: { value: new Float32Array([0.5, 0.5]) },
                        uMouseInfluence: { value: 0.24 },
                        uEnableMouse: { value: propsRef.current.enablePointer },
                    },
                    transparent: true,
                    depthTest: false,
                });
                mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
                if (disposed || contextLost || !isRunning()) {
                    cleanupRenderer(!contextLost);
                    booted = !disposed && !contextLost ? false : true;
                    return;
                }
                resize();
                canvas.hidden = false;
                container.dataset.contextStatus = "active";
                setRenderer(container, "webgl");
                running = isRunning();
                render(performance.now(), true);
            } catch {
                container.dataset.contextStatus = "css-fallback";
                setRenderer(container, "css");
                cleanupRenderer(!contextLost);
            }
        };

        const stopObservingContext = observeOceanAmbientContextLoss(canvas, (reason) => {
            contextLost = true;
            // Do not let preference, visibility or context-restored events schedule
            // another OGL import or renderer in the same mount.
            booted = true;
            canvas.hidden = true;
            container.dataset.contextStatus = reason === "lost" ? "lost-fallback" : "restored-fallback";
            setRenderer(container, "css");
            cleanupRenderer(false);
        });

        const themeObserver =
            typeof MutationObserver === "function"
                ? new MutationObserver(() => {
                      // Theme changes update both the CSS fallback and the existing
                      // shader uniforms. Keep one context alive instead of rebuilding it.
                      if (!program) return;
                      const colors = document.documentElement.classList.contains("dark") ? DARK_COLORS : LIGHT_COLORS;
                      program.uniforms.uColor1.value = hexToVec3(colors[0]);
                      program.uniforms.uColor2.value = hexToVec3(colors[1]);
                      if (!running) render(performance.now(), true);
                  })
                : null;
        themeObserver?.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
        const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
        resizeObserver?.observe(container);
        window.addEventListener("resize", resize, { passive: true });
        window.addEventListener("pointermove", handlePointerMove, { passive: true });
        window.addEventListener("blur", handlePointerLeave, { passive: true });
        document.addEventListener("visibilitychange", syncRunning);
        motionQuery.addEventListener?.("change", syncRunning);
        transparencyQuery.addEventListener?.("change", syncRunning);
        forcedColorsQuery.addEventListener?.("change", syncRunning);
        if (!motionQuery.matches && !transparencyQuery.matches && !forcedColorsQuery.matches) {
            scheduleBoot();
        }

        return () => {
            disposed = true;
            syncRunningRef.current = null;
            stopObservingContext();
            cleanupRenderer(!contextLost);
            themeObserver?.disconnect();
            resizeObserver?.disconnect();
            window.removeEventListener("resize", resize);
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("blur", handlePointerLeave);
            document.removeEventListener("visibilitychange", syncRunning);
            motionQuery.removeEventListener?.("change", syncRunning);
            transparencyQuery.removeEventListener?.("change", syncRunning);
            forcedColorsQuery.removeEventListener?.("change", syncRunning);
            assignRef(externalCanvasRef, null);
            canvas.remove();
        };
    }, [externalCanvasRef]);

    // Keep the renderer lifecycle in sync when a consumer pauses/resumes the
    // background without rebuilding the component. Speed, scale and intensity
    // are read from propsRef on the next frame; paused needs an explicit wakeup.
    useEffect(() => {
        syncRunningRef.current?.();
    }, [paused]);

    return (
        <div ref={containerRef} className={["ocean-ambient-background", styles.root, className].filter(Boolean).join(" ")} data-ocean-background="true" aria-hidden="true">
            <span className={styles.fallback} />
            <span className={styles.veil} />
            <span className={styles.grain} />
        </div>
    );
}

function setRenderer(container: HTMLDivElement, renderer: "css" | "webgl") {
    container.dataset.renderer = renderer;
    container.dataset.oceanBackgroundRenderer = renderer;
}

function assignRef(ref: Ref<HTMLCanvasElement> | undefined, value: HTMLCanvasElement | null) {
    if (typeof ref === "function") ref(value);
    else if (ref) ref.current = value;
}

function hexToVec3(hex: string): [number, number, number] {
    const value = hex.replace("#", "").padEnd(6, "0");
    return [parseInt(value.slice(0, 2), 16) / 255, parseInt(value.slice(2, 4), 16) / 255, parseInt(value.slice(4, 6), 16) / 255];
}
