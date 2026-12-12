// ==========================================================================
// THE LAST NIGHT - Horror Monster AI & Pixel-Art Sprites (js/entities/monster.js)
// Phase 5: Patrol, Line-of-Sight Detection, Stealth Awareness, Chase & Attack
// ==========================================================================

import { TILE_SIZE } from "../player.js";

const BASE_SPRITE = 16;

// Cached sprite frames per monster variant so multiple monsters share textures
const SPRITE_CACHE = {};

const MONSTER_PRESETS = {
  stalker: {
    name: "Shadow Stalker",
    patrolSpeed: 68,
    chaseSpeed: 126,
    detectRangeLightOn: 285,
    detectRangeLightOff: 125,
    hearingRange: 88,
    attackRange: 34,
    damage: 22,
    attackCooldown: 1.25
  },
  warden: {
    name: "The Warden",
    patrolSpeed: 82,
    chaseSpeed: 146,
    detectRangeLightOn: 340,
    detectRangeLightOff: 155,
    hearingRange: 105,
    attackRange: 38,
    damage: 30,
    attackCooldown: 1.05
  }
};

export class Monster {
  constructor(config = {}) {
    const variant = config.variant === "warden" ? "warden" : "stalker";
    const preset = MONSTER_PRESETS[variant];

    this.id = config.id || "monster_" + Math.floor(Math.random() * 10000);
    this.variant = variant;
    this.name = preset.name;

    this.x = typeof config.x === "number" ? config.x : 0;
    this.y = typeof config.y === "number" ? config.y : 0;

    // Collision box sized to pass cleanly through 1-tile and 2-tile doorways
    this.hitboxWidth = 24;
    this.hitboxHeight = 20;

    // Movement and combat parameters
    this.patrolSpeed = config.patrolSpeed || preset.patrolSpeed;
    this.chaseSpeed = config.chaseSpeed || preset.chaseSpeed;
    this.detectRangeLightOn = preset.detectRangeLightOn;
    this.detectRangeLightOff = preset.detectRangeLightOff;
    this.hearingRange = preset.hearingRange;
    this.attackRange = preset.attackRange;
    this.damage = config.damage || preset.damage;
    this.attackCooldownDuration = preset.attackCooldown;

    // Patrol waypoints in world pixel coordinates
    this.waypoints = Array.isArray(config.waypoints) && config.waypoints.length > 0
      ? config.waypoints.map((wp) => ({ x: wp.x, y: wp.y }))
      : [{ x: this.x, y: this.y }];
    this.currentWaypointIndex = 0;
    this.waitTimer = 0;

    // AI State Machine: "patrol" | "chase" | "investigate"
    this.aiState = "patrol";
    this.lastSeenX = this.x;
    this.lastSeenY = this.y;
    this.investigateTimer = 0;
    this.attackCooldown = 0;
    this.alertTimer = 0;

    // Visual orientation and animation state
    this.facing = "down";
    this.animTimer = 0;
    this.animFrame = 0;
    this.hoverTime = Math.random() * Math.PI * 2;

    // Build or reuse procedural pixel-art sprite frames
    if (!SPRITE_CACHE[this.variant]) {
      SPRITE_CACHE[this.variant] = Monster.buildSpriteFrames(this.variant);
    }
    this.frames = SPRITE_CACHE[this.variant];
  }

  // Generates 3 eerie animated 16x16 pixel-art horror frames per variant.
  static buildSpriteFrames(variant) {
    return [0, 1, 2].map((frame) => {
      const canvas = document.createElement("canvas");
      canvas.width = BASE_SPRITE;
      canvas.height = BASE_SPRITE;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      Monster.drawMonsterPixelArt(ctx, variant, frame);
      return canvas;
    });
  }

  static drawMonsterPixelArt(ctx, variant, frame) {
    const sway = frame === 1 ? -1 : frame === 2 ? 1 : 0;
    const isWarden = variant === "warden";

    // Dark corrupted ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(3, 13, 10, 2);

    // Tattered lower cloak / legs
    ctx.fillStyle = isWarden ? "#140b10" : "#0b0d14";
    ctx.fillRect(4 + sway, 10, 8, 4);
    ctx.fillStyle = isWarden ? "#261018" : "#151926";
    ctx.fillRect(5, 11, 2, 3);
    ctx.fillRect(9, 11, 2, 3);

    // Gaunt torso / hulking ribs
    ctx.fillStyle = isWarden ? "#2b1219" : "#171b26";
    ctx.fillRect(4, 5, 8, 6);
    ctx.fillStyle = isWarden ? "#4a1924" : "#252b3b";
    ctx.fillRect(5, 6, 6, 4);

    // Exposed rib / crimson core markings
    ctx.fillStyle = isWarden ? "#dc2626" : "#475569";
    ctx.fillRect(6, 7, 4, 1);
    ctx.fillRect(7, 9, 2, 1);

    // Long reaching clawed arms
    ctx.fillStyle = isWarden ? "#240f15" : "#141824";
    const armShift = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    ctx.fillRect(2, 6 + armShift, 2, 5);
    ctx.fillRect(12, 6 - armShift, 2, 5);
    // Pale bone claws
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(2, 11 + armShift, 1, 2);
    ctx.fillRect(13, 11 - armShift, 1, 2);

    // Pale skull-like horror head
    ctx.fillStyle = isWarden ? "#3b1b22" : "#262c3a";
    ctx.fillRect(4, 1, 8, 5);
    ctx.fillStyle = isWarden ? "#57242e" : "#3a4254";
    ctx.fillRect(5, 2, 6, 3);

    // Horns for The Warden
    if (isWarden) {
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(3, 0, 2, 2);
      ctx.fillRect(11, 0, 2, 2);
    }

    // Glowing crimson predator eyes
    ctx.fillStyle = isWarden ? "#ff2a2a" : "#ef4444";
    ctx.fillRect(5, 3, 2, 1);
    ctx.fillRect(9, 3, 2, 1);
    ctx.fillStyle = "#fecaca";
    ctx.fillRect(6, 3, 1, 1);
    ctx.fillRect(9, 3, 1, 1);
  }

  // Checks if there is an unobstructed line of sight to the target point.
  hasLineOfSight(targetX, targetY, isOpaqueTile) {
    if (typeof isOpaqueTile !== "function") return true;

    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) return true;

    const steps = Math.ceil(dist / 10);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = this.x + dx * t;
      const sy = this.y + dy * t;
      const col = Math.floor(sx / TILE_SIZE);
      const row = Math.floor(sy / TILE_SIZE);
      if (isOpaqueTile(col, row)) {
        return false;
      }
    }
    return true;
  }

  // Checks monster hitbox against solid tiles.
  collidesAt(centerX, centerY, isSolidTile) {
    if (typeof isSolidTile !== "function") return false;

    const halfW = this.hitboxWidth / 2;
    const halfH = this.hitboxHeight / 2;

    const corners = [
      { x: centerX - halfW, y: centerY - halfH },
      { x: centerX + halfW, y: centerY - halfH },
      { x: centerX - halfW, y: centerY + halfH },
      { x: centerX + halfW, y: centerY + halfH }
    ];

    for (const c of corners) {
      const col = Math.floor(c.x / TILE_SIZE);
      const row = Math.floor(c.y / TILE_SIZE);
      if (isSolidTile(col, row)) {
        return true;
      }
    }
    return false;
  }

  // Moves toward a target point with axis-separated wall sliding.
  moveToward(targetX, targetY, speed, dt, isSolidTile) {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 4) {
      return true; // Reached target
    }

    const vx = (dx / dist) * speed * dt;
    const vy = (dy / dist) * speed * dt;

    if (Math.abs(dx) > Math.abs(dy)) {
      this.facing = dx > 0 ? "right" : "left";
    } else {
      this.facing = dy > 0 ? "down" : "up";
    }

    let movedX = false;
    let movedY = false;

    if (!this.collidesAt(this.x + vx, this.y, isSolidTile)) {
      this.x += vx;
      movedX = true;
    }

    if (!this.collidesAt(this.x, this.y + vy, isSolidTile)) {
      this.y += vy;
      movedY = true;
    }

    // Corner-unstuck assist: nudge perpendicularly when blocked on one axis
    if (!movedX && Math.abs(vx) > 0.1 && Math.abs(vy) < 0.4) {
      const nudge = (dy >= 0 ? 1 : -1) * speed * 0.65 * dt;
      if (!this.collidesAt(this.x, this.y + nudge, isSolidTile)) {
        this.y += nudge;
      }
    } else if (!movedY && Math.abs(vy) > 0.1 && Math.abs(vx) < 0.4) {
      const nudge = (dx >= 0 ? 1 : -1) * speed * 0.65 * dt;
      if (!this.collidesAt(this.x + nudge, this.y, isSolidTile)) {
        this.x += nudge;
      }
    }

    return false;
  }

  // Main AI tick. Returns combat/alert info for GameEngine sound and HUD effects.
  update(dt, player, flashlightOn, isSolidTile, isOpaqueTile) {
    this.hoverTime += dt;
    if (this.attackCooldown > 0) {
      this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    }
    if (this.alertTimer > 0) {
      this.alertTimer = Math.max(0, this.alertTimer - dt);
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const distToPlayer = Math.hypot(dx, dy);

    // Detection distance shrinks dramatically when the player turns off the flashlight
    const visionRange = flashlightOn ? this.detectRangeLightOn : this.detectRangeLightOff;
    const canSeePlayer =
      distToPlayer <= visionRange && this.hasLineOfSight(player.x, player.y, isOpaqueTile);
    const hearsPlayer = player.isMoving && distToPlayer <= this.hearingRange;

    let justSpotted = false;
    let attacked = false;
    let dealtDamage = 0;

    if (canSeePlayer || hearsPlayer) {
      if (this.aiState !== "chase") {
        justSpotted = true;
        this.alertTimer = 1.4;
      }
      this.aiState = "chase";
      this.lastSeenX = player.x;
      this.lastSeenY = player.y;
      this.investigateTimer = 3.2;
    }

    if (this.aiState === "chase") {
      if (distToPlayer <= this.attackRange) {
        if (this.attackCooldown <= 0) {
          attacked = true;
          dealtDamage = this.damage;
          this.attackCooldown = this.attackCooldownDuration;
        }
      } else if (canSeePlayer || hearsPlayer) {
        this.moveToward(player.x, player.y, this.chaseSpeed, dt, isSolidTile);
      } else {
        // Player escaped sight: switch to investigating last known position
        this.aiState = "investigate";
      }
    } else if (this.aiState === "investigate") {
      const reachedLastSeen = this.moveToward(
        this.lastSeenX,
        this.lastSeenY,
        this.patrolSpeed * 1.25,
        dt,
        isSolidTile
      );

      this.investigateTimer -= dt;
      if (reachedLastSeen || this.investigateTimer <= 0) {
        this.aiState = "patrol";
        this.waitTimer = 0.7;
      }
    } else {
      // Patrol along waypoints
      if (this.waitTimer > 0) {
        this.waitTimer -= dt;
      } else {
        const wp = this.waypoints[this.currentWaypointIndex];
        const reached = this.moveToward(wp.x, wp.y, this.patrolSpeed, dt, isSolidTile);
        if (reached) {
          this.currentWaypointIndex = (this.currentWaypointIndex + 1) % this.waypoints.length;
          this.waitTimer = 0.65;
        }
      }
    }

    // Advance stalking animation faster while chasing
    const frameInterval = this.aiState === "chase" ? 0.13 : 0.24;
    this.animTimer += dt;
    if (this.animTimer >= frameInterval) {
      this.animTimer = 0;
      this.animFrame = (this.animFrame + 1) % 3;
    }

    return {
      justSpotted,
      attacked,
      damage: dealtDamage,
      distanceToPlayer: distToPlayer,
      isChasing: this.aiState === "chase"
    };
  }

  // Draws the pixel-art monster body (rendered beneath the darkness layer).
  render(ctx) {
    const sprite = this.frames[this.animFrame];
    const floatOffset = Math.sin(this.hoverTime * 4.5) * 2.5;
    const size = this.variant === "warden" ? Math.round(TILE_SIZE * 1.15) : TILE_SIZE;
    const drawX = Math.round(this.x - size / 2);
    const drawY = Math.round(this.y - size + this.hitboxHeight / 2 + 4 + floatOffset);

    // Subtle dark aura around the creature
    ctx.save();
    const aura = ctx.createRadialGradient(this.x, this.y - 8, 4, this.x, this.y - 8, size * 0.7);
    aura.addColorStop(0, this.aiState === "chase" ? "rgba(185, 28, 28, 0.32)" : "rgba(10, 12, 20, 0.45)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(this.x, this.y - 8, size * 0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(sprite, drawX, drawY, size, size);
    ctx.restore();
  }

  // Draws faint glowing eyes above darkness when the monster is nearby in line-of-sight.
  renderDarknessEyes(ctx, camX, camY, distToPlayer, canSee) {
    if (!canSee || distToPlayer > 360) return;

    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y - camY - 22 + Math.sin(this.hoverTime * 4.5) * 2.5);
    const intensity = Math.max(0.25, 1 - distToPlayer / 360);

    ctx.save();
    ctx.fillStyle = "rgba(239, 68, 68, " + intensity + ")";
    ctx.shadowColor = "rgba(239, 68, 68, 0.9)";
    ctx.shadowBlur = 10;
    ctx.fillRect(sx - 6, sy, 4, 3);
    ctx.fillRect(sx + 3, sy, 4, 3);

    // Brief crimson alert indicator when spotting the player
    if (this.alertTimer > 0) {
      ctx.font = 'bold 16px "Courier New", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(248, 113, 113, " + Math.min(1, this.alertTimer) + ")";
      ctx.fillText("!", sx, sy - 10);
    }
    ctx.restore();
  }

  // Exports state for LocalStorage saving.
  getSaveData() {
    return {
      id: this.id,
      x: Math.round(this.x),
      y: Math.round(this.y),
      aiState: this.aiState,
      currentWaypointIndex: this.currentWaypointIndex
    };
  }

  // Restores position and patrol state from saved data.
  loadSaveData(data) {
    if (!data) return;
    if (typeof data.x === "number") this.x = data.x;
    if (typeof data.y === "number") this.y = data.y;
    if (typeof data.currentWaypointIndex === "number") {
      this.currentWaypointIndex = data.currentWaypointIndex % this.waypoints.length;
    }
  }
}
