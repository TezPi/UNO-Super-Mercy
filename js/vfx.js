// ============================================================================
// UNO!™ NO MERCY PLUS — Cinematic Map-Themed Spell Motion & Canvas VFX Engine
// Multi-stage 60fps Canvas shaders: Homing Elemental Missiles, Rotating Rune
// Portals, Glowing Impact Fractures, Razor Slash Arcs, Lightning, 3D Coins,
// and Elemental Fusion synchronized with every Map's concept!
// ============================================================================

import { sfx } from './audio.js';
import { cardArtHTML } from './cards-data.js';
import { ambient } from './ambient.js';

const COLOR_HEX = {
  red: '#ff3b30',
  blue: '#1e90ff',
  yellow: '#ffe033',
  green: '#22d150',
  pink: '#ff2e97',
  teal: '#00e5c3',
  orange: '#ff7b00',
  purple: '#a855f7',
  wild: '#ffd83b'
};

// Per-Map Elemental Signature Profiles (fuses every card & spell with the map concept!)
const MAP_ELEMENTAL = {
  fiery: {
    name: 'Hỏa Diễm',
    primary: '#ff6a00',
    secondary: '#ffe033',
    danger: '#ff2d20',
    glow: 'rgba(255, 110, 20, 0.85)',
    palette: ['#ff3b30', '#ff8c00', '#ffe033', '#fff5b8'],
    particleShape: 'flame',
    crackColor: '#ff9500',
    vignette: 'rgba(210, 38, 12, 0.58)'
  },
  emerald: {
    name: 'Thảo Nguyên',
    primary: '#22d150',
    secondary: '#fde047',
    danger: '#ff6b6b',
    glow: 'rgba(52, 211, 153, 0.85)',
    palette: ['#22d150', '#a3e635', '#fde047', '#ffc9de', '#ffffff'],
    particleShape: 'petal',
    crackColor: '#4ade80',
    vignette: 'rgba(16, 140, 62, 0.45)'
  },
  alpine: {
    name: 'Băng Đảo',
    primary: '#38bdf8',
    secondary: '#e0f2fe',
    danger: '#0ea5e9',
    glow: 'rgba(125, 211, 252, 0.92)',
    palette: ['#38bdf8', '#7dd3fc', '#bae6fd', '#ffffff', '#67e8f9'],
    particleShape: 'crystal',
    crackColor: '#7dd3fc',
    vignette: 'rgba(14, 145, 224, 0.52)'
  },
  obsidian: {
    name: 'Nham Thạch',
    primary: '#ff3d00',
    secondary: '#ffca28',
    danger: '#ff1744',
    glow: 'rgba(255, 45, 32, 0.92)',
    palette: ['#ff1744', '#ff5722', '#ffca28', '#ff8a65', '#ffffff'],
    particleShape: 'shard',
    crackColor: '#ff3d00',
    vignette: 'rgba(180, 12, 22, 0.72)'
  }
};

class VFXEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.overlay = null;
    this.flightLayer = null;
    this.edgeGlow = null;

    this.lowFx = false;
    this.glowSprites = new Map();

    this.particles = [];
    this.missiles = [];
    this.vortices = [];
    this.cracks = [];
    this.slashes = [];
    this.beams = [];
    this.bolts = [];
    this.coins = [];
    this.rings = [];

    this.rafId = null;
    this.running = false;
  }

  setLowFx(enabled) {
    this.lowFx = !!enabled;
    this.resize();
    if (this.lowFx) {
      if (this.particles.length > 32) this.particles.length = 32;
      if (this.coins.length > 16) this.coins.length = 16;
    }
  }

  getGlowSprite(color) {
    const key = color || '#ffe033';
    let spr = this.glowSprites.get(key);
    if (spr) return spr;
    spr = document.createElement('canvas');
    spr.width = 32;
    spr.height = 32;
    const gctx = spr.getContext('2d');
    const g = gctx.createRadialGradient(16, 16, 1.5, 16, 16, 16);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.32, key);
    g.addColorStop(0.68, key + '44');
    g.addColorStop(1, key + '00');
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 32, 32);
    if (this.glowSprites.size > 48) {
      const firstKey = this.glowSprites.keys().next().value;
      this.glowSprites.delete(firstKey);
    }
    this.glowSprites.set(key, spr);
    return spr;
  }

  getMapTheme() {
    const arena = document.body.dataset.arena || 'fiery';
    return MAP_ELEMENTAL[arena] || MAP_ELEMENTAL.fiery;
  }

  init() {
    this.canvas = document.getElementById('vfxCanvas');
    this.overlay = document.getElementById('vfxOverlay');
    this.flightLayer = document.getElementById('flightLayer');
    this.edgeGlow = document.getElementById('arenaEdgeGlow');
    if (this.canvas) {
      this.ctx = this.canvas.getContext('2d', { alpha: true, desynchronized: true });
      this.resize();
      window.addEventListener('resize', () => this.resize(), { passive: true });
    }
  }

  resize() {
    if (!this.canvas) return;
    // Cap DPR to 1.25 (or 1 in Lite mode) to cut full-screen pixel fill-rate by ~60-75%!
    const dpr = this.lowFx ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  hasWork() {
    return (
      this.particles.length ||
      this.missiles.length ||
      this.vortices.length ||
      this.cracks.length ||
      this.slashes.length ||
      this.beams.length ||
      this.bolts.length ||
      this.coins.length ||
      this.rings.length
    );
  }

  ensureLoop() {
    if (this.running) return;
    this.running = true;
    const tick = () => {
      if (!this.ctx) { this.running = false; return; }
      const ctx = this.ctx;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      this.updateCracks(ctx);
      this.updateVortices(ctx);
      this.updateRings(ctx);
      this.updateBeams(ctx);
      this.updateBolts(ctx);
      this.updateSlashes(ctx);
      this.updateMissiles(ctx);
      this.updateParticles(ctx);
      this.updateCoins(ctx, h);

      if (this.hasWork()) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.running = false;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  // =========================================================================
  // OPTIMIZED ZERO-SHADOWBLUR CANVAS 2D PRIMITIVES (Layered Neon Bloom!)
  // =========================================================================
  updateCracks(ctx) {
    for (let i = this.cracks.length - 1; i >= 0; i--) {
      const c = this.cracks[i];
      c.life--;
      if (c.life <= 0) { this.cracks.splice(i, 1); continue; }
      const progress = Math.min(1, (c.maxLife - c.life) / 8);
      const fade = Math.min(1, c.life / (c.maxLife * 0.45));
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const branch of c.branches) {
        const count = Math.max(2, Math.floor(branch.length * progress));
        for (let k = 0; k < count; k++) {
          if (k === 0) ctx.moveTo(branch[k].x, branch[k].y);
          else ctx.lineTo(branch[k].x, branch[k].y);
        }
      }
      // Soft wide halo + crisp colored stroke + hot white core (ZERO shadowBlur!)
      ctx.globalAlpha = fade * 0.34;
      ctx.strokeStyle = c.color;
      ctx.lineWidth = c.width * 2.8;
      ctx.stroke();
      ctx.globalAlpha = fade;
      ctx.lineWidth = c.width;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, c.width * 0.36);
      ctx.stroke();
      ctx.restore();
    }
  }

  updateVortices(ctx) {
    for (let i = this.vortices.length - 1; i >= 0; i--) {
      const v = this.vortices[i];
      v.life--;
      if (v.life <= 0) { this.vortices.splice(i, 1); continue; }
      v.rot += v.speed;
      const t = 1 - v.life / v.maxLife;
      const scale = t < 0.2 ? t / 0.2 : t > 0.78 ? (1 - t) / 0.22 : 1;
      const r = v.radius * Math.max(0.05, scale);

      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(v.rot);
      ctx.globalAlpha = Math.min(1, scale * 0.9);

      // Soft outer halo using cached glow sprite (zero per-frame gradient allocation)
      const spr = this.getGlowSprite(v.colorA);
      ctx.globalAlpha = Math.min(0.65, scale * 0.65);
      ctx.drawImage(spr, -r, -r, r * 2, r * 2);

      // Magic concentric dashed rune rings (layered glow stroke, zero shadowBlur)
      ctx.globalAlpha = Math.min(1, scale * 0.9);
      ctx.strokeStyle = v.colorA;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-v.rot * 1.8);
      ctx.strokeStyle = v.colorB;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Spiral elemental ribbons (3 lightweight arms)
      const arms = this.lowFx ? 2 : 4;
      for (let a = 0; a < arms; a++) {
        ctx.save();
        ctx.rotate(((Math.PI * 2) / arms) * a + v.rot * 0.7);
        ctx.strokeStyle = a % 2 === 0 ? v.colorA : v.colorB;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) {
          const frac = s / 12;
          const ang = frac * Math.PI * 1.45 * v.dir;
          const rad = frac * r * 0.92;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (v.hex) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k;
          const px = Math.cos(ang) * r * 0.74;
          const py = Math.sin(ang) * r * 0.74;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  updateRings(ctx) {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life--;
      if (r.life <= 0) { this.rings.splice(i, 1); continue; }
      const p = 1 - r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - p, 3);
      const rad = r.r0 + (r.r1 - r.r0) * eased;
      const lw = Math.max(1.5, r.width * (1 - p));
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.globalAlpha = (1 - p) * 0.32;
      ctx.lineWidth = lw * 2.6;
      ctx.stroke();
      ctx.globalAlpha = (1 - p) * 0.95;
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.restore();
    }
  }

  updateMissiles(ctx) {
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.t += m.speed;
      if (m.t >= 1) {
        this.missiles.splice(i, 1);
        if (m.onImpact) m.onImpact(m.x2, m.y2);
        continue;
      }
      const inv = 1 - m.t;
      const x = inv * inv * m.x1 + 2 * inv * m.t * m.cx + m.t * m.t * m.x2;
      const y = inv * inv * m.y1 + 2 * inv * m.t * m.cy + m.t * m.t * m.y2;
      m.trail.push({ x, y });
      if (m.trail.length > 9) m.trail.shift();

      if (!this.lowFx && Math.random() < 0.35 && this.particles.length < 95) {
        this.particles.push({
          x, y,
          vx: (Math.random() - 0.5) * 2.0,
          vy: (Math.random() - 0.5) * 2.0,
          gravity: 0.03,
          drag: 0.94,
          size: m.size * 0.45,
          color: m.color,
          shape: 'circle',
          glow: true,
          rot: 0,
          vrot: 0,
          life: 14,
          maxLife: 14
        });
      }

      // Draw glowing comet tail (single polyline + cached sprite core — ZERO shadowBlur!)
      ctx.save();
      if (m.trail.length > 1) {
        ctx.strokeStyle = m.color;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(m.trail[0].x, m.trail[0].y);
        for (let k = 1; k < m.trail.length; k++) ctx.lineTo(m.trail[k].x, m.trail[k].y);
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = m.size * 1.8;
        ctx.stroke();
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = m.size * 0.8;
        ctx.stroke();
      }
      const spr = this.getGlowSprite(m.color);
      const d = m.size * 4.4;
      ctx.globalAlpha = 1;
      ctx.drawImage(spr, x - d * 0.5, y - d * 0.5, d, d);
      ctx.restore();
    }
  }

  updateSlashes(ctx) {
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life--;
      if (s.life <= 0) { this.slashes.splice(i, 1); continue; }
      const p = 1 - s.life / s.maxLife;
      const alpha = Math.max(0, p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75);
      const lw = s.width * (1 - p * 0.55);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, -0.95 + p * 0.4, 0.95 + p * 0.2);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = alpha * 0.34;
      ctx.lineWidth = lw * 2.4;
      ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, lw * 0.35);
      ctx.stroke();
      ctx.restore();
    }
  }

  updateBeams(ctx) {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= 1;
      if (b.life <= 0) { this.beams.splice(i, 1); continue; }
      const ratio = b.life / b.maxLife;
      const lw = b.width * ratio;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.quadraticCurveTo(b.cx, b.cy, b.x2, b.y2);
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = ratio * 0.32;
      ctx.lineWidth = lw * 2.5;
      ctx.stroke();
      ctx.globalAlpha = ratio;
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, lw * 0.38);
      ctx.stroke();
      ctx.restore();
    }
  }

  updateBolts(ctx) {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const l = this.bolts[i];
      l.life -= 1;
      if (l.life <= 0) { this.bolts.splice(i, 1); continue; }
      const ratio = l.life / l.maxLife;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let idx = 0; idx < l.points.length; idx++) {
        const pt = l.points[idx];
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = l.color;
      ctx.globalAlpha = ratio * 0.32;
      ctx.lineWidth = l.width * 2.8;
      ctx.stroke();
      ctx.globalAlpha = ratio;
      ctx.lineWidth = l.width;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = l.width * 0.42;
      ctx.stroke();
      ctx.restore();
    }
  }

  updateParticles(ctx) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= 1;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.rot += p.vrot;

      const alpha = Math.min(1, p.life / (p.maxLife * 0.35));

      // Ultra-fast pre-baked glow sprite path for circular sparks (ZERO shadowBlur!)
      if (p.shape === 'circle' || !p.shape) {
        const spr = this.getGlowSprite(p.color);
        const d = p.size * (p.glow ? 4.2 : 2.6);
        ctx.globalAlpha = alpha;
        ctx.drawImage(spr, p.x - d * 0.5, p.y - d * 0.5, d, d);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.33, p.size, p.size * 0.65);
      } else if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 1.25);
        ctx.lineTo(p.size * 0.55, 0);
        ctx.lineTo(0, p.size * 1.25);
        ctx.lineTo(-p.size * 0.55, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'petal') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.15, p.size * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'flame') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 1.35);
        ctx.quadraticCurveTo(p.size * 0.85, 0, 0, p.size * 0.9);
        ctx.quadraticCurveTo(-p.size * 0.85, 0, 0, -p.size * 1.35);
        ctx.fill();
      } else if (p.shape === 'crystal') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, p.size * 0.22);
        ctx.beginPath();
        ctx.moveTo(-p.size, 0); ctx.lineTo(p.size, 0);
        ctx.moveTo(0, -p.size); ctx.lineTo(0, p.size);
        ctx.stroke();
      } else if (p.shape === 'star') {
        this.drawStar(ctx, 0, 0, 5, p.size, p.size * 0.45);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  updateCoins(ctx, h) {
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.life -= 1;
      c.x += c.vx;
      c.y += c.vy;
      c.vy += 0.38;
      c.spin += c.vspin;
      if (c.life <= 0 || c.y > h + 60) { this.coins.splice(i, 1); continue; }
      const scaleX = Math.max(0.18, Math.abs(Math.cos(c.spin)));
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(scaleX, 1);
      ctx.beginPath();
      ctx.arc(0, 0, c.r, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd700';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#b45309';
      ctx.stroke();
      ctx.restore();
    }
  }

  drawStar(ctx, cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }

  // =========================================================================
  // SPAWNERS (Smart Budgets & Hard Caps for Locked 60fps!)
  // =========================================================================
  burstParticles(x, y, count, colors, opts = {}) {
    const scale = this.lowFx ? 0.32 : 0.58;
    const maxTotal = this.lowFx ? 40 : 110;
    const actualCount = Math.max(3, Math.round(count * scale));
    const speed = opts.speed || 9;
    const size = opts.size || 6;
    const shape = opts.shape || this.getMapTheme().particleShape;
    const gravity = opts.gravity ?? 0.12;
    const life = Math.round((opts.life || 40) * 0.85);
    for (let i = 0; i < actualCount; i++) {
      const ang = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.55;
      const spd = speed * (0.35 + Math.random() * 0.9);
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (opts.lift || 0),
        gravity,
        drag: opts.drag || 0.955,
        size: size * (0.65 + Math.random() * 0.75),
        color: colors[i % colors.length],
        shape,
        glow: opts.glow ?? true,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: life + Math.floor(Math.random() * 14),
        maxLife: life + 14
      });
    }
    if (this.particles.length > maxTotal) {
      this.particles.splice(0, this.particles.length - maxTotal);
    }
    this.ensureLoop();
  }

  spawnRing(x, y, r0, r1, color, width = 8, life = 26) {
    if (this.rings.length > 10) this.rings.shift();
    this.rings.push({ x, y, r0, r1, color, width, life, maxLife: life });
    this.ensureLoop();
  }

  spawnVortex(x, y, radius, colorA, colorB, opts = {}) {
    if (this.vortices.length > 3) this.vortices.shift();
    this.vortices.push({
      x, y, radius, colorA, colorB,
      rot: Math.random() * Math.PI * 2,
      speed: (opts.speed || 0.09) * (opts.dir ?? 1),
      dir: opts.dir ?? 1,
      hex: opts.hex ?? false,
      life: Math.round((opts.life || 50) * (this.lowFx ? 0.65 : 0.88)),
      maxLife: Math.round((opts.life || 50) * (this.lowFx ? 0.65 : 0.88))
    });
    this.ensureLoop();
  }

  spawnCracks(x, y, color, rays = 6, maxLen = 135, width = 4, life = 46) {
    if (this.lowFx) return;
    const actualRays = Math.min(rays, 7);
    const branches = [];
    for (let i = 0; i < actualRays; i++) {
      const baseAng = (Math.PI * 2 * i) / actualRays + (Math.random() - 0.5) * 0.4;
      const pts = [{ x, y }];
      let cx = x, cy = y;
      const steps = 4;
      for (let s = 1; s <= steps; s++) {
        const ang = baseAng + (Math.random() - 0.5) * 0.45;
        const dist = (maxLen / steps) * (0.75 + Math.random() * 0.5);
        cx += Math.cos(ang) * dist;
        cy += Math.sin(ang) * dist;
        pts.push({ x: cx, y: cy });
      }
      branches.push(pts);
    }
    if (this.cracks.length > 4) this.cracks.shift();
    this.cracks.push({ branches, color, width, life, maxLife: life });
    this.ensureLoop();
  }

  spawnSlash(x, y, color, radius = 84, angle = -0.6, width = 12, life = 20) {
    if (this.slashes.length > 8) this.slashes.shift();
    this.slashes.push({ x, y, color, radius, angle, width, life, maxLife: life });
    this.ensureLoop();
  }

  spawnMissile(fromPt, toPt, color, opts = {}) {
    if (this.missiles.length > (this.lowFx ? 4 : 10)) return;
    const midX = (fromPt.x + toPt.x) / 2;
    const midY = (fromPt.y + toPt.y) / 2;
    const spread = opts.spread ?? 160;
    const cx = midX + (Math.random() - 0.5) * spread * 2;
    const cy = midY + (Math.random() - 0.5) * spread * 1.4 - 40;
    this.missiles.push({
      x1: fromPt.x, y1: fromPt.y,
      x2: toPt.x, y2: toPt.y,
      cx, cy,
      t: 0,
      speed: opts.speed || 0.052,
      size: opts.size || 8.5,
      color,
      shape: opts.shape || this.getMapTheme().particleShape,
      trail: [],
      onImpact: opts.onImpact || null
    });
    this.ensureLoop();
  }

  spawnBeam(x1, y1, x2, y2, color = '#ff3b30', width = 14, life = 24) {
    if (this.beams.length > 6) this.beams.shift();
    const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * 90;
    const my = (y1 + y2) / 2 - 40 + (Math.random() - 0.5) * 60;
    this.beams.push({ x1, y1, x2, y2, cx: mx, cy: my, color, width, life, maxLife: life });
    this.ensureLoop();
  }

  spawnLightning(x1, y1, x2, y2, color = '#ffe033', width = 6, life = 20) {
    if (this.bolts.length > (this.lowFx ? 3 : 8)) this.bolts.shift();
    const segs = 9;
    const points = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      points.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 58,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 58
      });
    }
    points.push({ x: x2, y: y2 });
    this.bolts.push({ points, color, width, life, maxLife: life });
    this.ensureLoop();
  }

  spawnCoinShower(count = 32) {
    const w = window.innerWidth;
    const actual = this.lowFx ? Math.min(14, Math.round(count * 0.3)) : Math.min(34, Math.round(count * 0.55));
    for (let i = 0; i < actual; i++) {
      this.coins.push({
        x: w * 0.15 + Math.random() * w * 0.7,
        y: -20 - Math.random() * 200,
        vx: (Math.random() - 0.5) * 6.5,
        vy: 3.5 + Math.random() * 5.5,
        r: 11 + Math.random() * 7,
        spin: Math.random() * Math.PI * 2,
        vspin: 0.18 + Math.random() * 0.18,
        life: 115 + Math.floor(Math.random() * 45)
      });
    }
    if (this.coins.length > 40) this.coins.splice(0, this.coins.length - 40);
    this.ensureLoop();
  }

  shake(level = 'light') {
    if (this.lowFx) return;
    const cls = level === 'apocalypse' ? 'shake-apocalypse' : level === 'heavy' ? 'shake-heavy' : 'shake-light';
    document.body.classList.remove('shake-light', 'shake-heavy', 'shake-apocalypse');
    void document.body.offsetWidth;
    document.body.classList.add(cls);
    setTimeout(() => document.body.classList.remove(cls), 780);
  }

  pulseEdge(mode = 'uno', duration = 1100) {
    if (!this.edgeGlow || this.lowFx) return;
    this.edgeGlow.classList.remove('pulse-uno', 'pulse-danger');
    void this.edgeGlow.offsetWidth;
    this.edgeGlow.classList.add(mode === 'danger' ? 'pulse-danger' : 'pulse-uno');
    setTimeout(() => this.edgeGlow.classList.remove('pulse-uno', 'pulse-danger'), duration);
  }

  spawnOverlayEl(tag, className, styles = {}, html = '', ttl = 1400) {
    if (!this.overlay) return null;
    const el = document.createElement(tag);
    el.className = className;
    Object.entries(styles).forEach(([k, v]) => {
      if (k.startsWith('--')) el.style.setProperty(k, v);
      else el.style[k] = v;
    });
    if (html) el.innerHTML = html;
    this.overlay.appendChild(el);
    setTimeout(() => el.remove(), ttl);
    return el;
  }

  spawnShockwave(x, y, color = '#ffe033') {
    this.spawnRing(x, y, 18, 210, color, 9, 26);
    if (!this.lowFx) {
      this.spawnOverlayEl('div', 'vfx-shockwave', {
        left: `${x}px`, top: `${y}px`, '--ring-color': color
      }, '', 720);
    }
  }

  spawnStamp(x, y, text, color = '#ffe124', glow = 'rgba(255,225,36,0.9)') {
    this.spawnOverlayEl('div', 'vfx-stamp', {
      left: `${x}px`, top: `${y}px`, '--stamp-color': color, '--stamp-glow': glow
    }, text, 1200);
  }

  spawnBanner(title, sub, accent = '#ffe033', cardImg = null) {
    if (this.overlay) {
      this.overlay.querySelectorAll('.vfx-banner').forEach((b) => b.remove());
    }
    const theme = this.getMapTheme();
    const preview = cardImg
      ? `<div class="vfx-banner-card-preview">${cardArtHTML(cardImg, title)}</div>`
      : '';
    this.spawnOverlayEl('div', 'vfx-banner', { '--vfx-accent': accent }, `
      ${preview}
      <div class="vfx-banner-element">${theme.name.toUpperCase()}</div>
      <div class="vfx-banner-title">${title}</div>
      ${sub ? `<div class="vfx-banner-sub">${sub}</div>` : ''}
    `, 1500);
  }

  spawnVignette(color = 'rgba(220, 20, 30, 0.72)') {
    if (this.lowFx) return;
    this.spawnOverlayEl('div', 'vfx-vignette-flash', { '--flash-color': color }, '', 1050);
  }

  // =========================================================================
  // OPTIMIZED UNO! CARD FLIGHT (GPU Web Animations + Minimal Sparks)
  // =========================================================================
  flyCard(fromPt, toPt, imgSrc, opts = {}) {
    if (!this.flightLayer) return Promise.resolve();
    const theme = this.getMapTheme();
    if (!opts.noTrail && !this.lowFx) {
      const steps = 3;
      for (let i = 0; i < steps; i++) {
        setTimeout(() => {
          const t = (i + 1) / (steps + 1);
          const x = fromPt.x + (toPt.x - fromPt.x) * t;
          const y = fromPt.y + (toPt.y - fromPt.y) * t - Math.sin(t * Math.PI) * 48;
          this.burstParticles(x, y, 2, theme.palette, { speed: 2.2, size: 4, life: 15, gravity: 0.04, shape: 'circle' });
        }, i * 55);
      }
    }

    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'flying-card';
      el.innerHTML = cardArtHTML(imgSrc);
      const dur = opts.duration || 330;
      const spin = opts.spin ?? (Math.random() * 22 - 11);
      const scaleStart = opts.scaleStart ?? 0.92;
      const scaleEnd = opts.scaleEnd ?? 1.04;
      const arcLift = opts.arcLift ?? -54;

      el.style.left = `${fromPt.x}px`;
      el.style.top = `${fromPt.y}px`;
      el.style.transform = `translate3d(-50%, -50%, 0) scale(${scaleStart}) rotate(0deg)`;
      this.flightLayer.appendChild(el);

      const dx = toPt.x - fromPt.x;
      const dy = toPt.y - fromPt.y;
      const anim = el.animate([
        { transform: `translate3d(-50%, -50%, 0) scale(${scaleStart}) rotate(0deg)`, opacity: 0.95 },
        { transform: `translate3d(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 + arcLift}px), 0) scale(${Math.max(scaleStart, scaleEnd) * 1.1}) rotate(${spin * 0.6}deg)`, opacity: 1, offset: 0.52 },
        { transform: `translate3d(calc(-50% + ${dx}px), calc(-50% + ${dy}px), 0) scale(${scaleEnd}) rotate(${spin}deg)`, opacity: 1 }
      ], {
        duration: dur,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards'
      });

      anim.onfinish = () => {
        el.remove();
        resolve();
      };
    });
  }

  flyDrawBarrage(fromPt, toPt, backImg, count = 1) {
    const cap = this.lowFx ? 3 : 5;
    const visualCount = Math.min(count, cap);
    for (let i = 0; i < visualCount; i++) {
      setTimeout(() => {
        sfx.cardDraw();
        this.flyCard(
          fromPt,
          { x: toPt.x + (Math.random() - 0.5) * 28, y: toPt.y + (Math.random() - 0.5) * 20 },
          backImg,
          { duration: 260, scaleStart: 0.72, scaleEnd: 0.62, spin: (Math.random() - 0.5) * 32, arcLift: -34, noTrail: true }
        );
      }, i * 55);
    }
  }

  flySwapArcs(ptA, ptB, backImg) {
    const reps = this.lowFx ? 2 : 3;
    for (let i = 0; i < reps; i++) {
      setTimeout(() => {
        this.flyCard(ptA, ptB, backImg, { duration: 380, scaleStart: 0.68, scaleEnd: 0.68, arcLift: -85, spin: 22, noTrail: true });
        this.flyCard(ptB, ptA, backImg, { duration: 380, scaleStart: 0.68, scaleEnd: 0.68, arcLift: 85, spin: -22, noTrail: true });
      }, i * 75);
    }
  }

  flyRotateRing(seatPts, direction, backImg) {
    const n = seatPts.length;
    if (n < 2) return;
    const perSeat = (this.lowFx || n > 6) ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const next = (i + (direction >= 0 ? 1 : -1) + n) % n;
      for (let k = 0; k < perSeat; k++) {
        setTimeout(() => {
          this.flyCard(seatPts[i], seatPts[next], backImg, {
            duration: 420, scaleStart: 0.62, scaleEnd: 0.62, arcLift: -54, spin: direction >= 0 ? 24 : -24, noTrail: true
          });
        }, k * 80);
      }
    }
  }

  // Helper: Launch homing elemental missile barrage from caster -> target!
  fireElementalBarrage(fromPt, toPt, count, theme, accentColor, onFinalHit) {
    const maxCap = this.lowFx ? 2 : 5;
    const clamped = Math.max(1, Math.min(count, maxCap));
    for (let i = 0; i < clamped; i++) {
      setTimeout(() => {
        const col = i % 2 === 0 ? theme.primary : accentColor;
        this.spawnMissile(fromPt, toPt, col, {
          speed: 0.05 + Math.random() * 0.02,
          size: count >= 12 ? 10.5 : 8,
          spread: 170,
          shape: theme.particleShape,
          onImpact: (ix, iy) => {
            this.spawnRing(ix, iy, 12, 110, col, 6, 18);
            this.burstParticles(ix, iy, 10, [col, ...theme.palette], { speed: 9.5, size: 6 });
            if (i === clamped - 1 && onFinalHit) onFinalHit(ix, iy);
          }
        });
      }, i * 70);
    }
  }

  // =========================================================================
  // SPELL CARD CINEMATIC MOTION DISPATCHER — MAP-FUSED & MULTI-STAGE!
  // =========================================================================
  playSpellVFX(card, ctx = {}) {
    const theme = this.getMapTheme();
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.45;
    const casterPt = ctx.casterPt || { x: cx, y: window.innerHeight - 120 };
    const targetPt = ctx.targetPt || { x: cx, y: cy };
    const allTargetPts = ctx.allTargetPts || [targetPt];
    const cardAccent = COLOR_HEX[ctx.chosenColor || card.color] || theme.primary;
    const fusePalette = [cardAccent, ...theme.palette];
    const vfx = card.vfx || 'card_slam';
    const backImg = ctx.cardBack || 'assets/cards/80_Card_Back_Rainbow.webp';

    switch (vfx) {
      case 'card_slam': {
        this.spawnRing(cx, cy, 18, 128, cardAccent, 6, 22);
        this.spawnRing(cx, cy, 10, 96, theme.secondary, 3, 18);
        this.burstParticles(cx, cy, 20, fusePalette, { speed: 8, size: 5.5, life: 28 });
        break;
      }

      case 'skip_stamp': {
        sfx.skip();
        ambient.triggerWeatherSurge(0.5);
        this.shake('light');
        this.spawnVortex(targetPt.x, targetPt.y, 95, '#ff3b30', theme.primary, { life: 36, speed: 0.14 });
        this.spawnSlash(targetPt.x, targetPt.y, '#ff3b30', 76, -0.7, 13, 22);
        this.spawnSlash(targetPt.x, targetPt.y, theme.secondary, 76, 0.85, 11, 22);
        this.spawnShockwave(targetPt.x, targetPt.y, '#ff3b30');
        this.spawnStamp(targetPt.x, targetPt.y, 'CẤM LƯỢT!', '#ff453a', 'rgba(255,69,58,0.95)');
        this.burstParticles(targetPt.x, targetPt.y, 32, ['#ff3b30', ...theme.palette], { speed: 12, size: 7 });
        break;
      }

      case 'skip_nova': {
        sfx.skip();
        ambient.triggerWeatherSurge(0.95);
        this.shake('heavy');
        this.spawnVortex(cx, cy, 190, '#ff3b30', theme.primary, { life: 48, speed: 0.16 });
        this.spawnShockwave(cx, cy, '#ff3b30');
        setTimeout(() => this.spawnShockwave(cx, cy, theme.secondary), 130);
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#ff453a', card.file);
        allTargetPts.forEach((pt, idx) => {
          setTimeout(() => {
            this.spawnBeam(cx, cy, pt.x, pt.y, '#ff453a', 14, 26);
            this.spawnSlash(pt.x, pt.y, '#ff3b30', 72, -0.7, 12, 22);
            this.spawnSlash(pt.x, pt.y, theme.secondary, 72, 0.85, 10, 22);
            this.spawnStamp(pt.x, pt.y, 'CẤM!', '#ff453a');
            this.burstParticles(pt.x, pt.y, 24, fusePalette, { speed: 11 });
          }, idx * 75);
        });
        break;
      }

      case 'vortex_reverse': {
        sfx.reverse();
        ambient.triggerWeatherSurge(0.7);
        this.burstOrbitalRing();
        this.spawnVortex(cx, cy, 185, cardAccent, theme.secondary, { life: 52, speed: 0.17, dir: ctx.direction ?? -1 });
        this.spawnShockwave(cx, cy, cardAccent);
        this.spawnStamp(cx, cy, 'ĐẢO CHIỀU!', cardAccent);
        this.burstParticles(cx, cy, 40, fusePalette, { speed: 13, size: 7 });
        break;
      }

      case 'vortex_attack':
      case 'vortex_heavy': {
        const heavy = vfx === 'vortex_heavy';
        sfx.reverse();
        sfx.drawAttack(card.stackValue || 6);
        ambient.triggerWeatherSurge(heavy ? 1.2 : 0.8);
        this.burstOrbitalRing();
        this.shake(heavy ? 'heavy' : 'light');
        this.spawnVignette(theme.vignette);
        this.spawnVortex(cx, cy, heavy ? 225 : 175, theme.primary, theme.secondary, { life: 58, speed: 0.19, dir: ctx.direction ?? -1 });
        this.fireElementalBarrage(casterPt, targetPt, heavy ? 7 : 4, theme, '#ff6a00', (ix, iy) => {
          this.spawnCracks(ix, iy, theme.crackColor, heavy ? 8 : 5, heavy ? 140 : 95);
          this.spawnStamp(ix, iy, `+${card.param}!`, '#ff453a');
        });
        this.spawnBanner(card.viName.toUpperCase(), `Đảo chiều & giáng +${card.param} lá!`, theme.primary, card.file);
        break;
      }

      case 'draw_blast':
      case 'draw_heavy': {
        const heavy = vfx === 'draw_heavy';
        sfx.drawAttack(card.param || 4);
        ambient.triggerWeatherSurge(heavy ? 1.1 : 0.6);
        this.shake(heavy ? 'heavy' : 'light');
        this.fireElementalBarrage(casterPt, targetPt, heavy ? 6 : 3, theme, cardAccent, (ix, iy) => {
          this.spawnShockwave(ix, iy, heavy ? theme.danger : cardAccent);
          if (heavy) this.spawnCracks(ix, iy, theme.crackColor, 7, 130);
          this.spawnStamp(ix, iy, `+${card.param}!`, '#ff453a', 'rgba(255,59,48,0.95)');
        });
        if (heavy) {
          this.spawnVignette(theme.vignette);
          this.spawnBanner(card.viName.toUpperCase(), card.desc, theme.primary, card.file);
        }
        break;
      }

      case 'cataclysm':
      case 'sudden_death':
      case 'apocalypse':
      case 'apocalypse_nuke': {
        // FULL-SCREEN CINEMATIC ULTIMATE!
        sfx.drawAttack(card.param || 25);
        ambient.triggerWeatherSurge(1.5);
        this.shake('apocalypse');
        this.pulseEdge('danger', 1900);
        this.spawnVignette(theme.vignette);
        this.spawnVortex(cx, cy, 260, theme.danger, theme.secondary, { life: 68, speed: 0.16, hex: true });

        // Sky-rift elemental lightning strikes + meteor crash onto target!
        for (let i = 0; i < 6; i++) {
          setTimeout(() => {
            this.spawnLightning(
              targetPt.x + (Math.random() - 0.5) * 340,
              0,
              targetPt.x + (Math.random() - 0.5) * 30,
              targetPt.y + (Math.random() - 0.5) * 30,
              i % 2 === 0 ? theme.primary : theme.secondary,
              8, 28
            );
          }, i * 75);
        }
        this.fireElementalBarrage({ x: cx, y: 0 }, targetPt, 8, theme, theme.danger, (ix, iy) => {
          this.shake('apocalypse');
          this.spawnCracks(ix, iy, theme.crackColor, 10, 195, 5.5, 68);
          this.spawnShockwave(ix, iy, theme.danger);
          setTimeout(() => this.spawnShockwave(ix, iy, theme.secondary), 110);
          if (card.param) this.spawnStamp(ix, iy, `+${card.param}!`, '#ff2d55', 'rgba(255,45,85,0.98)');
          else this.spawnStamp(ix, iy, 'BOOM!', '#ff2d55', 'rgba(255,45,85,0.98)');
          this.burstParticles(ix, iy, 80, [theme.danger, ...theme.palette], { speed: 19, size: 9 });
        });
        this.spawnBanner(
          vfx === 'sudden_death' ? `TỬ THẦN +${card.param}!` : card.viName.toUpperCase(),
          card.desc, theme.danger, card.file
        );
        break;
      }

      case 'sniper_attack':
      case 'sniper_light':
      case 'sniper_heavy':
      case 'sniper_skip':
      case 'sniper_cleanse': {
        sfx.sniperLock();
        ambient.triggerWeatherSurge(0.9);
        const isCleanse = vfx === 'sniper_cleanse';
        const col = isCleanse ? '#22d150' : theme.danger;
        this.spawnOverlayEl('div', 'vfx-crosshair', { left: `${targetPt.x}px`, top: `${targetPt.y}px` }, `
          <svg viewBox="0 0 120 120" width="144" height="144">
            <circle cx="60" cy="60" r="50" fill="none" stroke="${col}" stroke-width="4" stroke-dasharray="14 8"/>
            <circle cx="60" cy="60" r="32" fill="none" stroke="${theme.secondary}" stroke-width="3" stroke-dasharray="8 6"/>
            <circle cx="60" cy="60" r="10" fill="${col}" opacity="0.5"/>
            <line x1="60" y1="2" x2="60" y2="34" stroke="${col}" stroke-width="5"/>
            <line x1="60" y1="86" x2="60" y2="118" stroke="${col}" stroke-width="5"/>
            <line x1="2" y1="60" x2="34" y2="60" stroke="${col}" stroke-width="5"/>
            <line x1="86" y1="60" x2="118" y2="60" stroke="${col}" stroke-width="5"/>
          </svg>
        `, 1050);

        setTimeout(() => {
          this.shake(vfx === 'sniper_heavy' ? 'heavy' : 'light');
          this.spawnBeam(casterPt.x, casterPt.y, targetPt.x, targetPt.y, col, 22, 30);
          this.spawnLightning(casterPt.x, casterPt.y, targetPt.x, targetPt.y, theme.secondary, 5, 24);
          this.spawnSlash(targetPt.x, targetPt.y, col, 90, -0.5, 14, 24);
          this.spawnCracks(targetPt.x, targetPt.y, col, 7, 135);
          this.spawnShockwave(targetPt.x, targetPt.y, col);
          const lbl = vfx === 'sniper_skip' ? 'KHÓA MỤC TIÊU!' : isCleanse ? `-${card.param} LÁ!` : card.param ? `+${card.param}!` : 'KHÓA ĐÍCH!';
          this.spawnStamp(targetPt.x, targetPt.y, lbl, col);
          this.burstParticles(targetPt.x, targetPt.y, 48, [col, ...theme.palette], { speed: 15, size: 7.5 });
        }, 300);
        this.spawnBanner(card.viName.toUpperCase(), card.desc, col, card.file);
        break;
      }

      case 'aoe_storm':
      case 'storm_all':
      case 'aoe_cataclysm': {
        const mega = vfx === 'aoe_cataclysm';
        sfx.drawAttack(card.param || 10);
        ambient.triggerWeatherSurge(1.4);
        this.shake(mega ? 'apocalypse' : 'heavy');
        this.pulseEdge('danger', 1400);
        this.spawnVignette(theme.vignette);
        this.spawnVortex(cx, cy, mega ? 260 : 200, theme.primary, theme.secondary, { life: 60, speed: 0.16 });
        this.spawnShockwave(cx, cy, theme.primary);
        setTimeout(() => this.spawnShockwave(cx, cy, theme.secondary), 130);
        allTargetPts.forEach((pt, idx) => {
          setTimeout(() => {
            this.spawnLightning(cx, cy, pt.x, pt.y, theme.primary, 7, 28);
            this.spawnMissile({ x: cx, y: cy }, pt, theme.secondary, {
              speed: 0.065, size: 10, spread: 100,
              onImpact: (ix, iy) => {
                this.spawnCracks(ix, iy, theme.crackColor, 6, 120);
                this.spawnShockwave(ix, iy, theme.danger);
                if (card.param) this.spawnStamp(ix, iy, `+${card.param}!`, '#ff453a');
                this.burstParticles(ix, iy, 32, [theme.danger, ...theme.palette], { speed: 13 });
              }
            });
          }, idx * 100);
        });
        this.spawnBanner(card.viName.toUpperCase(), card.desc, theme.primary, card.file);
        break;
      }

      case 'shield_dome':
      case 'shield_mega': {
        const mega = vfx === 'shield_mega';
        sfx.shield();
        ambient.triggerWeatherSurge(0.75);
        const sCol = document.body.dataset.arena === 'emerald' ? '#22d150' : '#38bdf8';
        this.spawnVortex(casterPt.x, casterPt.y, mega ? 165 : 130, sCol, theme.secondary, { life: 64, speed: 0.08, hex: true });
        this.spawnOverlayEl('div', 'vfx-shield-dome', { left: `${casterPt.x}px`, top: `${casterPt.y}px` }, '', 1300);
        this.spawnShockwave(casterPt.x, casterPt.y, sCol);
        setTimeout(() => this.spawnRing(casterPt.x, casterPt.y, 30, 190, theme.secondary, 5, 26), 140);
        this.spawnBanner(card.viName.toUpperCase(), card.desc, sCol, card.file);
        this.burstParticles(casterPt.x, casterPt.y, 46, [sCol, '#ffffff', ...theme.palette], { speed: 12, size: 7 });
        break;
      }

      case 'mirror_reflect':
      case 'counter_strike': {
        sfx.reflect();
        ambient.triggerWeatherSurge(1.0);
        this.shake('heavy');
        this.spawnVortex(casterPt.x, casterPt.y, 130, '#00e5ff', theme.secondary, { life: 48, hex: true });
        this.spawnOverlayEl('div', 'vfx-shield-dome', { left: `${casterPt.x}px`, top: `${casterPt.y}px` }, '', 950);
        this.spawnBeam(casterPt.x, casterPt.y, targetPt.x, targetPt.y, '#00e5ff', 22, 34);
        this.spawnLightning(casterPt.x, casterPt.y, targetPt.x, targetPt.y, theme.secondary, 6, 26);
        this.spawnSlash(targetPt.x, targetPt.y, '#00e5ff', 95, -0.5, 14, 24);
        this.spawnCracks(targetPt.x, targetPt.y, '#00e5ff', 7, 130);
        this.spawnStamp(cx, cy, vfx === 'counter_strike' ? 'PHẢN CÔNG!' : 'PHẢN ĐÒN!', '#00e5ff', 'rgba(0,229,255,0.95)');
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#00e5ff', card.file);
        this.burstParticles(targetPt.x, targetPt.y, 52, ['#00e5ff', '#ffe033', '#ffffff'], { speed: 15, shape: 'crystal' });
        break;
      }

      case 'ice_freeze': {
        sfx.freeze();
        ambient.triggerWeatherSurge(1.3);
        this.shake('light');
        this.spawnVignette('rgba(56, 189, 248, 0.52)');
        this.spawnCracks(targetPt.x, targetPt.y, '#7dd3fc', 9, 165, 4.5, 65);
        this.spawnVortex(targetPt.x, targetPt.y, 125, '#38bdf8', '#e0f2fe', { life: 56, speed: 0.1, hex: true });
        this.spawnOverlayEl('div', 'vfx-ice-crystal', { left: `${targetPt.x}px`, top: `${targetPt.y}px` }, `
          <svg viewBox="0 0 120 120" width="176" height="176">
            <g stroke="#e0f2fe" stroke-width="5" stroke-linecap="round">
              <line x1="60" y1="6" x2="60" y2="114"/><line x1="6" y1="60" x2="114" y2="60"/>
              <line x1="20" y1="20" x2="100" y2="100"/><line x1="100" y1="20" x2="20" y2="100"/>
            </g>
            <polygon points="60,26 88,44 88,76 60,94 32,76 32,44" fill="rgba(56,189,248,0.52)" stroke="#ffffff" stroke-width="3.5"/>
          </svg>
        `, 1300);
        this.spawnStamp(targetPt.x, targetPt.y, 'ĐÓNG BĂNG!', '#7dd3fc', 'rgba(56,189,248,0.95)');
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#38bdf8', card.file);
        this.burstParticles(targetPt.x, targetPt.y, 56, ['#e0f2fe', '#7dd3fc', '#38bdf8', '#ffffff'], { speed: 12, shape: 'crystal', gravity: 0.06 });
        break;
      }

      case 'angel_halo': {
        sfx.cleanse();
        ambient.triggerWeatherSurge(0.7);
        this.spawnVortex(casterPt.x, casterPt.y, 145, '#fde047', '#ffffff', { life: 60, speed: 0.07 });
        this.spawnOverlayEl('div', 'vfx-angel-halo', { left: `${casterPt.x}px`, top: `${casterPt.y}px` }, '', 1400);
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#fde047', card.file);
        this.burstParticles(casterPt.x, casterPt.y, 50, ['#fde047', '#fef08a', '#ffffff', '#4ade80'], { speed: 11, lift: 4, shape: 'star', gravity: 0.03 });
        break;
      }

      case 'swap_arc':
      case 'swap_attack': {
        sfx.swap();
        ambient.triggerWeatherSurge(0.8);
        this.flySwapArcs(casterPt, targetPt, backImg);
        this.spawnVortex(casterPt.x, casterPt.y, 95, theme.secondary, theme.primary, { life: 45 });
        this.spawnVortex(targetPt.x, targetPt.y, 95, theme.primary, theme.secondary, { life: 45, dir: -1 });
        this.spawnBeam(casterPt.x, casterPt.y, targetPt.x, targetPt.y, theme.secondary, 12, 30);
        this.spawnBanner(card.viName.toUpperCase(), card.desc, theme.secondary, card.file);
        this.burstParticles(casterPt.x, casterPt.y, 26, fusePalette, { speed: 9, shape: 'star' });
        this.burstParticles(targetPt.x, targetPt.y, 26, fusePalette, { speed: 9, shape: 'star' });
        break;
      }

      case 'rotate_hands': {
        sfx.swap();
        ambient.triggerWeatherSurge(0.9);
        this.burstOrbitalRing();
        this.spawnVortex(cx, cy, 220, theme.primary, theme.secondary, { life: 58, speed: 0.14, dir: ctx.direction ?? 1 });
        if (ctx.allSeatPts) this.flyRotateRing(ctx.allSeatPts, ctx.direction ?? 1, backImg);
        this.spawnShockwave(cx, cy, theme.secondary);
        this.spawnBanner(card.viName.toUpperCase(), card.desc, theme.secondary, card.file);
        this.burstParticles(cx, cy, 44, ['#ff3b30', '#ffe033', '#1e90ff', '#22d150'], { speed: 13, shape: 'star' });
        break;
      }

      case 'chaos_vortex': {
        sfx.chaos();
        ambient.triggerWeatherSurge(1.4);
        this.shake('heavy');
        this.burstOrbitalRing();
        this.spawnVortex(cx, cy, 270, theme.primary, '#00e5ff', { life: 72, speed: 0.2, hex: true });
        this.spawnShockwave(cx, cy, theme.primary);
        setTimeout(() => this.spawnShockwave(cx, cy, '#00e5ff'), 160);
        if (ctx.allSeatPts) {
          ctx.allSeatPts.forEach((pt) => {
            this.flyCard(pt, { x: cx, y: cy }, backImg, { duration: 360, scaleStart: 0.65, scaleEnd: 0.4, spin: 180 });
            setTimeout(() => this.flyCard({ x: cx, y: cy }, pt, backImg, { duration: 380, scaleStart: 0.4, scaleEnd: 0.68, spin: -180 }), 340);
          });
        }
        this.spawnBanner(card.viName.toUpperCase(), card.desc, theme.primary, card.file);
        this.burstParticles(cx, cy, 70, ['#ff3b30', '#ffe033', '#00e5ff', '#22d150', '#fff'], { speed: 16, shape: 'star' });
        break;
      }

      case 'steal_slash': {
        sfx.steal();
        ambient.triggerWeatherSurge(0.75);
        this.spawnSlash(targetPt.x, targetPt.y, theme.primary, 92, -0.75, 14, 22);
        setTimeout(() => this.spawnSlash(targetPt.x, targetPt.y, theme.secondary, 84, 0.55, 12, 22), 90);
        this.spawnBeam(targetPt.x, targetPt.y, casterPt.x, casterPt.y, theme.primary, 14, 28);
        this.flyDrawBarrage(targetPt, casterPt, backImg, Math.max(1, Math.min(card.param || 2, 5)));
        this.spawnBanner(card.viName.toUpperCase(), card.desc, theme.primary, card.file);
        this.burstParticles(targetPt.x, targetPt.y, 34, fusePalette, { speed: 12, shape: 'shard' });
        break;
      }

      case 'radar_scan': {
        sfx.shield();
        this.spawnVortex(cx, cy, 240, '#22d150', '#86efac', { life: 54, speed: 0.11, hex: true });
        allTargetPts.forEach((pt) => this.spawnRing(pt.x, pt.y, 15, 130, '#22d150', 6, 30));
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#22d150', card.file);
        this.burstParticles(cx, cy, 34, ['#22d150', '#86efac', '#fff'], { speed: 10 });
        break;
      }

      case 'cleanse_burst':
      case 'cleanse_attack': {
        sfx.cleanse();
        ambient.triggerWeatherSurge(0.75);
        this.spawnVortex(casterPt.x, casterPt.y, 150, '#22d150', theme.secondary, { life: 52, speed: 0.1 });
        this.spawnShockwave(casterPt.x, casterPt.y, '#22d150');
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#22d150', card.file);
        this.burstParticles(casterPt.x, casterPt.y, 46, ['#22d150', ...theme.palette], { speed: 13, lift: 3, shape: 'star' });
        if (vfx === 'cleanse_attack') {
          this.fireElementalBarrage(casterPt, targetPt, 4, theme, '#ff3b30', (ix, iy) => {
            this.spawnStamp(ix, iy, `+${card.param}!`, '#ff3b30');
          });
        }
        break;
      }

      case 'time_warp': {
        sfx.cleanse();
        this.spawnVortex(casterPt.x, casterPt.y, 160, '#ffe033', '#00e5ff', { life: 58, speed: 0.22, hex: true });
        this.spawnShockwave(casterPt.x, casterPt.y, '#ffe033');
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#ffe033', card.file);
        this.burstParticles(casterPt.x, casterPt.y, 42, ['#ffe033', '#00e5ff', '#fff'], { speed: 12, shape: 'star' });
        break;
      }

      case 'double_surge':
      case 'mirror_copy': {
        sfx.reflect();
        ambient.triggerWeatherSurge(1.1);
        this.shake('heavy');
        this.spawnVortex(cx, cy, 200, '#ffe033', theme.primary, { life: 56, speed: 0.18, hex: true });
        this.spawnLightning(cx - 140, cy - 140, cx + 140, cy + 140, '#ffe033', 7, 26);
        this.spawnLightning(cx + 140, cy - 140, cx - 140, cy + 140, theme.primary, 7, 26);
        this.spawnStamp(cx, cy, vfx === 'double_surge' ? 'x2!' : 'SAO CHÉP!', '#ffe033');
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#ffe033', card.file);
        this.burstParticles(cx, cy, 52, ['#ffe033', ...theme.palette], { speed: 15, shape: 'star' });
        break;
      }

      case 'color_lock': {
        sfx.lock();
        ambient.triggerWeatherSurge(0.8);
        this.shake('light');
        this.spawnOverlayEl('div', 'vfx-chain-bar', { '--chain-rot': '28deg' }, '', 1250);
        this.spawnOverlayEl('div', 'vfx-chain-bar', { '--chain-rot': '-28deg' }, '', 1250);
        this.spawnRing(cx, cy, 25, 190, cardAccent, 9, 30);
        this.spawnBanner(card.viName.toUpperCase(), card.desc, cardAccent, card.file);
        this.burstParticles(cx, cy, 38, ['#e2e8f0', '#ffe033', cardAccent], { speed: 12, shape: 'shard' });
        break;
      }

      case 'color_prism': {
        sfx.cleanse();
        this.spawnVortex(cx, cy, 170, cardAccent, theme.secondary, { life: 42, speed: 0.14 });
        this.spawnShockwave(cx, cy, cardAccent);
        this.burstParticles(cx, cy, 36, [cardAccent, '#ff3b30', '#1e90ff', '#ffe033', '#22d150', '#ff2e97', '#00e5c3'], { speed: 12, shape: 'star' });
        break;
      }

      case 'dual_color': {
        sfx.cleanse();
        this.spawnVortex(cx, cy, 210, '#ffe033', '#00e5ff', { life: 58, speed: 0.14 });
        this.spawnShockwave(cx, cy, '#ffe033');
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#ffe033', card.file);
        this.burstParticles(cx, cy, 46, ['#ff3b30', '#1e90ff', '#ffe033', '#22d150'], { speed: 13, shape: 'star' });
        break;
      }

      case 'roulette':
      case 'roulette_mega':
      case 'decree':
      case 'decree_burst':
      default: {
        sfx.cleanse();
        ambient.triggerWeatherSurge(0.8);
        this.spawnVortex(cx, cy, 200, theme.primary, theme.secondary, { life: 54, speed: 0.14 });
        this.spawnShockwave(cx, cy, theme.secondary);
        this.spawnBanner(card.viName.toUpperCase(), card.desc, theme.secondary, card.file);
        this.burstParticles(cx, cy, 44, ['#ff3b30', '#1e90ff', '#ffe033', '#22d150'], { speed: 13, shape: 'star' });
        break;
      }
    }
  }

  burstOrbitalRing() {
    const ring = document.getElementById('orbitalRing');
    if (!ring) return;
    ring.classList.add('spin-burst');
    setTimeout(() => ring.classList.remove('spin-burst'), 800);
  }

  playUnoBurst(playerName) {
    sfx.unoShout();
    ambient.triggerWeatherSurge(1.1);
    this.pulseEdge('uno', 1500);
    this.spawnOverlayEl('div', 'vfx-speedlines', {}, '', 1050);
    this.spawnVortex(window.innerWidth / 2, window.innerHeight * 0.45, 240, '#ffe838', '#ff6a00', { life: 55, speed: 0.16 });
    this.spawnStamp(window.innerWidth / 2, window.innerHeight * 0.42, 'UNO!!', '#ffe838', 'rgba(255,100,0,0.95)');
    this.spawnBanner(`${playerName} HÔ UNO!`, 'Chỉ còn 1 lá bài duy nhất!', '#ffe838');
    this.burstParticles(window.innerWidth / 2, window.innerHeight * 0.45, 58, ['#ffe033', '#ff3b30', '#1e90ff', '#22d150', '#fff'], { speed: 16, shape: 'star' });
    this.spawnCoinShower(18);
  }

  playMercyKO(targetPt, playerName) {
    sfx.mercyKO();
    ambient.triggerWeatherSurge(1.5);
    this.shake('apocalypse');
    this.pulseEdge('danger', 1900);
    this.spawnVignette('rgba(190, 8, 22, 0.84)');
    this.spawnCracks(targetPt.x, targetPt.y, '#ff1744', 10, 185, 5, 68);
    this.spawnLightning(targetPt.x, 0, targetPt.x, targetPt.y, '#ff1744', 8, 28);
    this.spawnShockwave(targetPt.x, targetPt.y, '#ff1744');
    this.spawnStamp(targetPt.x, targetPt.y, 'K.O!', '#ff1744');
    this.spawnBanner(`${playerName.toUpperCase()} BỊ LOẠI!`, 'Vượt giới hạn No Mercy!', '#ff1744');
    this.burstParticles(targetPt.x, targetPt.y, 75, ['#ff1744', '#111827', '#ffe033', '#ff6a00'], { speed: 18, shape: 'shard' });
  }

  playVictoryCelebration(isHumanWin) {
    if (isHumanWin) {
      sfx.victory();
      ambient.triggerWeatherSurge(1.2);
      this.spawnCoinShower(70);
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight * 0.4;
      this.burstParticles(cx, cy, 85, ['#ffe033', '#ff3b30', '#1e90ff', '#22d150', '#ffffff'], { speed: 16, shape: 'rect', gravity: 0.22, life: 84 });
      setTimeout(() => this.spawnCoinShower(50), 650);
    } else {
      sfx.mercyKO();
    }
  }
}

export const vfx = new VFXEngine();
