/* =========================================================
   Farm to Fork 3D — World Scene, Farm Assets, Animated Characters & FX
   ========================================================= */
(function (global) {
  'use strict';

  function hex(h) {
    const n = parseInt(h.replace('#', ''), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  class FarmWorld {
    constructor() {
      this.cols = 5;
      this.rows = 4;
      this.plotSize = 2.45;
      this.plotGap = 0.22;
      this.fieldW = this.cols * this.plotSize + (this.cols - 1) * this.plotGap;
      this.fieldD = this.rows * this.plotSize + (this.rows - 1) * this.plotGap;
      this.fieldOriginX = -this.fieldW / 2 + this.plotSize / 2;
      this.fieldOriginZ = -this.fieldD / 2 + this.plotSize / 2;

      this.plots = [];
      this.resetPlots();

      // Animated farmer
      this.farmer = {
        pos: [0, 0, this.fieldD / 2 + 1.8],
        rotY: Math.PI,
        walkPhase: 0,
        moving: false,
        actTimer: 0,
        jumpVel: 0,
        jumpY: 0,
        tool: 'none', // plough, seed, manure, water, khurpi, spray, sickle, bag
        visible: true,
        celebrate: false,
      };

      // Red Tractor
      this.tractor = {
        pos: [-this.fieldW / 2 - 2.6, 0, 2.2],
        rotY: Math.PI * 0.5,
        wheelSpin: 0,
        active: false,
        ploughDown: false,
        exhaustTimer: 0,
      };

      // Yellow Combine Harvester (Level 6 option)
      this.harvester = {
        pos: [this.fieldW / 2 + 4.0, 0, 1.8],
        rotY: -Math.PI * 0.5,
        reelSpin: 0,
        active: false,
        visible: false,
      };

      // Irrigation systems
      this.irrigation = {
        method: 'none', // drip, sprinkler, canal
        canalFill: 0,
        sprinklerAngle: 0,
        active: false,
      };

      // Storage / Drying Mat state (Level 7)
      this.storage = {
        hasGrainsOnMat: false,
        dryProgress: 0, // 0..1 (wet to dry golden)
        neemAdded: false,
        storedBags: 0,
        puddleVisible: false,
        cartFull: false,
      };

      // Spot-the-mistake highlight markers
      this.mistakeSpots = [];

      // Clouds (positioned neatly so they float visibly across the sky frame!)
      this.clouds = [
        { x: -22, y: 10.2, z: -24, s: 1.45, speed: 0.48 },
        { x: -3, y: 11.4, z: -27, s: 1.75, speed: 0.36 },
        { x: 16, y: 9.8, z: -22, s: 1.35, speed: 0.55 },
        { x: 26, y: 11.8, z: -8, s: 1.5, speed: 0.42 },
        { x: -26, y: 10.8, z: 4, s: 1.4, speed: 0.40 },
        { x: 4, y: 12.2, z: 22, s: 1.25, speed: 0.50 },
      ];

      // Circling birds
      this.birds = Array.from({ length: 5 }, (_, i) => ({
        angle: (i / 5) * Math.PI * 2,
        radius: 12 + (i % 3) * 4.5,
        height: 9.5 + (i % 2) * 2.2,
        speed: 0.35 + (i % 3) * 0.08,
        flap: i * 1.4,
      }));

      // Static decorative positions
      this.trees = [
        { x: -16, z: -13, s: 1.2, type: 'mango' },
        { x: -20, z: -6, s: 1.0, type: 'neem' },
        { x: -18, z: 8, s: 1.15, type: 'mango' },
        { x: -13, z: 14, s: 0.95, type: 'neem' },
        { x: 18, z: -14, s: 1.25, type: 'neem' },
        { x: 22, z: -5, s: 1.05, type: 'mango' },
        { x: 16, z: 12, s: 1.1, type: 'mango' },
        { x: -4, z: -18, s: 1.15, type: 'neem' },
        { x: 6, z: -20, s: 1.0, type: 'mango' },
      ];

      this.hills = [
        { x: -34, z: -32, sx: 26, sy: 6.5, sz: 18, col: hex('#5ea844') },
        { x: 2, z: -38, sx: 36, sy: 8.5, sz: 20, col: hex('#569e3d') },
        { x: 34, z: -28, sx: 24, sy: 6.0, sz: 16, col: hex('#64ad49') },
        { x: -36, z: 8, sx: 18, sy: 4.5, sz: 24, col: hex('#66b04b') },
        { x: 38, z: 14, sx: 20, sy: 5.0, sz: 24, col: hex('#5ea844') },
      ];

      this.huts = [
        { x: -18.5, z: -14.5, ry: 0.38, wall: hex('#f2e2c4'), roof: 'thatch' },
        { x: -21.5, z: -9.5, ry: 0.72, wall: hex('#f0c9a8'), roof: 'roof' },
        { x: 21.5, z: -11.5, ry: -0.65, wall: hex('#efe6d2'), roof: 'thatch' },
      ];

      // Particle pool
      this.particles = [];
      this.windmillAngle = 0;
      this.confettiActive = false;
      this.drawList = [];
      this.sprinklerTimer = 0;
    }

    resetPlots() {
      this.plots = [];
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const x = this.fieldOriginX + c * (this.plotSize + this.plotGap);
          const z = this.fieldOriginZ + r * (this.plotSize + this.plotGap);
          this.plots.push({
            id: r * this.cols + c,
            r, c, x, z,
            ploughed: false,
            seeded: false,
            seedType: 'healthy', // healthy, damaged, crowded
            manured: false,
            manureType: 'none', // organic, npk, bad
            moisture: 0, // 0..1
            cropHeight: 0, // 0..1
            cropColor: 'green', // green, pale, yellow, golden
            weed: false,
            weedScale: 0,
            pest: false,
            pestPhase: Math.random() * Math.PI * 2,
            harvested: false,
            highlight: null, // null | 'target' | 'good' | 'warn' | 'mistake'
            popAnim: 0,
            wilt: 0,
          });
        }
      }
    }

    applyPresetForStage(stageNum) {
      // Sets realistic visual progression so jumping to any level looks accurate!
      this.resetPlots();
      this.irrigation.active = false;
      this.irrigation.method = 'none';
      this.irrigation.canalFill = 0;
      this.tractor.active = false;
      this.tractor.ploughDown = false;
      this.tractor.pos = [-this.fieldW / 2 - 2.6, 0, 2.2];
      this.tractor.rotY = Math.PI * 0.5;
      this.harvester.active = false;
      this.harvester.visible = false;
      this.storage.hasGrainsOnMat = false;
      this.storage.dryProgress = 0;
      this.storage.neemAdded = false;
      this.storage.storedBags = 0;
      this.storage.puddleVisible = false;
      this.storage.cartFull = false;
      this.confettiActive = false;
      this.farmer.celebrate = false;
      this.mistakeSpots = [];

      this.plots.forEach((p, idx) => {
        if (stageNum >= 2) { p.ploughed = true; }
        if (stageNum >= 3) { p.seeded = true; p.cropHeight = 0.22; }
        if (stageNum >= 4) { p.manured = true; p.manureType = 'organic'; p.cropHeight = 0.42; p.moisture = 0.12; }
        if (stageNum >= 5) { p.moisture = 0.85; p.cropHeight = 0.72; }
        if (stageNum === 5) {
          if ([1, 4, 6, 9, 12, 15, 18].includes(idx)) { p.weed = true; p.weedScale = 1; }
          if ([2, 5, 7, 11, 14, 17].includes(idx)) { p.pest = true; }
        }
        if (stageNum === 6) {
          p.moisture = 0.65;
          p.cropHeight = 1.0;
          p.cropColor = 'golden';
        }
        if (stageNum === 7) {
          p.moisture = 0.5;
          p.harvested = true;
          p.cropHeight = 0.15;
          p.cropColor = 'golden';
        }
      });

      if (stageNum === 6) {
        this.harvester.visible = true;
        this.harvester.pos = [this.fieldW / 2 + 3.4, 0, 1.5];
        this.harvester.rotY = -Math.PI * 0.5;
      }
      if (stageNum === 7) {
        this.storage.hasGrainsOnMat = true;
        this.storage.cartFull = true;
        this.storage.puddleVisible = true;
      }
    }

    getPlotAt(wx, wz) {
      let best = null, bestDist = 999;
      const half = this.plotSize * 0.58;
      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        const dx = Math.abs(wx - p.x), dz = Math.abs(wz - p.z);
        if (dx <= half && dz <= half) {
          const d = dx * dx + dz * dz;
          if (d < bestDist) { bestDist = d; best = p; }
        }
      }
      return best;
    }

    spawnParticles(x, y, z, count, opts = {}) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length > 280) this.particles.shift();
        const a = Math.random() * Math.PI * 2;
        const sp = (opts.speedMin || 0.6) + Math.random() * (opts.speedVar || 1.6);
        this.particles.push({
          x: x + (Math.random() - 0.5) * (opts.spread || 0.4),
          y: y + (Math.random() - 0.5) * 0.15,
          z: z + (Math.random() - 0.5) * (opts.spread || 0.4),
          vx: Math.cos(a) * sp,
          vy: (opts.vyMin || 1.5) + Math.random() * (opts.vyVar || 2.0),
          vz: Math.sin(a) * sp,
          gravity: opts.gravity !== undefined ? opts.gravity : 6.2,
          life: 0,
          maxLife: (opts.lifeMin || 0.45) + Math.random() * (opts.lifeVar || 0.45),
          size: (opts.sizeMin || 0.08) + Math.random() * (opts.sizeVar || 0.10),
          color: Array.isArray(opts.color?.[0])
            ? opts.color[Math.floor(Math.random() * opts.color.length)]
            : (opts.color || [0.95, 0.85, 0.45]),
          alpha: opts.alpha !== undefined ? opts.alpha : 0.95,
          mesh: opts.mesh || 'sphereLow',
          spin: (Math.random() - 0.5) * 6,
        });
      }
    }

    spawnConfettiBurst() {
      const palette = [
        hex('#ff595e'), hex('#ffca3a'), hex('#8ac926'),
        hex('#1982c4'), hex('#ff924c'), hex('#ffffff'),
      ];
      for (let i = 0; i < 40; i++) {
        this.spawnParticles(
          this.farmer.pos[0] + (Math.random() - 0.5) * 14,
          4.5 + Math.random() * 4,
          this.farmer.pos[2] + (Math.random() - 0.5) * 10,
          1,
          { color: palette, speedMin: 0.8, speedVar: 2.6, vyMin: 1.8, vyVar: 3.2, gravity: 2.6, lifeMin: 1.4, lifeVar: 1.2, sizeMin: 0.14, sizeVar: 0.12, mesh: 'box' }
        );
      }
    }

    update(dt, time) {
      this.windmillAngle += dt * 1.15;

      // Clouds drift
      this.clouds.forEach((c) => {
        c.x += c.speed * dt;
        if (c.x > 40) c.x = -40;
      });

      // Birds orbit
      this.birds.forEach((b) => {
        b.angle += b.speed * dt;
        b.flap += dt * 11;
      });

      // Farmer animation
      if (this.farmer.moving) {
        this.farmer.walkPhase += dt * 10.5;
      } else {
        this.farmer.walkPhase *= Math.max(0, 1 - dt * 8);
      }
      if (this.farmer.actTimer > 0) this.farmer.actTimer = Math.max(0, this.farmer.actTimer - dt);

      if (this.farmer.celebrate) {
        this.farmer.jumpY = Math.abs(Math.sin(time * 5.2)) * 0.62;
        this.farmer.rotY += dt * 1.4;
      } else {
        this.farmer.jumpY *= Math.max(0, 1 - dt * 10);
      }

      // Tractor exhaust puffs
      if (this.tractor.active) {
        this.tractor.exhaustTimer += dt;
        if (this.tractor.exhaustTimer > 0.18) {
          this.tractor.exhaustTimer = 0;
          const sin = Math.sin(this.tractor.rotY), cos = Math.cos(this.tractor.rotY);
          const ex = this.tractor.pos[0] + sin * 0.72 - cos * 0.35;
          const ez = this.tractor.pos[2] + cos * 0.72 + sin * 0.35;
          this.spawnParticles(ex, 1.95, ez, 1, {
            color: [0.92, 0.94, 0.96],
            speedMin: 0.15, speedVar: 0.25,
            vyMin: 1.2, vyVar: 0.6,
            gravity: -0.6, lifeMin: 0.6, lifeVar: 0.4,
            sizeMin: 0.14, sizeVar: 0.1, alpha: 0.55,
          });
        }
      }

      // Sprinklers / drip droplets
      if (this.irrigation.active) {
        this.irrigation.sprinklerAngle += dt * 3.8;
        this.sprinklerTimer += dt;
        if (this.irrigation.method === 'sprinkler' && this.sprinklerTimer > 0.06) {
          this.sprinklerTimer = 0;
          [[-3.8, -1.6], [3.8, -1.6], [-3.8, 1.6], [3.8, 1.6]].forEach(([sx, sz]) => {
            const a = this.irrigation.sprinklerAngle;
            for (let k = 0; k < 2; k++) {
              const aa = a + k * Math.PI;
              this.particles.push({
                x: sx, y: 0.72, z: sz,
                vx: Math.cos(aa) * 3.2,
                vy: 2.3 + Math.random() * 0.6,
                vz: Math.sin(aa) * 3.2,
                gravity: 8.5,
                life: 0, maxLife: 0.62,
                size: 0.10, color: [0.42, 0.84, 1.0], alpha: 0.85,
                mesh: 'sphereLow', spin: 0,
              });
            }
          });
        } else if (this.irrigation.method === 'drip' && this.sprinklerTimer > 0.14) {
          this.sprinklerTimer = 0;
          const p = this.plots[Math.floor(Math.random() * this.plots.length)];
          this.spawnParticles(p.x + (Math.random() - 0.5) * 1.4, 0.32, p.z + (Math.random() - 0.5) * 1.0, 1, {
            color: [0.35, 0.82, 1.0], speedMin: 0.05, speedVar: 0.1, vyMin: 0.1, vyVar: 0.1, gravity: 4.5, lifeMin: 0.25, lifeVar: 0.15, sizeMin: 0.09, sizeVar: 0.04,
          });
        }
        if (this.irrigation.method === 'canal') {
          this.irrigation.canalFill = Math.min(1, this.irrigation.canalFill + dt * 0.8);
        }
      }

      // Plot spring animations
      this.plots.forEach((p) => {
        if (p.popAnim > 0) p.popAnim = Math.max(0, p.popAnim - dt * 2.5);
        if (p.weed && p.weedScale < 1) p.weedScale = Math.min(1, p.weedScale + dt * 2.2);
        if (p.pest) p.pestPhase += dt * 4.5;
      });

      // Confetti loop during celebration
      if (this.confettiActive && Math.random() < dt * 8) {
        this.spawnConfettiBurst();
      }

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.vy -= pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        if (pt.y < 0.04) {
          pt.y = 0.04;
          pt.vx *= 0.6; pt.vz *= 0.6; pt.vy *= -0.2;
        }
      }
    }

    buildDrawList(time) {
      const L = [];
      const add = (o) => L.push(o);

      // 1. Expansive Meadow Ground
      add({
        mesh: 'plane', pos: [0, -0.05, 0], scale: [120, 1, 120],
        tex: 'grass', uvScale: [18, 18], color: [0.95, 1.0, 0.90],
        spec: 0.02, castShadow: false,
      });

      // Dirt farm paths
      add({ mesh: 'plane', pos: [0, -0.01, this.fieldD / 2 + 2.1], scale: [this.fieldW + 10, 1, 2.3], tex: 'path', uvScale: [7, 1], color: [1, 0.98, 0.92], spec: 0.02, castShadow: false });
      add({ mesh: 'plane', pos: [this.fieldW / 2 + 3.6, -0.01, 0], scale: [4.2, 1, this.fieldD + 8], tex: 'path', uvScale: [1.5, 5], color: [1, 0.98, 0.92], spec: 0.02, castShadow: false });
      add({ mesh: 'plane', pos: [-this.fieldW / 2 - 2.6, -0.01, 0.8], scale: [2.8, 1, this.fieldD + 4], tex: 'path', uvScale: [1, 5], color: [1, 0.98, 0.92], spec: 0.02, castShadow: false });

      // 2. Rolling Background Hills
      this.hills.forEach((h) => {
        add({
          mesh: 'sphereLow', pos: [h.x, -1.6, h.z], scale: [h.sx, h.sy, h.sz],
          color: h.col, spec: 0.02, castShadow: false, receiveShadow: false,
        });
      });

      // 3. Field outer raised timber frame & wooden fence
      const fw = this.fieldW + 0.9, fd = this.fieldD + 0.9;
      add({ mesh: 'box', pos: [0, 0.06, -fd / 2], scale: [fw + 0.3, 0.16, 0.28], tex: 'wood', color: [0.95, 0.85, 0.72], spec: 0.05 });
      add({ mesh: 'box', pos: [0, 0.06, fd / 2], scale: [fw + 0.3, 0.16, 0.28], tex: 'wood', color: [0.95, 0.85, 0.72], spec: 0.05 });
      add({ mesh: 'box', pos: [-fw / 2, 0.06, 0], scale: [0.28, 0.16, fd], tex: 'wood', color: [0.95, 0.85, 0.72], spec: 0.05 });
      add({ mesh: 'box', pos: [fw / 2, 0.06, 0], scale: [0.28, 0.16, fd], tex: 'wood', color: [0.95, 0.85, 0.72], spec: 0.05 });

      // Perimeter cute fence along back & left sides (open front for clear camera/smartboard view!)
      for (let i = -3; i <= 3; i++) {
        const px = i * 2.45;
        add({ mesh: 'box', pos: [px, 0.55, -fd / 2 - 0.45], scale: [0.16, 1.0, 0.16], tex: 'wood', color: [0.92, 0.78, 0.58] });
      }
      add({ mesh: 'box', pos: [0, 0.76, -fd / 2 - 0.45], scale: [fw + 0.6, 0.1, 0.08], tex: 'wood', color: [0.98, 0.84, 0.64] });
      add({ mesh: 'box', pos: [0, 0.42, -fd / 2 - 0.45], scale: [fw + 0.6, 0.1, 0.08], tex: 'wood', color: [0.98, 0.84, 0.64] });

      // Cheerful sunflowers along the north edge
      for (let i = 0; i < 6; i++) {
        const sx = -5.6 + i * 2.25;
        const sz = -fd / 2 - 0.95;
        add({ mesh: 'cylLow', pos: [sx, 0.65, sz], scale: [0.08, 1.3, 0.08], color: hex('#3b8a2f'), wind: 0.5 });
        add({ mesh: 'cylLow', pos: [sx, 1.32, sz + 0.08], rot: [1.35, 0, 0], scale: [0.46, 0.07, 0.46], color: hex('#ffc926'), wind: 0.5 });
        add({ mesh: 'cylLow', pos: [sx, 1.32, sz + 0.12], rot: [1.35, 0, 0], scale: [0.24, 0.08, 0.24], color: hex('#4f2c11'), wind: 0.5 });
      }

      // 4. 20 Interactive Farm Plots
      this.plots.forEach((p) => {
        let tex = 'soilDry';
        let color = [1.0, 0.96, 0.88];
        let spec = 0.04;
        let mesh = 'plane';
        let py = 0.095;
        if (p.moisture > 0.55) {
          tex = 'soilWet';
          color = [0.95, 0.98, 1.0];
          spec = 0.34;
          mesh = 'furrowPlane';
          py = 0.125;
        } else if (p.manured) {
          tex = 'soilManure';
          color = [1.0, 0.95, 0.88];
          spec = 0.1;
          mesh = 'furrowPlane';
          py = 0.125;
        } else if (p.ploughed) {
          tex = 'soilPloughed';
          color = [1.0, 0.94, 0.86];
          spec = 0.06;
          mesh = 'furrowPlane';
          py = 0.125;
        }

        // Subtle base border per plot (strictly below soil top face to eliminate z-fighting!)
        add({
          mesh: 'box', pos: [p.x, 0.02, p.z],
          scale: [this.plotSize + 0.16, 0.04, this.plotSize + 0.16],
          color: p.highlight === 'target'
            ? [0.98, 0.88, 0.24]
            : p.highlight === 'good'
              ? [0.22, 0.86, 0.42]
              : p.highlight === 'mistake'
                ? [0.95, 0.28, 0.24]
                : hex('#705336'),
          emissive: p.highlight === 'target'
            ? [0.24 + Math.sin(time * 5 + p.id) * 0.1, 0.18, 0.02]
            : p.highlight === 'mistake'
              ? [0.35 + Math.sin(time * 7) * 0.2, 0.04, 0.02]
              : [0, 0, 0],
          castShadow: false,
        });

        add({
          mesh, pos: [p.x, py, p.z],
          scale: [this.plotSize - 0.04, 1.0, this.plotSize - 0.04],
          tex, color, spec, gloss: 32,
        });

        // Seeds visible before tall crop
        if (p.seeded && p.cropHeight < 0.35) {
          const seedCol = p.seedType === 'damaged' ? hex('#6b5e4a') : hex('#f7d060');
          const count = p.seedType === 'crowded' ? 9 : 4;
          for (let r = 0; r < (count === 9 ? 3 : 2); r++) {
            for (let c = 0; c < (count === 9 ? 3 : 2); c++) {
              const step = count === 9 ? 0.55 : 0.95;
              const ox = (c - (count === 9 ? 1 : 0.5)) * step;
              const oz = (r - (count === 9 ? 1 : 0.5)) * step;
              add({
                mesh: 'sphereLow', pos: [p.x + ox, 0.15, p.z + oz],
                scale: [0.16, 0.10, 0.12], color: seedCol, spec: 0.15, castShadow: false,
              });
            }
          }
        }

        // Dynamic Crops (wheat stalks growing from sprouts to golden ripe drooping grain heads!)
        if (p.cropHeight > 0.05) {
          const h = p.cropHeight * (1 + Math.sin(p.popAnim * Math.PI) * 0.18);
          let stalkCol = hex('#4cb538');
          let headCol = hex('#6ec43e');
          if (p.cropColor === 'pale') {
            stalkCol = hex('#c4cf60'); headCol = hex('#d9dc73');
          } else if (p.cropColor === 'yellow') {
            stalkCol = hex('#c8c13d'); headCol = hex('#e2c94b');
          } else if (p.cropColor === 'golden') {
            stalkCol = hex('#d9a52e'); headCol = hex('#f7cb45');
          }
          const rows = p.harvested ? 3 : 3;
          const cols = p.harvested ? 3 : 3;
          const wiltTilt = p.wilt * 0.55;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const ox = (c - 1) * 0.68 + ((r + c) % 2 ? 0.06 : -0.06);
              const oz = (r - 1) * 0.68 + ((p.id + r) % 2 ? 0.05 : -0.05);
              if (p.harvested) {
                // Neat golden stubble
                add({
                  mesh: 'cylLow', pos: [p.x + ox, 0.18, p.z + oz],
                  scale: [0.16, 0.24, 0.16], color: hex('#d9b14e'), spec: 0.03, castShadow: false,
                });
              } else {
                const sh = 0.25 + h * 1.15;
                // Lush blade clump
                add({
                  mesh: 'coneLow', pos: [p.x + ox, 0.08 + sh * 0.45, p.z + oz],
                  rot: [wiltTilt, (r * 2 + c) * 0.8, wiltTilt * 0.4],
                  scale: [0.30 + h * 0.22, sh, 0.30 + h * 0.22],
                  color: stalkCol, wind: 0.45 + h * 0.45, spec: 0.05,
                });
                // Grain ear when mature
                if (h > 0.58) {
                  add({
                    mesh: 'sphereLow', pos: [p.x + ox + (p.cropColor === 'golden' ? 0.06 : 0), 0.1 + sh * 0.96, p.z + oz],
                    rot: [0.22 + wiltTilt, 0, 0.35],
                    scale: [0.17, 0.32, 0.17],
                    color: headCol, wind: 0.65 + h * 0.5, spec: 0.12,
                  });
                }
              }
            }
          }
        }

        // Drip Irrigation thin pipes across plots
        if (this.irrigation.method === 'drip') {
          for (let r = -1; r <= 1; r++) {
            add({
              mesh: 'cylLow', pos: [p.x, 0.14, p.z + r * 0.72],
              rot: [0, 0, Math.PI / 2],
              scale: [0.06, this.plotSize + 0.2, 0.06],
              color: hex('#222a33'), spec: 0.25, castShadow: false,
            });
          }
        }

        // Weeds (spiky purple-olive invaders!)
        if (p.weed) {
          const ws = p.weedScale;
          for (let k = 0; k < 3; k++) {
            const ang = k * 2.1 + p.id;
            const wx = p.x + Math.cos(ang) * 0.55;
            const wz = p.z + Math.sin(ang) * 0.52;
            add({
              mesh: 'coneLow', pos: [wx, 0.36 * ws, wz],
              rot: [0.22 * Math.cos(ang), ang, 0.25 * Math.sin(ang)],
              scale: [0.38 * ws, 0.75 * ws, 0.38 * ws],
              color: hex('#5e2d79'), wind: 0.7, spec: 0.05,
            });
            add({
              mesh: 'coneLow', pos: [wx + 0.12, 0.28 * ws, wz - 0.1],
              rot: [-0.28, ang + 1, 0.25],
              scale: [0.32 * ws, 0.56 * ws, 0.32 * ws],
              color: hex('#3b6e22'), wind: 0.6, spec: 0.05,
            });
          }
        }

        // Buzzing 3D Pests (animated locusts/beetles circling!)
        if (p.pest) {
          for (let k = 0; k < 2; k++) {
            const a = p.pestPhase + k * Math.PI;
            const bx = p.x + Math.cos(a) * 0.65;
            const bz = p.z + Math.sin(a * 1.1) * 0.55;
            const by = 1.05 + Math.sin(a * 2.6) * 0.22;
            add({ mesh: 'sphereLow', pos: [bx, by, bz], scale: [0.24, 0.16, 0.34], rot: [0, -a, 0], color: hex('#d93829'), spec: 0.35 });
            // Flapping wings
            const wf = Math.sin(time * 28 + k) * 0.65;
            add({ mesh: 'box', pos: [bx - 0.16, by + 0.08, bz], rot: [0, -a, wf], scale: [0.28, 0.03, 0.16], color: hex('#fff4d0'), alpha: 0.85, castShadow: false });
            add({ mesh: 'box', pos: [bx + 0.16, by + 0.08, bz], rot: [0, -a, -wf], scale: [0.28, 0.03, 0.16], color: hex('#fff4d0'), alpha: 0.85, castShadow: false });
          }
        }

        // Plot floating highlight ring
        if (p.highlight === 'target' || p.highlight === 'mistake') {
          const pulse = 1.0 + Math.sin(time * 5.2 + p.id) * 0.06;
          add({
            mesh: 'ring', pos: [p.x, 0.22 + Math.sin(time * 4 + p.id) * 0.05, p.z],
            scale: [1.05 * pulse, 1, 1.05 * pulse],
            color: p.highlight === 'mistake' ? hex('#ff3d3d') : hex('#ffd43b'),
            emissive: p.highlight === 'mistake' ? [0.45, 0.05, 0.05] : [0.38, 0.28, 0.02],
            alpha: 0.9, castShadow: false, noCull: true,
          });
        }
      });

      // 5. Sprinkler Standposts (when sprinkler selected)
      if (this.irrigation.method === 'sprinkler') {
        [[-3.8, -1.6], [3.8, -1.6], [-3.8, 1.6], [3.8, 1.6]].forEach(([sx, sz]) => {
          add({ mesh: 'cylLow', pos: [sx, 0.42, sz], scale: [0.1, 0.85, 0.1], color: hex('#55606e'), spec: 0.4 });
          add({
            mesh: 'box', pos: [sx, 0.84, sz],
            rot: [0, this.irrigation.sprinklerAngle, 0],
            scale: [0.65, 0.07, 0.09], color: hex('#e6b83e'), spec: 0.5,
          });
        });
      }

      // 6. Irrigation Canal along north border
      add({ mesh: 'box', pos: [0, 0.06, -this.fieldD / 2 - 2.3], scale: [this.fieldW + 6, 0.14, 1.3], color: hex('#8c7a62'), spec: 0.04 });
      add({
        mesh: 'plane', pos: [0, 0.135, -this.fieldD / 2 - 2.3],
        scale: [this.fieldW + 5.4, 1, 0.95],
        tex: 'water', uvScale: [6, 1], uvOffset: [time * 0.22, 0],
        color: this.irrigation.canalFill > 0.05 ? [0.65, 0.92, 1.0] : hex('#9c8868'),
        spec: this.irrigation.canalFill > 0.05 ? 0.65 : 0.04,
        alpha: this.irrigation.canalFill > 0.05 ? 0.92 : 1.0,
        castShadow: false,
      });

      // 7. Sparkling Farm Pond & Well (North-West)
      add({ mesh: 'cyl', pos: [-11.5, 0.08, -8.5], scale: [5.4, 0.22, 4.4], color: hex('#a69b86'), spec: 0.05 });
      add({
        mesh: 'cyl', pos: [-11.5, 0.16, -8.5], scale: [4.6, 0.12, 3.6],
        tex: 'water', uvScale: [2, 2], uvOffset: [Math.sin(time * 0.5) * 0.05, time * 0.08],
        color: [0.55, 0.92, 1.0], spec: 0.72, gloss: 64, alpha: 0.9, castShadow: false,
      });
      // Overhead Water Tank on stilts
      [[-10.2, -13.2], [-8.4, -13.2], [-10.2, -11.4], [-8.4, -11.4]].forEach(([x, z]) => {
        add({ mesh: 'cylLow', pos: [x, 1.8, z], scale: [0.22, 3.6, 0.22], color: hex('#6c757d'), spec: 0.35 });
      });
      add({ mesh: 'box', pos: [-9.3, 3.55, -12.3], scale: [2.4, 0.2, 2.4], color: hex('#495057'), spec: 0.2 });
      add({ mesh: 'cyl', pos: [-9.3, 4.65, -12.3], scale: [2.2, 2.0, 2.2], color: hex('#2d9cdb'), spec: 0.38, gloss: 40 });
      add({ mesh: 'cone', pos: [-9.3, 5.95, -12.3], scale: [2.35, 0.75, 2.35], color: hex('#1e6fa5'), spec: 0.35 });

      // 8. Red & Cream Granary / Barn + Grain Silo (East side)
      const bx = 13.5, bz = -4.5;
      // Raised dry stone platform
      add({ mesh: 'box', pos: [bx, 0.22, bz], scale: [6.4, 0.44, 5.4], color: hex('#b5ab98'), spec: 0.05 });
      // Main barn body
      add({ mesh: 'box', pos: [bx, 2.2, bz], scale: [5.4, 3.6, 4.5], color: hex('#c94333'), spec: 0.1 });
      // Roof
      add({ mesh: 'gable', pos: [bx, 3.98, bz], scale: [6.1, 2.2, 5.1], tex: 'roof', uvScale: [2, 2], color: [1.0, 0.92, 0.88], spec: 0.08 });
      // Cream double doors
      add({ mesh: 'box', pos: [bx - 2.71, 1.55, bz], scale: [0.1, 2.2, 2.1], color: hex('#f7ebd2'), spec: 0.12 });
      add({ mesh: 'box', pos: [bx - 2.74, 1.55, bz], scale: [0.06, 2.25, 0.08], color: hex('#6f4325') });
      add({ mesh: 'box', pos: [bx - 2.71, 3.2, bz], scale: [0.1, 0.85, 0.9], color: hex('#f7ebd2') });
      add({ mesh: 'box', pos: [bx - 2.74, 3.2, bz], scale: [0.06, 0.65, 0.68], color: hex('#4e3222') });
      // Signboard above door
      add({ mesh: 'box', pos: [bx - 2.75, 2.78, bz], scale: [0.08, 0.34, 1.65], color: hex('#f5d061'), spec: 0.1 });
      // Metallic Grain Silo next to Barn
      add({ mesh: 'cyl', pos: [bx + 0.6, 2.9, bz - 4.3], scale: [2.8, 5.8, 2.8], color: hex('#d4dce2'), spec: 0.55, gloss: 60 });
      add({ mesh: 'cone', pos: [bx + 0.6, 6.45, bz - 4.3], scale: [3.0, 1.4, 3.0], color: hex('#b0bec5'), spec: 0.6, gloss: 64 });
      add({ mesh: 'cyl', pos: [bx + 0.6, 1.5, bz - 4.3], scale: [2.88, 0.14, 2.88], color: hex('#8a9aa8'), spec: 0.5 });
      add({ mesh: 'cyl', pos: [bx + 0.6, 3.2, bz - 4.3], scale: [2.88, 0.14, 2.88], color: hex('#8a9aa8'), spec: 0.5 });
      add({ mesh: 'cyl', pos: [bx + 0.6, 4.9, bz - 4.3], scale: [2.88, 0.14, 2.88], color: hex('#8a9aa8'), spec: 0.5 });

      // 9. Drying Mat & Stored Burlap Grain Bags (South-East near Granary)
      const mx = 12.2, mz = 2.8;
      add({ mesh: 'plane', pos: [mx, 0.04, mz], scale: [4.6, 1, 3.8], tex: 'dryingMat', color: [1, 1, 1], spec: 0.03, castShadow: false });
      if (this.storage.hasGrainsOnMat) {
        const pulse = 1.0 + Math.sin(time * 4.5) * 0.04;
        add({
          mesh: 'ring', pos: [mx, 0.14, mz], scale: [2.7 * pulse, 1, 2.3 * pulse],
          color: this.storage.dryProgress < 1 ? hex('#ffd43b') : hex('#51cf66'),
          emissive: [0.35, 0.25, 0.02], alpha: 0.85, castShadow: false, noCull: true,
        });
        const dry = this.storage.dryProgress;
        const gcol = [
          0.72 + dry * 0.28,
          0.56 + dry * 0.26,
          0.16 + dry * 0.06,
        ];
        for (let k = 0; k < 5; k++) {
          const ox = (k - 2) * 0.72;
          const oz = (k % 2 ? 0.45 : -0.45);
          add({
            mesh: 'sphereLow', pos: [mx + ox, 0.12, mz + oz],
            scale: [1.35, 0.28 - dry * 0.06, 1.15],
            tex: 'grain', color: gcol, spec: 0.28 - dry * 0.22,
          });
        }
      }
      if (this.storage.neemAdded && this.storage.storedBags === 0) {
        const pulse = 1.0 + Math.sin(time * 5.0) * 0.05;
        add({
          mesh: 'ring', pos: [bx - 3.6, 0.16, bz], scale: [1.7 * pulse, 1, 1.7 * pulse],
          color: hex('#51cf66'), emissive: [0.05, 0.35, 0.08], alpha: 0.88, castShadow: false, noCull: true,
        });
      }
      // Stored gunny bags neatly stacked outside/by granary door
      for (let b = 0; b < Math.min(8, this.storage.storedBags); b++) {
        const row = Math.floor(b / 4);
        const col = b % 4;
        add({
          mesh: 'box', pos: [bx - 3.6 - row * 0.75, 0.34 + (b % 2 === 1 && row > 0 ? 0.38 : 0), bz - 1.2 + col * 0.68],
          scale: [0.58, 0.62, 0.48], tex: 'burlap', color: [1, 0.94, 0.82], spec: 0.03,
        });
      }
      // Damp puddle hazard (Level 7 teaches NOT storing grains near wet ground!)
      if (this.storage.puddleVisible) {
        add({
          mesh: 'cyl', pos: [mx - 0.8, 0.045, mz + 3.0], scale: [2.8, 0.04, 1.9],
          color: hex('#3ca4db'), spec: 0.85, gloss: 80, alpha: 0.78, castShadow: false,
        });
      }

      // 10. Bullock Cart (Harvested grain cart)
      const cx = this.fieldW / 2 + 2.8, cz = 6.2;
      add({ mesh: 'box', pos: [cx, 0.82, cz], scale: [2.5, 0.22, 1.5], tex: 'wood', color: [0.95, 0.84, 0.68] });
      add({ mesh: 'box', pos: [cx, 1.16, cz - 0.72], scale: [2.5, 0.56, 0.12], tex: 'wood', color: [0.9, 0.78, 0.6] });
      add({ mesh: 'box', pos: [cx, 1.16, cz + 0.72], scale: [2.5, 0.56, 0.12], tex: 'wood', color: [0.9, 0.78, 0.6] });
      add({ mesh: 'torus', pos: [cx, 0.58, cz + 0.88], rot: [Math.PI / 2, 0, 0], scale: [1.15, 1.15, 0.9], color: hex('#5e3b1f') });
      add({ mesh: 'torus', pos: [cx, 0.58, cz - 0.88], rot: [Math.PI / 2, 0, 0], scale: [1.15, 1.15, 0.9], color: hex('#5e3b1f') });
      if (this.storage.cartFull) {
        add({ mesh: 'sphereLow', pos: [cx - 0.4, 1.38, cz], scale: [1.3, 0.85, 1.2], tex: 'grain', color: hex('#f7c948'), spec: 0.08 });
        add({ mesh: 'sphereLow', pos: [cx + 0.48, 1.35, cz], scale: [1.2, 0.78, 1.15], tex: 'grain', color: hex('#f0b636'), spec: 0.08 });
      }

      // 11. Spinning Windmill (North-East Knoll)
      const wx = 11.5, wz = -15.5;
      add({ mesh: 'cyl', pos: [wx, 3.0, wz], scale: [1.7, 6.0, 1.7], color: hex('#f5efe0'), spec: 0.1 });
      add({ mesh: 'cone', pos: [wx, 6.55, wz], scale: [2.2, 1.3, 2.2], tex: 'roof', color: [1, 0.92, 0.88] });
      add({ mesh: 'cyl', pos: [wx, 5.2, wz + 0.95], rot: [Math.PI / 2, 0, 0], scale: [0.55, 0.45, 0.55], color: hex('#5e3b1f') });
      for (let i = 0; i < 4; i++) {
        const a = this.windmillAngle + (i * Math.PI) / 2;
        add({
          mesh: 'box',
          pos: [wx + Math.cos(a) * 1.9, 5.2 + Math.sin(a) * 1.9, wz + 1.18],
          rot: [0, 0, a],
          scale: [3.4, 0.56, 0.08],
          tex: 'wood', color: [1.0, 0.92, 0.76], spec: 0.08,
        });
      }

      // 12. Cozy Village Huts
      this.huts.forEach((h) => {
        const s = Math.sin(h.ry), c = Math.cos(h.ry);
        add({ mesh: 'box', pos: [h.x, 1.15, h.z], rot: [0, h.ry, 0], scale: [3.3, 2.3, 2.9], color: h.wall, spec: 0.05 });
        add({ mesh: 'gable', pos: [h.x, 2.28, h.z], rot: [0, h.ry, 0], scale: [3.8, 1.5, 3.4], tex: h.roof, color: [1, 0.96, 0.9] });
        add({ mesh: 'box', pos: [h.x + s * 1.48, 0.72, h.z + c * 1.48], rot: [0, h.ry, 0], scale: [0.75, 1.4, 0.1], color: hex('#6f4325') });
        add({ mesh: 'box', pos: [h.x + c * 1.68, 1.32, h.z - s * 1.68], rot: [0, h.ry, 0], scale: [0.1, 0.65, 0.65], color: hex('#ffe07d'), emissive: [0.22, 0.16, 0.04] });
      });

      // 13. Scarecrow standing watch
      const scx = -this.fieldW / 2 - 0.85, scz = -this.fieldD / 2 + 1.2;
      add({ mesh: 'cylLow', pos: [scx, 1.1, scz], scale: [0.12, 2.2, 0.12], tex: 'wood', color: [0.85, 0.7, 0.5] });
      add({ mesh: 'box', pos: [scx, 1.65, scz], scale: [1.5, 0.1, 0.1], tex: 'wood', color: [0.85, 0.7, 0.5] });
      add({ mesh: 'box', pos: [scx, 1.48, scz], scale: [0.68, 0.78, 0.42], color: hex('#e07a3d') });
      add({ mesh: 'sphereLow', pos: [scx, 2.1, scz], scale: [0.48, 0.48, 0.48], color: hex('#e5c38b') });
      add({ mesh: 'coneLow', pos: [scx, 2.48, scz], scale: [0.82, 0.45, 0.82], color: hex('#b5853b') });

      // 14. Swaying Neem & Mango Trees
      this.trees.forEach((t, i) => {
        const s = t.s;
        add({ mesh: 'cylLow', pos: [t.x, 1.3 * s, t.z], scale: [0.55 * s, 2.6 * s, 0.55 * s], color: hex('#734d2c'), spec: 0.04 });
        const leaf1 = t.type === 'mango' ? hex('#3fa137') : hex('#4d9c40');
        const leaf2 = t.type === 'mango' ? hex('#54b842') : hex('#63b04f');
        add({ mesh: 'sphereLow', pos: [t.x, 3.0 * s, t.z], scale: [2.6 * s, 2.1 * s, 2.6 * s], color: leaf1, wind: 0.16, spec: 0.04 });
        add({ mesh: 'sphereLow', pos: [t.x + 0.8 * s, 3.4 * s, t.z + 0.4 * s], scale: [1.7 * s, 1.5 * s, 1.7 * s], color: leaf2, wind: 0.22, spec: 0.04 });
        add({ mesh: 'sphereLow', pos: [t.x - 0.7 * s, 2.75 * s, t.z - 0.45 * s], scale: [1.65 * s, 1.4 * s, 1.65 * s], color: leaf2, wind: 0.18, spec: 0.04 });
        if (t.type === 'mango' && i % 2 === 0) {
          add({ mesh: 'sphereLow', pos: [t.x + 0.65 * s, 2.35 * s, t.z + 0.9 * s], scale: [0.28, 0.34, 0.28], color: hex('#f7b529'), spec: 0.2 });
          add({ mesh: 'sphereLow', pos: [t.x - 0.55 * s, 2.25 * s, t.z + 0.8 * s], scale: [0.26, 0.32, 0.26], color: hex('#e88a1e'), spec: 0.2 });
        }
      });

      // 15. Red Farm Tractor (+ rear cultivator plough)
      this._buildTractor(add, this.tractor);

      // 16. Yellow Combine Harvester (Level 6)
      if (this.harvester.visible) {
        this._buildHarvester(add, this.harvester);
      }

      // 17. Articulated Animated Farmer Character
      if (this.farmer.visible) {
        this._buildFarmer(add, this.farmer, time);
      }

      // 18. Fluffy Drifting Clouds
      this.clouds.forEach((c) => {
        const s = c.s;
        add({ mesh: 'sphereLow', pos: [c.x, c.y, c.z], scale: [4.2 * s, 1.6 * s, 2.4 * s], color: [1, 1, 1], alpha: 0.92, castShadow: false, receiveShadow: false });
        add({ mesh: 'sphereLow', pos: [c.x - 1.8 * s, c.y - 0.25 * s, c.z], scale: [2.6 * s, 1.3 * s, 2.0 * s], color: [0.97, 0.99, 1], alpha: 0.9, castShadow: false, receiveShadow: false });
        add({ mesh: 'sphereLow', pos: [c.x + 1.8 * s, c.y - 0.2 * s, c.z], scale: [2.8 * s, 1.4 * s, 2.0 * s], color: [0.98, 0.99, 1], alpha: 0.9, castShadow: false, receiveShadow: false });
      });

      // 19. Circling Birds
      this.birds.forEach((b) => {
        const bx = Math.cos(b.angle) * b.radius;
        const bz = Math.sin(b.angle) * b.radius - 4;
        const wf = Math.sin(b.flap) * 0.55;
        add({ mesh: 'box', pos: [bx - 0.22, b.height, bz], rot: [0, -b.angle, wf], scale: [0.5, 0.05, 0.18], color: hex('#2f3542'), castShadow: false });
        add({ mesh: 'box', pos: [bx + 0.22, b.height, bz], rot: [0, -b.angle, -wf], scale: [0.5, 0.05, 0.18], color: hex('#2f3542'), castShadow: false });
      });

      // 20. Mistake Indicator beacons (for Spot the Mistake!)
      this.mistakeSpots.forEach((ms) => {
        const pulse = 0.25 + Math.sin(time * 6) * 0.12;
        add({
          mesh: 'cone', pos: [ms.x, 2.6 + Math.sin(time * 4) * 0.25, ms.z],
          rot: [Math.PI, 0, 0], scale: [0.65, 1.1, 0.65],
          color: hex('#ff4757'), emissive: [pulse, 0.05, 0.05], castShadow: false,
        });
      });

      // 21. Dynamic Particles
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        const t = pt.life / pt.maxLife;
        const sc = pt.size * (1 - t * 0.5);
        add({
          mesh: pt.mesh,
          pos: [pt.x, pt.y, pt.z],
          rot: [pt.spin * pt.life, pt.spin * pt.life * 0.8, 0],
          scale: [sc, sc, sc],
          color: pt.color,
          alpha: pt.alpha * (1 - t),
          castShadow: false,
          receiveShadow: false,
        });
      }

      return L;
    }

    _buildTractor(add, tr) {
      const s = Math.sin(tr.rotY), c = Math.cos(tr.rotY);
      const tx = tr.pos[0], tz = tr.pos[2];
      const world = (lx, ly, lz) => [tx + c * lx + s * lz, ly, tz - s * lx + c * lz];

      // Body chassis (classic farm red)
      add({ mesh: 'box', pos: world(0, 0.88, 0.15), rot: [0, tr.rotY, 0], scale: [1.18, 0.68, 2.05], color: hex('#d93a2b'), spec: 0.45, gloss: 48 });
      // Engine hood slope accent
      add({ mesh: 'box', pos: world(0, 1.24, 0.58), rot: [0, tr.rotY, 0], scale: [0.95, 0.28, 1.12], color: hex('#e84534'), spec: 0.5, gloss: 52 });
      // Radiator grille + headlights
      add({ mesh: 'box', pos: world(0, 0.94, 1.2), rot: [0, tr.rotY, 0], scale: [0.82, 0.52, 0.08], color: hex('#343a40'), spec: 0.4 });
      add({ mesh: 'sphereLow', pos: world(-0.34, 1.05, 1.21), scale: [0.22, 0.22, 0.18], color: hex('#fff4a3'), emissive: [0.35, 0.3, 0.05], spec: 0.7 });
      add({ mesh: 'sphereLow', pos: world(0.34, 1.05, 1.21), scale: [0.22, 0.22, 0.18], color: hex('#fff4a3'), emissive: [0.35, 0.3, 0.05], spec: 0.7 });
      // Exhaust pipe
      add({ mesh: 'cylLow', pos: world(-0.38, 1.65, 0.62), scale: [0.1, 0.75, 0.1], color: hex('#3d434a'), spec: 0.6 });
      // Cab canopy frame
      add({ mesh: 'box', pos: world(0, 2.15, -0.42), rot: [0, tr.rotY, 0], scale: [1.18, 0.12, 1.18], color: hex('#f7f1e3'), spec: 0.25 });
      [[-0.5, -0.88], [0.5, -0.88], [-0.5, 0.04], [0.5, 0.04]].forEach(([px, pz]) => {
        add({ mesh: 'cylLow', pos: world(px, 1.65, pz), scale: [0.07, 1.0, 0.07], color: hex('#2f3542') });
      });
      // Seat & steering wheel
      add({ mesh: 'box', pos: world(0, 1.38, -0.42), rot: [0, tr.rotY, 0], scale: [0.56, 0.24, 0.48], color: hex('#2d3436') });
      add({ mesh: 'cylLow', pos: world(0, 1.56, 0.02), rot: [0.5, tr.rotY, 0], scale: [0.07, 0.48, 0.07], color: hex('#2f3542') });
      // Big treaded rear wheels
      [[-0.74, -0.52], [0.74, -0.52]].forEach(([wx, wz]) => {
        add({ mesh: 'cyl', pos: world(wx, 0.68, wz), rot: [tr.wheelSpin, tr.rotY, Math.PI / 2], scale: [1.34, 0.42, 1.34], color: hex('#22262b'), spec: 0.12 });
        add({ mesh: 'cyl', pos: world(wx * 1.05, 0.68, wz), rot: [tr.wheelSpin, tr.rotY, Math.PI / 2], scale: [0.68, 0.44, 0.68], color: hex('#f5c542'), spec: 0.45 });
      });
      // Front wheels
      [[-0.64, 0.85], [0.64, 0.85]].forEach(([wx, wz]) => {
        add({ mesh: 'cyl', pos: world(wx, 0.42, wz), rot: [tr.wheelSpin * 1.5, tr.rotY, Math.PI / 2], scale: [0.82, 0.3, 0.82], color: hex('#22262b'), spec: 0.12 });
        add({ mesh: 'cyl', pos: world(wx * 1.06, 0.42, wz), rot: [tr.wheelSpin * 1.5, tr.rotY, Math.PI / 2], scale: [0.42, 0.32, 0.42], color: hex('#f5c542'), spec: 0.45 });
      });
      // Rear 3-blade cultivator plough attachment
      const py = tr.ploughDown ? 0.24 : 0.62;
      add({ mesh: 'box', pos: world(0, py + 0.25, -1.45), rot: [0, tr.rotY, 0], scale: [1.85, 0.14, 0.18], color: hex('#485460'), spec: 0.4 });
      [-0.65, 0, 0.65].forEach((bx) => {
        add({ mesh: 'coneLow', pos: world(bx, py, -1.52), rot: [0.55, tr.rotY, 0], scale: [0.22, 0.56, 0.32], color: hex('#718093'), spec: 0.55 });
      });
    }

    _buildHarvester(add, hv) {
      const s = Math.sin(hv.rotY), c = Math.cos(hv.rotY);
      const tx = hv.pos[0], tz = hv.pos[2];
      const world = (lx, ly, lz) => [tx + c * lx + s * lz, ly, tz - s * lx + c * lz];

      // Main sunny yellow body
      add({ mesh: 'box', pos: world(0, 1.35, -0.2), rot: [0, hv.rotY, 0], scale: [2.1, 1.45, 2.8], color: hex('#f2b626'), spec: 0.4, gloss: 42 });
      // Glass cab
      add({ mesh: 'box', pos: world(0, 2.35, 0.55), rot: [0, hv.rotY, 0], scale: [1.55, 1.05, 1.15], color: hex('#6ec4f2'), spec: 0.8, gloss: 80, alpha: 0.86 });
      add({ mesh: 'box', pos: world(0, 2.9, 0.55), rot: [0, hv.rotY, 0], scale: [1.72, 0.16, 1.32], color: hex('#f2b626') });
      // Grain chute pipe
      add({ mesh: 'cylLow', pos: world(1.15, 2.3, -0.55), rot: [0, hv.rotY, -0.8], scale: [0.28, 2.1, 0.28], color: hex('#d69e1e'), spec: 0.4 });
      // Front spinning cutter reel
      add({ mesh: 'box', pos: world(0, 0.55, 1.55), rot: [0, hv.rotY, 0], scale: [2.95, 0.45, 0.45], color: hex('#485460'), spec: 0.5 });
      add({ mesh: 'cyl', pos: world(0, 0.78, 1.75), rot: [hv.reelSpin, hv.rotY, Math.PI / 2], scale: [0.72, 2.9, 0.72], color: hex('#d93a2b'), spec: 0.35 });
      // Wheels
      [[-1.12, 0.65], [1.12, 0.65]].forEach(([wx, wz]) => {
        add({ mesh: 'cyl', pos: world(wx, 0.66, wz), rot: [hv.reelSpin * 0.5, hv.rotY, Math.PI / 2], scale: [1.3, 0.42, 1.3], color: hex('#22262b') });
      });
      [[-1.02, -1.05], [1.02, -1.05]].forEach(([wx, wz]) => {
        add({ mesh: 'cyl', pos: world(wx, 0.42, wz), rot: [hv.reelSpin * 0.8, hv.rotY, Math.PI / 2], scale: [0.82, 0.3, 0.82], color: hex('#22262b') });
      });
    }

    _buildFarmer(add, f, time) {
      const s = Math.sin(f.rotY), c = Math.cos(f.rotY);
      const fx = f.pos[0], fy = f.pos[1] + f.jumpY, fz = f.pos[2];
      const world = (lx, ly, lz) => [fx + c * lx + s * lz, fy + ly, fz - s * lx + c * lz];
      const legSwing = Math.sin(f.walkPhase) * 0.55;
      const armSwing = -Math.sin(f.walkPhase) * 0.55;
      const actSwing = f.actTimer > 0 ? Math.sin(f.actTimer * 22) * 0.95 : 0;
      const bob = f.moving ? Math.abs(Math.sin(f.walkPhase)) * 0.08 : Math.sin(time * 2.5) * 0.025;

      // Boots / Legs
      add({ mesh: 'box', pos: world(-0.18, 0.34, Math.sin(legSwing) * 0.14), rot: [legSwing, f.rotY, 0], scale: [0.22, 0.68, 0.24], color: hex('#2c5282'), spec: 0.08 });
      add({ mesh: 'box', pos: world(0.18, 0.34, -Math.sin(legSwing) * 0.14), rot: [-legSwing, f.rotY, 0], scale: [0.22, 0.68, 0.24], color: hex('#2c5282'), spec: 0.08 });
      // Torso (warm sunlit kurta/shirt + green farmer sash)
      add({ mesh: 'box', pos: world(0, 0.98 + bob, 0), rot: [0, f.rotY, 0], scale: [0.62, 0.76, 0.38], color: hex('#f7f1e3'), spec: 0.06 });
      add({ mesh: 'box', pos: world(0, 0.72 + bob, 0), rot: [0, f.rotY, 0], scale: [0.66, 0.24, 0.42], color: hex('#2e8b57'), spec: 0.05 });
      // Arms
      add({ mesh: 'box', pos: world(-0.42, 0.98 + bob, 0), rot: [armSwing, f.rotY, 0.14], scale: [0.2, 0.6, 0.2], color: hex('#e8be96'), spec: 0.08 });
      const rightArmRot = f.celebrate ? -2.4 : (-armSwing - Math.abs(actSwing));
      add({ mesh: 'box', pos: world(0.42, 0.98 + bob, 0), rot: [rightArmRot, f.rotY, -0.14], scale: [0.2, 0.6, 0.2], color: hex('#e8be96'), spec: 0.08 });
      // Head & friendly eyes
      add({ mesh: 'sphere', pos: world(0, 1.56 + bob, 0), scale: [0.5, 0.5, 0.5], color: hex('#e8be96'), spec: 0.1 });
      add({ mesh: 'sphereLow', pos: world(-0.1, 1.59 + bob, 0.22), scale: [0.07, 0.08, 0.05], color: hex('#1e272e'), castShadow: false });
      add({ mesh: 'sphereLow', pos: world(0.1, 1.59 + bob, 0.22), scale: [0.07, 0.08, 0.05], color: hex('#1e272e'), castShadow: false });
      // Woven straw farmer hat with cheerful red ribbon
      add({ mesh: 'cyl', pos: world(0, 1.78 + bob, 0), scale: [0.98, 0.08, 0.98], color: hex('#ecc25c'), spec: 0.05 });
      add({ mesh: 'cyl', pos: world(0, 1.9 + bob, 0), scale: [0.54, 0.24, 0.54], color: hex('#e5b84b'), spec: 0.05 });
      add({ mesh: 'cyl', pos: world(0, 1.82 + bob, 0), scale: [0.56, 0.06, 0.56], color: hex('#d93a2b'), spec: 0.1 });

      // Held 3D tool indicator
      if (f.tool === 'plough') {
        add({ mesh: 'box', pos: world(0.0, 0.65 + bob, 0.85), rot: [0.35, f.rotY, 0], scale: [0.12, 0.12, 1.45], tex: 'wood', color: [0.92, 0.72, 0.48] });
        add({ mesh: 'coneLow', pos: world(0.0, 0.28, 1.25), rot: [0.65, f.rotY, 0], scale: [0.24, 0.56, 0.34], color: hex('#718093'), spec: 0.55 });
      } else if (f.tool === 'seed') {
        add({ mesh: 'box', pos: world(0.46, 0.92 + bob, 0.28), rot: [0, f.rotY, 0], scale: [0.34, 0.36, 0.28], color: hex('#d4a359') });
      } else if (f.tool === 'manure') {
        add({ mesh: 'cylLow', pos: world(0.46, 0.88 + bob, 0.32), rot: [actSwing * 0.6, f.rotY, 0], scale: [0.36, 0.36, 0.36], color: hex('#6b4423') });
      } else if (f.tool === 'water') {
        add({ mesh: 'box', pos: world(0.48, 0.88 + bob, 0.34), rot: [0.2 + actSwing * 0.5, f.rotY, 0], scale: [0.36, 0.3, 0.48], color: hex('#2d9cdb'), spec: 0.35 });
      } else if (f.tool === 'khurpi' || f.tool === 'sickle') {
        add({ mesh: 'box', pos: world(0.48, 0.96 + bob, 0.38), rot: [-0.8 + actSwing, f.rotY, 0], scale: [0.09, 0.68, 0.12], color: f.tool === 'sickle' ? hex('#d4dce2') : hex('#8d5b32'), spec: 0.6 });
      } else if (f.tool === 'spray') {
        add({ mesh: 'cylLow', pos: world(0, 1.04 + bob, -0.32), scale: [0.34, 0.58, 0.28], color: hex('#27ae60'), spec: 0.25 });
        add({ mesh: 'box', pos: world(0.48, 0.95 + bob, 0.42), rot: [0.2, f.rotY, 0], scale: [0.07, 0.07, 0.68], color: hex('#34495e'), spec: 0.45 });
      } else if (f.tool === 'bag') {
        add({ mesh: 'box', pos: world(0.48, 1.02 + bob, 0.26), scale: [0.46, 0.52, 0.38], tex: 'burlap', color: [1, 0.94, 0.8] });
      }
    }
  }

  global.FarmWorld = FarmWorld;
  global.hexToRgb = hex;
})(window);
