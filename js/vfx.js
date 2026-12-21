// ============================================================================
// UNO!™ NO MERCY PLUS — Spell Motion & Canvas VFX Engine
// Authentic UNO! Mobile card flight physics + 20+ specialized spell animations
// ============================================================================

import { sfx } from './audio.js';
import { cardArtHTML } from './cards-data.js';

const COLOR_HEX = {
  red: '#ff3b30',
  blue: '#1e90ff',
  yellow: '#ffe033',
  green: '#22d150',
  wild: '#ffd83b'
};

class VFXEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.overlay = null;
    this.flightLayer = null;
    this.edgeGlow = null;
    this.particles = [];
    this.beams = [];
    this.bolts = [];
    this.coins = [];
    this.rafId = null;
    this.running = false;
  }

  init() {
    this.canvas = document.getElementById('vfxCanvas');
    this.overlay = document.getElementById('vfxOverlay');
    this.flightLayer = document.getElementById('flightLayer');
    this.edgeGlow = document.getElementById('arenaEdgeGlow');
    if (this.canvas) {
      this.ctx = this.canvas.getContext('2d');
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }
  }

  resize() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width = `${window.innerWidth}px`;
    this.canvas.style.height = `${window.innerHeight}px`;
    if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  ensureLoop() {
    if (this.running) return;
    this.running = true;
    const tick = () => {
      if (!this.ctx) { this.running = false; return; }
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.ctx.clearRect(0, 0, w, h);

      // Update & draw particles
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
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.fillStyle = p.color;
        if (p.glow) {
          this.ctx.shadowColor = p.color;
          this.ctx.shadowBlur = 12;
        }
        if (p.shape === 'rect') {
          this.ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        } else if (p.shape === 'shard') {
          this.ctx.beginPath();
          this.ctx.moveTo(0, -p.size);
          this.ctx.lineTo(p.size * 0.55, 0);
          this.ctx.lineTo(0, p.size);
          this.ctx.lineTo(-p.size * 0.55, 0);
          this.ctx.closePath();
          this.ctx.fill();
        } else if (p.shape === 'star') {
          this.drawStar(this.ctx, 0, 0, 5, p.size, p.size * 0.45);
          this.ctx.fill();
        } else {
          this.ctx.beginPath();
          this.ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          this.ctx.fill();
        }
        this.ctx.restore();
      }

      // Update & draw 3D spinning gold coins (UNO! Mobile video coin shower!)
      for (let i = this.coins.length - 1; i >= 0; i--) {
        const c = this.coins[i];
        c.life -= 1;
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.38;
        c.spin += c.vspin;
        if (c.life <= 0 || c.y > h + 60) { this.coins.splice(i, 1); continue; }
        const scaleX = Math.max(0.18, Math.abs(Math.cos(c.spin)));
        this.ctx.save();
        this.ctx.translate(c.x, c.y);
        this.ctx.scale(scaleX, 1);
        this.ctx.beginPath();
        this.ctx.arc(0, 0, c.r, 0, Math.PI * 2);
        this.ctx.fillStyle = '#ffd700';
        this.ctx.fill();
        this.ctx.lineWidth = 3;
        this.ctx.strokeStyle = '#b45309';
        this.ctx.stroke();
        this.ctx.beginPath();
        this.ctx.arc(0, 0, c.r * 0.68, 0, Math.PI * 2);
        this.ctx.strokeStyle = '#fff59d';
        this.ctx.lineWidth = 1.8;
        this.ctx.stroke();
        this.ctx.restore();
      }

      // Update & draw laser / energy beams
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.life -= 1;
        if (b.life <= 0) { this.beams.splice(i, 1); continue; }
        const ratio = b.life / b.maxLife;
        this.ctx.save();
        this.ctx.globalAlpha = ratio;
        this.ctx.strokeStyle = b.color;
        this.ctx.shadowColor = b.color;
        this.ctx.shadowBlur = 22;
        this.ctx.lineWidth = b.width * ratio;
        this.ctx.lineCap = 'round';
        this.ctx.beginPath();
        this.ctx.moveTo(b.x1, b.y1);
        this.ctx.quadraticCurveTo(b.cx, b.cy, b.x2, b.y2);
        this.ctx.stroke();
        // Bright white core
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = Math.max(2, b.width * ratio * 0.36);
        this.ctx.stroke();
        this.ctx.restore();
      }

      // Update & draw jagged lightning bolts
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const l = this.bolts[i];
        l.life -= 1;
        if (l.life <= 0) { this.bolts.splice(i, 1); continue; }
        const ratio = l.life / l.maxLife;
        this.ctx.save();
        this.ctx.globalAlpha = ratio;
        this.ctx.strokeStyle = l.color;
        this.ctx.shadowColor = l.color;
        this.ctx.shadowBlur = 20;
        this.ctx.lineWidth = l.width;
        this.ctx.beginPath();
        l.points.forEach((pt, idx) => {
          if (idx === 0) this.ctx.moveTo(pt.x, pt.y);
          else this.ctx.lineTo(pt.x, pt.y);
        });
        this.ctx.stroke();
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = l.width * 0.4;
        this.ctx.stroke();
        this.ctx.restore();
      }

      if (this.particles.length || this.beams.length || this.bolts.length || this.coins.length) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.running = false;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  drawStar(ctx, cx, cy, spikes, outerR, innerR) {
    let rot = Math.PI / 2 * 3;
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

  burstParticles(x, y, count, colors, opts = {}) {
    const speed = opts.speed || 9;
    const size = opts.size || 6;
    const shape = opts.shape || 'circle';
    const gravity = opts.gravity ?? 0.14;
    const life = opts.life || 42;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.35 + Math.random() * 0.9);
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (opts.lift || 0),
        gravity,
        drag: opts.drag || 0.96,
        size: size * (0.6 + Math.random() * 0.8),
        color: colors[i % colors.length],
        shape,
        glow: opts.glow ?? true,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.28,
        life: life + Math.floor(Math.random() * 18),
        maxLife: life + 18
      });
    }
    this.ensureLoop();
  }

  spawnBeam(x1, y1, x2, y2, color = '#ff3b30', width = 14, life = 26) {
    const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * 90;
    const my = (y1 + y2) / 2 - 40 + (Math.random() - 0.5) * 60;
    this.beams.push({ x1, y1, x2, y2, cx: mx, cy: my, color, width, life, maxLife: life });
    this.ensureLoop();
  }

  spawnLightning(x1, y1, x2, y2, color = '#ffe033', width = 5, life = 22) {
    const segs = 10;
    const points = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      points.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 56,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 56
      });
    }
    points.push({ x: x2, y: y2 });
    this.bolts.push({ points, color, width, life, maxLife: life });
    this.ensureLoop();
  }

  spawnCoinShower(count = 45) {
    const w = window.innerWidth;
    for (let i = 0; i < count; i++) {
      this.coins.push({
        x: w * 0.15 + Math.random() * w * 0.7,
        y: -20 - Math.random() * 240,
        vx: (Math.random() - 0.5) * 7,
        vy: 3 + Math.random() * 6,
        r: 12 + Math.random() * 8,
        spin: Math.random() * Math.PI * 2,
        vspin: 0.18 + Math.random() * 0.2,
        life: 130 + Math.floor(Math.random() * 60)
      });
    }
    this.ensureLoop();
  }

  // Screen Shake
  shake(level = 'light') {
    const cls = level === 'apocalypse' ? 'shake-apocalypse' : level === 'heavy' ? 'shake-heavy' : 'shake-light';
    document.body.classList.remove('shake-light', 'shake-heavy', 'shake-apocalypse');
    void document.body.offsetWidth;
    document.body.classList.add(cls);
    setTimeout(() => document.body.classList.remove(cls), 820);
  }

  pulseEdge(mode = 'uno', duration = 1100) {
    if (!this.edgeGlow) return;
    this.edgeGlow.classList.remove('pulse-uno', 'pulse-danger');
    void this.edgeGlow.offsetWidth;
    this.edgeGlow.classList.add(mode === 'danger' ? 'pulse-danger' : 'pulse-uno');
    setTimeout(() => this.edgeGlow.classList.remove('pulse-uno', 'pulse-danger'), duration);
  }

  // DOM helpers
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
    this.spawnOverlayEl('div', 'vfx-shockwave', {
      left: `${x}px`, top: `${y}px`, '--ring-color': color
    }, '', 760);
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
    const preview = cardImg
      ? `<div class="vfx-banner-card-preview">${cardArtHTML(cardImg, title)}</div>`
      : '';
    this.spawnOverlayEl('div', 'vfx-banner', { '--vfx-accent': accent }, `
      ${preview}
      <div class="vfx-banner-title">${title}</div>
      ${sub ? `<div class="vfx-banner-sub">${sub}</div>` : ''}
    `, 1500);
  }

  spawnVignette(color = 'rgba(220, 20, 30, 0.72)') {
    this.spawnOverlayEl('div', 'vfx-vignette-flash', { '--flash-color': color }, '', 1150);
  }

  // =========================================================================
  // AUTHENTIC UNO! MOBILE CARD FLIGHT MOTION
  // =========================================================================
  flyCard(fromPt, toPt, imgSrc, opts = {}) {
    if (!this.flightLayer) return Promise.resolve();
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'flying-card';
      el.innerHTML = cardArtHTML(imgSrc);
      const dur = opts.duration || 360;
      const spin = opts.spin ?? (Math.random() * 24 - 12);
      const scaleStart = opts.scaleStart ?? 0.92;
      const scaleEnd = opts.scaleEnd ?? 1.05;
      const arcLift = opts.arcLift ?? -55;

      el.style.left = `${fromPt.x}px`;
      el.style.top = `${fromPt.y}px`;
      el.style.transform = `translate(-50%, -50%) scale(${scaleStart}) rotate(0deg)`;
      this.flightLayer.appendChild(el);

      const dx = toPt.x - fromPt.x;
      const dy = toPt.y - fromPt.y;
      const anim = el.animate([
        { transform: `translate(-50%, -50%) translate(0px, 0px) scale(${scaleStart}) rotate(0deg)`, opacity: 0.95 },
        { transform: `translate(-50%, -50%) translate(${dx * 0.5}px, ${dy * 0.5 + arcLift}px) scale(${Math.max(scaleStart, scaleEnd) * 1.12}) rotate(${spin * 0.6}deg)`, opacity: 1, offset: 0.52 },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${scaleEnd}) rotate(${spin}deg)`, opacity: 1 }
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
    const visualCount = Math.min(count, 10);
    for (let i = 0; i < visualCount; i++) {
      setTimeout(() => {
        sfx.cardDraw();
        this.flyCard(
          fromPt,
          { x: toPt.x + (Math.random() - 0.5) * 32, y: toPt.y + (Math.random() - 0.5) * 24 },
          backImg,
          { duration: 290, scaleStart: 0.72, scaleEnd: 0.62, spin: (Math.random() - 0.5) * 36, arcLift: -38 }
        );
      }, i * 58);
    }
  }

  flySwapArcs(ptA, ptB, backImg) {
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        this.flyCard(ptA, ptB, backImg, { duration: 420, scaleStart: 0.68, scaleEnd: 0.68, arcLift: -90, spin: 22 });
        this.flyCard(ptB, ptA, backImg, { duration: 420, scaleStart: 0.68, scaleEnd: 0.68, arcLift: 90, spin: -22 });
      }, i * 70);
    }
  }

  flyRotateRing(seatPts, direction, backImg) {
    const n = seatPts.length;
    if (n < 2) return;
    for (let i = 0; i < n; i++) {
      const next = (i + (direction >= 0 ? 1 : -1) + n) % n;
      for (let k = 0; k < 3; k++) {
        setTimeout(() => {
          this.flyCard(seatPts[i], seatPts[next], backImg, {
            duration: 460, scaleStart: 0.65, scaleEnd: 0.65, arcLift: -60, spin: direction >= 0 ? 28 : -28
          });
        }, k * 75);
      }
    }
  }

  // =========================================================================
  // SPELL CARD CINEMATIC MOTION DISPATCHER (ALL 238 CARDS!)
  // =========================================================================
  playSpellVFX(card, ctx = {}) {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.45;
    const casterPt = ctx.casterPt || { x: cx, y: window.innerHeight - 120 };
    const targetPt = ctx.targetPt || { x: cx, y: cy };
    const allTargetPts = ctx.allTargetPts || [targetPt];
    const accent = COLOR_HEX[ctx.chosenColor || card.color] || '#ffe033';
    const vfx = card.vfx || 'card_slam';
    const backImg = ctx.cardBack || 'assets/cards/80_Card_Back_Rainbow.webp';

    switch (vfx) {
      case 'card_slam': {
        this.burstParticles(cx, cy, 14, [accent, '#ffffff'], { speed: 6, size: 5, life: 24 });
        break;
      }

      case 'skip_stamp': {
        sfx.skip();
        this.shake('light');
        this.spawnShockwave(targetPt.x, targetPt.y, '#ff3b30');
        this.spawnStamp(targetPt.x, targetPt.y, '⊘ SKIP!', '#ff453a', 'rgba(255,69,58,0.95)');
        this.burstParticles(targetPt.x, targetPt.y, 24, ['#ff3b30', '#ffe033', '#fff'], { speed: 10, shape: 'shard' });
        break;
      }

      case 'skip_nova': {
        sfx.skip();
        this.shake('heavy');
        this.spawnShockwave(cx, cy, '#ff3b30');
        setTimeout(() => this.spawnShockwave(cx, cy, '#ffe033'), 120);
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#ff453a', card.file);
        allTargetPts.forEach((pt) => {
          this.spawnBeam(cx, cy, pt.x, pt.y, '#ff453a', 12, 24);
          this.spawnStamp(pt.x, pt.y, '⊘', '#ff453a');
        });
        this.burstParticles(cx, cy, 38, ['#ff3b30', '#ffe033', '#ffffff'], { speed: 13, shape: 'star' });
        break;
      }

      case 'vortex_reverse': {
        sfx.reverse();
        this.burstOrbitalRing();
        this.spawnShockwave(cx, cy, accent);
        this.spawnStamp(cx, cy, '⇄ ĐẢO CHIỀU!', accent);
        this.burstParticles(cx, cy, 30, [accent, '#ffffff', '#ffe033'], { speed: 11, shape: 'star' });
        break;
      }

      case 'vortex_attack':
      case 'vortex_heavy': {
        const heavy = vfx === 'vortex_heavy';
        sfx.reverse();
        sfx.drawAttack(card.stackValue || 6);
        this.burstOrbitalRing();
        this.shake(heavy ? 'heavy' : 'light');
        this.spawnVignette('rgba(255, 106, 0, 0.5)');
        this.spawnShockwave(cx, cy, '#ff6a00');
        this.spawnBeam(cx, cy, targetPt.x, targetPt.y, '#ff6a00', heavy ? 18 : 12, 28);
        this.spawnBanner(`⇄ ${card.viName.toUpperCase()}`, `Đảo chiều & giáng +${card.param} lá!`, '#ff7b00', card.file);
        this.burstParticles(targetPt.x, targetPt.y, heavy ? 46 : 28, ['#ff3b30', '#ff9500', '#ffe033'], { speed: 13, shape: 'shard' });
        break;
      }

      case 'draw_blast':
      case 'draw_heavy': {
        const heavy = vfx === 'draw_heavy';
        sfx.drawAttack(card.param || 4);
        this.shake(heavy ? 'heavy' : 'light');
        this.spawnBeam(casterPt.x, casterPt.y, targetPt.x, targetPt.y, heavy ? '#ff2d55' : accent, heavy ? 18 : 12, 26);
        this.spawnShockwave(targetPt.x, targetPt.y, heavy ? '#ff2d55' : accent);
        this.spawnStamp(targetPt.x, targetPt.y, `+${card.param}!`, '#ff453a', 'rgba(255,59,48,0.95)');
        if (heavy) this.spawnBanner(card.viName.toUpperCase(), card.desc, '#ff3b30', card.file);
        this.burstParticles(targetPt.x, targetPt.y, heavy ? 44 : 24, ['#ff3b30', '#ff9500', '#ffe033', '#fff'], { speed: heavy ? 14 : 10 });
        break;
      }

      case 'cataclysm':
      case 'sudden_death':
      case 'apocalypse': {
        const isApoc = vfx === 'apocalypse' || vfx === 'sudden_death';
        sfx.drawAttack(card.param || 25);
        this.shake(isApoc ? 'apocalypse' : 'heavy');
        this.pulseEdge('danger', 1600);
        this.spawnVignette('rgba(190, 10, 26, 0.78)');
        for (let i = 0; i < 4; i++) {
          setTimeout(() => {
            this.spawnLightning(cx + (Math.random() - 0.5) * 280, 0, targetPt.x, targetPt.y, i % 2 ? '#ff3b30' : '#ffe033', 7, 24);
          }, i * 85);
        }
        this.spawnShockwave(targetPt.x, targetPt.y, '#ff1744');
        setTimeout(() => this.spawnShockwave(cx, cy, '#ffe033'), 140);
        this.spawnBanner(
          vfx === 'sudden_death' ? `💀 TỬ THẦN +${card.param}!` : `☄️ ${card.viName.toUpperCase()}`,
          card.desc, '#ff1744', card.file
        );
        this.burstParticles(targetPt.x, targetPt.y, 70, ['#ff1744', '#ff6d00', '#ffe033', '#ffffff'], { speed: 17, size: 8, shape: 'shard' });
        break;
      }

      case 'sniper_attack':
      case 'sniper_heavy':
      case 'sniper_skip':
      case 'sniper_cleanse': {
        sfx.sniperLock();
        const isCleanse = vfx === 'sniper_cleanse';
        const col = isCleanse ? '#22d150' : '#ff2d55';
        this.spawnOverlayEl('div', 'vfx-crosshair', { left: `${targetPt.x}px`, top: `${targetPt.y}px` }, `
          <svg viewBox="0 0 120 120" width="128" height="128">
            <circle cx="60" cy="60" r="44" fill="none" stroke="${col}" stroke-width="5" stroke-dasharray="18 8"/>
            <circle cx="60" cy="60" r="14" fill="none" stroke="#ffe033" stroke-width="4"/>
            <line x1="60" y1="4" x2="60" y2="34" stroke="${col}" stroke-width="5"/>
            <line x1="60" y1="86" x2="60" y2="116" stroke="${col}" stroke-width="5"/>
            <line x1="4" y1="60" x2="34" y2="60" stroke="${col}" stroke-width="5"/>
            <line x1="86" y1="60" x2="116" y2="60" stroke="${col}" stroke-width="5"/>
          </svg>
        `, 1000);
        setTimeout(() => {
          this.shake(vfx === 'sniper_heavy' ? 'heavy' : 'light');
          this.spawnBeam(casterPt.x, casterPt.y, targetPt.x, targetPt.y, col, 16, 26);
          this.spawnShockwave(targetPt.x, targetPt.y, col);
          const lbl = vfx === 'sniper_skip' ? '🎯 LOCKED!' : isCleanse ? `-${card.param} LÁ!` : `🎯 +${card.param}!`;
          this.spawnStamp(targetPt.x, targetPt.y, lbl, col);
          this.burstParticles(targetPt.x, targetPt.y, 38, [col, '#ffe033', '#ffffff'], { speed: 13, shape: 'shard' });
        }, 280);
        this.spawnBanner(`🎯 ${card.viName.toUpperCase()}`, card.desc, col, card.file);
        break;
      }

      case 'aoe_storm':
      case 'aoe_cataclysm': {
        const mega = vfx === 'aoe_cataclysm';
        sfx.drawAttack(card.param || 10);
        this.shake(mega ? 'apocalypse' : 'heavy');
        this.pulseEdge('danger', 1200);
        this.spawnVignette('rgba(230, 50, 15, 0.55)');
        this.spawnShockwave(cx, cy, '#ff6a00');
        setTimeout(() => this.spawnShockwave(cx, cy, '#ffe033'), 140);
        allTargetPts.forEach((pt, idx) => {
          setTimeout(() => {
            this.spawnLightning(cx, cy, pt.x, pt.y, '#ff5500', 6, 26);
            this.spawnShockwave(pt.x, pt.y, '#ff3b30');
            if (card.param) this.spawnStamp(pt.x, pt.y, `+${card.param}!`, '#ff453a');
            this.burstParticles(pt.x, pt.y, 26, ['#ff3b30', '#ffe033', '#fff'], { speed: 11 });
          }, idx * 95);
        });
        this.spawnBanner(`⚡ ${card.viName.toUpperCase()}`, card.desc, '#ff6a00', card.file);
        break;
      }

      case 'shield_dome':
      case 'shield_mega': {
        sfx.shield();
        this.spawnOverlayEl('div', 'vfx-shield-dome', { left: `${casterPt.x}px`, top: `${casterPt.y}px` }, '', 1200);
        this.spawnShockwave(casterPt.x, casterPt.y, '#38bdf8');
        this.spawnBanner(`🛡️ ${card.viName.toUpperCase()}`, card.desc, '#38bdf8', card.file);
        this.burstParticles(casterPt.x, casterPt.y, 36, ['#38bdf8', '#bae6fd', '#ffffff', '#ffe033'], { speed: 10, shape: 'shard' });
        break;
      }

      case 'mirror_reflect':
      case 'counter_strike': {
        sfx.reflect();
        this.shake('heavy');
        this.spawnOverlayEl('div', 'vfx-shield-dome', { left: `${casterPt.x}px`, top: `${casterPt.y}px` }, '', 950);
        this.spawnBeam(casterPt.x, casterPt.y, targetPt.x, targetPt.y, '#00e5ff', 18, 30);
        this.spawnLightning(casterPt.x, casterPt.y, targetPt.x, targetPt.y, '#ffe033', 5, 24);
        this.spawnStamp(cx, cy, vfx === 'counter_strike' ? '⚔️ PHẢN CÔNG!' : '🪞 PHẢN ĐÒN!', '#00e5ff', 'rgba(0,229,255,0.95)');
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#00e5ff', card.file);
        this.burstParticles(targetPt.x, targetPt.y, 44, ['#00e5ff', '#ffe033', '#ffffff'], { speed: 14, shape: 'star' });
        break;
      }

      case 'ice_freeze': {
        sfx.freeze();
        this.shake('light');
        this.spawnVignette('rgba(56, 189, 248, 0.45)');
        this.spawnOverlayEl('div', 'vfx-ice-crystal', { left: `${targetPt.x}px`, top: `${targetPt.y}px` }, `
          <svg viewBox="0 0 120 120" width="164" height="164">
            <g stroke="#e0f2fe" stroke-width="5" stroke-linecap="round">
              <line x1="60" y1="8" x2="60" y2="112"/><line x1="8" y1="60" x2="112" y2="60"/>
              <line x1="22" y1="22" x2="98" y2="98"/><line x1="98" y1="22" x2="22" y2="98"/>
            </g>
            <circle cx="60" cy="60" r="22" fill="rgba(56,189,248,0.55)" stroke="#fff" stroke-width="4"/>
          </svg>
        `, 1250);
        this.spawnStamp(targetPt.x, targetPt.y, '❄️ ĐÓNG BĂNG!', '#7dd3fc', 'rgba(56,189,248,0.95)');
        this.spawnBanner(`❄️ ${card.viName.toUpperCase()}`, card.desc, '#38bdf8', card.file);
        this.burstParticles(targetPt.x, targetPt.y, 42, ['#e0f2fe', '#7dd3fc', '#38bdf8', '#ffffff'], { speed: 11, shape: 'shard', gravity: 0.08 });
        break;
      }

      case 'angel_halo': {
        sfx.cleanse();
        this.spawnOverlayEl('div', 'vfx-angel-halo', { left: `${casterPt.x}px`, top: `${casterPt.y}px` }, '', 1350);
        this.spawnBanner(`✨ ${card.viName.toUpperCase()}`, card.desc, '#fde047', card.file);
        this.burstParticles(casterPt.x, casterPt.y, 42, ['#fde047', '#fef08a', '#ffffff', '#4ade80'], { speed: 10, lift: 3, shape: 'star', gravity: 0.04 });
        break;
      }

      case 'swap_arc':
      case 'swap_attack': {
        sfx.swap();
        this.flySwapArcs(casterPt, targetPt, backImg);
        this.spawnBeam(casterPt.x, casterPt.y, targetPt.x, targetPt.y, '#ffe033', 10, 26);
        this.spawnBanner(`🔄 ${card.viName.toUpperCase()}`, card.desc, '#ffe033', card.file);
        this.burstParticles(casterPt.x, casterPt.y, 20, ['#ffe033', '#ffffff'], { speed: 8, shape: 'star' });
        this.burstParticles(targetPt.x, targetPt.y, 20, ['#ffe033', '#ff6a00'], { speed: 8, shape: 'star' });
        break;
      }

      case 'rotate_hands': {
        sfx.swap();
        this.burstOrbitalRing();
        if (ctx.allSeatPts) this.flyRotateRing(ctx.allSeatPts, ctx.direction ?? 1, backImg);
        this.spawnShockwave(cx, cy, '#ffe033');
        this.spawnBanner(`🌀 ${card.viName.toUpperCase()}`, card.desc, '#ffe033', card.file);
        this.burstParticles(cx, cy, 36, ['#ff3b30', '#ffe033', '#1e90ff', '#22d150'], { speed: 12, shape: 'star' });
        break;
      }

      case 'chaos_vortex': {
        sfx.chaos();
        this.shake('heavy');
        this.burstOrbitalRing();
        this.spawnShockwave(cx, cy, '#ff9500');
        setTimeout(() => this.spawnShockwave(cx, cy, '#00e5ff'), 150);
        if (ctx.allSeatPts) {
          ctx.allSeatPts.forEach((pt) => {
            this.flyCard(pt, { x: cx, y: cy }, backImg, { duration: 360, scaleStart: 0.65, scaleEnd: 0.4, spin: 180 });
            setTimeout(() => this.flyCard({ x: cx, y: cy }, pt, backImg, { duration: 380, scaleStart: 0.4, scaleEnd: 0.68, spin: -180 }), 340);
          });
        }
        this.spawnBanner(`🌪️ ${card.viName.toUpperCase()}`, card.desc, '#ff9500', card.file);
        this.burstParticles(cx, cy, 60, ['#ff3b30', '#ffe033', '#00e5ff', '#22d150', '#fff'], { speed: 15, shape: 'star' });
        break;
      }

      case 'steal_slash': {
        sfx.steal();
        this.spawnBeam(targetPt.x, targetPt.y, casterPt.x, casterPt.y, '#ff9500', 12, 24);
        this.flyDrawBarrage(targetPt, casterPt, backImg, Math.max(1, Math.min(card.param || 2, 5)));
        this.spawnBanner(`⚡ ${card.viName.toUpperCase()}`, card.desc, '#ff9500', card.file);
        this.burstParticles(targetPt.x, targetPt.y, 28, ['#ff9500', '#ffe033', '#fff'], { speed: 11, shape: 'shard' });
        break;
      }

      case 'radar_scan': {
        sfx.shield();
        this.spawnShockwave(cx, cy, '#22d150');
        allTargetPts.forEach((pt) => this.spawnShockwave(pt.x, pt.y, '#22d150'));
        this.spawnBanner(`👁️ ${card.viName.toUpperCase()}`, card.desc, '#22d150', card.file);
        this.burstParticles(cx, cy, 28, ['#22d150', '#86efac', '#fff'], { speed: 9 });
        break;
      }

      case 'cleanse_burst':
      case 'cleanse_attack': {
        sfx.cleanse();
        this.spawnShockwave(casterPt.x, casterPt.y, '#22d150');
        this.spawnBanner(`✨ ${card.viName.toUpperCase()}`, card.desc, '#22d150', card.file);
        this.burstParticles(casterPt.x, casterPt.y, 40, ['#22d150', '#ffe033', '#ffffff'], { speed: 12, shape: 'star' });
        if (vfx === 'cleanse_attack') {
          this.spawnBeam(casterPt.x, casterPt.y, targetPt.x, targetPt.y, '#ff3b30', 14, 24);
          this.spawnStamp(targetPt.x, targetPt.y, `+${card.param}!`, '#ff3b30');
        }
        break;
      }

      case 'time_warp': {
        sfx.cleanse();
        this.spawnShockwave(casterPt.x, casterPt.y, '#ffe033');
        setTimeout(() => this.spawnShockwave(casterPt.x, casterPt.y, '#00e5ff'), 120);
        this.spawnBanner(`⏩ ${card.viName.toUpperCase()}`, card.desc, '#ffe033', card.file);
        this.burstParticles(casterPt.x, casterPt.y, 34, ['#ffe033', '#00e5ff', '#fff'], { speed: 11, shape: 'star' });
        break;
      }

      case 'double_surge':
      case 'mirror_copy': {
        sfx.reflect();
        this.shake('heavy');
        this.spawnLightning(cx - 120, cy - 120, cx + 120, cy + 120, '#ffe033', 7, 26);
        this.spawnLightning(cx + 120, cy - 120, cx - 120, cy + 120, '#ff6a00', 7, 26);
        this.spawnStamp(cx, cy, vfx === 'double_surge' ? '⚡ x2!' : '🪞 COPY!', '#ffe033');
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#ffe033', card.file);
        this.burstParticles(cx, cy, 46, ['#ffe033', '#ff6a00', '#ffffff'], { speed: 14, shape: 'star' });
        break;
      }

      case 'color_lock': {
        sfx.lock();
        this.shake('light');
        this.spawnOverlayEl('div', 'vfx-chain-bar', { '--chain-rot': '28deg' }, '', 1200);
        this.spawnOverlayEl('div', 'vfx-chain-bar', { '--chain-rot': '-28deg' }, '', 1200);
        this.spawnBanner(`🔒 ${card.viName.toUpperCase()}`, card.desc, accent, card.file);
        this.burstParticles(cx, cy, 32, ['#e2e8f0', '#ffe033', accent], { speed: 11, shape: 'shard' });
        break;
      }

      case 'dual_color': {
        sfx.cleanse();
        this.spawnShockwave(cx, cy, '#ffe033');
        this.spawnBanner(`☯️ ${card.viName.toUpperCase()}`, card.desc, '#ffe033', card.file);
        this.burstParticles(cx, cy, 40, ['#ff3b30', '#1e90ff', '#ffe033', '#22d150'], { speed: 12, shape: 'star' });
        break;
      }

      case 'roulette':
      case 'roulette_mega':
      case 'decree':
      default: {
        sfx.cleanse();
        this.spawnShockwave(cx, cy, '#ffe033');
        this.spawnBanner(card.viName.toUpperCase(), card.desc, '#ffe033', card.file);
        this.burstParticles(cx, cy, 38, ['#ff3b30', '#1e90ff', '#ffe033', '#22d150'], { speed: 12, shape: 'star' });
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
    this.pulseEdge('uno', 1500);
    this.spawnOverlayEl('div', 'vfx-speedlines', {}, '', 1000);
    this.spawnStamp(window.innerWidth / 2, window.innerHeight * 0.42, 'UNO!!', '#ffe838', 'rgba(255,100,0,0.95)');
    this.spawnBanner(`${playerName} HÔ UNO!`, 'Chỉ còn 1 lá bài duy nhất!', '#ffe838');
    this.burstParticles(window.innerWidth / 2, window.innerHeight * 0.45, 50, ['#ffe033', '#ff3b30', '#1e90ff', '#22d150', '#fff'], { speed: 15, shape: 'star' });
    this.spawnCoinShower(14);
  }

  playMercyKO(targetPt, playerName) {
    sfx.mercyKO();
    this.shake('apocalypse');
    this.pulseEdge('danger', 1800);
    this.spawnVignette('rgba(190, 8, 22, 0.82)');
    this.spawnShockwave(targetPt.x, targetPt.y, '#ff1744');
    this.spawnStamp(targetPt.x, targetPt.y, '💀 KO!', '#ff1744');
    this.spawnBanner(`💀 ${playerName.toUpperCase()} BỊ LOẠI!`, 'Vượt giới hạn No Mercy (25+ lá bài)!', '#ff1744');
    this.burstParticles(targetPt.x, targetPt.y, 65, ['#ff1744', '#111827', '#ffe033', '#ff6a00'], { speed: 16, shape: 'shard' });
  }

  playVictoryCelebration(isHumanWin) {
    if (isHumanWin) {
      sfx.victory();
      this.spawnCoinShower(65);
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight * 0.4;
      this.burstParticles(cx, cy, 80, ['#ffe033', '#ff3b30', '#1e90ff', '#22d150', '#ffffff'], { speed: 16, shape: 'rect', gravity: 0.22, life: 80 });
      setTimeout(() => this.spawnCoinShower(45), 650);
    } else {
      sfx.mercyKO();
    }
  }
}

export const vfx = new VFXEngine();
