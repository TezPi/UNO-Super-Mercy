// ============================================================================
// UNO!™ NO MERCY PLUS — 60fps Map Ambient Atmosphere & Weather Engine
// Living environmental VFX tailored to each Arena Map:
//   - alpine   : Multi-layer snowstorm, howling frost wind streaks, aurora shimmer, lantern glow
//   - fiery    : Rising golden embers, flame motes, rotating stadium spotlight beams
//   - emerald  : Drifting spring petals, dandelion seeds, sunlit god-rays, glowing fireflies
//   - obsidian : Smoldering volcanic ash, molten magma sparks, perimeter heat-lightning pulses
// ============================================================================

class MapAmbientEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.arena = 'fiery';
    this.active = false;
    this.rafId = null;
    this.time = 0;
    this.surge = 0; // 0..1 temporary weather surge triggered when spells land!
    this.items = [];
    this.streaks = [];
    this.sparkles = [];
    this.lastFlash = 0;
  }

  init() {
    this.canvas = document.getElementById('ambientCanvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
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

  setArena(arenaId) {
    this.arena = arenaId || 'fiery';
    this.seedEntities();
  }

  start(arenaId) {
    if (arenaId) this.arena = arenaId;
    this.seedEntities();
    if (this.active) return;
    this.active = true;
    const loop = () => {
      if (!this.active) return;
      this.renderFrame();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.active = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  // Called by VFXEngine whenever a spell lands so the map itself reacts!
  triggerWeatherSurge(amount = 0.85) {
    this.surge = Math.min(1.5, Math.max(this.surge, amount));
    if (this.arena === 'alpine') {
      // Spawn extra roaring blizzard gusts immediately
      for (let i = 0; i < 4; i++) this.streaks.push(this.makeWindStreak(true));
    }
  }

  seedEntities() {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    this.items = [];
    this.streaks = [];
    this.sparkles = [];

    if (this.arena === 'alpine') {
      // 115 multi-depth snowflakes (far, mid, foreground crystal)
      for (let i = 0; i < 115; i++) {
        const layer = i < 45 ? 0 : i < 90 ? 1 : 2;
        this.items.push({
          x: Math.random() * w,
          y: Math.random() * h,
          layer,
          r: layer === 0 ? 1.5 + Math.random() * 1.4 : layer === 1 ? 2.8 + Math.random() * 2.2 : 4.6 + Math.random() * 2.6,
          vx: (layer + 1) * (0.9 + Math.random() * 0.9),
          vy: (layer + 1) * (0.65 + Math.random() * 0.65),
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.04,
          alpha: layer === 0 ? 0.45 : layer === 1 ? 0.72 : 0.92
        });
      }
      // Swirling wind streaks
      for (let i = 0; i < 7; i++) this.streaks.push(this.makeWindStreak(false));
      // Rim frost sparkles
      for (let i = 0; i < 22; i++) {
        const ang = (Math.PI * 2 * i) / 22 + Math.random() * 0.2;
        this.sparkles.push({
          ang,
          rx: 0.34 + Math.random() * 0.12,
          ry: 0.34 + Math.random() * 0.11,
          phase: Math.random() * Math.PI * 2,
          speed: 0.03 + Math.random() * 0.04,
          size: 3 + Math.random() * 5
        });
      }
    } else if (this.arena === 'fiery') {
      // 75 rising golden-orange embers & heat motes
      for (let i = 0; i < 75; i++) {
        const edgeBias = Math.random() < 0.55;
        const x = edgeBias ? (Math.random() < 0.5 ? Math.random() * w * 0.24 : w - Math.random() * w * 0.24) : Math.random() * w;
        this.items.push({
          x,
          y: Math.random() * h,
          r: 1.8 + Math.random() * 3.8,
          vx: (Math.random() - 0.5) * 0.6,
          vy: -(0.7 + Math.random() * 1.6),
          phase: Math.random() * Math.PI * 2,
          hue: Math.random() < 0.5 ? '#ffe066' : Math.random() < 0.5 ? '#ff922b' : '#ff4d4d',
          alpha: 0.45 + Math.random() * 0.5
        });
      }
    } else if (this.arena === 'emerald') {
      // 52 drifting meadow petals + dandelion puffs + 22 glowing fireflies
      const petalColors = ['#fff5f7', '#ffc9de', '#fff3a1', '#d8f5a2', '#ffffff'];
      for (let i = 0; i < 52; i++) {
        this.items.push({
          kind: i < 36 ? 'petal' : 'seed',
          x: Math.random() * w,
          y: Math.random() * h,
          size: 4 + Math.random() * 5,
          vx: 0.7 + Math.random() * 1.1,
          vy: 0.35 + Math.random() * 0.75,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.06,
          phase: Math.random() * Math.PI * 2,
          color: petalColors[i % petalColors.length],
          alpha: 0.55 + Math.random() * 0.4
        });
      }
      for (let i = 0; i < 24; i++) {
        // Fireflies mostly around lush perimeter trees
        const corner = i % 4;
        const cx = (corner === 0 || corner === 2) ? w * (0.04 + Math.random() * 0.22) : w * (0.74 + Math.random() * 0.22);
        const cy = (corner === 0 || corner === 1) ? h * (0.04 + Math.random() * 0.28) : h * (0.68 + Math.random() * 0.28);
        this.sparkles.push({
          bx: cx, by: cy,
          phase: Math.random() * Math.PI * 2,
          speed: 0.025 + Math.random() * 0.03,
          r: 2.2 + Math.random() * 2.4
        });
      }
    } else if (this.arena === 'obsidian') {
      // 85 volcanic ash flakes + molten lava sparks
      for (let i = 0; i < 85; i++) {
        const isLava = i < 42;
        this.items.push({
          kind: isLava ? 'lava' : 'ash',
          x: Math.random() * w,
          y: Math.random() * h,
          r: isLava ? 1.8 + Math.random() * 3.2 : 2.2 + Math.random() * 4.5,
          vx: (Math.random() - 0.5) * (isLava ? 0.9 : 0.65),
          vy: isLava ? -(0.9 + Math.random() * 2.1) : (0.3 + Math.random() * 0.8),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.05,
          phase: Math.random() * Math.PI * 2,
          color: isLava ? (Math.random() < 0.5 ? '#ff5722' : '#ffca28') : '#9ca3af',
          alpha: isLava ? 0.7 + Math.random() * 0.3 : 0.24 + Math.random() * 0.25
        });
      }
    }
  }

  makeWindStreak(fromLeft = false) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    return {
      x: fromLeft ? -260 - Math.random() * 180 : Math.random() * w,
      y: h * (0.06 + Math.random() * 0.88),
      len: 170 + Math.random() * 220,
      amp: 12 + Math.random() * 22,
      speed: 7 + Math.random() * 7,
      alpha: 0.14 + Math.random() * 0.18,
      width: 1.5 + Math.random() * 2.5
    };
  }

  renderFrame() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.time += 0.016;
    this.surge = Math.max(0, this.surge - 0.015);
    ctx.clearRect(0, 0, w, h);

    if (this.arena === 'alpine') this.drawAlpine(ctx, w, h);
    else if (this.arena === 'fiery') this.drawFiery(ctx, w, h);
    else if (this.arena === 'emerald') this.drawEmerald(ctx, w, h);
    else if (this.arena === 'obsidian') this.drawObsidian(ctx, w, h);
  }

  // =========================================================================
  // MAP 1: ALPINE WINTER — Blizzard Wind Gusts, Snowflakes, Aurora, Lanterns
  // =========================================================================
  drawAlpine(ctx, w, h) {
    const t = this.time;
    const gust = 1 + Math.sin(t * 0.65) * 0.45 + this.surge * 2.6;

    // 1. Subtle Aurora Borealis shimmer ribbon across upper ice horizon
    ctx.save();
    const aurGrad = ctx.createLinearGradient(0, 0, w, h * 0.42);
    aurGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    aurGrad.addColorStop(0.28, `rgba(103, 232, 249, ${0.09 + Math.sin(t * 0.9) * 0.04})`);
    aurGrad.addColorStop(0.55, `rgba(52, 211, 153, ${0.08 + Math.cos(t * 0.7) * 0.03})`);
    aurGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aurGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= w; x += 80) {
      const y = h * 0.18 + Math.sin(x * 0.004 + t * 0.8) * 38 + Math.cos(x * 0.008 - t * 0.5) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Warm corner wooden-lantern glow flicker
    const lanternPts = [
      [w * 0.19, h * 0.14], [w * 0.81, h * 0.14],
      [w * 0.14, h * 0.83], [w * 0.86, h * 0.83]
    ];
    lanternPts.forEach(([lx, ly], idx) => {
      const flick = 0.22 + Math.sin(t * 5.2 + idx * 1.7) * 0.05;
      const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 75);
      g.addColorStop(0, `rgba(255, 226, 130, ${flick})`);
      g.addColorStop(1, 'rgba(255, 180, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, 75, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Howling frost wind streaks curving across the arena
    ctx.save();
    for (let i = this.streaks.length - 1; i >= 0; i--) {
      const s = this.streaks[i];
      s.x += s.speed * (0.75 + gust * 0.45);
      s.y += s.speed * 0.18;
      if (s.x - s.len > w + 100 || s.y > h + 100) {
        if (this.streaks.length > 7) { this.streaks.splice(i, 1); continue; }
        Object.assign(s, this.makeWindStreak(true));
      }
      const grad = ctx.createLinearGradient(s.x - s.len, s.y, s.x, s.y);
      grad.addColorStop(0, 'rgba(224, 242, 254, 0)');
      grad.addColorStop(0.5, `rgba(224, 242, 254, ${Math.min(0.45, s.alpha * (0.8 + this.surge * 0.9))})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = s.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x - s.len, s.y - s.amp * 0.4);
      ctx.bezierCurveTo(
        s.x - s.len * 0.66, s.y - s.amp,
        s.x - s.len * 0.33, s.y + s.amp,
        s.x, s.y
      );
      ctx.stroke();
    }
    ctx.restore();

    // 4. Twinkling frost crystal sparkles along the frozen pond rim
    ctx.save();
    for (const sp of this.sparkles) {
      sp.phase += sp.speed;
      const a = Math.max(0, Math.sin(sp.phase)) ** 3;
      if (a < 0.05) continue;
      const sx = w * 0.5 + Math.cos(sp.ang) * w * sp.rx;
      const sy = h * 0.5 + Math.sin(sp.ang) * h * sp.ry;
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      const sz = sp.size * (0.7 + a * 0.5);
      ctx.beginPath();
      ctx.moveTo(sx - sz, sy); ctx.lineTo(sx + sz, sy);
      ctx.moveTo(sx, sy - sz); ctx.lineTo(sx, sy + sz);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Multi-layer snowflakes (with crisp 6-point crystal flakes in foreground!)
    ctx.save();
    for (const f of this.items) {
      f.phase += 0.025;
      f.rot += f.vrot;
      f.x += f.vx * gust + Math.sin(f.phase) * 0.6;
      f.y += f.vy * (0.85 + this.surge * 0.45);
      if (f.x > w + 20) f.x = -20;
      if (f.y > h + 20) { f.y = -20; f.x = Math.random() * w; }

      ctx.globalAlpha = f.alpha;
      if (f.layer === 2) {
        // Foreground 6-point star frost crystal
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 3; k++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(-f.r, 0); ctx.lineTo(f.r, 0);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        ctx.fillStyle = '#f0f9ff';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // MAP 2: CLASSIC FIERY — Rotating Warm Spotlights & Rising Golden Embers
  // =========================================================================
  drawFiery(ctx, w, h) {
    const t = this.time;
    const boost = 1 + this.surge * 2.2;

    // 1. Subtle slow-sweeping arcade spotlight rays around center
    ctx.save();
    ctx.translate(w * 0.5, h * 0.46);
    ctx.rotate(t * 0.12);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      const rg = ctx.createLinearGradient(0, 0, w * 0.55, 0);
      rg.addColorStop(0, `rgba(255, 224, 110, ${0.055 + this.surge * 0.05})`);
      rg.addColorStop(1, 'rgba(255, 160, 40, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.55, -75);
      ctx.lineTo(w * 0.55, 75);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Rising golden fire embers & bokeh glow motes
    ctx.save();
    for (const p of this.items) {
      p.phase += 0.04;
      p.x += p.vx + Math.sin(p.phase) * 0.55;
      p.y += p.vy * boost;
      if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
      if (p.x < -20) p.x = w + 20;
      if (p.x > w + 20) p.x = -20;

      const flicker = 0.65 + Math.sin(p.phase * 2.1) * 0.35;
      ctx.globalAlpha = p.alpha * flicker;
      ctx.fillStyle = p.hue;
      ctx.shadowColor = p.hue;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // MAP 3: FRIEND UP EMERALD — Sunbeams, Flower Petals & Meadow Fireflies
  // =========================================================================
  drawEmerald(ctx, w, h) {
    const t = this.time;
    const breeze = 1 + Math.sin(t * 0.7) * 0.35 + this.surge * 2.4;

    // 1. Soft sunlit diagonal god-rays swaying gently
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const rx = w * (0.2 + i * 0.28) + Math.sin(t * 0.4 + i) * 35;
      const g = ctx.createLinearGradient(rx, 0, rx + 180, h * 0.85);
      g.addColorStop(0, 'rgba(255, 252, 195, 0.11)');
      g.addColorStop(1, 'rgba(255, 252, 195, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(rx - 55, 0);
      ctx.lineTo(rx + 65, 0);
      ctx.lineTo(rx + 260, h);
      ctx.lineTo(rx + 90, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Drifting spring petals & dandelion puffs
    ctx.save();
    for (const p of this.items) {
      p.phase += 0.032;
      p.rot += p.vrot * breeze;
      p.x += p.vx * breeze + Math.sin(p.phase) * 0.7;
      p.y += p.vy + Math.cos(p.phase * 1.3) * 0.4;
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
    ctx.restore();

    // 3. Glowing golden fireflies hovering near corner trees
    ctx.save();
    for (const ff of this.sparkles) {
      ff.phase += ff.speed;
      const fx = ff.bx + Math.sin(ff.phase) * 26;
      const fy = ff.by + Math.cos(ff.phase * 1.3) * 18;
      const glow = 0.25 + (Math.sin(ff.phase * 2.4) * 0.5 + 0.5) * 0.75;
      ctx.globalAlpha = glow;
      ctx.fillStyle = '#fff59d';
      ctx.shadowColor = '#ffe033';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(fx, fy, ff.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // MAP 4: NO MERCY OBSIDIAN — Volcanic Ash, Rising Magma Sparks, Heat Pulse
  // =========================================================================
  drawObsidian(ctx, w, h) {
    const t = this.time;
    const boost = 1 + this.surge * 2.4;

    // 1. Smoldering crimson rim heat pulse
    const rimAlpha = 0.1 + Math.sin(t * 1.8) * 0.05 + this.surge * 0.18;
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.62);
    vg.addColorStop(0, 'rgba(255, 60, 20, 0)');
    vg.addColorStop(1, `rgba(220, 38, 20, ${rimAlpha})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    // 2. Ash flakes & molten lava sparks
    ctx.save();
    for (const p of this.items) {
      p.phase += 0.038;
      p.rot += p.vrot;
      p.x += p.vx + Math.sin(p.phase) * 0.65;
      p.y += p.vy * (p.kind === 'lava' ? boost : 1);
      if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
      if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
      if (p.x < -20) p.x = w + 20;
      if (p.x > w + 20) p.x = -20;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha * (p.kind === 'lava' ? (0.65 + Math.sin(p.phase * 3) * 0.35) : 1);
      ctx.fillStyle = p.color;
      if (p.kind === 'lava') {
        ctx.shadowColor = '#ff3d00';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

export const ambient = new MapAmbientEngine();
