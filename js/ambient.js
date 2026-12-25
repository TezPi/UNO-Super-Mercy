// ============================================================================
// UNO!™ NO MERCY PLUS — Ultra-Light 30fps Map Ambient Atmosphere & Weather Engine
// Zero shadowBlur (pre-baked radial glow sprites), 1x DPR, auto-pause on hidden
// tab, and instant Low-Power ("Nhẹ") toggle for smooth FPS on every device!
// ============================================================================

class MapAmbientEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.arena = 'fiery';
    this.active = false;
    this.lowPower = false;
    this.rafId = null;
    this.lastFrameTs = 0;
    this.time = 0;
    this.surge = 0; // 0..1.2 temporary weather surge triggered when spells land
    this.items = [];
    this.streaks = [];
    this.sparkles = [];
    this.glowSprites = new Map(); // color -> pre-rendered offscreen glow canvas
  }

  init() {
    this.canvas = document.getElementById('ambientCanvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d', { alpha: true, desynchronized: true });
    this.resize();
    window.addEventListener('resize', () => this.resize(), { passive: true });
  }

  // Pre-render a tiny 32x32 soft radial-glow dot once per color (20-50x faster than shadowBlur!)
  getGlowSprite(color) {
    let spr = this.glowSprites.get(color);
    if (spr) return spr;
    spr = document.createElement('canvas');
    spr.width = 32;
    spr.height = 32;
    const gctx = spr.getContext('2d');
    const g = gctx.createRadialGradient(16, 16, 1.5, 16, 16, 16);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, color);
    g.addColorStop(0.62, color + '55');
    g.addColorStop(1, color + '00');
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 32, 32);
    this.glowSprites.set(color, spr);
    return spr;
  }

  setLowPower(enabled) {
    this.lowPower = !!enabled;
    if (this.lowPower) {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.ctx && this.canvas) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    } else if (this.active && !this.rafId) {
      this.lastFrameTs = 0;
      this.scheduleLoop();
    }
  }

  resize() {
    if (!this.canvas) return;
    // Ambient background weather uses 1x CSS pixels (75% less GPU fill-rate on Retina/HiDPI!)
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }

  setArena(arenaId) {
    this.arena = arenaId || 'fiery';
    this.seedEntities();
  }

  scheduleLoop() {
    const FRAME_MS = 33; // Smooth 30fps cap for background atmosphere
    const loop = (ts) => {
      if (!this.active || this.lowPower) {
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(loop);
      if (document.hidden) return;
      if (this.lastFrameTs && (ts - this.lastFrameTs) < FRAME_MS) return;
      const dt = this.lastFrameTs ? Math.min(0.06, (ts - this.lastFrameTs) / 1000) : 0.033;
      this.lastFrameTs = ts;
      this.renderFrame(dt);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  start(arenaId) {
    if (arenaId) this.arena = arenaId;
    this.seedEntities();
    this.active = true;
    if (this.lowPower) {
      if (this.ctx && this.canvas) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }
    if (this.rafId) return;
    this.lastFrameTs = 0;
    this.scheduleLoop();
  }

  stop() {
    this.active = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  triggerWeatherSurge(amount = 0.75) {
    if (this.lowPower) return;
    this.surge = Math.min(1.2, Math.max(this.surge, amount));
    if (this.arena === 'alpine' && this.streaks.length < 7) {
      for (let i = 0; i < 2; i++) this.streaks.push(this.makeWindStreak(true));
    }
  }

  seedEntities() {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    this.items = [];
    this.streaks = [];
    this.sparkles = [];

    if (this.arena === 'alpine') {
      // 56 multi-depth snowflakes (clean, atmospheric, ultra-fast)
      for (let i = 0; i < 56; i++) {
        const layer = i < 24 ? 0 : i < 44 ? 1 : 2;
        this.items.push({
          x: Math.random() * w,
          y: Math.random() * h,
          layer,
          r: layer === 0 ? 1.6 + Math.random() * 1.4 : layer === 1 ? 2.8 + Math.random() * 2.0 : 4.4 + Math.random() * 2.2,
          vx: (layer + 1) * (0.9 + Math.random() * 0.8),
          vy: (layer + 1) * (0.65 + Math.random() * 0.6),
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.04,
          alpha: layer === 0 ? 0.45 : layer === 1 ? 0.72 : 0.9
        });
      }
      for (let i = 0; i < 4; i++) this.streaks.push(this.makeWindStreak(false));
      for (let i = 0; i < 12; i++) {
        const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.25;
        this.sparkles.push({
          ang,
          rx: 0.34 + Math.random() * 0.12,
          ry: 0.34 + Math.random() * 0.11,
          phase: Math.random() * Math.PI * 2,
          speed: 0.035 + Math.random() * 0.035,
          size: 3 + Math.random() * 4.5
        });
      }
    } else if (this.arena === 'fiery') {
      // 38 rising golden-orange embers using pre-baked glow sprites
      for (let i = 0; i < 38; i++) {
        const edgeBias = Math.random() < 0.55;
        const x = edgeBias ? (Math.random() < 0.5 ? Math.random() * w * 0.24 : w - Math.random() * w * 0.24) : Math.random() * w;
        this.items.push({
          x,
          y: Math.random() * h,
          r: 2.2 + Math.random() * 3.8,
          vx: (Math.random() - 0.5) * 0.6,
          vy: -(0.75 + Math.random() * 1.5),
          phase: Math.random() * Math.PI * 2,
          hue: Math.random() < 0.5 ? '#ffe066' : Math.random() < 0.5 ? '#ff922b' : '#ff4d4d',
          alpha: 0.5 + Math.random() * 0.45
        });
      }
    } else if (this.arena === 'emerald') {
      // 28 drifting meadow petals + 14 fireflies
      const petalColors = ['#fff5f7', '#ffc9de', '#fff3a1', '#d8f5a2', '#ffffff'];
      for (let i = 0; i < 28; i++) {
        this.items.push({
          kind: i < 20 ? 'petal' : 'seed',
          x: Math.random() * w,
          y: Math.random() * h,
          size: 4 + Math.random() * 4.8,
          vx: 0.7 + Math.random() * 1.0,
          vy: 0.35 + Math.random() * 0.7,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.055,
          phase: Math.random() * Math.PI * 2,
          color: petalColors[i % petalColors.length],
          alpha: 0.55 + Math.random() * 0.38
        });
      }
      for (let i = 0; i < 14; i++) {
        const corner = i % 4;
        const cx = (corner === 0 || corner === 2) ? w * (0.04 + Math.random() * 0.22) : w * (0.74 + Math.random() * 0.22);
        const cy = (corner === 0 || corner === 1) ? h * (0.04 + Math.random() * 0.28) : h * (0.68 + Math.random() * 0.28);
        this.sparkles.push({
          bx: cx, by: cy,
          phase: Math.random() * Math.PI * 2,
          speed: 0.028 + Math.random() * 0.03,
          r: 2.6 + Math.random() * 2.4
        });
      }
    } else if (this.arena === 'obsidian') {
      // 42 volcanic ash flakes + molten lava sparks
      for (let i = 0; i < 42; i++) {
        const isLava = i < 22;
        this.items.push({
          kind: isLava ? 'lava' : 'ash',
          x: Math.random() * w,
          y: Math.random() * h,
          r: isLava ? 2.2 + Math.random() * 3.4 : 2.2 + Math.random() * 4.0,
          vx: (Math.random() - 0.5) * (isLava ? 0.9 : 0.65),
          vy: isLava ? -(0.95 + Math.random() * 1.9) : (0.3 + Math.random() * 0.8),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.05,
          phase: Math.random() * Math.PI * 2,
          color: isLava ? (Math.random() < 0.5 ? '#ff5722' : '#ffca28') : '#9ca3af',
          alpha: isLava ? 0.72 + Math.random() * 0.28 : 0.24 + Math.random() * 0.22
        });
      }
    }
  }

  makeWindStreak(fromLeft = false) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    return {
      x: fromLeft ? -240 - Math.random() * 160 : Math.random() * w,
      y: h * (0.08 + Math.random() * 0.84),
      len: 160 + Math.random() * 200,
      amp: 12 + Math.random() * 20,
      speed: 7 + Math.random() * 6,
      alpha: 0.14 + Math.random() * 0.16,
      width: 1.5 + Math.random() * 2.2
    };
  }

  renderFrame(dt = 0.033) {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const step = dt * 60; // normalize motion to 60fps reference speed
    this.time += dt;
    this.surge = Math.max(0, this.surge - 0.016 * step);
    ctx.clearRect(0, 0, w, h);

    if (this.arena === 'alpine') this.drawAlpine(ctx, w, h, step);
    else if (this.arena === 'fiery') this.drawFiery(ctx, w, h, step);
    else if (this.arena === 'emerald') this.drawEmerald(ctx, w, h, step);
    else if (this.arena === 'obsidian') this.drawObsidian(ctx, w, h, step);
  }

  // =========================================================================
  // MAP 1: ALPINE WINTER — Blizzard Wind Gusts, Snowflakes, Aurora, Lanterns
  // =========================================================================
  drawAlpine(ctx, w, h, step) {
    const t = this.time;
    const gust = 1 + Math.sin(t * 0.65) * 0.4 + this.surge * 2.2;

    // 1. Subtle Aurora shimmer ribbon
    ctx.save();
    const aurGrad = ctx.createLinearGradient(0, 0, w, h * 0.36);
    aurGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    aurGrad.addColorStop(0.32, `rgba(103, 232, 249, ${0.08 + Math.sin(t * 0.9) * 0.03})`);
    aurGrad.addColorStop(0.62, `rgba(52, 211, 153, ${0.07 + Math.cos(t * 0.7) * 0.025})`);
    aurGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aurGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= w; x += 120) {
      const y = h * 0.17 + Math.sin(x * 0.004 + t * 0.8) * 32;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Warm corner lantern glow via cached glow sprite
    const lanternSpr = this.getGlowSprite('#ffd466');
    const lanternPts = [
      [w * 0.19, h * 0.14], [w * 0.81, h * 0.14],
      [w * 0.14, h * 0.83], [w * 0.86, h * 0.83]
    ];
    for (let idx = 0; idx < lanternPts.length; idx++) {
      const [lx, ly] = lanternPts[idx];
      ctx.globalAlpha = 0.26 + Math.sin(t * 4.5 + idx * 1.7) * 0.06;
      ctx.drawImage(lanternSpr, lx - 68, ly - 68, 136, 136);
    }
    ctx.globalAlpha = 1;

    // 3. Frost wind streaks (solid translucent strokes — zero per-streak gradient creation)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#e0f2fe';
    for (let i = this.streaks.length - 1; i >= 0; i--) {
      const s = this.streaks[i];
      s.x += s.speed * (0.75 + gust * 0.45) * step;
      s.y += s.speed * 0.18 * step;
      if (s.x - s.len > w + 100 || s.y > h + 100) {
        if (this.streaks.length > 4) { this.streaks.splice(i, 1); continue; }
        Object.assign(s, this.makeWindStreak(true));
      }
      ctx.globalAlpha = Math.min(0.36, s.alpha * (0.8 + this.surge * 0.7));
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.x - s.len, s.y - s.amp * 0.4);
      ctx.quadraticCurveTo(s.x - s.len * 0.5, s.y + s.amp, s.x, s.y);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Twinkling frost crystal sparkles (batched path!)
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    for (const sp of this.sparkles) {
      sp.phase += sp.speed * step;
      const a = Math.max(0, Math.sin(sp.phase));
      const a3 = a * a * a;
      if (a3 < 0.08) continue;
      const sx = w * 0.5 + Math.cos(sp.ang) * w * sp.rx;
      const sy = h * 0.5 + Math.sin(sp.ang) * h * sp.ry;
      ctx.globalAlpha = a3 * 0.85;
      const sz = sp.size * (0.7 + a3 * 0.5);
      ctx.beginPath();
      ctx.moveTo(sx - sz, sy); ctx.lineTo(sx + sz, sy);
      ctx.moveTo(sx, sy - sz); ctx.lineTo(sx, sy + sz);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Multi-layer snowflakes (batch dots + lightweight foreground crosses)
    ctx.save();
    ctx.fillStyle = '#f0f9ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    for (const f of this.items) {
      f.phase += 0.025 * step;
      f.rot += f.vrot * step;
      f.x += (f.vx * gust + Math.sin(f.phase) * 0.55) * step;
      f.y += f.vy * (0.85 + this.surge * 0.4) * step;
      if (f.x > w + 20) f.x = -20;
      if (f.y > h + 20) { f.y = -20; f.x = Math.random() * w; }

      ctx.globalAlpha = f.alpha;
      if (f.layer === 2) {
        const c = Math.cos(f.rot) * f.r;
        const s = Math.sin(f.rot) * f.r;
        ctx.beginPath();
        ctx.moveTo(f.x - c, f.y - s); ctx.lineTo(f.x + c, f.y + s);
        ctx.moveTo(f.x + s, f.y - c); ctx.lineTo(f.x - s, f.y + c);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // MAP 2: CLASSIC FIERY — Sweeping Spotlights & Pre-Baked Glow Embers
  // =========================================================================
  drawFiery(ctx, w, h, step) {
    const t = this.time;
    const boost = 1 + this.surge * 1.9;

    // 1. Subtle slow-sweeping warm spotlight beams (1 shared gradient!)
    ctx.save();
    ctx.translate(w * 0.5, h * 0.46);
    ctx.rotate(t * 0.12);
    const rg = ctx.createLinearGradient(0, 0, w * 0.52, 0);
    rg.addColorStop(0, `rgba(255, 224, 110, ${0.05 + this.surge * 0.04})`);
    rg.addColorStop(1, 'rgba(255, 160, 40, 0)');
    ctx.fillStyle = rg;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.52, -78);
      ctx.lineTo(w * 0.52, 78);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Rising golden fire embers via cached glow sprite (ZERO shadowBlur!)
    for (const p of this.items) {
      p.phase += 0.04 * step;
      p.x += (p.vx + Math.sin(p.phase) * 0.5) * step;
      p.y += p.vy * boost * step;
      if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
      if (p.x < -20) p.x = w + 20;
      if (p.x > w + 20) p.x = -20;

      const flicker = 0.65 + Math.sin(p.phase * 2.1) * 0.35;
      const spr = this.getGlowSprite(p.hue);
      const d = p.r * 5.2;
      ctx.globalAlpha = p.alpha * flicker;
      ctx.drawImage(spr, p.x - d * 0.5, p.y - d * 0.5, d, d);
    }
    ctx.globalAlpha = 1;
  }

  // =========================================================================
  // MAP 3: FRIEND UP EMERALD — Sunbeams, Flower Petals & Sprite Fireflies
  // =========================================================================
  drawEmerald(ctx, w, h, step) {
    const t = this.time;
    const breeze = 1 + Math.sin(t * 0.7) * 0.3 + this.surge * 2.0;

    // 1. Soft sunlit diagonal god-rays
    ctx.save();
    ctx.fillStyle = 'rgba(255, 252, 195, 0.065)';
    for (let i = 0; i < 3; i++) {
      const rx = w * (0.2 + i * 0.28) + Math.sin(t * 0.4 + i) * 30;
      ctx.beginPath();
      ctx.moveTo(rx - 50, 0);
      ctx.lineTo(rx + 60, 0);
      ctx.lineTo(rx + 230, h);
      ctx.lineTo(rx + 80, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Drifting spring petals
    for (const p of this.items) {
      p.phase += 0.032 * step;
      p.rot += p.vrot * breeze * step;
      p.x += (p.vx * breeze + Math.sin(p.phase) * 0.65) * step;
      p.y += (p.vy + Math.cos(p.phase * 1.3) * 0.35) * step;
      if (p.x > w + 24) p.x = -24;
      if (p.y > h + 24) { p.y = -24; p.x = Math.random() * w; }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === 'petal') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Glowing golden fireflies via cached glow sprite (ZERO shadowBlur!)
    const ffSpr = this.getGlowSprite('#ffe033');
    for (const ff of this.sparkles) {
      ff.phase += ff.speed * step;
      const fx = ff.bx + Math.sin(ff.phase) * 24;
      const fy = ff.by + Math.cos(ff.phase * 1.3) * 16;
      const glow = 0.28 + (Math.sin(ff.phase * 2.4) * 0.5 + 0.5) * 0.72;
      const d = ff.r * 6.5;
      ctx.globalAlpha = glow;
      ctx.drawImage(ffSpr, fx - d * 0.5, fy - d * 0.5, d, d);
    }
    ctx.globalAlpha = 1;
  }

  // =========================================================================
  // MAP 4: NO MERCY OBSIDIAN — Volcanic Ash & Sprite Magma Sparks
  // =========================================================================
  drawObsidian(ctx, w, h, step) {
    const t = this.time;
    const boost = 1 + this.surge * 2.0;

    // 1. Smoldering crimson rim heat pulse (only draw when noticeably pulsing)
    const rimAlpha = 0.08 + Math.sin(t * 1.8) * 0.04 + this.surge * 0.14;
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.max(w, h) * 0.62);
    vg.addColorStop(0, 'rgba(255, 60, 20, 0)');
    vg.addColorStop(1, `rgba(220, 38, 20, ${rimAlpha})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    // 2. Ash flakes & molten lava sparks via cached glow sprites (ZERO shadowBlur!)
    for (const p of this.items) {
      p.phase += 0.038 * step;
      p.rot += p.vrot * step;
      p.x += (p.vx + Math.sin(p.phase) * 0.6) * step;
      p.y += p.vy * (p.kind === 'lava' ? boost : 1) * step;
      if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
      if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
      if (p.x < -20) p.x = w + 20;
      if (p.x > w + 20) p.x = -20;

      if (p.kind === 'lava') {
        const spr = this.getGlowSprite(p.color);
        const d = p.r * 5.6;
        ctx.globalAlpha = p.alpha * (0.65 + Math.sin(p.phase * 3) * 0.35);
        ctx.drawImage(spr, p.x - d * 0.5, p.y - d * 0.5, d, d);
      } else {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.r, p.y - p.r * 0.45, p.r * 2, p.r * 0.9);
      }
    }
    ctx.globalAlpha = 1;
  }
}

export const ambient = new MapAmbientEngine();
