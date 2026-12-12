// ==========================================================================
// THE LAST NIGHT - LocalStorage Manager (js/storage.js)
// Handles Settings, Saved Game State, and High Score Persistence
// ==========================================================================

const STORAGE_KEYS = {
  SETTINGS: "the_last_night_settings_v1",
  SAVE: "the_last_night_save_v1",
  BEST_SCORE: "the_last_night_best_score_v1"
};

export const DEFAULT_SETTINGS = {
  masterVolume: 0.7,
  musicVolume: 0.6,
  sfxVolume: 0.8,
  crtEnabled: true,
  fogEnabled: true,
  touchControls: false
};

export class StorageManager {
  // Detects if the current browser primarily uses touch input (phones/tablets).
  static isTouchDevice() {
    return (
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia("(pointer: coarse)").matches
    );
  }

  // Loads user settings merged with defaults.
  static loadSettings() {
    const defaults = {
      ...DEFAULT_SETTINGS,
      touchControls: StorageManager.isTouchDevice()
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!raw) return defaults;

      const parsed = JSON.parse(raw);
      return { ...defaults, ...parsed };
    } catch (err) {
      console.warn("StorageManager: Could not load settings, using defaults.", err);
      return defaults;
    }
  }

  // Persists user settings to LocalStorage.
  static saveSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
      return true;
    } catch (err) {
      console.warn("StorageManager: Could not save settings.", err);
      return false;
    }
  }

  // Loads saved game progress or returns null if no save exists.
  static loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SAVE);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      console.warn("StorageManager: Could not read saved game.", err);
      return null;
    }
  }

  // Returns true if a valid saved game exists.
  static hasSave() {
    return StorageManager.loadSave() !== null;
  }

  // Saves current game progress with a timestamp.
  static writeSave(saveData) {
    try {
      const payload = {
        ...saveData,
        savedAt: new Date().toISOString()
      };
      localStorage.setItem(STORAGE_KEYS.SAVE, JSON.stringify(payload));
      return true;
    } catch (err) {
      console.warn("StorageManager: Could not write save data.", err);
      return false;
    }
  }

  // Removes saved game progress without erasing settings or best score.
  static clearSave() {
    try {
      localStorage.removeItem(STORAGE_KEYS.SAVE);
      return true;
    } catch (err) {
      console.warn("StorageManager: Could not clear save data.", err);
      return false;
    }
  }

  // Loads the player's highest recorded score.
  static loadBestScore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.BEST_SCORE);
      const parsed = Number.parseInt(raw, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch (err) {
      return 0;
    }
  }

  // Updates the stored best score only if the new score is higher.
  static saveBestScore(score) {
    const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
    const currentBest = StorageManager.loadBestScore();
    if (cleanScore <= currentBest) {
      return currentBest;
    }

    try {
      localStorage.setItem(STORAGE_KEYS.BEST_SCORE, String(cleanScore));
    } catch (err) {
      console.warn("StorageManager: Could not save best score.", err);
    }
    return cleanScore;
  }
}
