"use client";

import { useEffect, useRef } from "react";

type OceanParticle = {
    alpha: number;
    band: number;
    depth: number;
    offset: number;
    phase: number;
    progress: number;
    size: number;
    speed: number;
};

const TAU = Math.PI * 2;

export function OceanParticleBackground() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d", { alpha: true });
        if (!canvas || !context) return;

        const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        let particles: OceanParticle[] = [];
        let width = 1;
        let height = 1;
        let frame = 0;
        let lastFrameAt = 0;
        let dark = document.documentElement.classList.contains("dark");
        let running = !motionQuery.matches && !document.hidden;

        const resize = () => {
            const bounds = canvas.getBoundingClientRect();
            width = Math.max(1, bounds.width);
            height = Math.max(1, bounds.height);
            const compact = width < 760;
            const pixelRatio = Math.min(window.devicePixelRatio || 1, compact ? 1.15 : 1.5);
            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            particles = createParticles(compact ? 64 : 138);
        };

        const draw = (timestamp: number) => {
            const time = timestamp * 0.001;
            context.clearRect(0, 0, width, height);
            context.save();
            context.globalCompositeOperation = dark ? "screen" : "source-over";

            drawWaveStrands(context, width, height, time, dark);
            drawParticles(context, particles, width, height, time, dark);

            context.restore();
        };

        const animate = (timestamp: number) => {
            if (!running) return;
            if (timestamp - lastFrameAt >= 24) {
                draw(timestamp);
                lastFrameAt = timestamp;
            }
            frame = window.requestAnimationFrame(animate);
        };

        const syncMotion = () => {
            const shouldRun = !motionQuery.matches && !document.hidden;
            if (shouldRun === running) return;
            running = shouldRun;
            window.cancelAnimationFrame(frame);
            if (running) frame = window.requestAnimationFrame(animate);
            else draw(performance.now());
        };

        const resizeObserver = new ResizeObserver(resize);
        const themeObserver = new MutationObserver(() => {
            dark = document.documentElement.classList.contains("dark");
            if (!running) draw(performance.now());
        });

        resizeObserver.observe(canvas);
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
        motionQuery.addEventListener("change", syncMotion);
        document.addEventListener("visibilitychange", syncMotion);
        resize();
        draw(performance.now());
        if (running) frame = window.requestAnimationFrame(animate);

        return () => {
            running = false;
            window.cancelAnimationFrame(frame);
            resizeObserver.disconnect();
            themeObserver.disconnect();
            motionQuery.removeEventListener("change", syncMotion);
            document.removeEventListener("visibilitychange", syncMotion);
        };
    }, []);

    return (
        <div className="ocean-particle-background" aria-hidden="true">
            <canvas ref={canvasRef} />
        </div>
    );
}

function createParticles(count: number) {
    let seed = 0x6f636561;
    const random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 0xffffffff;
    };

    return Array.from({ length: count }, () => ({
        alpha: 0.18 + random() * 0.46,
        band: Math.floor(random() * 4),
        depth: 0.35 + random() * 0.65,
        offset: (random() - 0.5) * 0.9,
        phase: random() * TAU,
        progress: random(),
        size: 0.55 + random() * 1.65,
        speed: 0.008 + random() * 0.018,
    }));
}

function drawWaveStrands(context: CanvasRenderingContext2D, width: number, height: number, time: number, dark: boolean) {
    const steps = Math.max(48, Math.min(88, Math.round(width / 22)));
    for (let layer = 0; layer < 4; layer += 1) {
        const gradient = context.createLinearGradient(0, 0, width, 0);
        if (dark) {
            gradient.addColorStop(0, "rgba(154, 190, 224, 0.02)");
            gradient.addColorStop(0.55, "rgba(177, 216, 246, 0.18)");
            gradient.addColorStop(1, "rgba(204, 221, 255, 0.34)");
        } else {
            gradient.addColorStop(0, "rgba(105, 154, 199, 0.015)");
            gradient.addColorStop(0.55, "rgba(82, 153, 211, 0.1)");
            gradient.addColorStop(1, "rgba(101, 154, 214, 0.18)");
        }

        context.beginPath();
        for (let step = 0; step <= steps; step += 1) {
            const progress = step / steps;
            const x = progress * width;
            const base = height * (0.58 + layer * 0.075);
            const swell = Math.sin(progress * TAU * 1.18 + time * (0.26 + layer * 0.025) + layer * 0.88) * height * (0.035 + layer * 0.007);
            const ripple = Math.sin(progress * TAU * 2.7 - time * 0.18 + layer) * height * 0.009;
            const y = base + swell + ripple;
            if (step === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
        }
        context.strokeStyle = gradient;
        context.lineWidth = 0.65 + layer * 0.3;
        context.stroke();
    }
}

function drawParticles(context: CanvasRenderingContext2D, particles: OceanParticle[], width: number, height: number, time: number, dark: boolean) {
    for (const particle of particles) {
        const progress = (particle.progress + time * particle.speed) % 1;
        const x = progress * width;
        const waveBase = height * (0.59 + particle.band * 0.075);
        const wave = Math.sin(progress * TAU * (1.18 + particle.depth * 0.3) + time * 0.38 + particle.phase) * height * (0.03 + particle.depth * 0.022);
        const y = waveBase + wave + particle.offset * height * 0.035;
        const edgeFade = Math.sin(Math.min(1, progress * 2) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - progress) * 2) * Math.PI * 0.5);
        const alpha = particle.alpha * edgeFade;

        context.beginPath();
        context.arc(x, y, particle.size * particle.depth, 0, TAU);
        context.fillStyle = dark ? `rgba(210, 232, 255, ${alpha})` : `rgba(113, 174, 226, ${alpha * 0.48})`;
        context.fill();
    }
}
