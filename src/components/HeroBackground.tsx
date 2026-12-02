import { useEffect, useRef } from 'react';

// A field of slowly drifting points joined by faint lines. The cursor (or a finger) pushes the points aside,
// lights up the area around it and draws lines to the points nearby, so the background reacts as you move.

type Point = { x: number; y: number; vx: number; vy: number; bx: number; by: number; r: number };

const LINK_DISTANCE = 120; // points closer than this are joined by a line
const MOUSE_RADIUS = 220; // how far the cursor reaches
const PUSH = 0.9; // how hard the cursor pushes points away
const AREA_PER_POINT = 9000; // px² of hero per point, so bigger screens get more points
const MAX_POINTS = 150;

export default function HeroBackground() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const host = canvas?.parentElement;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !host || !ctx) return;

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const mouse = { x: -9999, y: -9999, active: false, strength: 0 };
        const points: Point[] = [];
        let width = 0;
        let height = 0;
        let raf = 0;
        let onScreen = true;

        const makePoint = (): Point => {
            const bx = (Math.random() - 0.5) * 0.35;
            const by = (Math.random() - 0.5) * 0.35;
            return { x: Math.random() * width, y: Math.random() * height, vx: bx, vy: by, bx, by, r: 1 + Math.random() * 1.4 };
        };

        // Keep the points we have when the size changes: slide them with the new size and only add or drop the difference,
        // so dragging the window edge doesn't make the whole field respawn.
        const fit = (prevWidth: number, prevHeight: number) => {
            if (prevWidth > 0 && prevHeight > 0) {
                for (const p of points) {
                    p.x = (p.x / prevWidth) * width;
                    p.y = (p.y / prevHeight) * height;
                }
            }
            const count = Math.min(MAX_POINTS, Math.round((width * height) / AREA_PER_POINT));
            if (points.length > count) points.length = count;
            while (points.length < count) points.push(makePoint());
        };

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const prevWidth = width;
            const prevHeight = height;
            width = host.clientWidth;
            height = host.clientHeight;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            fit(prevWidth, prevHeight);
            draw();
        };

        const step = () => {
            for (const p of points) {
                if (mouse.active) {
                    const dx = p.x - mouse.x;
                    const dy = p.y - mouse.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < MOUSE_RADIUS && dist > 0.1) {
                        const force = (1 - dist / MOUSE_RADIUS) * PUSH;
                        p.vx += (dx / dist) * force * 0.25;
                        p.vy += (dy / dist) * force * 0.25;
                    }
                }
                // Ease back to the point's own slow drift after being pushed.
                p.vx += (p.bx - p.vx) * 0.03;
                p.vy += (p.by - p.vy) * 0.03;
                p.x += p.vx;
                p.y += p.vy;
                if (p.x < -10) p.x = width + 10;
                else if (p.x > width + 10) p.x = -10;
                if (p.y < -10) p.y = height + 10;
                else if (p.y > height + 10) p.y = -10;
            }
            mouse.strength += ((mouse.active ? 1 : 0) - mouse.strength) * 0.08;
        };

        const draw = () => {
            ctx.clearRect(0, 0, width, height);

            if (mouse.strength > 0.01) {
                const glow = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, MOUSE_RADIUS * 1.6);
                glow.addColorStop(0, `rgba(99, 102, 241, ${0.32 * mouse.strength})`);
                glow.addColorStop(1, 'rgba(99, 102, 241, 0)');
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, width, height);
            }

            ctx.lineWidth = 1;
            for (let i = 0; i < points.length; i++) {
                const a = points[i];
                for (let j = i + 1; j < points.length; j++) {
                    const b = points[j];
                    const dist = Math.hypot(a.x - b.x, a.y - b.y);
                    if (dist < LINK_DISTANCE) {
                        ctx.strokeStyle = `rgba(129, 140, 248, ${(1 - dist / LINK_DISTANCE) * 0.22})`;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.stroke();
                    }
                }

                if (mouse.strength > 0.01) {
                    const dist = Math.hypot(a.x - mouse.x, a.y - mouse.y);
                    if (dist < MOUSE_RADIUS) {
                        ctx.strokeStyle = `rgba(165, 180, 252, ${(1 - dist / MOUSE_RADIUS) * 0.8 * mouse.strength})`;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(mouse.x, mouse.y);
                        ctx.stroke();
                    }
                }
            }

            ctx.fillStyle = 'rgba(165, 180, 252, 0.7)';
            for (const p of points) {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        const frame = () => {
            raf = 0;
            if (!onScreen || document.hidden) return;
            step();
            draw();
            raf = requestAnimationFrame(frame);
        };
        const start = () => {
            if (!raf && !reducedMotion.matches && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
        };

        const onPointerMove = (e: PointerEvent) => {
            if (reducedMotion.matches) return;
            const rect = host.getBoundingClientRect();
            mouse.x = e.clientX - rect.left;
            mouse.y = e.clientY - rect.top;
            mouse.active = true;
        };
        const onPointerLeave = () => { mouse.active = false; };
        const onPointerUp = (e: PointerEvent) => {
            // A finger has no hover, so let go means the cursor is gone. A mouse stays where it is.
            if (e.pointerType === 'touch') mouse.active = false;
        };

        // Stop drawing while the hero is scrolled out of view or the tab is hidden.
        const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; start(); });
        const resizeObserver = new ResizeObserver(resize);

        host.addEventListener('pointermove', onPointerMove);
        host.addEventListener('pointerleave', onPointerLeave);
        host.addEventListener('pointerup', onPointerUp);
        host.addEventListener('pointercancel', onPointerLeave);
        document.addEventListener('visibilitychange', start);
        reducedMotion.addEventListener('change', start);
        observer.observe(host);
        resizeObserver.observe(host);
        resize();
        start();

        return () => {
            cancelAnimationFrame(raf);
            observer.disconnect();
            resizeObserver.disconnect();
            host.removeEventListener('pointermove', onPointerMove);
            host.removeEventListener('pointerleave', onPointerLeave);
            host.removeEventListener('pointerup', onPointerUp);
            host.removeEventListener('pointercancel', onPointerLeave);
            document.removeEventListener('visibilitychange', start);
            reducedMotion.removeEventListener('change', start);
        };
    }, []);

    return <canvas ref={canvasRef} aria-hidden className="absolute inset-0 w-full h-full pointer-events-none" />;
}
