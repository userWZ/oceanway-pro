"use client";

import { useEffect, useRef } from "react";

type OceanParticle = {
    alpha: number;
    band: number;
    depth: number;
    glow: boolean;
    hue: number;
    offset: number;
    phase: number;
    progress: number;
    shimmer: number;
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
            particles = createParticles(compact ? 92 : 196);
        };

        const draw = (timestamp: number) => {
            const time = timestamp * 0.001;
            context.clearRect(0, 0, width, height);
            context.save();
            context.globalCompositeOperation = dark ? "screen" : "source-over";

            drawWaveStrands(context, width, height, time, dark);
            drawMovingCurrents(context, width, height, time, dark);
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
            <canvas ref={canvasRef} data-ocean-particle-canvas="animated" />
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
        alpha: 0.28 + random() * 0.52,
        band: Math.floor(random() * 5),
        depth: 0.35 + random() * 0.65,
        glow: random() > 0.76,
        hue: random(),
        offset: (random() - 0.5) * 0.9,
        phase: random() * TAU,
        progress: random(),
        shimmer: 0.75 + random() * 1.35,
        size: 0.7 + random() * 2.05,
        speed: 0.018 + random() * 0.038,
    }));
}

function drawWaveStrands(context: CanvasRenderingContext2D, width: number, height: number, time: number, dark: boolean) {
    const steps = Math.max(48, Math.min(88, Math.round(width / 22)));
    for (let layer = 0; layer < 6; layer += 1) {
        const gradient = context.createLinearGradient(0, 0, width, 0);
        if (dark) {
            gradient.addColorStop(0, "rgba(154, 190, 224, 0.02)");
            gradient.addColorStop(0.48, "rgba(177, 216, 246, 0.22)");
            gradient.addColorStop(1, "rgba(204, 221, 255, 0.4)");
        } else {
            gradient.addColorStop(0, "rgba(88, 146, 190, 0.025)");
            gradient.addColorStop(0.44, "rgba(60, 133, 190, 0.16)");
            gradient.addColorStop(0.78, "rgba(78, 150, 208, 0.28)");
            gradient.addColorStop(1, "rgba(117, 130, 202, 0.2)");
        }

        context.beginPath();
        for (let step = 0; step <= steps; step += 1) {
            const progress = step / steps;
            const x = progress * width;
            const base = height * (0.53 + layer * 0.073);
            const swell = Math.sin(progress * TAU * 1.18 + time * (0.42 + layer * 0.028) + layer * 0.88) * height * (0.035 + layer * 0.006);
            const ripple = Math.sin(progress * TAU * 2.7 - time * 0.28 + layer) * height * 0.009;
            const y = base + swell + ripple;
            if (step === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
        }
        context.strokeStyle = gradient;
        context.lineWidth = 0.9 + layer * 0.22;
        context.stroke();
    }
}

function drawMovingCurrents(context: CanvasRenderingContext2D, width: number, height: number, time: number, dark: boolean) {
    for (let current = 0; current < 5; current += 1) {
        const progress = (0.12 + current * 0.193 + time * (0.014 + current * 0.0025)) % 1;
        const x = progress * width;
        const y = height * (0.57 + current * 0.077) + Math.sin(progress * TAU * 1.25 + time * 0.34 + current) * height * 0.04;
        const radius = Math.max(20, width * (0.025 + current * 0.003));
        const glow = context.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, dark ? "rgba(210, 236, 255, 0.28)" : "rgba(87, 157, 211, 0.18)");
        glow.addColorStop(0.26, dark ? "rgba(162, 210, 247, 0.14)" : "rgba(104, 176, 222, 0.09)");
        glow.addColorStop(1, "rgba(112, 170, 220, 0)");
        context.fillStyle = glow;
        context.beginPath();
        context.ellipse(x, y, radius, radius * 0.46, -0.18, 0, TAU);
        context.fill();
    }
}

function drawParticles(context: CanvasRenderingContext2D, particles: OceanParticle[], width: number, height: number, time: number, dark: boolean) {
    for (const particle of particles) {
        const progress = (particle.progress + time * particle.speed) % 1;
        const x = progress * width;
        const waveBase = height * (0.55 + particle.band * 0.083);
        const wave = Math.sin(progress * TAU * (1.18 + particle.depth * 0.3) + time * (0.52 + particle.speed * 2) + particle.phase) * height * (0.03 + particle.depth * 0.022);
        const y = waveBase + wave + particle.offset * height * 0.035;
        const edgeFade = Math.sin(Math.min(1, progress * 2) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - progress) * 2) * Math.PI * 0.5);
        const pulse = 0.72 + Math.sin(time * particle.shimmer + particle.phase) * 0.28;
        const alpha = particle.alpha * edgeFade * pulse;
        const radius = particle.size * particle.depth;

        if (particle.glow) {
            const haloRadius = radius * 5.5;
            const halo = context.createRadialGradient(x, y, 0, x, y, haloRadius);
            halo.addColorStop(0, dark ? `rgba(218, 239, 255, ${alpha * 0.28})` : `rgba(82, 153, 207, ${alpha * 0.2})`);
            halo.addColorStop(1, "rgba(102, 167, 216, 0)");
            context.fillStyle = halo;
            context.beginPath();
            context.arc(x, y, haloRadius, 0, TAU);
            context.fill();
        }

        if (particle.depth > 0.72) {
            const trailLength = 4 + particle.depth * 9;
            const trail = context.createLinearGradient(x - trailLength, y, x, y);
            trail.addColorStop(0, "rgba(89, 153, 205, 0)");
            trail.addColorStop(1, dark ? `rgba(205, 232, 255, ${alpha * 0.42})` : `rgba(72, 140, 194, ${alpha * 0.34})`);
            context.strokeStyle = trail;
            context.lineWidth = Math.max(0.55, radius * 0.58);
            context.beginPath();
            context.moveTo(x - trailLength, y + 0.4);
            context.lineTo(x, y);
            context.stroke();
        }

        context.beginPath();
        context.arc(x, y, radius, 0, TAU);
        context.fillStyle = dark ? `rgba(218, 237, 255, ${alpha})` : particle.hue > 0.82 ? `rgba(127, 117, 196, ${alpha * 0.62})` : `rgba(62, 136, 192, ${alpha * 0.76})`;
        context.fill();
    }
}
