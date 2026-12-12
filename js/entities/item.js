// ==========================================================================
// THE LAST NIGHT - Interactive World Items & Pixel-Art Sprites (js/entities/item.js)
// Phase 7: Keys, Power Fuses, Security Keycards, Batteries, Medkits & Notes
// ==========================================================================

import { TILE_SIZE } from "../player.js";

const BASE_SPRITE = 16;
const DRAW_SIZE = 30;
const SPRITE_CACHE = {};

const ITEM_COLORS = {
  key: "rgba(251, 191, 36, 0.34)",
  fuse: "rgba(249, 115, 22, 0.36)",
  keycard: "rgba(45, 212, 191, 0.36)",
  battery: "rgba(56, 189, 248, 0.30)",
  medkit: "rgba(74, 222, 128, 0.30)",
  note: "rgba(226, 232, 240, 0.28)"
};

export class WorldItem {
  constructor(config = {}) {
    this.id = config.id || "item_" + Math.floor(Math.random() * 10000);
    // Supported types: "key" | "fuse" | "keycard" | "battery" | "medkit" | "note"
    this.type = config.type || "battery";
    this.name = config.name || "Unknown Item";
    this.x = typeof config.x === "number" ? config.x : 0;
    this.y = typeof config.y === "number" ? config.y : 0;

    // Optional metadata depending on item type
    this.keyId = config.keyId || null;
    this.value = typeof config.value === "number" ? config.value : 35;
    this.scoreValue = typeof config.scoreValue === "number" ? config.scoreValue : 50;
    this.title = config.title || this.name;
    this.body = config.body || "";

    this.collected = Boolean(config.collected);
    this.bobPhase = Math.random() * Math.PI * 2;
    this.interactRadius = 54;

    if (!SPRITE_CACHE[this.type]) {
      SPRITE_CACHE[this.type] = WorldItem.buildSprite(this.type);
    }
    this.sprite = SPRITE_CACHE[this.type];
  }

  // Returns true if this item goes into inventory to unlock an exit door.
  isUnlockItem() {
    return this.type === "key" || this.type === "fuse" || this.type === "keycard";
  }

  // Generates a crisp 16x16 pixel-art sprite for each item type.
  static buildSprite(type) {
    const canvas = document.createElement("canvas");
    canvas.width = BASE_SPRITE;
    canvas.height = BASE_SPRITE;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    if (type === "key") {
      // Brass horror key
      ctx.fillStyle = "#78350f";
      ctx.fillRect(2, 5, 6, 6);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(3, 6, 4, 4);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(4, 7, 2, 2);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(7, 7, 7, 2);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(10, 9, 2, 3);
      ctx.fillRect(13, 9, 1, 2);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(3, 6, 2, 1);
      ctx.fillRect(8, 7, 4, 1);
    } else if (type === "fuse") {
      // Industrial glass power fuse with glowing orange filament
      ctx.fillStyle = "#334155";
      ctx.fillRect(1, 5, 3, 6);
      ctx.fillRect(12, 5, 3, 6);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(2, 5, 2, 6);
      ctx.fillRect(12, 5, 2, 6);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(2, 6, 1, 2);
      ctx.fillRect(12, 6, 1, 2);
      // Glass cylinder housing
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(4, 5, 8, 6);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(4, 5, 8, 1);
      // Glowing live copper coil inside
      ctx.fillStyle = "#ea580c";
      ctx.fillRect(5, 7, 6, 2);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(6, 7, 4, 1);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(7, 7, 2, 1);
    } else if (type === "keycard") {
      // High-security lab keycard badge
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(2, 4, 12, 8);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(3, 5, 10, 6);
      // Top cyan clearance stripe
      ctx.fillStyle = "#14b8a6";
      ctx.fillRect(3, 5, 10, 2);
      ctx.fillStyle = "#5eead4";
      ctx.fillRect(4, 5, 4, 1);
      // Gold microchip contact pad
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(4, 8, 2, 2);
      // ID barcode lines
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(8, 8, 4, 1);
      ctx.fillRect(8, 10, 3, 1);
    } else if (type === "battery") {
      // Heavy-duty flashlight battery cell
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(4, 3, 8, 11);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(6, 2, 4, 2);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(5, 4, 6, 3);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(6, 4, 2, 3);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(5, 7, 6, 6);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(7, 8, 2, 4);
      ctx.fillRect(6, 9, 4, 2);
    } else if (type === "medkit") {
      // Emergency first-aid kit
      ctx.fillStyle = "#334155";
      ctx.fillRect(5, 2, 6, 2);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(2, 4, 12, 10);
      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(3, 5, 10, 8);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(7, 6, 2, 6);
      ctx.fillRect(5, 8, 6, 2);
    } else if (type === "note") {
      // Aged folded parchment note
      ctx.fillStyle = "#78716c";
      ctx.fillRect(3, 2, 10, 12);
      ctx.fillStyle = "#e7e5e4";
      ctx.fillRect(4, 3, 8, 10);
      ctx.fillStyle = "#44403c";
      ctx.fillRect(5, 5, 6, 1);
      ctx.fillRect(5, 7, 5, 1);
      ctx.fillRect(5, 9, 6, 1);
      ctx.fillRect(5, 11, 4, 1);
      ctx.fillStyle = "#991b1b";
      ctx.fillRect(10, 10, 2, 2);
    }

    return canvas;
  }

  // Distance in world pixels from a given point (usually the player).
  distanceTo(px, py) {
    return Math.hypot(px - this.x, py - this.y);
  }

  // Returns true if the player is close enough to interact with this item.
  isInRange(px, py) {
    return !this.collected && this.distanceTo(px, py) <= this.interactRadius;
  }

  // Returns a short action label for the floating [E] prompt.
  getActionLabel() {
    if (this.type === "note") {
      return "[E] Read " + this.name;
    }
    return "[E] Pick up " + this.name;
  }

  // Draws the floating pixel-art item with a soft pulsing aura on the floor.
  render(ctx, visualTime) {
    if (this.collected) return;

    const bob = Math.sin(visualTime * 3.4 + this.bobPhase) * 3;
    const glowPulse = 0.72 + Math.sin(visualTime * 4.2 + this.bobPhase) * 0.28;
    const glowRadius = 18 + glowPulse * 6;

    ctx.save();

    const glow = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, glowRadius);
    glow.addColorStop(0, ITEM_COLORS[this.type] || "rgba(255, 255, 255, 0.25)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    // Floor contact shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 11, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp pixel-art icon
    const drawX = Math.round(this.x - DRAW_SIZE / 2);
    const drawY = Math.round(this.y - DRAW_SIZE / 2 + bob - 2);
    ctx.drawImage(this.sprite, drawX, drawY, DRAW_SIZE, DRAW_SIZE);

    ctx.restore();
  }

  // Draws the floating [E] interaction badge above darkness when the player is near.
  renderPrompt(ctx, camX, camY) {
    if (this.collected) return;

    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y - camY - 28);
    const label = this.getActionLabel();

    ctx.save();
    ctx.font = 'bold 12px "Courier New", monospace';
    const textWidth = ctx.measureText(label).width;
    const padX = 8;
    const boxW = textWidth + padX * 2;
    const boxH = 22;
    const boxX = Math.round(sx - boxW / 2);
    const boxY = Math.round(sy - boxH / 2);

    ctx.fillStyle = "rgba(8, 10, 16, 0.9)";
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = this.type === "keycard" ? "#5eead4" : "#fbbf24";
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

    ctx.fillStyle = this.type === "keycard" ? "#ccfbf1" : "#fef3c7";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, sx, sy + 1);
    ctx.restore();
  }

  // Helper to convert tile grid coordinates to a centered world coordinate.
  static fromTileConfig(cfg) {
    return new WorldItem({
      ...cfg,
      x: cfg.col * TILE_SIZE + TILE_SIZE / 2,
      y: cfg.row * TILE_SIZE + TILE_SIZE / 2
    });
  }
}
