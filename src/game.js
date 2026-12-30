/* =========================================================
   Farm to Fork 3D — Main Game Controller, All 7 Levels,
   All 7 Mini-Games, Master Farmer Challenge & Smartboard UX
   ========================================================= */
(function () {
  'use strict';

  const DATA = window.FARM_DATA;
  const rgb = window.hexToRgb;

  const STORAGE_KEY = 'farm_to_fork_3d_v1';

  class FarmGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.engine = new window.Engine3D(this.canvas);
      this.world = new window.FarmWorld();
      this.audio = new window.SoundEngine();

      this.mode = 'title'; // 'title' | 'play' | 'spot' | 'celebrate'
      this.stageIdx = 0; // 0..6
      this.selectedOption = null;
      this.storeStep = 0; // 0=dry, 1=neem, 2=granary, 3=done
      this.levelCompleted = new Set();
      this.unlockedStage = 7; // All stages clickable in stepper? Let's unlock sequentially OR allow exploring; progressive starts at 0 and unlocks as you play, plus completed badges saved
      this.maxUnlocked = 1;
      this.earnedBadges = new Set();
      this.score = 0;
      this.stars = 0;
      this.mistakesInLevel = 0;
      this.harvestReadyVerified = false;
      this.stageQuizDone = new Set();
      this.irrigationFillTimer = 0;
      this.actionCooldown = 0;

      // Camera state
      this.camMode = '3p'; // '3p' | '1p' | 'drone'
      this.orbitYaw = 0.42;
      this.orbitPitch = 0.56;
      this.orbitDist = 23.5;
      this.isDragging = false;
      this.dragMoved = false;
      this.lastPtr = { x: 0, y: 0 };
      this.activePtrDown = false;

      // Input state
      this.keys = {};
      this.touchDir = { up: false, down: false, left: false, right: false };

      // Spot-the-mistake state
      this.spotIdx = 0;
      this.spotFound = new Set();

      // Master Farmer Challenge state
      this.masterState = null;

      // Save/load
      this._loadProgress();

      // Showcase a lush golden harvest scene on the live title screen!
      this.world.applyPresetForStage(6);

      // Bind DOM & Events
      this._bindUI();
      this._bindInputs();

      // Build initial stepper
      this._renderStepper();
      this._updateHudStats();

      // Start render loop
      this.lastTime = performance.now();
      this.elapsed = 0;
      requestAnimationFrame((t) => this._loop(t));

      window.addEventListener('resize', () => this.engine.resize());
    }

    _loadProgress() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        if (typeof d.score === 'number') this.score = d.score;
        if (typeof d.stars === 'number') this.stars = d.stars;
        if (typeof d.maxUnlocked === 'number') this.maxUnlocked = Math.max(1, Math.min(7, d.maxUnlocked));
        if (Array.isArray(d.completed)) d.completed.forEach((n) => this.levelCompleted.add(n));
        if (Array.isArray(d.badges)) d.badges.forEach((b) => this.earnedBadges.add(b));
      } catch (e) {}
    }

    _saveProgress() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          score: this.score,
          stars: this.stars,
          maxUnlocked: this.maxUnlocked,
          completed: Array.from(this.levelCompleted),
          badges: Array.from(this.earnedBadges),
        }));
      } catch (e) {}
    }

    _bindUI() {
      const $ = (id) => document.getElementById(id);

      // Audio toggles synced between title and HUD
      const toggleSfx = () => {
        this.audio.sfxEnabled = !this.audio.sfxEnabled;
        this.audio.play('click');
        this._syncAudioButtons();
      };
      const toggleVoice = () => {
        this.audio.voiceEnabled = !this.audio.voiceEnabled;
        if (!this.audio.voiceEnabled) this.audio.stopSpeech();
        this.audio.play('click');
        this._syncAudioButtons();
      };
      $('title-sfx-btn').onclick = toggleSfx;
      $('btn-sfx').onclick = toggleSfx;
      $('title-voice-btn').onclick = toggleVoice;
      $('btn-voice').onclick = toggleVoice;

      // Title buttons
      $('btn-start').onclick = () => {
        this.audio.unlock();
        this.audio.play('correct');
        const nextStage = Math.min(6, this.levelCompleted.size);
        this.startStage(nextStage);
      };
      $('btn-open-arcade').onclick = () => { this.audio.unlock(); this.audio.play('click'); this.openArcadeModal(); };
      $('btn-open-sequence').onclick = () => { this.audio.unlock(); this.audio.play('click'); this.openSequenceModal(false); };
      $('btn-open-master').onclick = () => { this.audio.unlock(); this.audio.play('click'); this.startMasterChallenge(); };

      // HUD buttons
      $('btn-badges').onclick = () => { this.audio.play('click'); this.openBadgesModal(); };
      $('btn-arcade-hud').onclick = () => { this.audio.play('click'); this.openArcadeModal(); };
      $('btn-menu').onclick = () => { this.audio.play('click'); this.returnToTitle(); };
      $('btn-read-aloud').onclick = () => {
        const st = DATA.STAGES[this.stageIdx];
        this.audio.speak(st.voice, true);
      };

      // Camera switcher
      document.querySelectorAll('.cam-pill').forEach((btn) => {
        btn.onclick = () => {
          this.audio.play('click');
          this.setCamMode(btn.dataset.cam);
        };
      });

      // Touch D-Pad
      document.querySelectorAll('.dpad button[data-dir]').forEach((btn) => {
        const dir = btn.dataset.dir;
        const down = (e) => { e.preventDefault(); this.audio.unlock(); this.touchDir[dir] = true; };
        const up = (e) => { e.preventDefault(); this.touchDir[dir] = false; };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointerleave', up);
        btn.addEventListener('pointercancel', up);
      });
      $('btn-act').onclick = () => {
        this.audio.unlock();
        this._performActionAtActor();
      };

      // Spot the mistake exit
      $('spot-exit').onclick = () => {
        document.getElementById('spot-bar').classList.add('hidden');
        this.world.mistakeSpots = [];
        this.startStage(this.stageIdx);
      };

      // Close modal on backdrop click only when safe
      $('modal-backdrop').addEventListener('click', (e) => {
        if (e.target.id === 'modal-backdrop' && !this._modalLocked) {
          this.closeModal();
        }
      });
    }

    _syncAudioButtons() {
      ['title-sfx-btn', 'btn-sfx'].forEach((id) => {
        const el = document.getElementById(id);
        el.classList.toggle('active', this.audio.sfxEnabled);
        el.classList.toggle('muted', !this.audio.sfxEnabled);
        el.innerHTML = this.audio.sfxEnabled ? '&#128266;' : '&#128263;';
      });
      ['title-voice-btn', 'btn-voice'].forEach((id) => {
        const el = document.getElementById(id);
        el.classList.toggle('active', this.audio.voiceEnabled);
        el.classList.toggle('muted', !this.audio.voiceEnabled);
      });
    }

    _bindInputs() {
      window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        const k = e.key.toLowerCase();
        if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
        this.keys[k] = true;
        if (k === ' ' && this.mode === 'play' && !this._isModalOpen()) {
          this._performActionAtActor();
        }
        if (k === 'c' && this.mode === 'play') {
          const order = ['3p', '1p', 'drone'];
          this.setCamMode(order[(order.indexOf(this.camMode) + 1) % order.length]);
        }
      });
      window.addEventListener('keyup', (e) => {
        this.keys[e.key.toLowerCase()] = false;
      });

      // Mouse / Touch orbit & 3D plot tapping
      this.canvas.addEventListener('pointerdown', (e) => {
        this.audio.unlock();
        this.isDragging = true;
        this.dragMoved = false;
        this.activePtrDown = true;
        this.lastPtr = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener('pointermove', (e) => {
        if (!this.isDragging) return;
        const dx = e.clientX - this.lastPtr.x;
        const dy = e.clientY - this.lastPtr.y;
        if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
        this.lastPtr = { x: e.clientX, y: e.clientY };

        if (this.dragMoved && this.camMode !== '1p') {
          this.orbitYaw -= dx * 0.0065;
          this.orbitPitch = Math.max(0.24, Math.min(1.28, this.orbitPitch + dy * 0.0055));
        }
      });
      window.addEventListener('pointerup', (e) => {
        if (this.activePtrDown && !this.dragMoved) {
          this._handleCanvasClick(e.clientX, e.clientY);
        }
        this.isDragging = false;
        this.activePtrDown = false;
      });

      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.orbitDist = Math.max(10, Math.min(40, this.orbitDist + e.deltaY * 0.02));
      }, { passive: false });
    }

    setCamMode(mode) {
      this.camMode = mode;
      document.querySelectorAll('.cam-pill').forEach((b) => b.classList.toggle('active', b.dataset.cam === mode));
    }

    returnToTitle() {
      this.mode = 'title';
      this.audio.stopSpeech();
      document.getElementById('hud').classList.add('hidden');
      document.getElementById('spot-bar').classList.add('hidden');
      document.getElementById('title-screen').classList.remove('hidden');
      this.world.confettiActive = false;
      this.world.farmer.celebrate = false;
      this.world.applyPresetForStage(6); // Lush golden farm showcase!
      this.setSkyTheme('morning');
      this.closeModal();
    }

    setSkyTheme(theme) {
      if (theme === 'golden') {
        this.engine.env.sunDir = window.Vec3.norm([0.75, 0.44, 0.42]);
        this.engine.env.sunColor = [1.18, 0.92, 0.66];
        this.engine.env.fogColor = [0.96, 0.86, 0.68];
        this.engine.env.zenith = [0.24, 0.46, 0.80];
        this.engine.env.mid = [0.76, 0.72, 0.74];
        this.engine.env.horizon = [0.99, 0.84, 0.58];
      } else {
        this.engine.env.sunDir = window.Vec3.norm([0.62, 0.85, 0.45]);
        this.engine.env.sunColor = [1.05, 0.99, 0.88];
        this.engine.env.fogColor = [0.76, 0.90, 0.98];
        this.engine.env.zenith = [0.16, 0.50, 0.88];
        this.engine.env.mid = [0.46, 0.78, 0.98];
        this.engine.env.horizon = [0.88, 0.95, 0.99];
      }
    }

    /* ---------- Start a Stage (Levels 1–7) ---------- */
    startStage(idx) {
      this.stageIdx = Math.max(0, Math.min(6, idx));
      const st = DATA.STAGES[this.stageIdx];
      this.mode = 'play';
      this.mistakesInLevel = 0;
      this.selectedOption = null;
      this.storeStep = 0;
      this.harvestReadyVerified = false;
      this.irrigationFillTimer = 0;

      document.getElementById('title-screen').classList.add('hidden');
      document.getElementById('spot-bar').classList.add('hidden');
      document.getElementById('hud').classList.remove('hidden');
      this.closeModal();

      this.world.applyPresetForStage(st.num);
      this.world.farmer.pos = [0, 0, this.world.fieldD / 2 + 1.8];
      this.world.farmer.rotY = Math.PI;
      this.world.farmer.tool = 'none';

      // Sky mood: golden harvest sun for Levels 6 & 7!
      this.setSkyTheme(st.num >= 6 ? 'golden' : 'morning');

      // Highlight relevant target plots gently
      this._refreshHighlights();

      // Mission UI
      document.getElementById('mission-title').textContent = `Level ${st.num}: ${st.title}`;
      document.getElementById('mission-text').textContent = st.instruction;
      const factEl = document.getElementById('fact-toast');
      factEl.textContent = `Science Tip: ${st.fact}`;
      factEl.classList.remove('hidden');

      this._renderStepper();
      this._renderActionDock();
      this._updateProgressBar();

      // Auto-select sensible camera distance for smartboards
      if (this.camMode === '1p') this.setCamMode('3p');
      this.orbitPitch = 0.62;
      this.orbitDist = st.num === 7 ? 24.5 : 22.0;
      this.orbitYaw = st.num === 7 ? -0.45 : 0.35;

      // Voice prompt
      this.audio.speak(st.voice);

      // Level 6 includes the Harvest Readiness Check mini-game first!
      if (st.num === 6) {
        this.openHarvestChallengeModal(() => {
          this.harvestReadyVerified = true;
          this.showFeedback('Awesome eye! Golden wheat is ripe — pick Sickle or Harvester!', 'good');
        });
      }
    }

    _renderStepper() {
      const el = document.getElementById('stage-stepper');
      el.innerHTML = '';
      DATA.STAGES.forEach((st, i) => {
        const btn = document.createElement('button');
        const isDone = this.levelCompleted.has(st.num);
        const isActive = this.mode === 'play' && this.stageIdx === i;
        btn.className = `step-dot ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`;
        btn.title = `Stage ${st.num}: ${st.title}`;
        btn.innerHTML = `<span class="num">${isDone ? '&#10003;' : st.num}</span><span class="lbl">${st.short}</span>`;
        btn.onclick = () => {
          this.audio.play('click');
          this.startStage(i);
        };
        el.appendChild(btn);
      });
    }

    _renderActionDock() {
      const dock = document.getElementById('action-dock');
      const st = DATA.STAGES[this.stageIdx];
      dock.innerHTML = '';
      st.options.forEach((opt) => {
        const btn = document.createElement('button');
        const isSelected = this.selectedOption === opt.id;
        const isDoneStep = st.num === 7 && (
          (opt.step === 'dry' && this.storeStep > 0) ||
          (opt.step === 'neem' && this.storeStep > 1) ||
          (opt.step === 'granary' && this.storeStep > 2)
        );
        btn.className = `tool-btn ${isSelected ? 'selected' : ''} ${isDoneStep ? 'completed' : ''}`;
        btn.innerHTML = `${opt.icon}<div><span class="t-name">${isDoneStep ? '&#10003; ' : ''}${opt.label}</span><span class="t-desc">${opt.desc}</span></div>`;
        btn.onclick = () => this._selectStageOption(opt);
        dock.appendChild(btn);
      });
    }

    _selectStageOption(opt) {
      this.audio.unlock();
      const st = DATA.STAGES[this.stageIdx];

      if (!opt.good) {
        this.mistakesInLevel++;
        this.audio.play('wrong');
        this.showFeedback(opt.why || 'Not the best choice for this farming stage. Try again!', 'bad', 3800);
        this.audio.speak(opt.why || 'Try another option.');
        return;
      }

      this.audio.play('click');
      this.selectedOption = opt.id;

      // Stage-specific activations
      if (st.num === 1) {
        if (opt.id === 'tractor') {
          this.world.tractor.active = true;
          this.world.tractor.ploughDown = true;
          this.world.farmer.tool = 'none';
          this.showFeedback('Tractor ready! Click plots or drive with arrows to plough!', 'info');
        } else {
          this.world.tractor.active = false;
          this.world.tractor.ploughDown = false;
          this.world.farmer.tool = 'plough';
          this.showFeedback('Wooden plough ready! Click plots or walk across the field!', 'info');
        }
      } else if (st.num === 2) {
        this.world.farmer.tool = 'seed';
        this.showFeedback('Healthy golden seeds selected! Click or walk over plots to sow evenly!', 'info');
      } else if (st.num === 3) {
        this.world.farmer.tool = 'manure';
        this.showFeedback(`${opt.label} ready! Tap plots or walk across to feed the sprouts!`, 'info');
      } else if (st.num === 4) {
        this.world.irrigation.method = opt.id;
        this.world.irrigation.active = true;
        this.world.farmer.tool = 'water';
        if (opt.bonus) {
          this.addScore(50);
          this.showFeedback('Water Saver Bonus +50! Drip irrigation waters roots directly!', 'good', 3400);
          this.audio.speak('Great choice! Drip irrigation saves water by dripping right at the roots.');
        } else {
          this.showFeedback(`${opt.label} ON! Tap plots to watch water spread fast!`, 'info');
        }
      } else if (st.num === 5) {
        if (opt.mode === 'info') {
          this.showFeedback('The Scarecrow guards the field from hungry birds!', 'info');
        } else {
          this.world.farmer.tool = opt.mode === 'weed' ? 'khurpi' : 'spray';
          this.showFeedback(opt.mode === 'weed' ? 'Khurpi ready! Tap purple weeds to pull them!' : 'Neem spray ready! Tap buzzing red pests!', 'info');
        }
      } else if (st.num === 6) {
        if (opt.id === 'harvester') {
          this.world.harvester.visible = true;
          this.world.harvester.active = true;
          this.world.farmer.tool = 'none';
          this.showFeedback('Combine Harvester ready! Click golden wheat plots to reap!', 'info');
        } else {
          this.world.harvester.active = false;
          this.world.farmer.tool = 'sickle';
          this.showFeedback('Sickle ready! Tap golden wheat plots to harvest cleanly!', 'info');
        }
      } else if (st.num === 7) {
        this._handleStorageAction(opt);
      }

      this._renderActionDock();
      this._refreshHighlights();
    }

    _handleStorageAction(opt) {
      if (opt.step === 'dry') {
        if (this.storeStep > 0) {
          this.showFeedback('Already sun-dried! Next, add dried neem leaves.', 'info');
          return;
        }
        this.world.storage.dryProgress = 1.0;
        this.world.farmer.pos = [10.4, 0, 2.8];
        this.world.farmer.rotY = Math.PI * 0.5;
        this.world.farmer.actTimer = 0.7;
        this.world.spawnParticles(12.2, 0.5, 2.8, 22, { color: [rgb('#ffe066'), rgb('#f5b82e')], spread: 2.2 });
        this.audio.play('correct');
        this.storeStep = 1;
        this.addScore(80);
        this.showFeedback('Step 1 Done! Sun-drying lowered grain moisture safely!', 'good', 3200);
        this.audio.speak('Great! Sun-drying removes extra moisture so mould cannot grow.');
      } else if (opt.step === 'neem') {
        if (this.storeStep < 1) {
          this.mistakesInLevel++;
          this.audio.play('wrong');
          this.showFeedback('First sun-dry the wet grains on the mat!', 'bad');
          return;
        }
        if (this.storeStep > 1) return;
        this.world.storage.neemAdded = true;
        this.world.farmer.tool = 'bag';
        this.world.spawnParticles(12.2, 0.7, 2.8, 24, { color: [rgb('#38b000'), rgb('#70e000')], spread: 1.8 });
        this.audio.play('correct');
        this.storeStep = 2;
        this.addScore(80);
        this.showFeedback('Step 2 Done! Dried neem leaves keep insects away naturally!', 'good', 3200);
        this.audio.speak('Wonderful! Dried neem leaves protect stored grains naturally from pests.');
      } else if (opt.step === 'granary') {
        if (this.storeStep < 2) {
          this.mistakesInLevel++;
          this.audio.play('wrong');
          this.showFeedback(this.storeStep === 0 ? 'Dry the grains in the sun first!' : 'Add dried neem leaves before sealing bags!', 'bad');
          return;
        }
        this.world.storage.hasGrainsOnMat = false;
        this.world.storage.storedBags = 8;
        this.world.storage.cartFull = false;
        this.world.farmer.pos = [10.0, 0, -4.2];
        this.world.farmer.rotY = Math.PI * 0.5;
        this.world.spawnParticles(10.5, 1.4, -4.5, 28, { color: [rgb('#f7cb45'), rgb('#ffffff')], spread: 1.8 });
        this.audio.play('store');
        this.storeStep = 3;
        this.addScore(100);
        this.showFeedback('All grains stored safely in the dry Granary!', 'good', 3000);
        this._updateProgressBar();
        setTimeout(() => this._completeCurrentStage(), 900);
      }
      this._updateProgressBar();
    }

    _handleCanvasClick(clientX, clientY) {
      if (this._isModalOpen()) return;
      const ray = this.engine.screenToRay(clientX, clientY);
      const hit = this.engine.rayPlaneY(ray, 0.12);
      if (!hit) return;

      // Spot the Mistake 3D clicking
      if (this.mode === 'spot') {
        const plot = this.world.getPlotAt(hit[0], hit[2]);
        if (plot) this._checkSpotMistakeClick(plot);
        return;
      }

      if (this.mode !== 'play') return;

      const st = DATA.STAGES[this.stageIdx];
      if (st.num === 7) {
        // Clicking near drying mat or granary triggers the logical next step
        if (Math.hypot(hit[0] - 12.2, hit[2] - 2.8) < 3.4) {
          if (this.storeStep === 0) this._handleStorageAction({ step: 'dry' });
          else if (this.storeStep === 1) this._handleStorageAction({ step: 'neem' });
          this._renderActionDock();
        } else if (Math.hypot(hit[0] - 13.5, hit[2] - (-4.5)) < 4.5) {
          this._handleStorageAction({ step: 'granary' });
          this._renderActionDock();
        }
        return;
      }

      const plot = this.world.getPlotAt(hit[0], hit[2]);
      if (plot) {
        this._interactWithPlot(plot, true);
      } else {
        // Walk farmer toward clicked ground point inside farm
        this.world.farmer.pos[0] = Math.max(-12, Math.min(12, hit[0]));
        this.world.farmer.pos[2] = Math.max(-10, Math.min(10, hit[2]));
      }
    }

    _performActionAtActor() {
      const st = DATA.STAGES[this.stageIdx];
      if (st.num === 7) {
        const nextOpt = st.options[this.storeStep];
        if (nextOpt) this._selectStageOption(nextOpt);
        return;
      }
      const actorPos = (st.num === 1 && this.world.tractor.active)
        ? this.world.tractor.pos
        : (st.num === 6 && this.world.harvester.active)
          ? this.world.harvester.pos
          : this.world.farmer.pos;
      const plot = this.world.getPlotAt(actorPos[0], actorPos[2]);
      if (plot) this._interactWithPlot(plot, false);
      else this.showFeedback('Move over a field plot or click/tap any plot directly!', 'info', 2000);
    }

    _interactWithPlot(plot, moveActor = false) {
      const st = DATA.STAGES[this.stageIdx];

      // Auto-select default valid tool on Level 1-4 & 6 if kid immediately taps the 3D field!
      if (!this.selectedOption) {
        const firstGood = st.options.find((o) => o.good);
        if (firstGood) this._selectStageOption(firstGood);
      }

      if (moveActor) {
        const dx = plot.x - this.world.farmer.pos[0];
        const dz = plot.z - this.world.farmer.pos[2];
        if (st.num === 1 && this.world.tractor.active) {
          this.world.tractor.rotY = Math.atan2(plot.x - this.world.tractor.pos[0], plot.z - this.world.tractor.pos[2]);
          this.world.tractor.pos[0] = plot.x;
          this.world.tractor.pos[2] = plot.z;
          this.world.tractor.wheelSpin += 1.2;
        } else if (st.num === 6 && this.world.harvester.active) {
          this.world.harvester.rotY = Math.atan2(plot.x - this.world.harvester.pos[0], plot.z - this.world.harvester.pos[2]);
          this.world.harvester.pos[0] = plot.x;
          this.world.harvester.pos[2] = plot.z;
          this.world.harvester.reelSpin += 1.6;
        } else {
          this.world.farmer.rotY = Math.atan2(dx, dz);
          this.world.farmer.pos[0] = plot.x;
          this.world.farmer.pos[2] = plot.z + 0.55;
        }
      }

      this.world.farmer.actTimer = 0.42;
      let didWork = false;

      if (st.num === 1 && !plot.ploughed) {
        plot.ploughed = true;
        plot.popAnim = 1;
        this.audio.play('plough');
        this.world.spawnParticles(plot.x, 0.25, plot.z, 10, { color: [rgb('#8a5a32'), rgb('#c79d6b')], spread: 1.5 });
        this.addScore(15);
        didWork = true;
      } else if (st.num === 2 && !plot.seeded) {
        plot.seeded = true;
        plot.seedType = 'healthy';
        plot.cropHeight = 0.14;
        plot.popAnim = 1;
        this.audio.play('sow');
        this.world.spawnParticles(plot.x, 0.65, plot.z, 8, { color: [rgb('#f7d060'), rgb('#ffdf80')], spread: 1.3 });
        this.addScore(15);
        didWork = true;
      } else if (st.num === 3 && !plot.manured) {
        plot.manured = true;
        plot.manureType = this.selectedOption === 'npk' ? 'npk' : 'organic';
        plot.cropHeight = 0.46;
        plot.cropColor = 'green';
        plot.popAnim = 1;
        this.audio.play('manure');
        this.world.spawnParticles(plot.x, 0.4, plot.z, 12, { color: [rgb('#65b842'), rgb('#91e063'), rgb('#6e4823')], spread: 1.5 });
        this.addScore(15);
        didWork = true;
      } else if (st.num === 4 && plot.moisture < 0.75) {
        plot.moisture = 0.92;
        plot.cropHeight = 0.78;
        plot.popAnim = 1;
        this.audio.play('water');
        this.world.spawnParticles(plot.x, 0.7, plot.z, 14, { color: [rgb('#3db5f2'), rgb('#9be2ff')], spread: 1.5 });
        this.addScore(15);
        didWork = true;
      } else if (st.num === 5) {
        if (plot.weed && (this.selectedOption === 'khurpi' || !plot.pest)) {
          if (this.selectedOption !== 'khurpi') {
            this.selectedOption = 'khurpi';
            this.world.farmer.tool = 'khurpi';
            this._renderActionDock();
          }
          plot.weed = false;
          this.audio.play('weed');
          this.world.spawnParticles(plot.x, 0.4, plot.z, 12, { color: [rgb('#7c3a9e'), rgb('#4c8c2a')], spread: 1.2 });
          this.addScore(25);
          didWork = true;
        } else if (plot.pest) {
          if (this.selectedOption !== 'spray') {
            this.selectedOption = 'spray';
            this.world.farmer.tool = 'spray';
            this._renderActionDock();
          }
          plot.pest = false;
          this.audio.play('spray');
          this.world.spawnParticles(plot.x, 0.9, plot.z, 16, { color: [rgb('#b7f5a3'), rgb('#e8ffe0')], spread: 1.4, gravity: 0.4 });
          this.addScore(25);
          didWork = true;
        }
      } else if (st.num === 6 && !plot.harvested) {
        plot.harvested = true;
        plot.cropHeight = 0.15;
        plot.popAnim = 1;
        this.world.storage.cartFull = true;
        this.audio.play('harvest');
        this.world.spawnParticles(plot.x, 0.8, plot.z, 14, { color: [rgb('#f7cb45'), rgb('#e09e24')], spread: 1.4 });
        this.addScore(20);
        didWork = true;
      }

      if (didWork) {
        this._refreshHighlights();
        const prog = this._updateProgressBar();
        if (prog.done >= prog.goal) {
          setTimeout(() => this._completeCurrentStage(), 480);
        }
      }
    }

    _getStageProgress() {
      const st = DATA.STAGES[this.stageIdx];
      let done = 0, goal = st.goal;
      if (st.num === 1) done = this.world.plots.filter((p) => p.ploughed).length;
      if (st.num === 2) done = this.world.plots.filter((p) => p.seeded).length;
      if (st.num === 3) done = this.world.plots.filter((p) => p.manured).length;
      if (st.num === 4) done = this.world.plots.filter((p) => p.moisture >= 0.75).length;
      if (st.num === 5) {
        const remain = this.world.plots.reduce((acc, p) => acc + (p.weed ? 1 : 0) + (p.pest ? 1 : 0), 0);
        done = Math.max(0, goal - remain);
      }
      if (st.num === 6) done = this.world.plots.filter((p) => p.harvested).length;
      if (st.num === 7) done = this.storeStep;
      return { done, goal };
    }

    _updateProgressBar() {
      const p = this._getStageProgress();
      const pct = Math.min(100, Math.round((p.done / Math.max(1, p.goal)) * 100));
      document.getElementById('prog-fill').style.width = `${pct}%`;
      document.getElementById('prog-label').textContent = `${p.done} / ${p.goal}`;
      return p;
    }

    _refreshHighlights() {
      const st = DATA.STAGES[this.stageIdx];
      this.world.plots.forEach((p) => {
        p.highlight = null;
        if (this.mode !== 'play') return;
        if (st.num === 1 && !p.ploughed) p.highlight = 'target';
        else if (st.num === 2 && !p.seeded) p.highlight = 'target';
        else if (st.num === 3 && !p.manured) p.highlight = 'target';
        else if (st.num === 4 && p.moisture < 0.75) p.highlight = 'target';
        else if (st.num === 5 && (p.weed || p.pest)) p.highlight = 'target';
        else if (st.num === 6 && !p.harvested) p.highlight = 'target';
      });
    }

    _completeCurrentStage() {
      if (this.mode !== 'play') return;
      const st = DATA.STAGES[this.stageIdx];
      const earnedStars = this.mistakesInLevel === 0 ? 3 : this.mistakesInLevel === 1 ? 2 : 1;

      if (!this.levelCompleted.has(st.num)) {
        this.stars += earnedStars;
        this.addScore(100 + earnedStars * 25);
      }
      this.levelCompleted.add(st.num);
      this.earnedBadges.add(st.badge.name);
      this.maxUnlocked = Math.min(7, Math.max(this.maxUnlocked, st.num + 1));
      this._saveProgress();
      this._renderStepper();
      this._updateHudStats();
      this.audio.play('fanfare');

      // Launch level quiz with immediate feedback!
      this.openStageQuizModal(st, earnedStars);
    }

    addScore(pts) {
      this.score += pts;
      this._updateHudStats();
    }

    _updateHudStats() {
      document.getElementById('hud-score').textContent = this.score;
      document.getElementById('hud-stars').textContent = this.stars;
    }

    showFeedback(msg, kind = 'info', ms = 2800) {
      const el = document.getElementById('feedback-banner');
      el.textContent = msg;
      el.className = kind;
      clearTimeout(this._fbTimer);
      this._fbTimer = setTimeout(() => el.classList.add('hidden'), ms);
    }

    /* ---------- Modal Helpers ---------- */
    _isModalOpen() {
      return !document.getElementById('modal-backdrop').classList.contains('hidden');
    }

    openModal(html, locked = false) {
      this._modalLocked = locked;
      const card = document.getElementById('modal-card');
      card.innerHTML = html;
      document.getElementById('modal-backdrop').classList.remove('hidden');
    }

    closeModal() {
      this._modalLocked = false;
      document.getElementById('modal-backdrop').classList.add('hidden');
    }

    /* ---------- MINI-GAME 7: Stage Quiz ---------- */
    openStageQuizModal(stage, earnedStars) {
      let qIdx = 0;
      let correctCount = 0;

      const renderQ = () => {
        const item = stage.quiz[qIdx];
        this.audio.speak(`Stage ${stage.num} complete! Quiz time. ${item.q}`);
        this.openModal(`
          <div class="modal-header">
            <div>
              <h2>&#127881; Level ${stage.num} Complete! +${earnedStars} &#11088;</h2>
              <p class="modal-sub">Badge Unlocked: <strong>${stage.badge.name}</strong> • Farm Quiz (${qIdx + 1}/${stage.quiz.length})</p>
            </div>
          </div>
          <div class="quiz-visual">
            ${item.svg}
            <p class="quiz-q">${item.q}</p>
          </div>
          <div class="quiz-options">
            ${item.opts.map((o, i) => `<button class="quiz-opt" data-i="${i}">${o}</button>`).join('')}
          </div>
          <div id="quiz-explain" class="explain-box hidden"></div>
          <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px;">
            <button id="quiz-next" class="btn btn-primary hidden">${qIdx + 1 < stage.quiz.length ? 'Next Question &#10145;' : (stage.num < 7 ? `Go to Level ${stage.num + 1} &#10145;` : 'Celebrate Harvest! &#127881;')}</button>
          </div>
        `, true);

        let answered = false;
        document.querySelectorAll('.quiz-opt').forEach((btn) => {
          btn.onclick = () => {
            if (answered) return;
            answered = true;
            const pick = Number(btn.dataset.i);
            const ok = pick === item.ans;
            document.querySelectorAll('.quiz-opt').forEach((b) => {
              if (Number(b.dataset.i) === item.ans) b.classList.add('right');
            });
            if (ok) {
              correctCount++;
              this.addScore(50);
              this.stars += 1;
              this._updateHudStats();
              this.audio.play('correct');
              this.audio.speak(`Correct! ${item.explain}`);
            } else {
              btn.classList.add('wrong');
              this.audio.play('wrong');
              this.audio.speak(`Good try! ${item.explain}`);
            }
            const ex = document.getElementById('quiz-explain');
            ex.textContent = (ok ? 'Great answer! +50 pts. ' : 'Nice try! ') + item.explain;
            ex.classList.remove('hidden');
            document.getElementById('quiz-next').classList.remove('hidden');
          };
        });

        document.getElementById('quiz-next').onclick = () => {
          this.audio.play('click');
          if (qIdx + 1 < stage.quiz.length) {
            qIdx++;
            renderQ();
          } else {
            this._saveProgress();
            this.closeModal();
            if (stage.num < 7) {
              this.startStage(stage.num); // stage.num is already 0-based next index!
            } else {
              this.triggerFinalCelebration();
            }
          }
        };
      };

      renderQ();
    }

    /* ---------- Final Celebration Animation ---------- */
    triggerFinalCelebration() {
      this.mode = 'celebrate';
      this.setSkyTheme('golden');
      this.world.farmer.pos = [0, 0, 2];
      this.world.farmer.celebrate = true;
      this.world.confettiActive = true;
      this.world.spawnConfettiBurst();
      this.audio.play('fanfare');
      this.audio.speak('Hooray! You completed all seven stages of agriculture from farm to fork! Now try the Master Farmer Challenge without hints!');

      this.openModal(`
        <div class="certificate">
          <div style="font-size:48px;">&#127881; &#127806; &#127942;</div>
          <h2>Harvest Festival Celebration!</h2>
          <p class="modal-sub">You successfully completed all 7 Stages of Agriculture — from soil preparation to safe grain storage!</p>
          <div class="cert-stars">&#11088; &#11088; &#11088;</div>
          <div class="cert-metrics">
            <div class="cert-metric"><b>${this.score}</b><span>Total Points</span></div>
            <div class="cert-metric"><b>${this.stars}</b><span>Stars Earned</span></div>
            <div class="cert-metric"><b>${this.earnedBadges.size}/8</b><span>Badges Unlocked</span></div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:10px; justify-content:center; margin-top:16px;">
            <button id="cel-master" class="btn btn-barn">&#127942; Try Master Farmer Challenge</button>
            <button id="cel-watch" class="btn btn-gold">&#127881; Watch 3D Dance</button>
            <button id="cel-menu" class="btn btn-cream">Main Menu</button>
          </div>
        </div>
      `, false);

      document.getElementById('cel-master').onclick = () => this.startMasterChallenge();
      document.getElementById('cel-watch').onclick = () => this.closeModal();
      document.getElementById('cel-menu').onclick = () => this.returnToTitle();
    }

    /* ---------- Mini-Games Arcade Hub ---------- */
    openArcadeModal() {
      this.openModal(`
        <div class="modal-header">
          <div>
            <h2>&#127918; Farm Mini-Games Arcade</h2>
            <p class="modal-sub">Practice all 7 hands-on CBSE farming activities anytime!</p>
          </div>
          <button class="icon-btn" id="m-close">&#10005;</button>
        </div>
        <div class="arcade-grid">
          <button class="arcade-card" data-g="seq"><div class="icon-wrap">${DATA.ICONS.plough}</div><strong>1. Drag &amp; Drop Order</strong><span>Arrange the 7 stages of agriculture in sequence</span></button>
          <button class="arcade-card" data-g="farm"><div class="icon-wrap">${DATA.ICONS.seeds}</div><strong>2. Be a Farmer (3D)</strong><span>Play any of the 7 interactive 3D farm levels</span></button>
          <button class="arcade-card" data-g="tools"><div class="icon-wrap">${DATA.ICONS.khurpi}</div><strong>3. Find the Right Tool</strong><span>Match farm tools with their real uses</span></button>
          <button class="arcade-card" data-g="spot"><div class="icon-wrap">${DATA.ICONS.water}</div><strong>4. Spot the Mistake</strong><span>Find problems directly on the 3D farm field</span></button>
          <button class="arcade-card" data-g="doctor"><div class="icon-wrap">${DATA.ICONS.protect}</div><strong>5. Crop Doctor</strong><span>Diagnose sick crops and pick the cure</span></button>
          <button class="arcade-card" data-g="harvest"><div class="icon-wrap">${DATA.ICONS.harvest}</div><strong>6. Harvest Challenge</strong><span>Decide when wheat is golden &amp; ready</span></button>
          <button class="arcade-card" data-g="quiz"><div class="icon-wrap">${DATA.ICONS.storage}</div><strong>7. Farm Quiz Blitz</strong><span>Answer picture-based CBSE Science questions</span></button>
        </div>
      `);
      document.getElementById('m-close').onclick = () => this.closeModal();
      document.querySelectorAll('.arcade-card').forEach((card) => {
        card.onclick = () => {
          this.audio.play('click');
          const g = card.dataset.g;
          if (g === 'seq') this.openSequenceModal(false);
          if (g === 'farm') { this.closeModal(); this.startStage(this.stageIdx); }
          if (g === 'tools') this.openToolMatchModal();
          if (g === 'spot') this.startSpotMistakeGame();
          if (g === 'doctor') this.openCropDoctorModal();
          if (g === 'harvest') this.openHarvestChallengeModal(() => {
            this.showFeedback('Great harvest timing! +60 bonus points!', 'good');
            this.addScore(60);
          });
          if (g === 'quiz') this.openQuizBlitzModal();
        };
      });
    }

    /* ---------- MINI-GAME 1: Drag & Drop Stage Sequence ---------- */
    openSequenceModal(noHints = false, onWin = null) {
      let order = [...DATA.STAGES].sort(() => Math.random() - 0.5);
      // Guarantee it starts shuffled
      if (order.every((s, i) => s.num === i + 1)) [order[0], order[1]] = [order[1], order[0]];
      let selectedSwap = -1;
      let dragSrc = -1;

      const render = (checked = false) => {
        this.openModal(`
          <div class="modal-header">
            <div>
              <h2>&#128257; ${noHints ? 'Master Farmer Step 1: Stage Order' : 'Arrange the 7 Stages of Agriculture'}</h2>
              <p class="modal-sub">${noHints ? 'No hints! Arrange all 7 stages from first to last.' : 'Drag cards, use ▲/▼ arrows, or tap two cards to swap them!'}</p>
            </div>
            ${noHints ? '' : '<button class="icon-btn" id="m-close">&#10005;</button>'}
          </div>
          <div class="seq-list" id="seq-list">
            ${order.map((st, idx) => {
              const cls = checked ? (st.num === idx + 1 ? 'correct' : 'incorrect') : '';
              return `
                <div class="seq-item ${cls} ${selectedSwap === idx ? 'selected-swap' : ''}" draggable="true" data-idx="${idx}">
                  <span class="seq-pos">${idx + 1}</span>
                  ${st.icon}
                  <span class="seq-title">${st.title}</span>
                  <div class="seq-arrows">
                    <button type="button" data-mv="up" data-idx="${idx}" aria-label="Move Up">&#9650;</button>
                    <button type="button" data-mv="down" data-idx="${idx}" aria-label="Move Down">&#9660;</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:16px; flex-wrap:wrap;">
            <button id="seq-shuffle" class="btn btn-cream">Shuffle</button>
            <button id="seq-check" class="btn btn-primary">&#10003; Check My Order</button>
          </div>
        `, noHints);

        const closeBtn = document.getElementById('m-close');
        if (closeBtn) closeBtn.onclick = () => this.closeModal();

        document.getElementById('seq-shuffle').onclick = () => {
          order.sort(() => Math.random() - 0.5);
          selectedSwap = -1;
          this.audio.play('click');
          render(false);
        };

        document.querySelectorAll('.seq-item').forEach((el) => {
          const i = Number(el.dataset.idx);
          el.addEventListener('dragstart', () => { dragSrc = i; el.classList.add('dragging'); });
          el.addEventListener('dragend', () => { el.classList.remove('dragging'); });
          el.addEventListener('dragover', (e) => e.preventDefault());
          el.addEventListener('drop', (e) => {
            e.preventDefault();
            if (dragSrc >= 0 && dragSrc !== i) {
              const moved = order.splice(dragSrc, 1)[0];
              order.splice(i, 0, moved);
              this.audio.play('click');
              render(false);
            }
          });
          // Tap-to-swap for smartboards & touchscreens!
          el.addEventListener('click', (e) => {
            if (e.target.closest('.seq-arrows')) return;
            if (selectedSwap === -1) { selectedSwap = i; render(false); }
            else if (selectedSwap === i) { selectedSwap = -1; render(false); }
            else {
              [order[selectedSwap], order[i]] = [order[i], order[selectedSwap]];
              selectedSwap = -1;
              this.audio.play('click');
              render(false);
            }
          });
        });

        document.querySelectorAll('.seq-arrows button').forEach((b) => {
          b.onclick = (e) => {
            e.stopPropagation();
            const i = Number(b.dataset.idx);
            const dir = b.dataset.mv === 'up' ? -1 : 1;
            const ni = i + dir;
            if (ni >= 0 && ni < order.length) {
              [order[i], order[ni]] = [order[ni], order[i]];
              this.audio.play('click');
              render(false);
            }
          };
        });

        document.getElementById('seq-check').onclick = () => {
          const right = order.filter((st, idx) => st.num === idx + 1).length;
          if (right === 7) {
            this.audio.play('correct');
            this.addScore(noHints ? 150 : 120);
            this.showFeedback('Perfect order! All 7 stages arranged correctly! +120 pts', 'good', 3400);
            this.audio.speak('Perfect! You arranged all seven stages of agriculture in the exact right order!');
            if (onWin) {
              setTimeout(() => onWin(7), 700);
            } else {
              render(true);
            }
          } else {
            this.audio.play('wrong');
            if (noHints && onWin) {
              this.showFeedback(`${right}/7 in the right spot! Fix the red ones to continue.`, 'bad');
              render(true);
            } else {
              this.showFeedback(`${right} of 7 are right! Keep trying!`, 'bad');
              render(true);
            }
          }
        };
      };

      render(false);
    }

    /* ---------- MINI-GAME 3: Find the Right Tool ---------- */
    openToolMatchModal() {
      const tools = [...DATA.TOOL_MATCH_PAIRS];
      const fns = [...DATA.TOOL_MATCH_PAIRS].sort(() => Math.random() - 0.5);
      let selTool = null;
      const matched = new Set();

      const render = () => {
        this.openModal(`
          <div class="modal-header">
            <div>
              <h2>&#128295; Find the Right Tool</h2>
              <p class="modal-sub">Tap a farm tool on the left, then tap its matching job on the right!</p>
            </div>
            <button class="icon-btn" id="m-close">&#10005;</button>
          </div>
          <div class="match-grid">
            <div class="match-col">
              <h4>Farming Tools</h4>
              ${tools.map((t) => `<button class="match-card ${matched.has(t.id) ? 'matched' : ''} ${selTool === t.id ? 'selected' : ''}" data-tool="${t.id}">${t.icon}<span>${t.name}</span></button>`).join('')}
            </div>
            <div class="match-col">
              <h4>What It Does</h4>
              ${fns.map((f) => `<button class="match-card ${matched.has(f.id) ? 'matched' : ''}" data-fn="${f.id}"><span>${f.fn}</span></button>`).join('')}
            </div>
          </div>
          <div style="margin-top:14px; text-align:right; font-weight:900; color:var(--green-dark);">Matched: ${matched.size} / ${tools.length}</div>
        `);
        document.getElementById('m-close').onclick = () => this.closeModal();

        document.querySelectorAll('[data-tool]').forEach((b) => {
          b.onclick = () => {
            if (matched.has(b.dataset.tool)) return;
            selTool = b.dataset.tool;
            this.audio.play('click');
            render();
          };
        });
        document.querySelectorAll('[data-fn]').forEach((b) => {
          b.onclick = () => {
            const fid = b.dataset.fn;
            if (matched.has(fid) || !selTool) return;
            if (fid === selTool) {
              matched.add(fid);
              selTool = null;
              this.audio.play('correct');
              this.addScore(25);
              if (matched.size === tools.length) {
                this.showFeedback('All 7 tools matched! +175 pts total!', 'good', 3500);
                this.audio.speak('Fantastic job! You know every farming tool and its job.');
              }
              render();
            } else {
              this.audio.play('wrong');
              b.classList.add('wrong-flash');
              this.showFeedback('Try again! Think about what that tool does on the farm.', 'bad', 1800);
              setTimeout(() => b.classList.remove('wrong-flash'), 400);
            }
          };
        });
      };
      render();
    }

    /* ---------- MINI-GAME 4: Spot the Mistake (Live 3D!) ---------- */
    startSpotMistakeGame() {
      this.mode = 'spot';
      this.spotIdx = 0;
      this.closeModal();
      document.getElementById('title-screen').classList.add('hidden');
      document.getElementById('hud').classList.remove('hidden');
      document.getElementById('spot-bar').classList.remove('hidden');
      this._loadSpotScenario(0);
    }

    _loadSpotScenario(i) {
      const sc = DATA.SPOT_MISTAKES[i];
      this.spotFound.clear();
      this.world.applyPresetForStage(sc.stagePreset);
      this.world.mistakeSpots = [];
      this.world.plots.forEach((p, idx) => {
        p.highlight = null;
        if (sc.id === 'dry_crop') {
          p.moisture = sc.targetPlots.includes(idx) ? 0.05 : 0.85;
          p.wilt = sc.targetPlots.includes(idx) ? 0.7 : 0;
        } else if (sc.id === 'weeds_attack') {
          p.weed = sc.targetPlots.includes(idx);
          p.weedScale = 1.25;
        } else if (sc.id === 'unripe_harvest') {
          p.cropColor = sc.targetPlots.includes(idx) ? 'green' : 'golden';
          p.cropHeight = sc.targetPlots.includes(idx) ? 0.65 : 1.0;
        }
      });
      document.getElementById('spot-title').textContent = sc.title;
      document.getElementById('spot-prompt').textContent = sc.prompt;
      this.audio.speak(sc.prompt);
      this.orbitPitch = 0.72;
      this.orbitDist = 20.5;
    }

    _checkSpotMistakeClick(plot) {
      const sc = DATA.SPOT_MISTAKES[this.spotIdx];
      if (sc.targetPlots.includes(plot.id)) {
        this.audio.play('correct');
        this.addScore(80);
        this.world.mistakeSpots = [{ x: plot.x, z: plot.z }];
        plot.highlight = 'mistake';
        this.showFeedback(sc.fixLabel + ' +80 pts!', 'good', 3800);
        this.audio.speak(sc.fixLabel);
        setTimeout(() => {
          this.spotIdx++;
          if (this.spotIdx < DATA.SPOT_MISTAKES.length) {
            this._loadSpotScenario(this.spotIdx);
          } else {
            document.getElementById('spot-bar').classList.add('hidden');
            this.world.mistakeSpots = [];
            this.showFeedback('Spot the Mistake Champion! You found all 3 farm issues!', 'good', 3800);
            this.startStage(this.stageIdx);
          }
        }, 2200);
      } else {
        this.audio.play('wrong');
        this.showFeedback('That plot looks healthy! Look closely for the problem plots.', 'bad', 2000);
      }
    }

    /* ---------- MINI-GAME 5: Crop Doctor (Live 3D Patients!) ---------- */
    openCropDoctorModal() {
      let cIdx = 0;
      const render = () => {
        const c = DATA.CROP_DOCTOR_CASES[cIdx];
        // Update live 3D farm behind modal so student sees the symptoms!
        this.world.applyPresetForStage(c.stagePreset);
        this.world.plots.forEach((p, i) => {
          p.cropColor = c.plotColor;
          p.wilt = c.wilt;
          if (c.id === 'pests' && i % 3 === 0) p.pest = true;
          if (c.id === 'weeds' && i % 2 === 0) { p.weed = true; p.weedScale = 1.2; }
          if (c.id === 'wilting') p.moisture = 0.05;
        });

        this.openModal(`
          <div class="modal-header">
            <div>
              <h2>&#129658; Crop Doctor (${cIdx + 1}/${DATA.CROP_DOCTOR_CASES.length})</h2>
              <p class="modal-sub">Diagnose the crop problem and prescribe the best solution!</p>
            </div>
            <button class="icon-btn" id="m-close">&#10005;</button>
          </div>
          <div class="quiz-visual">
            ${DATA.ICONS.protect}
            <div>
              <strong style="font-size:17px; color:var(--barn);">${c.title}</strong>
              <p style="margin:4px 0 0; font-size:14.5px; font-weight:700;">${c.symptom}</p>
            </div>
          </div>
          <div class="quiz-options">
            ${c.opts.map((o, i) => `<button class="quiz-opt" data-i="${i}">${o.label}</button>`).join('')}
          </div>
          <div id="doc-ex" class="explain-box hidden"></div>
          <div style="display:flex; justify-content:flex-end; margin-top:14px;">
            <button id="doc-next" class="btn btn-primary hidden">${cIdx + 1 < DATA.CROP_DOCTOR_CASES.length ? 'Next Patient &#10145;' : 'Finish Clinic &#10003;'}</button>
          </div>
        `);
        document.getElementById('m-close').onclick = () => this.closeModal();

        let done = false;
        document.querySelectorAll('.quiz-opt').forEach((b) => {
          b.onclick = () => {
            if (done) return;
            done = true;
            const opt = c.opts[Number(b.dataset.i)];
            if (opt.ok) {
              b.classList.add('right');
              this.addScore(45);
              this.audio.play('correct');
              this.audio.speak(`Correct diagnosis! ${c.explain}`);
              // Heal the live 3D crop!
              this.world.plots.forEach((p) => { p.cropColor = 'green'; p.wilt = 0; p.pest = false; p.weed = false; p.moisture = 0.85; });
            } else {
              b.classList.add('wrong');
              this.audio.play('wrong');
              this.audio.speak(`Not quite! ${c.explain}`);
            }
            const ex = document.getElementById('doc-ex');
            ex.textContent = c.explain;
            ex.classList.remove('hidden');
            document.getElementById('doc-next').classList.remove('hidden');
          };
        });
        document.getElementById('doc-next').onclick = () => {
          cIdx++;
          if (cIdx < DATA.CROP_DOCTOR_CASES.length) render();
          else {
            this.showFeedback('Crop Doctor Graduate! You healed all 4 crop patients!', 'good');
            this.closeModal();
          }
        };
      };
      render();
    }

    /* ---------- MINI-GAME 6: Harvest Challenge ---------- */
    openHarvestChallengeModal(onWin) {
      this.openModal(`
        <div class="modal-header">
          <div>
            <h2>&#127806; Harvest Challenge</h2>
            <p class="modal-sub">Inspect the wheat growth stages. Tap the one that is READY for harvesting!</p>
          </div>
        </div>
        <div class="harvest-grid">
          ${DATA.HARVEST_STATES.map((h) => `
            <button class="harvest-card" data-id="${h.id}">
              <div class="wheat-swatch" style="background:${h.color};">${DATA.ICONS.harvest}</div>
              <strong>${h.name}</strong>
              <small>${h.desc}</small>
              <small style="color:var(--sky);">Moisture: ${h.moisture}</small>
            </button>
          `).join('')}
        </div>
      `, true);

      document.querySelectorAll('.harvest-card').forEach((btn) => {
        btn.onclick = () => {
          const picked = DATA.HARVEST_STATES.find((x) => x.id === btn.dataset.id);
          if (picked.ready) {
            this.audio.play('correct');
            this.closeModal();
            if (onWin) onWin();
          } else {
            this.audio.play('wrong');
            this.showFeedback(`${picked.name} is NOT ready! Look for bright golden-yellow dry grains.`, 'bad', 3000);
          }
        };
      });
    }

    /* ---------- MINI-GAME 7B: Farm Quiz Blitz ---------- */
    openQuizBlitzModal() {
      const pool = DATA.STAGES.flatMap((s) => s.quiz).sort(() => Math.random() - 0.5).slice(0, 6);
      let idx = 0, right = 0;
      const render = () => {
        const q = pool[idx];
        this.openModal(`
          <div class="modal-header">
            <div>
              <h2>&#10067; Farm Quiz Blitz (${idx + 1}/${pool.length})</h2>
              <p class="modal-sub">Score: ${right} correct so far</p>
            </div>
            <button class="icon-btn" id="m-close">&#10005;</button>
          </div>
          <div class="quiz-visual">${q.svg}<p class="quiz-q">${q.q}</p></div>
          <div class="quiz-options">
            ${q.opts.map((o, i) => `<button class="quiz-opt" data-i="${i}">${o}</button>`).join('')}
          </div>
          <div id="qb-ex" class="explain-box hidden"></div>
          <div style="display:flex; justify-content:flex-end; margin-top:14px;">
            <button id="qb-next" class="btn btn-primary hidden">${idx + 1 < pool.length ? 'Next' : 'See Result'}</button>
          </div>
        `);
        document.getElementById('m-close').onclick = () => this.closeModal();
        let locked = false;
        document.querySelectorAll('.quiz-opt').forEach((b) => {
          b.onclick = () => {
            if (locked) return;
            locked = true;
            const ok = Number(b.dataset.i) === q.ans;
            document.querySelectorAll('.quiz-opt').forEach((x) => { if (Number(x.dataset.i) === q.ans) x.classList.add('right'); });
            if (ok) { right++; this.addScore(35); this.audio.play('correct'); }
            else { b.classList.add('wrong'); this.audio.play('wrong'); }
            const ex = document.getElementById('qb-ex');
            ex.textContent = q.explain; ex.classList.remove('hidden');
            document.getElementById('qb-next').classList.remove('hidden');
          };
        });
        document.getElementById('qb-next').onclick = () => {
          idx++;
          if (idx < pool.length) render();
          else {
            this.showFeedback(`Quiz Blitz complete! You got ${right}/${pool.length} right!`, 'good', 3500);
            this.closeModal();
          }
        };
      };
      render();
    }

    /* ---------- Badges Modal ---------- */
    openBadgesModal() {
      const all = [
        ...DATA.STAGES.map((s) => ({ name: s.badge.name, desc: s.badge.desc, icon: s.icon })),
        { name: 'Master Farmer', desc: 'Passed the no-hints Final Challenge!', icon: DATA.ICONS.harvest },
      ];
      this.openModal(`
        <div class="modal-header">
          <div>
            <h2>&#127894; Your Farming Badges</h2>
            <p class="modal-sub">Earned ${this.earnedBadges.size} of ${all.length} badges • ${this.stars} Stars • ${this.score} Points</p>
          </div>
          <button class="icon-btn" id="m-close">&#10005;</button>
        </div>
        <div class="badges-grid">
          ${all.map((b) => `
            <div class="badge-tile ${this.earnedBadges.has(b.name) ? 'earned' : ''}">
              ${b.icon}
              <strong>${b.name}</strong>
              <small>${b.desc}</small>
            </div>
          `).join('')}
        </div>
      `);
      document.getElementById('m-close').onclick = () => this.closeModal();
    }

    /* ---------- FINAL CHALLENGE: BECOME A MASTER FARMER (No Hints!) ---------- */
    startMasterChallenge() {
      this.audio.unlock();
      this.audio.play('click');
      this.world.applyPresetForStage(1);
      this.setSkyTheme('morning');
      this.audio.speak('Master Farmer Challenge! No hints allowed. First arrange all seven stages of agriculture in the correct order.');

      // Step 1: Order all 7 stages without hints
      this.openSequenceModal(true, () => {
        // Step 2: 7 rapid real-time decisions across the live 3D farm
        const rounds = [
          { stage: 1, q: 'The field is hard and dry. What must you do first?', opts: ['Operate Tractor + Plough', 'Store empty bags', 'Spray neem oil', 'Harvest green soil'], ans: 0 },
          { stage: 2, q: 'Soil is furrowed and ready. Pick the right next action:', opts: ['Dump hollow damaged seeds', 'Sow healthy golden seeds with proper spacing', 'Flood the barn roof', 'Wait with empty soil'], ans: 1 },
          { stage: 3, q: 'Tiny seedlings are pale yellow. What should you apply?', opts: ['Crushed plastic pieces', 'Excess table salt', 'Organic compost manure / balanced NPK', 'Wet mud stones'], ans: 2 },
          { stage: 4, q: 'Summer sun is hot and soil is drying out. Pick the smartest choice:', opts: ['Drip irrigation to roots', 'Salty ocean water', 'Cover field with plastic sheet', 'Do nothing all month'], ans: 0 },
          { stage: 5, q: 'Purple weeds and red beetles appeared! Choose the safest protection:', opts: ['Add extra weeds', 'Remove weeds with Khurpi & spray Neem Oil', 'Harvest immediately', 'Leave beetles alone'], ans: 1 },
          { stage: 6, q: 'Stalks are golden-yellow and grains are dry and hard!', opts: ['Wait until winter snow', 'Harvest with Sickle or Combine Harvester', 'Water them heavily again', 'Paint them green'], ans: 1 },
          { stage: 7, q: 'Fresh grains are gathered. How do you keep them safe for months?', opts: ['Leave next to a wet puddle', 'Sun-dry, add dried neem leaves, store in dry Granary', 'Pile them in open rain', 'Hide under dirty hay'], ans: 1 },
        ];
        let rIdx = 0;
        let correct = 0;

        const showRound = () => {
          const r = rounds[rIdx];
          this.world.applyPresetForStage(r.stage);
          this.setSkyTheme(r.stage >= 6 ? 'golden' : 'morning');
          this.openModal(`
            <div class="modal-header">
              <div>
                <h2>&#127942; Master Farmer Round ${rIdx + 1}/7</h2>
                <p class="modal-sub">No hints mode! Watch the live 3D farm respond to your choices.</p>
              </div>
            </div>
            <p class="quiz-q" style="margin-bottom:14px;">${r.q}</p>
            <div class="quiz-options">
              ${r.opts.map((o, i) => `<button class="quiz-opt" data-i="${i}">${o}</button>`).join('')}
            </div>
          `, true);

          document.querySelectorAll('.quiz-opt').forEach((b) => {
            b.onclick = () => {
              const pick = Number(b.dataset.i);
              if (pick === r.ans) {
                correct++;
                b.classList.add('right');
                this.addScore(100);
                this.audio.play('correct');
              } else {
                b.classList.add('wrong');
                document.querySelectorAll('.quiz-opt')[r.ans].classList.add('right');
                this.audio.play('wrong');
              }
              setTimeout(() => {
                rIdx++;
                if (rIdx < rounds.length) showRound();
                else this._showMasterCertificate(correct, rounds.length);
              }, 850);
            };
          });
        };
        showRound();
      });
    }

    _showMasterCertificate(correct, total) {
      const pct = Math.round((correct / total) * 100);
      this.earnedBadges.add('Master Farmer');
      this.stars += pct >= 85 ? 5 : pct >= 60 ? 3 : 1;
      this._saveProgress();
      this._updateHudStats();

      this.world.applyPresetForStage(7);
      this.world.storage.dryProgress = 1;
      this.world.storage.storedBags = 8;
      this.world.storage.puddleVisible = false;
      this.world.farmer.celebrate = true;
      this.world.confettiActive = true;
      this.world.spawnConfettiBurst();
      this.audio.play('fanfare');

      const feedback = pct >= 85
        ? 'Outstanding Master Farmer! You understand every stage of agriculture from soil to safe grain storage!'
        : pct >= 60
          ? 'Great effort, Junior Agronomist! Replay the stages you missed to earn a 100% Master Farmer score.'
          : 'Good start! Visit the 7 interactive levels and Mini-Games Arcade, then try again!';

      this.audio.speak(feedback);

      this.openModal(`
        <div class="certificate">
          <div style="font-size:44px;">&#127942; &#127806; &#127891;</div>
          <p style="margin:0; font-size:12px; font-weight:900; letter-spacing:0.12em; text-transform:uppercase; color:var(--gold-dark);">CBSE Science Certificate of Achievement</p>
          <h2>Master Farmer Award</h2>
          <p style="font-size:15px; font-weight:800; color:var(--ink); margin:8px 0;">${feedback}</p>
          <div class="cert-stars">${pct >= 85 ? '&#11088;&#11088;&#11088;&#11088;&#11088;' : pct >= 60 ? '&#11088;&#11088;&#11088;' : '&#11088;&#11088;'}</div>
          <div class="cert-metrics">
            <div class="cert-metric"><b>${correct}/${total}</b><span>Accuracy (${pct}%)</span></div>
            <div class="cert-metric"><b>${this.score}</b><span>Total Score</span></div>
            <div class="cert-metric"><b>${this.earnedBadges.size}/8</b><span>Badges</span></div>
          </div>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:16px;">
            <button id="cert-print" class="btn btn-sky">&#128424; Print Certificate</button>
            <button id="cert-replay" class="btn btn-primary">&#9654; Play Again</button>
            <button id="cert-menu" class="btn btn-cream">Main Menu</button>
          </div>
        </div>
      `, false);

      document.getElementById('cert-print').onclick = () => window.print();
      document.getElementById('cert-replay').onclick = () => this.startStage(0);
      document.getElementById('cert-menu').onclick = () => this.returnToTitle();
    }

    /* ---------- Main 60fps Loop ---------- */
    _loop(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.elapsed += dt;

      this._updateMovement(dt);
      this.world.update(dt, this.elapsed);
      this._updateCamera(dt);

      const drawList = this.world.buildDrawList(this.elapsed);
      this.engine.render(drawList, this.elapsed);

      requestAnimationFrame((t) => this._loop(t));
    }

    _updateMovement(dt) {
      if (this.mode !== 'play' || this._isModalOpen()) {
        this.world.farmer.moving = false;
        return;
      }

      let ix = 0, iz = 0;
      if (this.keys['w'] || this.keys['arrowup'] || this.touchDir.up) iz -= 1;
      if (this.keys['s'] || this.keys['arrowdown'] || this.touchDir.down) iz += 1;
      if (this.keys['a'] || this.keys['arrowleft'] || this.touchDir.left) ix -= 1;
      if (this.keys['d'] || this.keys['arrowright'] || this.touchDir.right) ix += 1;

      const st = DATA.STAGES[this.stageIdx];
      const useTractor = st.num === 1 && this.world.tractor.active;
      const useHarvester = st.num === 6 && this.world.harvester.active;

      if (ix !== 0 || iz !== 0) {
        const len = Math.hypot(ix, iz);
        ix /= len; iz /= len;
        const speed = useTractor ? 6.8 : useHarvester ? 6.0 : 5.4;

        // Rotate input relative to camera yaw in 3rd-person
        const sy = Math.sin(this.orbitYaw), cy = Math.cos(this.orbitYaw);
        const mx = ix * cy + iz * sy;
        const mz = -ix * sy + iz * cy;

        const target = useTractor ? this.world.tractor : useHarvester ? this.world.harvester : this.world.farmer;
        target.pos[0] = Math.max(-13.5, Math.min(13.5, target.pos[0] + mx * speed * dt));
        target.pos[2] = Math.max(-10.5, Math.min(10.5, target.pos[2] + mz * speed * dt));
        target.rotY = Math.atan2(mx, mz);

        if (useTractor) this.world.tractor.wheelSpin += dt * 7.5;
        else if (useHarvester) this.world.harvester.reelSpin += dt * 6.5;
        else this.world.farmer.moving = true;

        // Auto-farm plot beneath moving tractor / harvester!
        if (useTractor || useHarvester) {
          const p = this.world.getPlotAt(target.pos[0], target.pos[2]);
          if (p) this._interactWithPlot(p, false);
        }
      } else {
        this.world.farmer.moving = false;
      }

      // Passive gentle irrigation spreading when player switches irrigation ON
      if (st.num === 4 && this.world.irrigation.active) {
        this.irrigationFillTimer += dt;
        if (this.irrigationFillTimer > 0.72) {
          this.irrigationFillTimer = 0;
          const dryPlot = this.world.plots.find((p) => p.moisture < 0.75);
          if (dryPlot) {
            this._interactWithPlot(dryPlot, false);
          }
        }
      }
    }

    _updateCamera(dt) {
      let eye, target;
      if (this.mode === 'title') {
        this.orbitYaw += dt * 0.14;
        const d = 24.5;
        eye = [Math.sin(this.orbitYaw) * d, 11.5, Math.cos(this.orbitYaw) * d];
        target = [0, 1.4, -1.2];
      } else if (this.mode === 'celebrate') {
        this.orbitYaw += dt * 0.32;
        const d = 16.5;
        eye = [Math.sin(this.orbitYaw) * d, 7.6, Math.cos(this.orbitYaw) * d + 1.5];
        target = [this.world.farmer.pos[0], 1.6, this.world.farmer.pos[2]];
      } else if (this.camMode === '1p') {
        const f = this.world.farmer;
        eye = [f.pos[0], 1.68, f.pos[2]];
        target = [f.pos[0] + Math.sin(f.rotY) * 6, 1.38, f.pos[2] + Math.cos(f.rotY) * 6];
      } else if (this.camMode === 'drone') {
        eye = [Math.sin(this.orbitYaw) * 10, 25.5, Math.cos(this.orbitYaw) * 10 + 4];
        target = [0, 0, -0.5];
      } else {
        const pivot = this.stageIdx === 6 ? [7.5, 1.2, -1.2] : [0, 0.8, 0];
        const cp = Math.cos(this.orbitPitch), sp = Math.sin(this.orbitPitch);
        eye = [
          pivot[0] + Math.sin(this.orbitYaw) * cp * this.orbitDist,
          pivot[1] + sp * this.orbitDist,
          pivot[2] + Math.cos(this.orbitYaw) * cp * this.orbitDist,
        ];
        target = pivot;
      }
      this.engine.setCamera(eye, target, this.camMode === '1p' ? 58 : 45);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    try {
      window.farmGame = new FarmGame();
    } catch (err) {
      document.body.innerHTML = `<div style="padding:32px;font-family:sans-serif;text-align:center;"><h2>Oops! 3D WebGL could not start</h2><p>${err.message}</p></div>`;
    }
  });
})();
