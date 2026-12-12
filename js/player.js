// ==========================================================================
// THE LAST NIGHT - Player Controller & Pixel-Art Sprite (js/player.js)
// Phase 3: 4-Directional Animated Survivor, Smooth Movement & Collision
// ==========================================================================

export const BASE_SPRITE_SIZE = 16;
export const TILE_SIZE = 48;

export class Player {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;

    // Feet-centered collision hitbox (smaller than 48px tiles for smooth doorways)
    this.hitboxWidth = 24;
    this.hitboxHeight = 18;

    // Movement & orientation
    this.speed = 172; // pixels per second
    this.facing = "down";
    this.angle = Math.PI / 2; // Flashlight aim angle (radians)
    this.targetAngle = Math.PI / 2;
    this.isMoving = false;

    // Walk cycle & footstep audio timers
    this.animTimer = 0;
    this.animFrame = 0; // 0 = idle, 1 = left step, 2 = right step
    this.stepSoundTimer = 0;

    // Brief red flash timer when taking damage (used in Phase 5)
    this.damageFlashTimer = 0;

    // Pre-generate crisp 16x16 pixel-art sprite frames
    this.sprites = Player.buildSpriteSet();
  }

  // Builds 4 directions x 3 animation frames on offscreen 16x16 canvases.
  static buildSpriteSet() {
    const directions = ["down", "up", "left", "right"];
    const spriteSet = {};

    for (const dir of directions) {
      spriteSet[dir] = [0, 1, 2].map((frame) => {
        const canvas = document.createElement("canvas");
        canvas.width = BASE_SPRITE_SIZE;
        canvas.height = BASE_SPRITE_SIZE;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = false;
        Player.drawSurvivorFrame(ctx, dir, frame);
        return canvas;
      });
    }

    return spriteSet;
  }

  // Draws a single 16x16 pixel-art survivor frame.
  static drawSurvivorFrame(ctx, dir, frame) {
    const stride = frame === 1 ? -1 : frame === 2 ? 1 : 0;
    const bob = frame === 0 ? 0 : 1;

    // Soft ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    ctx.fillRect(4, 13, 8, 2);

    // Boots and dark trousers
    ctx.fillStyle = "#161b24";
    if (dir === "left" || dir === "right") {
      ctx.fillRect(6 + stride, 11, 3, 3);
      ctx.fillRect(7 - stride, 11, 3, 3);
      ctx.fillStyle = "#0b0e14";
      ctx.fillRect(6 + stride, 13, 3, 1);
      ctx.fillRect(7 - stride, 13, 3, 1);
    } else {
      const leftFootY = frame === 1 ? 12 : 11;
      const rightFootY = frame === 2 ? 12 : 11;
      ctx.fillRect(5, leftFootY, 2, 3);
      ctx.fillRect(9, rightFootY, 2, 3);
      ctx.fillStyle = "#0b0e14";
      ctx.fillRect(5, leftFootY + 2, 2, 1);
      ctx.fillRect(9, rightFootY + 2, 2, 1);
    }

    // Weathered survival jacket torso
    ctx.fillStyle = "#2f3a4a";
    ctx.fillRect(4, 6 + bob, 8, 5);
    ctx.fillStyle = "#445369";
    ctx.fillRect(5, 6 + bob, 6, 4);

    // Backpack (back view) or shirt collar (front/side view)
    if (dir === "up") {
      ctx.fillStyle = "#3b2c20";
      ctx.fillRect(5, 7 + bob, 6, 4);
      ctx.fillStyle = "#544030";
      ctx.fillRect(6, 7 + bob, 4, 2);
    } else {
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(7, 7 + bob, 2, 3);
    }

    // Arms & handheld flashlight
    ctx.fillStyle = "#283240";
    if (dir === "down") {
      ctx.fillRect(3, 7 + bob, 1, 4);
      ctx.fillRect(12, 7 + bob, 1, 4);
      // Flashlight in right hand
      ctx.fillStyle = "#64748b";
      ctx.fillRect(12, 10 + bob, 2, 1);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(12, 11 + bob, 2, 1);
    } else if (dir === "up") {
      ctx.fillRect(3, 7 + bob, 1, 4);
      ctx.fillRect(12, 7 + bob, 1, 4);
    } else if (dir === "right") {
      ctx.fillRect(10, 8 + bob, 3, 2);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(12, 8 + bob, 2, 1);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(14, 8 + bob, 1, 1);
    } else if (dir === "left") {
      ctx.fillRect(3, 8 + bob, 3, 2);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(2, 8 + bob, 2, 1);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(1, 8 + bob, 1, 1);
    }

    // Head (skin tone)
    ctx.fillStyle = "#d9b394";
    ctx.fillRect(5, 2 + bob, 6, 4);

    // Dark hair
    ctx.fillStyle = "#1b1411";
    ctx.fillRect(5, 1 + bob, 6, 2);
    if (dir === "up") {
      ctx.fillRect(5, 2 + bob, 6, 4);
    } else if (dir === "left") {
      ctx.fillRect(8, 2 + bob, 3, 3);
    } else if (dir === "right") {
      ctx.fillRect(5, 2 + bob, 3, 3);
    }

    // Eyes
    ctx.fillStyle = "#0f172a";
    if (dir === "down") {
      ctx.fillRect(6, 4 + bob, 1, 1);
      ctx.fillRect(9, 4 + bob, 1, 1);
    } else if (dir === "left") {
      ctx.fillRect(6, 4 + bob, 1, 1);
    } else if (dir === "right") {
      ctx.fillRect(9, 4 + bob, 1, 1);
    }
  }

  // Moves the player cleanly to a specific world coordinate.
  setPosition(x, y) {
    this.x = x;
    this.y = y;
  }

  // Updates movement, axis-separated collision, smooth aiming, and animations.
  update(dt, input, collisionCheck, audio, surfaceCheck) {
    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
    }

    let dx = 0;
    let dy = 0;
    if (input.up) dy -= 1;
    if (input.down) dy += 1;
    if (input.left) dx -= 1;
    if (input.right) dx += 1;

    this.isMoving = dx !== 0 || dy !== 0;

    if (this.isMoving) {
      // Normalize diagonal movement so diagonal speed matches straight speed
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;

      // Update cardinal sprite facing and smooth flashlight target angle
      if (Math.abs(dx) > Math.abs(dy)) {
        this.facing = dx > 0 ? "right" : "left";
      } else {
        this.facing = dy > 0 ? "down" : "up";
      }
      this.targetAngle = Math.atan2(dy, dx);

      // Move X axis first, then Y axis (allows smooth sliding along walls)
      const nextX = this.x + dx * this.speed * dt;
      if (!this.collidesAt(nextX, this.y, collisionCheck)) {
        this.x = nextX;
      }

      const nextY = this.y + dy * this.speed * dt;
      if (!this.collidesAt(this.x, nextY, collisionCheck)) {
        this.y = nextY;
      }

      // Advance walk animation frames
      this.animTimer += dt;
      if (this.animTimer >= 0.15) {
        this.animTimer = 0;
        this.animFrame = this.animFrame === 1 ? 2 : 1;
      }

      // Trigger footsteps synced to stride
      this.stepSoundTimer -= dt;
      if (this.stepSoundTimer <= 0) {
        if (audio) {
          const surface = typeof surfaceCheck === "function"
            ? surfaceCheck(this.x, this.y)
            : "concrete";
          audio.playFootstep(surface);
        }
        this.stepSoundTimer = 0.34;
      }
    } else {
      this.animFrame = 0;
      this.animTimer = 0;
      this.stepSoundTimer = 0.08;
    }

    // Smoothly rotate flashlight angle toward facing direction
    const angleDiff = Math.atan2(
      Math.sin(this.targetAngle - this.angle),
      Math.cos(this.targetAngle - this.angle)
    );
    this.angle += angleDiff * (1 - Math.exp(-14 * dt));
  }

  // Checks all 4 corners of the player's hitbox against solid world tiles.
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

    for (const corner of corners) {
      const col = Math.floor(corner.x / TILE_SIZE);
      const row = Math.floor(corner.y / TILE_SIZE);
      if (isSolidTile(col, row)) {
        return true;
      }
    }

    return false;
  }

  // Returns the world point directly in front of the player (for E interactions).
  getInteractionPoint(reach = 36) {
    return {
      x: this.x + Math.cos(this.angle) * reach,
      y: this.y + Math.sin(this.angle) * reach
    };
  }

  // Exports player position and orientation for LocalStorage saving.
  getSaveData() {
    return {
      x: Math.round(this.x),
      y: Math.round(this.y),
      facing: this.facing,
      angle: this.angle
    };
  }

  // Restores player position and orientation from a saved snapshot.
  loadSaveData(data) {
    if (!data) return;
    if (typeof data.x === "number") this.x = data.x;
    if (typeof data.y === "number") this.y = data.y;
    if (data.facing && this.sprites[data.facing]) {
      this.facing = data.facing;
    }
    if (typeof data.angle === "number") {
      this.angle = data.angle;
      this.targetAngle = data.angle;
    }
  }

  // Draws the crisp scaled pixel-art sprite centered over the feet hitbox.
  render(ctx) {
    const frameCanvas = this.sprites[this.facing][this.animFrame];
    const drawX = Math.round(this.x - TILE_SIZE / 2);
    const drawY = Math.round(this.y - TILE_SIZE + this.hitboxHeight / 2 + 4);

    ctx.drawImage(frameCanvas, drawX, drawY, TILE_SIZE, TILE_SIZE);

    // Brief crimson tint overlay if damaged
    if (this.damageFlashTimer > 0) {
      ctx.save();
      ctx.fillStyle = "rgba(220, 38, 38, 0.35)";
      ctx.fillRect(drawX + 10, drawY + 6, TILE_SIZE - 20, TILE_SIZE - 10);
      ctx.restore();
    }
  }
}
