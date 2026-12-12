// ==========================================================================
// THE LAST NIGHT - Core Game Engine (js/game.js)
// Phase 7: Multi-Level Progression (Levels 1-4), Multi-Key Doors,
//          Level Transition Banners, Auto-Checkpoints & Final Escape
// ==========================================================================

import { Player, TILE_SIZE } from "./player.js";
import { Level, LEVEL_DEFINITIONS, TOTAL_LEVELS, TILES } from "./level.js";
import { Monster } from "./entities/monster.js";
import { WorldItem } from "./entities/item.js";

// Smoothly follows the player, clamps inside world bounds, and handles shake.
class Camera {
  constructor(viewWidth = 800, viewHeight = 600) {
    this.x = 0;
    this.y = 0;
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
    this.smoothness = 7.5;
    this.shakeTimer = 0;
    this.shakeMagnitude = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
  }

  resize(viewWidth, viewHeight) {
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
  }

  triggerShake(magnitude = 8, duration = 0.28) {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  snapTo(targetX, targetY, worldWidth, worldHeight) {
    this.x = targetX - this.viewWidth / 2;
    this.y = targetY - this.viewHeight / 2;
    this.shakeTimer = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this.clamp(worldWidth, worldHeight);
  }

  update(dt, targetX, targetY, worldWidth, worldHeight) {
    const desiredX = targetX - this.viewWidth / 2;
    const desiredY = targetY - this.viewHeight / 2;
    const factor = 1 - Math.exp(-this.smoothness * dt);
    this.x += (desiredX - this.x) * factor;
    this.y += (desiredY - this.y) * factor;
    this.clamp(worldWidth, worldHeight);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer > 0 ? this.shakeMagnitude : 0;
      this.shakeOffsetX = (Math.random() * 2 - 1) * decay;
      this.shakeOffsetY = (Math.random() * 2 - 1) * decay;
      if (this.shakeTimer === 0) {
        this.shakeMagnitude = 0;
      }
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }
  }

  clamp(worldWidth, worldHeight) {
    if (worldWidth <= this.viewWidth) {
      this.x = (worldWidth - this.viewWidth) / 2;
    } else {
      this.x = Math.max(0, Math.min(this.x, worldWidth - this.viewWidth));
    }

    if (worldHeight <= this.viewHeight) {
      this.y = (worldHeight - this.viewHeight) / 2;
    } else {
      this.y = Math.max(0, Math.min(this.y, worldHeight - this.viewHeight));
    }
  }

  getRenderX() {
    return Math.round(this.x + this.shakeOffsetX);
  }

  getRenderY() {
    return Math.round(this.y + this.shakeOffsetY);
  }
}

const HORROR_WHISPERS = [
  "Something scraped across the concrete nearby...",
  "A cold draft sweeps through the dark corridor.",
  "Did a shadow just move at the edge of your beam?",
  "Metallic footsteps echo from somewhere deeper inside..."
];

export class Game {
  constructor(canvas, audio, settings, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.audio = audio;
    this.settings = { ...settings };
    this.callbacks = callbacks;

    // Offscreen darkness mask canvas for raycast lighting and shadows
    this.lightCanvas = document.createElement("canvas");
    this.lightCtx = this.lightCanvas.getContext("2d");

    this.width = 0;
    this.height = 0;
    this.isRunning = false;
    this.lastTimestamp = 0;
    this.visualTime = 0;

    // Game mode: "menu" | "playing" | "paused" | "reading" | "gameover" | "victory"
    this.mode = "menu";

    // Level, Player, Monsters, World Items, Blood Decals, and Follow Camera
    this.level = new Level(1);
    this.state = this.createDefaultState();
    this.player = new Player(this.level.spawnX, this.level.spawnY);
    this.monsters = [];
    this.items = [];
    this.readNoteIds = new Set();
    this.nearbyItem = null;
    this.nearLockedDoor = false;
    this.bloodDecals = [];
    this.camera = new Camera(window.innerWidth, window.innerHeight);

    // Shared input map (keyboard + mobile touch controls)
    this.input = {
      up: false,
      down: false,
      left: false,
      right: false
    };

    // Atmosphere layers (Menu skyline + Indoor world fog & dust)
    this.ashParticles = [];
    this.menuFogClouds = [];
    this.worldDust = [];
    this.worldFog = [];
    this.lightningAlpha = 0;
    this.nextLightningTimer = 3.5;

    // Level transition title card & black fade-in
    this.levelBanner = {
      timer: 0,
      duration: 2.8,
      fadeTimer: 0,
      title: "",
      subtitle: ""
    };

    // Horror Timers & Feedback State
    this.messageTimer = 0;
    this.damagePulse = 0;
    this.lastDamageOpacity = -1;
    this.heartbeatTimer = 0;
    this.horrorEventTimer = 14;
    this.lowBatteryWarned = false;
    this.batteryFlickerActive = false;
    this.batteryFlickerTimer = 0;
    this.lastHudBattery = 100;
    this.lastHudHealth = 100;
    this.lastHudSecond = 0;
    this.gameOverReason = "";

    this.handleResize = this.handleResize.bind(this);
    this.loop = this.loop.bind(this);
  }

  // Returns a fresh starting state synced to the current Level definition.
  createDefaultState() {
    return {
      level: this.level.id,
      levelName: this.level.name,
      objective: this.level.objective,
      health: 100,
      battery: 100,
      flashlightOn: true,
      score: 0,
      survivalTime: 0,
      inventory: []
    };
  }

  // Triggers the dramatic fading title card and brief fade-from-black on floor entry.
  triggerLevelBanner(title, subtitle) {
    this.levelBanner.title = title || this.level.name;
    this.levelBanner.subtitle = subtitle || this.level.subtitle || "";
    this.levelBanner.duration = 3.0;
    this.levelBanner.timer = 3.0;
    this.levelBanner.fadeTimer = 0.85;
  }

  // Spawns all monsters defined for the currently loaded Level.
  spawnLevelMonsters(savedMonsters = null) {
    this.monsters = this.level.monsterConfigs.map((cfg) => new Monster(cfg));

    if (Array.isArray(savedMonsters)) {
      for (const saved of savedMonsters) {
        const match = this.monsters.find((m) => m.id === saved.id);
        if (match) {
          match.loadSaveData(saved);
        }
      }
    }
  }

  // Spawns all interactive items defined for the currently loaded Level.
  spawnLevelItems(collectedItemIds = [], readNoteIds = []) {
    const collectedSet = new Set(Array.isArray(collectedItemIds) ? collectedItemIds : []);
    this.readNoteIds = new Set(Array.isArray(readNoteIds) ? readNoteIds : []);

    this.items = this.level.itemConfigs.map((cfg) => {
      const item = WorldItem.fromTileConfig(cfg);
      if (collectedSet.has(item.id) && item.type !== "note") {
        item.collected = true;
      }
      return item;
    });

    this.nearbyItem = null;
    this.nearLockedDoor = false;
  }

  // Resets horror event timers and blood vignette state cleanly.
  resetHorrorTimers() {
    this.damagePulse = 0;
    this.heartbeatTimer = 0.6;
    this.horrorEventTimer = 13 + Math.random() * 9;
    this.lowBatteryWarned = this.state.battery <= 25;
    this.batteryFlickerActive = false;
    this.batteryFlickerTimer = 0;
    this.lastHudBattery = Math.round(this.state.battery);
    this.lastHudHealth = Math.round(this.state.health);
    this.lastHudSecond = Math.floor(this.state.survivalTime);
    this.emitDamageEffect(0);
  }

  // Initializes canvas sizing, atmosphere layers, and starts the loop.
  start() {
    if (this.isRunning) return;

    this.handleResize();
    this.initMenuAtmosphere();
    this.initWorldAtmosphere();
    window.addEventListener("resize", this.handleResize);

    this.isRunning = true;
    this.lastTimestamp = performance.now();
    this.notifyStateChange();
    this.notifyHudUpdate();
    requestAnimationFrame(this.loop);
  }

  // Keeps both the display canvas and lighting canvas matched to the viewport.
  handleResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.lightCanvas.width = this.width;
    this.lightCanvas.height = this.height;
    this.ctx.imageSmoothingEnabled = false;

    this.camera.resize(this.width, this.height);
    if (this.mode !== "menu") {
      this.camera.clamp(this.level.width, this.level.height);
    }
  }

  // Updates visual and audio settings at runtime.
  applySettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    if (this.audio) {
      this.audio.applySettings(this.settings);
    }
  }

  // Generates drifting ash motes and skyline fog for the Main Menu.
  initMenuAtmosphere() {
    this.ashParticles = Array.from({ length: 65 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      size: Math.random() * 2.2 + 1,
      speedY: Math.random() * 16 + 6,
      driftX: (Math.random() - 0.5) * 10,
      alpha: Math.random() * 0.4 + 0.08
    }));

    this.menuFogClouds = Array.from({ length: 6 }, (_, index) => ({
      x: Math.random() * this.width,
      y: this.height * (0.42 + index * 0.09),
      radius: 210 + Math.random() * 170,
      speed: (index % 2 === 0 ? 1 : -1) * (10 + Math.random() * 12),
      alpha: 0.045 + Math.random() * 0.035
    }));
  }

  // Generates indoor drifting dust and volumetric fog clouds for the active Level.
  initWorldAtmosphere() {
    this.worldDust = Array.from({ length: 85 }, () => ({
      x: Math.random() * this.level.width,
      y: Math.random() * this.level.height,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 11,
      size: Math.random() * 2 + 1,
      alpha: Math.random() * 0.28 + 0.08
    }));

    this.worldFog = Array.from({ length: 12 }, (_, idx) => ({
      x: Math.random() * this.level.width,
      y: Math.random() * this.level.height,
      radius: 150 + Math.random() * 130,
      vx: (idx % 2 === 0 ? 1 : -1) * (8 + Math.random() * 10),
      vy: (Math.random() - 0.5) * 6,
      alpha: 0.05 + Math.random() * 0.04
    }));
  }

  // Starts a brand-new survival run at Level 1.
  startNewGame() {
    this.level.load(1);
    this.state = this.createDefaultState();
    this.player = new Player(this.level.spawnX, this.level.spawnY);
    this.bloodDecals = [];
    this.spawnLevelMonsters();
    this.spawnLevelItems();
    this.initWorldAtmosphere();
    this.resetHorrorTimers();
    this.triggerLevelBanner(this.level.name, this.level.subtitle);
    this.camera.snapTo(this.player.x, this.player.y, this.level.width, this.level.height);

    this.clearInput();
    this.mode = "playing";
    if (this.audio) {
      this.audio.startAmbience();
    }
    this.notifyStateChange();
    this.notifyHudUpdate();
    this.showMessage("Midnight. Search the dorm for clues, find the Basement Key, and survive.", 4.6);
  }

  // Helper to jump directly to any level (1-4) for testing or chapter replay.
  jumpToLevel(levelId) {
    const validId = LEVEL_DEFINITIONS[levelId] ? levelId : 1;
    this.level.load(validId);
    this.state = this.createDefaultState();
    this.player = new Player(this.level.spawnX, this.level.spawnY);
    this.bloodDecals = [];
    this.spawnLevelMonsters();
    this.spawnLevelItems();
    this.initWorldAtmosphere();
    this.resetHorrorTimers();
    this.triggerLevelBanner(this.level.name, this.level.subtitle);
    this.camera.snapTo(this.player.x, this.player.y, this.level.width, this.level.height);

    this.clearInput();
    this.mode = "playing";
    if (this.audio) {
      this.audio.startAmbience();
      this.audio.playLevelTransition();
    }
    this.notifyStateChange();
    this.notifyHudUpdate();
    this.showMessage(this.level.objective, 4.2);
  }

  // Restarts the current level cleanly after Game Over while keeping partial score.
  retryCurrentLevel() {
    const levelId = this.state.level || 1;
    const preservedScore = Math.max(0, Math.floor(this.state.score * 0.8));

    this.level.load(levelId);
    this.state = this.createDefaultState();
    this.state.score = preservedScore;
    this.player = new Player(this.level.spawnX, this.level.spawnY);
    this.bloodDecals = [];
    this.spawnLevelMonsters();
    this.spawnLevelItems();
    this.initWorldAtmosphere();
    this.resetHorrorTimers();
    this.triggerLevelBanner(this.level.name, this.level.subtitle);
    this.camera.snapTo(this.player.x, this.player.y, this.level.width, this.level.height);

    this.clearInput();
    this.mode = "playing";
    if (this.audio) {
      this.audio.startAmbience();
    }
    this.notifyStateChange();
    this.notifyHudUpdate();
    this.showMessage("Second chance. Watch the shadows and manage your battery.", 3.6);
  }

  // Advances to the next level when available, or triggers Victory on final escape.
  completeCurrentLevel() {
    const levelBonus = 300;
    this.state.score += levelBonus;
    const nextLevelId = this.level.id + 1;

    if (LEVEL_DEFINITIONS[nextLevelId]) {
      const preservedHealth = Math.max(60, Math.round(this.state.health));
      const preservedBattery = Math.max(50, Math.round(this.state.battery));
      const preservedScore = this.state.score;
      const preservedTime = this.state.survivalTime;

      this.level.load(nextLevelId);
      this.state = this.createDefaultState();
      this.state.health = preservedHealth;
      this.state.battery = preservedBattery;
      this.state.score = preservedScore;
      this.state.survivalTime = preservedTime;

      this.player = new Player(this.level.spawnX, this.level.spawnY);
      this.bloodDecals = [];
      this.spawnLevelMonsters();
      this.spawnLevelItems();
      this.initWorldAtmosphere();
      this.resetHorrorTimers();
      this.triggerLevelBanner(this.level.name, this.level.subtitle);
      this.camera.snapTo(this.player.x, this.player.y, this.level.width, this.level.height);

      if (this.audio) this.audio.playLevelTransition();
      this.notifyHudUpdate();

      // Auto-checkpoint progress at the start of the new floor
      if (typeof this.callbacks.onAutoSave === "function") {
        this.callbacks.onAutoSave(this.getSaveSnapshot());
      }

      this.showMessage(
        "Reached " + this.level.name + " (+" + levelBonus + " Score). Progress auto-saved.",
        4.4
      );
    } else {
      // Completed final Level 4 escape
      const escapeBonus = 500;
      this.state.score += escapeBonus;
      this.notifyHudUpdate();
      this.triggerVictory();
    }
  }

  // Restores a previously saved run (level, player, monsters, items, door) from LocalStorage.
  continueFromSave(saveData) {
    if (!saveData) return false;

    const levelId = Number(saveData.level) || 1;
    this.level.load(levelId);

    const defaults = this.createDefaultState();
    this.state = {
      ...defaults,
      ...saveData,
      level: this.level.id,
      levelName: this.level.name,
      objective: saveData.objective || this.level.objective,
      health: Math.max(10, Math.min(100, Number(saveData.health) || 100)),
      battery: Math.max(0, Math.min(100, typeof saveData.battery === "number" ? saveData.battery : 100)),
      inventory: Array.isArray(saveData.inventory) ? [...saveData.inventory] : []
    };

    if (this.state.battery <= 0) {
      this.state.flashlightOn = false;
    }

    if (saveData.exitDoorUnlocked) {
      this.level.unlockExitDoor();
    }

    this.player = new Player(this.level.spawnX, this.level.spawnY);
    if (saveData.player) {
      this.player.loadSaveData(saveData.player);
      if (this.player.collidesAt(this.player.x, this.player.y, (c, r) => this.level.isSolidTile(c, r))) {
        this.player.setPosition(this.level.spawnX, this.level.spawnY);
      }
    }

    this.bloodDecals = [];
    this.spawnLevelMonsters(saveData.monsters);
    this.spawnLevelItems(saveData.collectedItemIds, saveData.readNoteIds);
    this.initWorldAtmosphere();
    this.resetHorrorTimers();
    this.triggerLevelBanner(this.level.name, this.level.subtitle);
    this.camera.snapTo(this.player.x, this.player.y, this.level.width, this.level.height);

    this.clearInput();
    this.mode = "playing";
    if (this.audio) {
      this.audio.startAmbience();
    }
    this.notifyStateChange();
    this.notifyHudUpdate();
    this.showMessage("Saved progress loaded. Keep your light steady.", 3.5);
    return true;
  }

  // Exports a clean snapshot of current progress, items, door, and entities for LocalStorage.
  getSaveSnapshot() {
    const collectedItemIds = this.items
      .filter((item) => item.collected)
      .map((item) => item.id);

    return {
      level: this.state.level,
      levelName: this.state.levelName,
      objective: this.state.objective,
      health: Math.round(this.state.health),
      battery: Math.round(this.state.battery),
      flashlightOn: this.state.flashlightOn,
      score: this.state.score,
      survivalTime: Math.floor(this.state.survivalTime),
      inventory: [...this.state.inventory],
      collectedItemIds,
      readNoteIds: Array.from(this.readNoteIds),
      exitDoorUnlocked: Boolean(this.level.exitDoor && this.level.exitDoor.unlocked),
      player: this.player.getSaveData(),
      monsters: this.monsters.map((m) => m.getSaveData())
    };
  }

  // Pauses active gameplay cleanly.
  pauseGame() {
    if (this.mode !== "playing") return;
    this.mode = "paused";
    this.clearInput();
    this.notifyStateChange();
  }

  // Resumes active gameplay from Pause or Lore Note reading.
  resumeGame() {
    if (this.mode !== "paused" && this.mode !== "reading") return;
    this.mode = "playing";
    this.lastTimestamp = performance.now();
    this.notifyStateChange();
  }

  // Closes an active Lore Note modal and resumes gameplay safely.
  closeNote() {
    if (this.mode !== "reading") return;
    this.resumeGame();
  }

  // Toggles between playing and paused states.
  togglePause() {
    if (this.mode === "playing") {
      this.pauseGame();
    } else if (this.mode === "paused") {
      this.resumeGame();
    }
  }

  // Exits active gameplay back to the Main Menu.
  returnToMenu() {
    this.mode = "menu";
    this.clearInput();
    this.hideMessage();
    this.emitDamageEffect(0);
    this.notifyStateChange();
  }

  // Triggers the Game Over screen when the player's health reaches 0.
  triggerGameOver(reason = "Caught in the dark by a creature stalking the facility.") {
    if (this.mode === "gameover") return;

    this.state.health = 0;
    this.gameOverReason = reason;
    this.mode = "gameover";
    this.clearInput();
    this.hideMessage();
    this.emitDamageEffect(0.75);
    this.notifyHudUpdate();
    this.notifyStateChange();

    if (this.audio) {
      this.audio.playGameOver();
    }
    if (typeof this.callbacks.onGameOver === "function") {
      this.callbacks.onGameOver({
        level: this.state.level,
        survivalTime: this.state.survivalTime,
        score: this.state.score,
        reason
      });
    }
  }

  // Triggers the Victory screen when the final escape is completed.
  triggerVictory() {
    if (this.mode === "victory") return;

    this.mode = "victory";
    this.clearInput();
    this.hideMessage();
    this.emitDamageEffect(0);
    this.notifyStateChange();

    if (this.audio) {
      this.audio.playVictory();
    }
    if (typeof this.callbacks.onVictory === "function") {
      this.callbacks.onVictory({
        level: this.state.level,
        totalLevels: TOTAL_LEVELS,
        survivalTime: this.state.survivalTime,
        score: this.state.score
      });
    }
  }

  // Applies damage to the player with sound, blood splatter, shake, and death check.
  applyDamage(amount, sourceName = "a creature") {
    if (this.mode !== "playing" || amount <= 0) return;

    this.state.health = Math.max(0, this.state.health - amount);
    this.player.damageFlashTimer = 0.35;
    this.damagePulse = 0.92;
    this.camera.triggerShake(9, 0.3);

    if (this.bloodDecals.length < 30) {
      this.bloodDecals.push({
        x: this.player.x + (Math.random() - 0.5) * 18,
        y: this.player.y + (Math.random() - 0.5) * 14,
        radius: 6 + Math.random() * 6
      });
    }

    if (this.audio) {
      this.audio.playDamage();
    }

    this.lastHudHealth = Math.round(this.state.health);
    this.notifyHudUpdate();

    if (this.state.health <= 0) {
      this.triggerGameOver("Killed by " + sourceName + " inside " + this.level.name + ".");
    } else {
      this.showMessage("You were attacked by " + sourceName + "! Run and kill your light!", 2.5);
    }
  }

  // Restores battery charge from battery pickups.
  addBattery(amount) {
    this.state.battery = Math.min(100, this.state.battery + amount);
    if (this.state.battery > 25) {
      this.lowBatteryWarned = false;
    }
    this.lastHudBattery = Math.round(this.state.battery);
    this.notifyHudUpdate();
  }

  // Restores player health from medkit pickups.
  healPlayer(amount) {
    this.state.health = Math.min(100, this.state.health + amount);
    this.lastHudHealth = Math.round(this.state.health);
    this.notifyHudUpdate();
  }

  // Removes a used key/fuse/keycard from inventory once it unlocks its door.
  consumeKey(keyId) {
    this.state.inventory = this.state.inventory.filter(
      (item) => !(typeof item === "object" && item !== null && item.id === keyId)
    );
  }

  // Finds the nearest uncollected WorldItem within interaction range.
  findNearbyItem() {
    let closest = null;
    let minDist = Infinity;

    for (const item of this.items) {
      if (item.collected) continue;
      const dist = item.distanceTo(this.player.x, this.player.y);
      if (dist <= item.interactRadius && dist < minDist) {
        minDist = dist;
        closest = item;
      }
    }

    return closest;
  }

  // Returns true if the player is standing directly adjacent to the locked exit door.
  isNearLockedExitDoor() {
    if (!this.level.exitDoor || this.level.exitDoor.unlocked) return false;

    for (const tile of this.level.exitDoor.tiles) {
      const doorCenterX = tile.col * TILE_SIZE + TILE_SIZE / 2;
      const doorCenterY = tile.row * TILE_SIZE + TILE_SIZE / 2;
      if (Math.hypot(this.player.x - doorCenterX, this.player.y - doorCenterY) <= 68) {
        return true;
      }
    }
    return false;
  }

  // Toggles the player's flashlight ON or OFF (key F or mobile button).
  toggleFlashlight() {
    if (this.mode !== "playing") return;

    if (!this.state.flashlightOn && this.state.battery <= 0) {
      this.showMessage("Flashlight battery is dead! Find a replacement battery.", 2.4);
      if (this.audio) this.audio.playLockedDoor();
      return;
    }

    this.state.flashlightOn = !this.state.flashlightOn;
    this.batteryFlickerActive = false;
    if (this.audio) {
      this.audio.playFlashlightToggle(this.state.flashlightOn);
    }
    this.notifyHudUpdate();
  }

  // Handles E / Touch Interact: picks up items, reads notes, unlocks doors, or inspects tiles.
  triggerInteract() {
    if (this.mode !== "playing") return;

    // 1. Interact with nearest WorldItem (Key, Fuse, Keycard, Battery, Medkit, or Lore Note)
    const item = this.findNearbyItem();
    if (item) {
      this.interactWithItem(item);
      return;
    }

    // 2. Interact with the locked exit steel door if standing near or facing it
    const pt = this.player.getInteractionPoint(38);
    const col = Math.floor(pt.x / TILE_SIZE);
    const row = Math.floor(pt.y / TILE_SIZE);
    const tile = this.level.getTile(col, row);

    if (tile === TILES.LOCKED_DOOR || this.isNearLockedExitDoor()) {
      this.tryUnlockExitDoor();
      return;
    }

    // 3. Fallback environmental inspection for furniture and lab terminals
    if (tile === TILES.LAB_CONSOLE) {
      this.showMessage("A flickering containment terminal. Logs show Specimen 00 breached lockdown.", 2.8);
    } else if (tile === TILES.TABLE) {
      this.showMessage("An abandoned desk scattered with old faded papers.", 2.4);
    } else if (tile === TILES.SHELF) {
      this.showMessage("Dusty wooden shelves crammed with decaying facility records.", 2.4);
    } else if (tile === TILES.BED) {
      this.showMessage("A rusted iron bedframe. You woke up right beside it.", 2.4);
    } else if (tile === TILES.CRATE) {
      this.showMessage("A nailed-shut supply crate. Nothing loose on top.", 2.2);
    } else if (tile === TILES.WALL_BRICK) {
      this.showMessage("Cold, damp masonry covered in creeping moss.", 2.0);
    } else {
      this.showMessage("Nothing to interact with here.", 1.8);
    }
  }

  // Processes pickup or reading behavior for a WorldItem.
  interactWithItem(item) {
    if (item.isUnlockItem()) {
      item.collected = true;
      this.state.inventory.push({
        id: item.keyId,
        name: item.name,
        type: item.type
      });
      this.state.score += item.scoreValue;

      const missing = this.level.getMissingKeys(this.state.inventory);
      if (missing.length === 0) {
        this.state.objective =
          this.level.id === TOTAL_LEVELS
            ? "Unlock the northern exit gate and escape alive!"
            : "Unlock the exit door to reach the next floor.";
      } else {
        this.state.objective = "Still needed: " + missing.map((k) => k.name).join(" & ") + ".";
      }

      if (this.audio) this.audio.playPickup();
      this.showMessage("Picked up " + item.name + "! (+" + item.scoreValue + " Score)", 3.4);
      this.notifyHudUpdate();
    } else if (item.type === "battery") {
      if (this.state.battery >= 99) {
        this.showMessage("Flashlight battery is already full.", 2.2);
        return;
      }
      item.collected = true;
      this.addBattery(item.value);
      this.state.score += item.scoreValue;
      if (this.audio) this.audio.playPickup();
      this.showMessage("Loaded " + item.name + " (+" + item.value + "% Battery)", 2.8);
      this.notifyHudUpdate();
    } else if (item.type === "medkit") {
      if (this.state.health >= 100) {
        this.showMessage("Health is full. Save this " + item.name + " for when you need it.", 2.6);
        return;
      }
      item.collected = true;
      this.healPlayer(item.value);
      this.state.score += item.scoreValue;
      if (this.audio) this.audio.playPickup();
      this.showMessage("Used " + item.name + " (+" + item.value + "% Health)", 2.8);
      this.notifyHudUpdate();
    } else if (item.type === "note") {
      if (!this.readNoteIds.has(item.id)) {
        this.readNoteIds.add(item.id);
        this.state.score += item.scoreValue;
        this.notifyHudUpdate();
      }
      if (this.audio) this.audio.playPickup();

      if (typeof this.callbacks.onOpenNote === "function") {
        this.mode = "reading";
        this.clearInput();
        this.notifyStateChange();
        this.callbacks.onOpenNote({
          title: item.title,
          name: item.name,
          body: item.body
        });
      } else {
        this.showMessage(item.title + ": " + item.body.split("\n")[0], 4.0);
      }
    }
  }

  // Attempts to unlock the level's locked exit door using all required keys/fuses.
  tryUnlockExitDoor() {
    const door = this.level.exitDoor;
    if (!door || door.unlocked) return;

    const missing = this.level.getMissingKeys(this.state.inventory);
    if (missing.length === 0) {
      for (const req of door.requiredKeys) {
        this.consumeKey(req.id);
      }
      this.level.unlockExitDoor();
      this.state.score += 200;
      this.state.objective =
        this.level.id === TOTAL_LEVELS
          ? "Step through the open exit gate to escape alive!"
          : "Step through the open door to advance to the next floor!";
      if (this.audio) this.audio.playPickup();
      this.camera.triggerShake(4, 0.22);
      this.showMessage(
        "Unlocked with " + door.requiredKeyName + "! Step through the open exit.",
        3.8
      );
      this.notifyHudUpdate();
    } else {
      if (this.audio) this.audio.playLockedDoor();
      this.showMessage(
        "Locked tight! Missing: " + missing.map((k) => k.name).join(" & ") + ".",
        3.0
      );
    }
  }

  // Sets directional movement flags for keyboard or touch controls.
  setInputDirection(dir, isPressed) {
    if (dir in this.input) {
      this.input[dir] = Boolean(isPressed);
    }
  }

  // Releases all directional keys (used on pause, reading, or window blur).
  clearInput() {
    this.input.up = false;
    this.input.down = false;
    this.input.left = false;
    this.input.right = false;
  }

  // Displays a temporary atmospheric status message on the HUD.
  showMessage(text, duration = 3.0) {
    this.messageTimer = duration;
    if (typeof this.callbacks.onMessage === "function") {
      this.callbacks.onMessage(text);
    }
  }

  hideMessage() {
    this.messageTimer = 0;
    if (typeof this.callbacks.onMessage === "function") {
      this.callbacks.onMessage("");
    }
  }

  emitDamageEffect(opacity) {
    const clamped = Math.max(0, Math.min(1, Number(opacity) || 0));
    if (Math.abs(clamped - this.lastDamageOpacity) < 0.015) return;
    this.lastDamageOpacity = clamped;
    if (typeof this.callbacks.onDamageEffect === "function") {
      this.callbacks.onDamageEffect(clamped);
    }
  }

  notifyStateChange() {
    if (typeof this.callbacks.onModeChange === "function") {
      this.callbacks.onModeChange(this.mode);
    }
  }

  notifyHudUpdate() {
    if (typeof this.callbacks.onHudUpdate === "function") {
      this.callbacks.onHudUpdate(this.state);
    }
  }

  // Main animation frame loop using clamped delta time.
  loop(timestamp) {
    if (!this.isRunning) return;

    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = timestamp;
    this.visualTime += dt;

    this.update(dt);
    this.render();

    requestAnimationFrame(this.loop);
  }

  // Updates active atmosphere, player, interactions, battery, monsters, and HUD.
  update(dt) {
    this.updateAtmosphere(dt);

    if (this.mode !== "playing") return;

    // Tick level transition banner & fade-from-black
    if (this.levelBanner.timer > 0) {
      this.levelBanner.timer = Math.max(0, this.levelBanner.timer - dt);
    }
    if (this.levelBanner.fadeTimer > 0) {
      this.levelBanner.fadeTimer = Math.max(0, this.levelBanner.fadeTimer - dt);
    }

    let hudDirty = false;

    // 1. Update player movement, animations, footsteps, and wall collision
    this.player.update(
      dt,
      this.input,
      (col, row) => this.level.isSolidTile(col, row),
      this.audio,
      (x, y) => this.level.getSurfaceAt(x, y)
    );

    // 2. Check if the player stepped through an unlocked exit door
    if (this.level.isPlayerOnOpenExit(this.player.x, this.player.y)) {
      this.completeCurrentLevel();
      return;
    }

    // 3. Detect nearby interactive items or locked doors for floating [E] prompts
    this.nearbyItem = this.findNearbyItem();
    this.nearLockedDoor = !this.nearbyItem && this.isNearLockedExitDoor();

    // 4. Smoothly track the player with follow camera + screen shake
    this.camera.update(dt, this.player.x, this.player.y, this.level.width, this.level.height);

    // 5. Flashlight battery drain & low-battery sputtering flicker
    if (this.state.flashlightOn && this.state.battery > 0) {
      this.state.battery = Math.max(0, this.state.battery - this.level.batteryDrainRate * dt);

      const roundedBattery = Math.round(this.state.battery);
      if (roundedBattery !== this.lastHudBattery) {
        this.lastHudBattery = roundedBattery;
        hudDirty = true;
      }

      if (this.state.battery <= 25 && !this.lowBatteryWarned) {
        this.lowBatteryWarned = true;
        this.showMessage("Warning: Flashlight battery is running low! Press F to conserve power.", 3.4);
      }

      if (this.state.battery > 0 && this.state.battery <= 20) {
        this.batteryFlickerTimer -= dt;
        if (this.batteryFlickerTimer <= 0) {
          this.batteryFlickerActive = !this.batteryFlickerActive;
          if (this.batteryFlickerActive) {
            if (this.audio) this.audio.playBatteryFlicker();
            this.batteryFlickerTimer = 0.07 + Math.random() * 0.14;
          } else {
            this.batteryFlickerTimer = 0.45 + Math.random() * 1.4;
          }
        }
      } else {
        this.batteryFlickerActive = false;
      }

      if (this.state.battery <= 0) {
        this.state.flashlightOn = false;
        this.batteryFlickerActive = false;
        if (this.audio) this.audio.playFlashlightToggle(false);
        this.showMessage("Your flashlight died! Find a battery in the dark...", 3.8);
        hudDirty = true;
      }
    } else {
      this.batteryFlickerActive = false;
    }

    // 6. Update Monster AI (detection, chasing, and attacks)
    const isLightEmitting =
      this.state.flashlightOn && this.state.battery > 0 && !this.batteryFlickerActive;

    let closestMonsterDist = Infinity;
    let anyChasing = false;

    for (const monster of this.monsters) {
      const result = monster.update(
        dt,
        this.player,
        isLightEmitting,
        (c, r) => this.level.isSolidTile(c, r),
        (c, r) => this.level.isOpaqueTile(c, r)
      );

      if (result.distanceToPlayer < closestMonsterDist) {
        closestMonsterDist = result.distanceToPlayer;
      }
      if (result.isChasing) {
        anyChasing = true;
      }
      if (result.justSpotted) {
        if (this.audio) this.audio.playMonsterSpot();
        this.camera.triggerShake(4, 0.18);
        this.showMessage(monster.name + " spotted you! Break line of sight or kill your light!", 2.8);
      }
      if (result.attacked) {
        this.applyDamage(result.damage, monster.name);
        if (this.mode !== "playing") return;
      }
    }

    // 7. Proximity Heartbeat & Crimson Damage Vignette
    this.updateHorrorFeedback(dt, closestMonsterDist, anyChasing);

    // 8. Periodic Ambient Horror Events
    this.horrorEventTimer -= dt;
    if (this.horrorEventTimer <= 0) {
      this.horrorEventTimer = 15 + Math.random() * 11;
      if (this.audio) this.audio.playHorrorCreak();
      if (!anyChasing && this.messageTimer <= 0) {
        const line = HORROR_WHISPERS[Math.floor(Math.random() * HORROR_WHISPERS.length)];
        this.showMessage(line, 3.0);
      }
    }

    // 9. Update survival timer
    this.state.survivalTime += dt;
    const currentSecond = Math.floor(this.state.survivalTime);
    if (currentSecond !== this.lastHudSecond) {
      this.lastHudSecond = currentSecond;
      hudDirty = true;
    }

    // 10. Update timed HUD banner
    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0) {
        this.hideMessage();
      }
    }

    if (hudDirty) {
      this.notifyHudUpdate();
    }
  }

  // Drives dynamic heartbeat audio and crimson peripheral blood vignette.
  updateHorrorFeedback(dt, closestMonsterDist, anyChasing) {
    if (this.damagePulse > 0) {
      this.damagePulse = Math.max(0, this.damagePulse - dt * 1.45);
    }

    const dangerRadius = 350;
    const proximityThreat =
      closestMonsterDist < dangerRadius ? 1 - closestMonsterDist / dangerRadius : 0;
    const lowHealthThreat = this.state.health <= 35 ? (35 - this.state.health) / 35 : 0;
    const totalThreat = Math.max(proximityThreat, lowHealthThreat * 0.85, anyChasing ? 0.55 : 0);

    if (totalThreat > 0.14) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        if (this.audio) {
          this.audio.playHeartbeat(totalThreat);
        }
        this.heartbeatTimer = Math.max(0.46, 1.2 - totalThreat * 0.72);
      }
    } else {
      this.heartbeatTimer = 0.25;
    }

    const pulseWave = 0.5 + 0.5 * Math.sin(this.visualTime * (4 + totalThreat * 5));
    const ambientBlood = lowHealthThreat * (0.28 + pulseWave * 0.24) + (anyChasing ? 0.16 * pulseWave : 0);
    this.emitDamageEffect(Math.max(this.damagePulse, ambientBlood));
  }

  updateAtmosphere(dt) {
    if (this.mode === "menu") {
      this.nextLightningTimer -= dt;
      if (this.nextLightningTimer <= 0) {
        this.lightningAlpha = 0.25 + Math.random() * 0.22;
        this.nextLightningTimer = 4.5 + Math.random() * 8.5;
      }
      if (this.lightningAlpha > 0) {
        this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 1.45);
      }

      for (const p of this.ashParticles) {
        p.y -= p.speedY * dt;
        p.x += (p.driftX + Math.sin(this.visualTime + p.y * 0.01) * 6) * dt;
        if (p.y < -8) {
          p.y = this.height + 8;
          p.x = Math.random() * this.width;
        }
        if (p.x < -8) p.x = this.width + 8;
        if (p.x > this.width + 8) p.x = -8;
      }

      if (this.settings.fogEnabled) {
        for (const f of this.menuFogClouds) {
          f.x += f.speed * dt;
          if (f.x - f.radius > this.width) f.x = -f.radius;
          if (f.x + f.radius < 0) f.x = this.width + f.radius;
        }
      }
    } else if (this.mode === "playing" && this.settings.fogEnabled) {
      for (const d of this.worldDust) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.x < 0) d.x = this.level.width;
        if (d.x > this.level.width) d.x = 0;
        if (d.y < 0) d.y = this.level.height;
        if (d.y > this.level.height) d.y = 0;
      }

      for (const f of this.worldFog) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.x - f.radius > this.level.width) f.x = -f.radius;
        if (f.x + f.radius < 0) f.x = this.level.width + f.radius;
        if (f.y - f.radius > this.level.height) f.y = -f.radius;
        if (f.y + f.radius < 0) f.y = this.level.height + f.radius;
      }
    }
  }

  // Routes rendering based on whether the player is on the Menu or In-Game.
  render() {
    this.ctx.imageSmoothingEnabled = false;

    if (this.mode === "menu") {
      this.renderMenuBackground();
    } else {
      this.renderGameplayStage();
    }
  }

  // Renders the dark animated horror skyline behind the Main Menu.
  renderMenuBackground() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#04060b");
    sky.addColorStop(0.55, "#0d121d");
    sky.addColorStop(1, "#030407");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const moonX = w * 0.78;
    const moonY = h * 0.2;
    const moonGrad = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 190);
    moonGrad.addColorStop(0, "rgba(205, 220, 240, 0.26)");
    moonGrad.addColorStop(0.32, "rgba(120, 140, 175, 0.09)");
    moonGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = moonGrad;
    ctx.fillRect(0, 0, w, h);

    if (this.lightningAlpha > 0) {
      ctx.fillStyle = "rgba(185, 205, 235, " + this.lightningAlpha + ")";
      ctx.fillRect(0, 0, w, h);
    }

    this.drawAbandonedBuildingSilhouette(ctx, w, h);

    if (this.settings.fogEnabled) {
      for (const f of this.menuFogClouds) {
        const fogGrad = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, f.radius);
        fogGrad.addColorStop(0, "rgba(135, 150, 170, " + f.alpha + ")");
        fogGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = fogGrad;
        ctx.fillRect(f.x - f.radius, f.y - f.radius, f.radius * 2, f.radius * 2);
      }
    }

    for (const p of this.ashParticles) {
      ctx.fillStyle = "rgba(215, 220, 230, " + p.alpha + ")";
      ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
    }
  }

  drawAbandonedBuildingSilhouette(ctx, w, h) {
    const groundY = h * 0.85;
    const bWidth = Math.min(560, w * 0.76);
    const bHeight = Math.min(280, h * 0.44);
    const left = (w - bWidth) / 2;
    const top = groundY - bHeight;

    ctx.fillStyle = "#030406";
    ctx.fillRect(0, groundY, w, h - groundY);

    ctx.fillStyle = "#07090f";
    ctx.fillRect(left, top, bWidth, bHeight);
    ctx.fillRect(left - 55, top + 72, 60, bHeight - 72);
    ctx.fillRect(left + bWidth - 5, top + 58, 64, bHeight - 58);
    ctx.fillRect(left + bWidth * 0.42, top - 38, bWidth * 0.16, 38);

    const cols = 6;
    const rows = 3;
    const winW = 14;
    const winH = 22;
    const gapX = bWidth / (cols + 1);
    const gapY = bHeight / (rows + 1);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = left + gapX * (c + 1) - winW / 2;
        const wy = top + gapY * (r + 1) - winH / 2;
        const isHauntedWindow = (r === 1 && c === 2) || (r === 0 && c === 4);

        if (isHauntedWindow) {
          const flicker = 0.34 + Math.sin(this.visualTime * 7.5 + c * 2.7) * 0.16;
          ctx.fillStyle = "rgba(190, 38, 32, " + flicker + ")";
        } else {
          ctx.fillStyle = "rgba(24, 30, 42, 0.55)";
        }
        ctx.fillRect(wx, wy, winW, winH);
      }
    }
  }

  // Renders the pixel-art level, items, decals, monsters, survivor, fog, lighting & prompts.
  renderGameplayStage() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const camX = this.camera.getRenderX();
    const camY = this.camera.getRenderY();

    ctx.fillStyle = "#020305";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-camX, -camY);

    // 1. Pixel-art environment tiles and wall contact shadows
    this.level.render(ctx, camX, camY, w, h);

    // 2. Floor blood splatters from monster encounters
    for (const decal of this.bloodDecals) {
      ctx.fillStyle = "rgba(115, 16, 22, 0.72)";
      ctx.beginPath();
      ctx.arc(decal.x, decal.y, decal.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Interactive world items (Keys, Fuses, Keycards, Batteries, Medkits, Notes)
    for (const item of this.items) {
      if (item.collected) continue;
      if (
        item.x < camX - 48 ||
        item.x > camX + w + 48 ||
        item.y < camY - 48 ||
        item.y > camY + h + 48
      ) {
        continue;
      }
      item.render(ctx, this.visualTime);
    }

    // 4. Sort monsters and player by Y coordinate for natural 2.5D depth overlap
    const renderables = [
      { y: this.player.y, draw: () => this.player.render(ctx) },
      ...this.monsters.map((m) => ({ y: m.y, draw: () => m.render(ctx) }))
    ];
    renderables.sort((a, b) => a.y - b.y);
    for (const entity of renderables) {
      entity.draw();
    }

    // 5. Indoor fog clouds (tinted per level) & floating dust motes
    if (this.settings.fogEnabled) {
      const fogColor = this.level.fogColor || "rgba(135, 152, 175, 0.065)";
      for (const f of this.worldFog) {
        if (
          f.x + f.radius < camX ||
          f.x - f.radius > camX + w ||
          f.y + f.radius < camY ||
          f.y - f.radius > camY + h
        ) {
          continue;
        }
        const fogGrad = ctx.createRadialGradient(f.x, f.y, 12, f.x, f.y, f.radius);
        fogGrad.addColorStop(0, fogColor);
        fogGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = fogGrad;
        ctx.fillRect(f.x - f.radius, f.y - f.radius, f.radius * 2, f.radius * 2);
      }

      for (const d of this.worldDust) {
        if (d.x < camX - 4 || d.x > camX + w + 4 || d.y < camY - 4 || d.y > camY + h + 4) {
          continue;
        }
        ctx.fillStyle = "rgba(198, 214, 232, " + d.alpha + ")";
        ctx.fillRect(Math.round(d.x), Math.round(d.y), d.size, d.size);
      }
    }

    ctx.restore();

    // 6. Pitch darkness, environmental lights, and raycast flashlight shadows
    this.renderDynamicLighting(w, h, camX, camY);

    // 7. Faint crimson predator eyes visible in the dark when in line of sight
    for (const monster of this.monsters) {
      const dist = Math.hypot(monster.x - this.player.x, monster.y - this.player.y);
      const canSee = monster.hasLineOfSight(
        this.player.x,
        this.player.y,
        (c, r) => this.level.isOpaqueTile(c, r)
      );
      monster.renderDarknessEyes(ctx, camX, camY, dist, canSee);
    }

    // 8. Floating [E] interaction prompts rendered crisply above darkness
    if (this.mode === "playing") {
      if (this.nearbyItem) {
        this.nearbyItem.renderPrompt(ctx, camX, camY);
      } else if (this.nearLockedDoor && this.level.exitDoor) {
        this.renderLockedDoorPrompt(ctx, camX, camY);
      }
    }

    // 9. Level entry fade-from-black and chapter title banner
    this.renderLevelBanner(ctx, w, h);
  }

  // Draws an [E] badge over the locked exit door, clamped safely inside the viewport.
  renderLockedDoorPrompt(ctx, camX, camY) {
    const door = this.level.exitDoor;
    let sumX = 0;
    let minY = Infinity;
    for (const tile of door.tiles) {
      sumX += tile.col * TILE_SIZE + TILE_SIZE / 2;
      if (tile.row * TILE_SIZE < minY) {
        minY = tile.row * TILE_SIZE;
      }
    }
    const centerX = sumX / door.tiles.length;
    const centerY = minY;

    const missing = this.level.getMissingKeys(this.state.inventory);
    const hasAll = missing.length === 0;
    const label = hasAll
      ? "[E] Unlock Exit (" + door.requiredKeyName + ")"
      : "[E] Locked - Needs " + missing.map((k) => k.name).join(" + ");

    ctx.save();
    ctx.font = 'bold 12px "Courier New", monospace';
    const textWidth = ctx.measureText(label).width;
    const boxW = textWidth + 16;
    const boxH = 22;

    const rawX = Math.round(centerX - camX - boxW / 2);
    const rawY = Math.round(centerY - camY - 26);
    const boxX = Math.max(12, Math.min(this.width - boxW - 12, rawX));
    const boxY = Math.max(72, Math.min(this.height - boxH - 12, rawY));

    ctx.fillStyle = "rgba(8, 10, 16, 0.92)";
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = hasAll ? "#4ade80" : "#ef4444";
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

    ctx.fillStyle = hasAll ? "#dcfce7" : "#fecaca";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, boxX + boxW / 2, boxY + boxH / 2 + 1);
    ctx.restore();
  }

  // Draws the fading level entry black curtain and chapter title card.
  renderLevelBanner(ctx, w, h) {
    if (this.levelBanner.fadeTimer > 0) {
      const fadeAlpha = Math.min(1, this.levelBanner.fadeTimer / 0.85);
      ctx.fillStyle = "rgba(2, 3, 6, " + fadeAlpha + ")";
      ctx.fillRect(0, 0, w, h);
    }

    if (this.levelBanner.timer <= 0) return;

    const t = this.levelBanner.timer;
    const alpha = t < 0.7 ? t / 0.7 : 1;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const centerY = Math.round(h * 0.27);
    const panelW = Math.min(480, w - 32);
    const panelH = 68;
    const panelX = Math.round((w - panelW) / 2);
    const panelY = Math.round(centerY - panelH / 2);

    ctx.fillStyle = "rgba(6, 8, 14, 0.84)";
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(panelX, panelY, panelW, 2);
    ctx.fillRect(panelX, panelY + panelH - 1, panelW, 1);

    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(this.levelBanner.title, w / 2, centerY - 10);

    if (this.levelBanner.subtitle) {
      ctx.font = '12px "Courier New", monospace';
      ctx.fillStyle = "#f87171";
      ctx.fillText(this.levelBanner.subtitle.toUpperCase(), w / 2, centerY + 14);
    }
    ctx.restore();
  }

  // Casts a single ray from origin until it hits an opaque wall/door or maxDist.
  castLightRay(originX, originY, angle, maxDist) {
    const stepSize = 6;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    for (let dist = stepSize; dist <= maxDist; dist += stepSize) {
      const sampleX = originX + cos * dist;
      const sampleY = originY + sin * dist;
      const col = Math.floor(sampleX / TILE_SIZE);
      const row = Math.floor(sampleY / TILE_SIZE);

      if (this.level.isOpaqueTile(col, row)) {
        const revealDist = Math.min(maxDist, dist + 14);
        return {
          x: originX + cos * revealDist,
          y: originY + sin * revealDist
        };
      }
    }

    return {
      x: originX + cos * maxDist,
      y: originY + sin * maxDist
    };
  }

  // Builds a raycast visibility polygon in screen coordinates.
  buildLightPolygon(originX, originY, startAngle, endAngle, rayCount, maxDist, camX, camY) {
    const points = [];
    const span = endAngle - startAngle;

    for (let i = 0; i <= rayCount; i++) {
      const rayAngle = startAngle + (span * i) / rayCount;
      const hit = this.castLightRay(originX, originY, rayAngle, maxDist);
      points.push({
        x: hit.x - camX,
        y: hit.y - camY
      });
    }

    return points;
  }

  // Renders darkness, wall-occluded flashlight cone, aura, and room fixtures.
  renderDynamicLighting(w, h, camX, camY) {
    const lctx = this.lightCtx;
    const originX = this.player.x;
    const originY = this.player.y - 10;
    const screenX = Math.round(originX - camX);
    const screenY = Math.round(originY - camY);

    lctx.clearRect(0, 0, w, h);

    // 1. Fill full-screen midnight darkness blanket
    lctx.globalCompositeOperation = "source-over";
    lctx.fillStyle = "rgba(3, 5, 10, " + this.level.ambientDarkness + ")";
    lctx.fillRect(0, 0, w, h);

    // 2. Carve out light sources using destination-out
    lctx.globalCompositeOperation = "destination-out";

    // 2a. Flickering environmental room fixtures
    for (const light of this.level.lights) {
      const lx = Math.round(light.x - camX);
      const ly = Math.round(light.y - camY);
      const pulse = 0.88 + Math.sin(this.visualTime * light.flickerSpeed + light.x) * 0.12;
      const radius = light.radius * pulse;

      if (lx + radius < 0 || lx - radius > w || ly + radius < 0 || ly - radius > h) {
        continue;
      }

      const envGrad = lctx.createRadialGradient(lx, ly, 8, lx, ly, radius);
      envGrad.addColorStop(0, "rgba(0, 0, 0, 0.72)");
      envGrad.addColorStop(0.55, "rgba(0, 0, 0, 0.34)");
      envGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      lctx.fillStyle = envGrad;
      lctx.beginPath();
      lctx.arc(lx, ly, radius, 0, Math.PI * 2);
      lctx.fill();
    }

    // 2b. Wall-occluded personal visibility aura around the survivor
    const hasLight =
      this.state.flashlightOn && this.state.battery > 0 && !this.batteryFlickerActive;
    const auraRadius = hasLight ? 112 : 66;
    const auraPoly = this.buildLightPolygon(
      originX,
      originY,
      0,
      Math.PI * 2,
      44,
      auraRadius,
      camX,
      camY
    );

    const auraGrad = lctx.createRadialGradient(screenX, screenY, 10, screenX, screenY, auraRadius);
    auraGrad.addColorStop(0, "rgba(0, 0, 0, 0.96)");
    auraGrad.addColorStop(0.65, "rgba(0, 0, 0, 0.5)");
    auraGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

    lctx.fillStyle = auraGrad;
    lctx.beginPath();
    lctx.moveTo(auraPoly[0].x, auraPoly[0].y);
    for (let i = 1; i < auraPoly.length; i++) {
      lctx.lineTo(auraPoly[i].x, auraPoly[i].y);
    }
    lctx.closePath();
    lctx.fill();

    // 2c. Raycast directional flashlight cone (dims slightly as battery drops)
    let beamPoly = null;

    if (hasLight) {
      const batteryFactor = 0.72 + 0.28 * Math.min(1, this.state.battery / 45);
      const flicker = 1 - Math.sin(this.visualTime * 22) * 0.015;
      const beamLength = 325 * batteryFactor * flicker;
      const spread = 0.46;
      const startAngle = this.player.angle - spread;
      const endAngle = this.player.angle + spread;

      beamPoly = this.buildLightPolygon(
        originX,
        originY,
        startAngle,
        endAngle,
        54,
        beamLength,
        camX,
        camY
      );

      const beamGrad = lctx.createRadialGradient(screenX, screenY, 14, screenX, screenY, beamLength);
      beamGrad.addColorStop(0, "rgba(0, 0, 0, 0.99)");
      beamGrad.addColorStop(0.62, "rgba(0, 0, 0, 0.78)");
      beamGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

      lctx.fillStyle = beamGrad;
      lctx.beginPath();
      lctx.moveTo(screenX, screenY);
      for (const pt of beamPoly) {
        lctx.lineTo(pt.x, pt.y);
      }
      lctx.closePath();
      lctx.fill();
    }

    // 3. Composite darkness & shadow mask onto main canvas
    this.ctx.drawImage(this.lightCanvas, 0, 0);

    // 4. Layer colored tint for environmental lights
    for (const light of this.level.lights) {
      const lx = Math.round(light.x - camX);
      const ly = Math.round(light.y - camY);
      const pulse = 0.88 + Math.sin(this.visualTime * light.flickerSpeed + light.x) * 0.12;
      const radius = light.radius * pulse;

      if (lx + radius < 0 || lx - radius > w || ly + radius < 0 || ly - radius > h) {
        continue;
      }

      const tint = this.ctx.createRadialGradient(lx, ly, 4, lx, ly, radius);
      tint.addColorStop(0, light.color);
      tint.addColorStop(1, "rgba(0, 0, 0, 0)");
      this.ctx.fillStyle = tint;
      this.ctx.beginPath();
      this.ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // 5. Layer subtle warm beam tint clipped to the exact raycast flashlight polygon
    if (hasLight && beamPoly) {
      this.ctx.save();
      const warmGrad = this.ctx.createRadialGradient(screenX, screenY, 10, screenX, screenY, 275);
      warmGrad.addColorStop(0, "rgba(255, 232, 185, 0.09)");
      warmGrad.addColorStop(1, "rgba(255, 232, 185, 0)");

      this.ctx.fillStyle = warmGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(screenX, screenY);
      for (const pt of beamPoly) {
        this.ctx.lineTo(pt.x, pt.y);
      }
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.restore();
    }
  }
}
