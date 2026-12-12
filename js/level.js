// ==========================================================================
// THE LAST NIGHT - Pixel-Art Environment & Level Manager (js/level.js)
// Phase 7: Multi-Level Loader, Basement/Lab Tilesets & Multi-Key Exit Doors
// ==========================================================================

import { TILE_SIZE } from "./player.js";
import { TILES, LEVEL_DEFINITIONS, TOTAL_LEVELS } from "./levels/levelData.js";

export { TILES, LEVEL_DEFINITIONS, TOTAL_LEVELS };

const BASE_TILE = 16;

// Tiles that block movement
export const SOLID_TILES = new Set([
  TILES.VOID,
  TILES.WALL_BRICK,
  TILES.TABLE,
  TILES.CRATE,
  TILES.LOCKED_DOOR,
  TILES.SHELF,
  TILES.BED,
  TILES.LAB_CONSOLE
]);

// Tall structural tiles that block flashlight rays and cast dynamic shadows
export const OPAQUE_TILES = new Set([
  TILES.VOID,
  TILES.WALL_BRICK,
  TILES.LOCKED_DOOR
]);

// ==========================================================================
// PROCEDURAL 16x16 PIXEL-ART TILESET GENERATOR
// ==========================================================================
class TilesetBuilder {
  static createTile(drawFn) {
    const canvas = document.createElement("canvas");
    canvas.width = BASE_TILE;
    canvas.height = BASE_TILE;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx);
    return canvas;
  }

  static build() {
    const tiles = {};

    // 1. Cracked Concrete Floor
    tiles[TILES.FLOOR_CONCRETE] = this.createTile((ctx) => {
      ctx.fillStyle = "#1b2028";
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = "#151920";
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillStyle = "#242a35";
      ctx.fillRect(2, 3, 2, 1);
      ctx.fillRect(11, 10, 2, 1);
      ctx.fillRect(5, 12, 1, 1);
      ctx.fillStyle = "#11141a";
      ctx.fillRect(6, 5, 1, 3);
      ctx.fillRect(7, 7, 2, 1);
    });

    // 2. Aged Wooden Floorboards
    tiles[TILES.FLOOR_WOOD] = this.createTile((ctx) => {
      ctx.fillStyle = "#2b2019";
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = "#1d1510";
      ctx.fillRect(0, 3, 16, 1);
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(5, 0, 1, 4);
      ctx.fillRect(11, 4, 1, 4);
      ctx.fillRect(3, 8, 1, 4);
      ctx.fillRect(10, 12, 1, 4);
      ctx.fillStyle = "#36281f";
      ctx.fillRect(1, 1, 3, 1);
      ctx.fillRect(6, 5, 4, 1);
      ctx.fillRect(7, 9, 5, 1);
      ctx.fillRect(2, 13, 4, 1);
    });

    // 3. Faded Crimson Hallway Carpet
    tiles[TILES.FLOOR_CARPET] = this.createTile((ctx) => {
      ctx.fillStyle = "#2d1318";
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = "#3a1920";
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = "#220e12";
      ctx.fillRect(3, 3, 2, 2);
      ctx.fillRect(11, 3, 2, 2);
      ctx.fillRect(3, 11, 2, 2);
      ctx.fillRect(11, 11, 2, 2);
      ctx.fillStyle = "#4b2029";
      ctx.fillRect(7, 7, 2, 2);
    });

    // 4. Deteriorated Masonry Brick Wall (Top Cap + Front Face)
    tiles[TILES.WALL_BRICK] = this.createTile((ctx) => {
      ctx.fillStyle = "#0b0d12";
      ctx.fillRect(0, 0, 16, 5);
      ctx.fillStyle = "#191e28";
      ctx.fillRect(0, 5, 16, 1);
      ctx.fillStyle = "#2c3340";
      ctx.fillRect(0, 6, 16, 10);
      ctx.fillStyle = "#343c4c";
      ctx.fillRect(1, 6, 4, 2);
      ctx.fillRect(9, 10, 4, 2);
      ctx.fillStyle = "#141820";
      ctx.fillRect(0, 9, 16, 1);
      ctx.fillRect(0, 13, 16, 1);
      ctx.fillRect(5, 6, 1, 3);
      ctx.fillRect(12, 6, 1, 3);
      ctx.fillRect(8, 10, 1, 3);
      ctx.fillRect(2, 14, 1, 2);
      ctx.fillRect(10, 14, 1, 2);
      ctx.fillStyle = "#1f2e25";
      ctx.fillRect(12, 10, 3, 3);
    });

    // 5. Open Doorway Floor Threshold
    tiles[TILES.OPEN_DOOR] = this.createTile((ctx) => {
      ctx.drawImage(tiles[TILES.FLOOR_CONCRETE], 0, 0);
      ctx.fillStyle = "#333c4a";
      ctx.fillRect(0, 0, 2, 16);
      ctx.fillRect(14, 0, 2, 16);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(14, 7, 2, 2);
      ctx.fillStyle = "rgba(34, 197, 94, 0.2)";
      ctx.fillRect(2, 2, 12, 12);
    });

    // 6. Abandoned Wooden Desk / Table
    tiles[TILES.TABLE] = this.createTile((ctx) => {
      ctx.drawImage(tiles[TILES.FLOOR_WOOD], 0, 0);
      ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
      ctx.fillRect(1, 12, 14, 3);
      ctx.fillStyle = "#4d3625";
      ctx.fillRect(1, 2, 14, 9);
      ctx.fillStyle = "#614530";
      ctx.fillRect(2, 3, 12, 2);
      ctx.fillStyle = "#332216";
      ctx.fillRect(1, 10, 14, 2);
      ctx.fillRect(2, 11, 2, 3);
      ctx.fillRect(12, 11, 2, 3);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(4, 5, 3, 3);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(5, 6, 1, 1);
    });

    // 7. Heavy Wooden Storage Crate
    tiles[TILES.CRATE] = this.createTile((ctx) => {
      ctx.drawImage(tiles[TILES.FLOOR_CONCRETE], 0, 0);
      ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
      ctx.fillRect(2, 13, 12, 2);
      ctx.fillStyle = "#4a3827";
      ctx.fillRect(2, 2, 12, 11);
      ctx.fillStyle = "#2c2015";
      ctx.fillRect(2, 2, 12, 1);
      ctx.fillRect(2, 12, 12, 1);
      ctx.fillRect(2, 2, 1, 11);
      ctx.fillRect(13, 2, 1, 11);
      ctx.fillStyle = "#5f4933";
      for (let i = 0; i < 8; i++) {
        ctx.fillRect(4 + i, 4 + i, 1, 1);
      }
    });

    // 8. Heavy Locked Steel Door
    tiles[TILES.LOCKED_DOOR] = this.createTile((ctx) => {
      ctx.fillStyle = "#191f29";
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = "#333c4b";
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = "#1c222e";
      ctx.fillRect(2, 2, 12, 5);
      ctx.fillRect(2, 9, 12, 5);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(3, 7, 3, 1);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(11, 7, 2, 2);
    });

    // 9. Dried Bloodstain on Concrete
    tiles[TILES.BLOOD_STAIN] = this.createTile((ctx) => {
      ctx.drawImage(tiles[TILES.FLOOR_CONCRETE], 0, 0);
      ctx.fillStyle = "#4a0c11";
      ctx.fillRect(4, 5, 7, 5);
      ctx.fillRect(6, 4, 4, 7);
      ctx.fillStyle = "#6e131a";
      ctx.fillRect(5, 6, 4, 3);
      ctx.fillRect(11, 9, 2, 2);
      ctx.fillRect(3, 11, 1, 1);
    });

    // 10. Tall Wooden Bookshelf
    tiles[TILES.SHELF] = this.createTile((ctx) => {
      ctx.drawImage(tiles[TILES.FLOOR_WOOD], 0, 0);
      ctx.fillStyle = "#261a12";
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = "#3c2a1e";
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = "#1c130d";
      ctx.fillRect(2, 6, 12, 1);
      ctx.fillRect(2, 10, 12, 1);
      ctx.fillStyle = "#7f1d1d";
      ctx.fillRect(3, 3, 2, 3);
      ctx.fillStyle = "#334155";
      ctx.fillRect(6, 3, 2, 3);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(10, 3, 2, 3);
      ctx.fillStyle = "#1e3a3a";
      ctx.fillRect(4, 7, 3, 3);
      ctx.fillStyle = "#52525b";
      ctx.fillRect(9, 7, 2, 3);
    });

    // 11. Rusted Abandoned Bed
    tiles[TILES.BED] = this.createTile((ctx) => {
      ctx.drawImage(tiles[TILES.FLOOR_WOOD], 0, 0);
      ctx.fillStyle = "#374151";
      ctx.fillRect(2, 1, 12, 14);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(3, 2, 10, 12);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(4, 3, 8, 3);
      ctx.fillStyle = "#3f2e36";
      ctx.fillRect(3, 7, 10, 7);
      ctx.fillStyle = "#2c1e25";
      ctx.fillRect(3, 11, 10, 3);
    });

    // 12. Murky Flooded Basement Water (walkable shallow puddle)
    tiles[TILES.FLOOR_WATER] = this.createTile((ctx) => {
      ctx.fillStyle = "#0e222e";
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = "#143142";
      ctx.fillRect(1, 1, 14, 14);
      // Subtle surface water ripples
      ctx.fillStyle = "#214b63";
      ctx.fillRect(2, 4, 5, 1);
      ctx.fillRect(9, 9, 5, 1);
      ctx.fillRect(4, 13, 4, 1);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(3, 4, 2, 1);
      ctx.fillRect(10, 9, 2, 1);
    });

    // 13. Cold Sterile Underground Lab Floor
    tiles[TILES.FLOOR_LAB] = this.createTile((ctx) => {
      ctx.fillStyle = "#1c282d";
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = "#233238";
      ctx.fillRect(1, 1, 6, 6);
      ctx.fillRect(9, 9, 6, 6);
      ctx.fillStyle = "#141d21";
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(7, 0, 1, 16);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(15, 0, 1, 16);
    });

    // 14. Laboratory Computer Console (solid obstacle)
    tiles[TILES.LAB_CONSOLE] = this.createTile((ctx) => {
      ctx.drawImage(tiles[TILES.FLOOR_LAB], 0, 0);
      ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
      ctx.fillRect(1, 12, 14, 3);
      // Steel chassis
      ctx.fillStyle = "#334155";
      ctx.fillRect(1, 2, 14, 10);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(2, 3, 12, 8);
      // Glowing cyan data screen + status LEDs
      ctx.fillStyle = "#0d9488";
      ctx.fillRect(3, 4, 6, 4);
      ctx.fillStyle = "#5eead4";
      ctx.fillRect(4, 5, 3, 1);
      ctx.fillRect(4, 7, 4, 1);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(11, 4, 2, 2);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(11, 7, 2, 1);
      // Keyboard deck
      ctx.fillStyle = "#64748b";
      ctx.fillRect(3, 9, 10, 2);
    });

    return tiles;
  }
}

// ==========================================================================
// LEVEL MANAGER CLASS
// ==========================================================================
export class Level {
  constructor(levelId = 1) {
    this.tileset = TilesetBuilder.build();
    this.id = 1;
    this.name = "";
    this.subtitle = "";
    this.objective = "";
    this.ambientDarkness = 0.94;
    this.fogColor = "rgba(130, 148, 170, 0.065)";
    this.batteryDrainRate = 2.4;
    this.grid = [];
    this.cols = 0;
    this.rows = 0;
    this.width = 0;
    this.height = 0;
    this.spawnX = 0;
    this.spawnY = 0;
    this.lights = [];
    this.monsterConfigs = [];
    this.itemConfigs = [];
    this.exitDoor = null;

    this.load(levelId);
  }

  // Loads a level definition by ID, converting tile spawns to world pixel coords.
  load(levelId) {
    const def = LEVEL_DEFINITIONS[levelId] || LEVEL_DEFINITIONS[1];
    this.id = def.id;
    this.name = def.name;
    this.subtitle = def.subtitle || "";
    this.objective = def.objective;
    this.ambientDarkness = def.ambientDarkness;
    this.fogColor = def.fogColor;
    this.batteryDrainRate = typeof def.batteryDrainRate === "number" ? def.batteryDrainRate : 2.4;
    this.grid = def.map.map((row) => [...row]);
    this.rows = this.grid.length;
    this.cols = this.grid[0].length;
    this.width = this.cols * TILE_SIZE;
    this.height = this.rows * TILE_SIZE;
    this.spawnX = def.spawn.col * TILE_SIZE + TILE_SIZE / 2;
    this.spawnY = def.spawn.row * TILE_SIZE + TILE_SIZE / 2;

    this.lights = (def.lights || []).map((light) => ({
      id: light.id || null,
      x: light.col * TILE_SIZE,
      y: light.row * TILE_SIZE,
      radius: light.radius,
      color: light.color,
      flickerSpeed: light.flickerSpeed
    }));

    this.monsterConfigs = (def.monsters || []).map((m) => ({
      id: m.id,
      variant: m.variant,
      x: m.col * TILE_SIZE + TILE_SIZE / 2,
      y: m.row * TILE_SIZE + TILE_SIZE / 2,
      waypoints: (m.waypoints || []).map((wp) => ({
        x: wp.col * TILE_SIZE + TILE_SIZE / 2,
        y: wp.row * TILE_SIZE + TILE_SIZE / 2
      }))
    }));

    this.itemConfigs = (def.items || []).map((item) => ({ ...item }));

    if (def.exitDoor) {
      const reqList = Array.isArray(def.exitDoor.requiredKeys)
        ? def.exitDoor.requiredKeys.map((k) => ({ id: k.id, name: k.name }))
        : [];

      this.exitDoor = {
        requiredKeys: reqList,
        // Backward-compatible shortcuts for single-key references
        requiredKeyId: reqList[0] ? reqList[0].id : null,
        requiredKeyName: reqList.map((k) => k.name).join(" + "),
        tiles: def.exitDoor.tiles.map((t) => ({ col: t.col, row: t.row })),
        unlocked: false
      };
    } else {
      this.exitDoor = null;
    }
  }

  getTile(col, row) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return TILES.VOID;
    }
    return this.grid[row][col];
  }

  setTile(col, row, tileId) {
    if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
      this.grid[row][col] = tileId;
    }
  }

  isSolidTile(col, row) {
    return SOLID_TILES.has(this.getTile(col, row));
  }

  isOpaqueTile(col, row) {
    return OPAQUE_TILES.has(this.getTile(col, row));
  }

  // Returns true if the given grid cell belongs to this level's exit door.
  isExitDoorTile(col, row) {
    if (!this.exitDoor) return false;
    return this.exitDoor.tiles.some((t) => t.col === col && t.row === row);
  }

  // Returns an array of required key/fuse objects missing from the player's inventory.
  getMissingKeys(inventory = []) {
    if (!this.exitDoor || !Array.isArray(this.exitDoor.requiredKeys)) return [];
    const heldIds = new Set(
      inventory
        .filter((item) => typeof item === "object" && item !== null && item.id)
        .map((item) => item.id)
    );
    return this.exitDoor.requiredKeys.filter((req) => !heldIds.has(req.id));
  }

  // Returns true if the player holds every key/fuse needed to unlock the exit door.
  hasAllExitKeys(inventory = []) {
    return this.getMissingKeys(inventory).length === 0;
  }

  // Unlocks the exit door, making its tiles walkable and switching its light green.
  unlockExitDoor() {
    if (!this.exitDoor || this.exitDoor.unlocked) return false;
    this.exitDoor.unlocked = true;

    for (const tile of this.exitDoor.tiles) {
      this.setTile(tile.col, tile.row, TILES.OPEN_DOOR);
    }

    const exitLight = this.lights.find((l) => l.id === "exit_light");
    if (exitLight) {
      exitLight.color = "rgba(74, 222, 128, 0.24)";
    }

    return true;
  }

  // Returns true once the exit door is unlocked and the player steps onto it.
  isPlayerOnOpenExit(x, y) {
    if (!this.exitDoor || !this.exitDoor.unlocked) return false;
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);
    return this.isExitDoorTile(col, row);
  }

  // Returns the floor surface type for realistic footsteps.
  getSurfaceAt(x, y) {
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);
    const tile = this.getTile(col, row);
    if (tile === TILES.FLOOR_WOOD) return "wood";
    if (tile === TILES.FLOOR_WATER) return "water";
    return "concrete";
  }

  // Renders visible pixel-art tiles and soft 2.5D shadows south of walls.
  render(ctx, cameraX, cameraY, viewWidth, viewHeight) {
    const startCol = Math.max(0, Math.floor(cameraX / TILE_SIZE) - 1);
    const endCol = Math.min(this.cols - 1, Math.ceil((cameraX + viewWidth) / TILE_SIZE) + 1);
    const startRow = Math.max(0, Math.floor(cameraY / TILE_SIZE) - 1);
    const endRow = Math.min(this.rows - 1, Math.ceil((cameraY + viewHeight) / TILE_SIZE) + 1);

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const tileId = this.grid[r][c];
        const tileCanvas = this.tileset[tileId];
        const drawX = c * TILE_SIZE;
        const drawY = r * TILE_SIZE;

        if (tileCanvas) {
          ctx.drawImage(tileCanvas, drawX, drawY, TILE_SIZE, TILE_SIZE);
        }

        // Contact drop shadow on floor tiles directly south of an opaque wall
        if (!OPAQUE_TILES.has(tileId) && r > 0 && OPAQUE_TILES.has(this.grid[r - 1][c])) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
          ctx.fillRect(drawX, drawY, TILE_SIZE, 10);
        }
      }
    }
  }
}
