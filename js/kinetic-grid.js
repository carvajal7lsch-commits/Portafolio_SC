/**
 * Kinetic Grid Background Effect
 * Canvas implementation of the Framer Interactive Grid.
 *
 * Rendimiento: el bucle de animación solo corre cuando hace falta.
 * - Se detiene cuando el hero no está en pantalla o la pestaña está oculta.
 * - Se duerme cuando el mouse no está encima y todos los puntos ya volvieron a su sitio;
 *   se despierta con el siguiente movimiento del mouse.
 */
class KineticGrid {
    constructor(canvasId, containerSelector, options = {}) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;

        this.container = document.querySelector(containerSelector) || document.body;
        this.ctx = this.canvas.getContext('2d');

        // Configuration options
        this.gridSize = options.gridSize || 60;
        this.dotSize = options.dotSize || 1.5;
        this.hoverColor = options.hoverColor || { r: 59, g: 130, b: 246 }; // #3b82f6
        this.gridColor = options.gridColor || { r: 255, g: 255, b: 255 };
        this.dotColor = options.dotColor || { r: 255, g: 255, b: 255 };
        this.baseOpacity = options.baseOpacity !== undefined ? options.baseOpacity : 0.08;
        this.hoverRadius = options.hoverRadius || 280;
        this.repulsion = options.repulsion || 40;
        this.springStiffness = options.springStiffness || 0.03;
        this.damping = options.damping || 0.85;
        this.gridThickness = options.gridThickness || 0.5;

        this.dots = [];
        this.mouse = null;
        this.width = 0;
        this.height = 0;

        this.rafId = null;
        this.inView = true;
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        this.init();
    }

    init() {
        this.resize();
        this.bindEvents();
        this.wake();
    }

    resize() {
        const rect = this.container.getBoundingClientRect();
        this.width = rect.width;
        this.height = rect.height;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        this.initDots();
        this.wake();
    }

    initDots() {
        // Nodos de la cuadrícula con vecinos precalculados (derecha y abajo)
        const g = this.gridSize;
        const cols = [];
        for (let x = -g; x < this.width + g * 2; x += g) cols.push(x);
        const rows = [];
        for (let y = -g; y < this.height + g * 2; y += g) rows.push(y);

        const grid = cols.map((x) => rows.map((y) => ({
            ox: x, oy: y, x, y, vx: 0, vy: 0,
            size: this.dotSize, hover: 0, right: null, bottom: null
        })));
        for (let i = 0; i < cols.length; i++) {
            for (let j = 0; j < rows.length; j++) {
                const dot = grid[i][j];
                if (i + 1 < cols.length) dot.right = grid[i + 1][j];
                if (j + 1 < rows.length) dot.bottom = grid[i][j + 1];
            }
        }
        this.dots = grid.flat();
    }

    bindEvents() {
        window.addEventListener('mousemove', (e) => {
            if (!this.inView) return;
            const rect = this.container.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;

            if (mx >= -100 && my >= -100 && mx <= this.width + 100 && my <= this.height + 100) {
                this.mouse = { x: mx, y: my };
                this.wake();
            } else if (this.mouse) {
                this.mouse = null;
                this.wake(); // para que los puntos vuelvan a su sitio
            }
        }, { passive: true });

        this.container.addEventListener('mouseleave', () => {
            this.mouse = null;
            this.wake();
        });

        new ResizeObserver(() => this.resize()).observe(this.container);

        if ('IntersectionObserver' in window) {
            new IntersectionObserver((entries) => {
                this.inView = entries[0].isIntersecting;
                if (this.inView) this.wake();
                else this.sleep();
            }).observe(this.container);
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.sleep();
            else this.wake();
        });
    }

    wake() {
        if (this.rafId === null && this.inView && !document.hidden) {
            this.rafId = requestAnimationFrame(() => this.animate());
        }
    }

    sleep() {
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    getHoverIntensity(x, y) {
        if (!this.mouse) return 0;
        const dx = x - this.mouse.x;
        const dy = y - this.mouse.y;
        const distSq = dx * dx + dy * dy;
        const r = this.hoverRadius;
        if (distSq > r * r) return 0;
        // Exponential falloff for premium smooth visual glow
        return Math.pow(1 - Math.sqrt(distSq) / r, 3.5);
    }

    color(base, t) {
        const h = this.hoverColor;
        const r = Math.round(base.r + (h.r - base.r) * t);
        const g = Math.round(base.g + (h.g - base.g) * t);
        const b = Math.round(base.b + (h.b - base.b) * t);
        const a = this.baseOpacity + (1 - this.baseOpacity) * t;
        return `rgba(${r}, ${g}, ${b}, ${a})`;
    }

    animate() {
        this.rafId = null;
        const ctx = this.ctx;
        const mouse = this.reducedMotion ? null : this.mouse;
        let moving = false;

        // 1. Física de los puntos
        for (const dot of this.dots) {
            let tx = dot.ox;
            let ty = dot.oy;
            if (mouse) {
                const dx = dot.ox - mouse.x;
                const dy = dot.oy - mouse.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 0 && dist <= this.hoverRadius) {
                    const force = Math.pow(1 - dist / this.hoverRadius, 2) * this.repulsion;
                    tx += (dx / dist) * force;
                    ty += (dy / dist) * force;
                }
            }
            dot.vx = (dot.vx + (tx - dot.x) * this.springStiffness) * this.damping;
            dot.vy = (dot.vy + (ty - dot.y) * this.springStiffness) * this.damping;
            dot.x += dot.vx;
            dot.y += dot.vy;

            dot.hover = this.getHoverIntensity(dot.x, dot.y);
            const targetSize = this.dotSize + dot.hover * this.dotSize * 1.5;
            dot.size += (targetSize - dot.size) * 0.2;

            if (Math.abs(dot.vx) > 0.01 || Math.abs(dot.vy) > 0.01 ||
                Math.abs(tx - dot.x) > 0.05 || Math.abs(ty - dot.y) > 0.05 ||
                Math.abs(targetSize - dot.size) > 0.01) {
                moving = true;
            }
        }

        // 2. Dibujo
        ctx.clearRect(0, 0, this.width, this.height);

        // Líneas en reposo: un solo trazo para todas (barato)
        ctx.beginPath();
        for (const dot of this.dots) {
            if (dot.right && dot.hover === 0 && dot.right.hover === 0) {
                ctx.moveTo(dot.x, dot.y);
                ctx.lineTo(dot.right.x, dot.right.y);
            }
            if (dot.bottom && dot.hover === 0 && dot.bottom.hover === 0) {
                ctx.moveTo(dot.x, dot.y);
                ctx.lineTo(dot.bottom.x, dot.bottom.y);
            }
        }
        ctx.lineWidth = this.gridThickness;
        ctx.strokeStyle = this.color(this.gridColor, 0);
        ctx.stroke();

        // Líneas iluminadas cerca del mouse: una por una
        for (const dot of this.dots) {
            for (const n of [dot.right, dot.bottom]) {
                if (!n) continue;
                const avg = (dot.hover + n.hover) / 2;
                if (avg === 0) continue;
                ctx.beginPath();
                ctx.moveTo(dot.x, dot.y);
                ctx.lineTo(n.x, n.y);
                ctx.lineWidth = this.gridThickness + avg * 1.5;
                ctx.strokeStyle = this.color(this.gridColor, avg);
                ctx.stroke();
            }
        }

        // Puntos
        for (const dot of this.dots) {
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2);
            ctx.fillStyle = this.color(this.dotColor, dot.hover);
            ctx.fill();
        }

        // 3. Seguir solo mientras algo se mueva; el próximo movimiento del mouse lo despierta
        if (moving) this.wake();
    }
}
