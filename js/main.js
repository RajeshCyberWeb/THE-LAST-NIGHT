// ==========================================================================
// THE LAST NIGHT - Application Entry Point & UI Controller (js/main.js)
// Phase 7: Auto-Checkpoints, Menu, HUD, Pause, Lore Notes & End Screens
// ==========================================================================

import { StorageManager } from "./storage.js";
import { AudioManager } from "./audio.js";
import { Game } from "./game.js";

// Formats elapsed seconds into MM:SS for the survival timer.
function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = String(Math.floor(safeSeconds / 60)).padStart(2, "0");
  const secs = String(safeSeconds % 60).padStart(2, "0");
  return mins + ":" + secs;
}

function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    console.error("Fatal Error: #game-canvas element not found in index.html.");
    return;
  }

  // Collect all UI DOM references
  const ui = {
    damageOverlay: document.getElementById("damage-overlay"),
    crtOverlay: document.getElementById("crt-overlay"),
    mainMenu: document.getElementById("main-menu"),
    gameHud: document.getElementById("game-hud"),
    pauseMenu: document.getElementById("pause-menu"),
    pauseFeedback: document.getElementById("pause-feedback"),

    // Main menu controls & status
    btnNewGame: document.getElementById("btn-new-game"),
    btnContinue: document.getElementById("btn-continue"),
    btnSettings: document.getElementById("btn-settings"),
    btnHowToPlay: document.getElementById("btn-how-to-play"),
    btnCredits: document.getElementById("btn-credits"),
    saveStatusText: document.getElementById("save-status-text"),
    menuBestScore: document.getElementById("menu-best-score"),

    // HUD elements
    hudLevel: document.getElementById("hud-level"),
    hudObjective: document.getElementById("hud-objective"),
    hudHealthText: document.getElementById("hud-health-text"),
    hudHealthBar: document.getElementById("hud-health-bar"),
    hudFlashlightState: document.getElementById("hud-flashlight-state"),
    hudBatteryText: document.getElementById("hud-battery-text"),
    hudBatteryBar: document.getElementById("hud-battery-bar"),
    hudTimer: document.getElementById("hud-timer"),
    hudScore: document.getElementById("hud-score"),
    hudMessage: document.getElementById("hud-message"),
    hudInventory: document.getElementById("hud-inventory"),
    btnHudPause: document.getElementById("btn-hud-pause"),

    // Mobile controls
    mobileControls: document.getElementById("mobile-controls"),
    touchInteract: document.getElementById("touch-interact"),
    touchFlashlight: document.getElementById("touch-flashlight"),

    // Pause menu buttons
    btnResume: document.getElementById("btn-resume"),
    btnSaveGame: document.getElementById("btn-save-game"),
    btnPauseSettings: document.getElementById("btn-pause-settings"),
    btnReturnMenu: document.getElementById("btn-return-menu"),

    // Game Over screen elements
    gameoverScreen: document.getElementById("gameover-screen"),
    gameoverReason: document.getElementById("gameover-reason"),
    gameoverLevel: document.getElementById("gameover-level"),
    gameoverTime: document.getElementById("gameover-time"),
    gameoverScore: document.getElementById("gameover-score"),
    gameoverBest: document.getElementById("gameover-best"),
    btnRetryLevel: document.getElementById("btn-retry-level"),
    btnGameoverNew: document.getElementById("btn-gameover-new"),
    btnGameoverMenu: document.getElementById("btn-gameover-menu"),

    // Victory screen elements
    victoryScreen: document.getElementById("victory-screen"),
    victoryTime: document.getElementById("victory-time"),
    victoryScore: document.getElementById("victory-score"),
    victoryBest: document.getElementById("victory-best"),
    btnVictoryReplay: document.getElementById("btn-victory-replay"),
    btnVictoryMenu: document.getElementById("btn-victory-menu"),

    // Lore Note Reader modal elements
    modalNote: document.getElementById("modal-note"),
    noteEyebrow: document.getElementById("note-eyebrow"),
    noteTitle: document.getElementById("note-title"),
    noteBody: document.getElementById("note-body"),

    // Modals
    modalSettings: document.getElementById("modal-settings"),
    modalHowToPlay: document.getElementById("modal-how-to-play"),
    modalCredits: document.getElementById("modal-credits"),

    // Settings inputs & labels
    settingMasterVol: document.getElementById("setting-master-vol"),
    settingMusicVol: document.getElementById("setting-music-vol"),
    settingSfxVol: document.getElementById("setting-sfx-vol"),
    valMasterVol: document.getElementById("val-master-vol"),
    valMusicVol: document.getElementById("val-music-vol"),
    valSfxVol: document.getElementById("val-sfx-vol"),
    settingCrt: document.getElementById("setting-crt"),
    settingFog: document.getElementById("setting-fog"),
    settingTouch: document.getElementById("setting-touch"),
    btnClearSave: document.getElementById("btn-clear-save")
  };

  const modals = [ui.modalSettings, ui.modalHowToPlay, ui.modalCredits, ui.modalNote];

  // Load persisted settings and create Audio + Game instances
  let settings = StorageManager.loadSettings();
  const audio = new AudioManager(settings);

  // Start ambient horror sound on the very first user click or key press
  let audioInitialized = false;
  function unlockMenuAudio() {
    if (audioInitialized) return;
    audioInitialized = true;
    audio.startAmbience();
  }
  window.addEventListener("pointerdown", unlockMenuAudio, { once: true });
  window.addEventListener("keydown", unlockMenuAudio, { once: true });

  // Updates screen visibility when Game changes modes
  function handleModeChange(mode) {
    if (mode === "menu") {
      ui.mainMenu.classList.remove("hidden");
      ui.mainMenu.classList.add("active");
      ui.gameHud.classList.remove("active");
      ui.gameHud.classList.add("hidden");
      ui.pauseMenu.classList.add("hidden");
      ui.gameoverScreen.classList.add("hidden");
      ui.victoryScreen.classList.add("hidden");
      if (ui.modalNote) ui.modalNote.classList.add("hidden");
      refreshMenuSaveStatus();
    } else if (mode === "playing") {
      ui.mainMenu.classList.remove("active");
      ui.mainMenu.classList.add("hidden");
      ui.gameHud.classList.remove("hidden");
      ui.gameHud.classList.add("active");
      ui.pauseMenu.classList.add("hidden");
      ui.gameoverScreen.classList.add("hidden");
      ui.victoryScreen.classList.add("hidden");
      if (ui.modalNote) ui.modalNote.classList.add("hidden");
      ui.pauseFeedback.textContent = "";
    } else if (mode === "paused") {
      ui.pauseMenu.classList.remove("hidden");
      ui.pauseFeedback.textContent = "";
    } else if (mode === "gameover") {
      ui.pauseMenu.classList.add("hidden");
      if (ui.modalNote) ui.modalNote.classList.add("hidden");
      ui.gameoverScreen.classList.remove("hidden");
    } else if (mode === "victory") {
      ui.pauseMenu.classList.add("hidden");
      if (ui.modalNote) ui.modalNote.classList.add("hidden");
      ui.victoryScreen.classList.remove("hidden");
    }
  }

  // Syncs live gameplay stats to the HUD DOM
  function handleHudUpdate(state) {
    const health = Math.max(0, Math.min(100, Math.round(state.health)));
    const battery = Math.max(0, Math.min(100, Math.round(state.battery)));

    ui.hudLevel.textContent = state.levelName;
    ui.hudObjective.textContent = state.objective;

    ui.hudHealthText.textContent = health + "%";
    ui.hudHealthBar.style.width = health + "%";

    ui.hudBatteryText.textContent = battery + "%";
    ui.hudBatteryBar.style.width = battery + "%";
    ui.hudBatteryBar.classList.toggle("low", battery <= 25);

    ui.hudFlashlightState.textContent = state.flashlightOn ? "ON" : "OFF";
    ui.hudFlashlightState.className = state.flashlightOn ? "badge-on" : "badge-off";

    ui.hudTimer.textContent = formatTime(state.survivalTime);
    ui.hudScore.textContent = String(state.score);

    // Render inventory slots cleanly
    ui.hudInventory.innerHTML = "";
    if (!state.inventory || state.inventory.length === 0) {
      const emptyTag = document.createElement("span");
      emptyTag.className = "inv-empty";
      emptyTag.textContent = "Empty";
      ui.hudInventory.appendChild(emptyTag);
    } else {
      for (const item of state.inventory) {
        const badge = document.createElement("span");
        badge.className = "inv-item";
        badge.textContent = typeof item === "string" ? item : item.name;
        ui.hudInventory.appendChild(badge);
      }
    }
  }

  // Displays or clears the center atmospheric HUD banner
  function handleHudMessage(text) {
    if (text) {
      ui.hudMessage.textContent = text;
      ui.hudMessage.classList.remove("hidden");
    } else {
      ui.hudMessage.textContent = "";
      ui.hudMessage.classList.add("hidden");
    }
  }

  // Controls the crimson peripheral damage/low-health overlay opacity
  function handleDamageEffect(opacity) {
    if (ui.damageOverlay) {
      ui.damageOverlay.style.opacity = String(opacity);
    }
  }

  // Opens the Lore Note Reader modal with the recovered document text
  function handleOpenNote(note) {
    if (!ui.modalNote) return;
    ui.noteEyebrow.textContent = "RECOVERED DOCUMENT // " + (note.name || "NOTE").toUpperCase();
    ui.noteTitle.textContent = note.title || note.name || "DOCUMENT";
    ui.noteBody.textContent = note.body || "";
    openModal(ui.modalNote);
  }

  // Saves checkpoint automatically when entering a new floor
  function handleAutoSave(snapshot) {
    StorageManager.writeSave(snapshot);
    StorageManager.saveBestScore(snapshot.score);
    refreshMenuSaveStatus();
  }

  // Populates Game Over statistics and persists Best Score
  function handleGameOver(summary) {
    const bestScore = StorageManager.saveBestScore(summary.score);
    ui.gameoverReason.textContent = summary.reason || "The darkness claimed another soul.";
    ui.gameoverLevel.textContent = String(summary.level);
    ui.gameoverTime.textContent = formatTime(summary.survivalTime);
    ui.gameoverScore.textContent = String(summary.score);
    ui.gameoverBest.textContent = String(bestScore);
    refreshMenuSaveStatus();
  }

  // Populates Victory statistics, persists Best Score, and clears the finished run save
  function handleVictory(summary) {
    const bestScore = StorageManager.saveBestScore(summary.score);
    StorageManager.clearSave();
    ui.victoryTime.textContent = formatTime(summary.survivalTime);
    ui.victoryScore.textContent = String(summary.score);
    ui.victoryBest.textContent = String(bestScore);
    refreshMenuSaveStatus();
  }

  // Create and start the core engine
  const game = new Game(canvas, audio, settings, {
    onModeChange: handleModeChange,
    onHudUpdate: handleHudUpdate,
    onMessage: handleHudMessage,
    onDamageEffect: handleDamageEffect,
    onOpenNote: handleOpenNote,
    onAutoSave: handleAutoSave,
    onGameOver: handleGameOver,
    onVictory: handleVictory
  });

  // Applies visual/interface settings to the DOM and engine
  function applyVisualSettings() {
    ui.crtOverlay.classList.toggle("disabled", !settings.crtEnabled);
    ui.mobileControls.classList.toggle("hidden", !settings.touchControls);
    game.applySettings(settings);
  }

  // Syncs Settings modal inputs with the current settings object
  function syncSettingsUI() {
    const masterPct = Math.round(settings.masterVolume * 100);
    const musicPct = Math.round(settings.musicVolume * 100);
    const sfxPct = Math.round(settings.sfxVolume * 100);

    ui.settingMasterVol.value = String(masterPct);
    ui.settingMusicVol.value = String(musicPct);
    ui.settingSfxVol.value = String(sfxPct);

    ui.valMasterVol.textContent = masterPct + "%";
    ui.valMusicVol.textContent = musicPct + "%";
    ui.valSfxVol.textContent = sfxPct + "%";

    ui.settingCrt.checked = Boolean(settings.crtEnabled);
    ui.settingFog.checked = Boolean(settings.fogEnabled);
    ui.settingTouch.checked = Boolean(settings.touchControls);

    applyVisualSettings();
  }

  // Updates the Main Menu Continue button, save badge, and best score
  function refreshMenuSaveStatus() {
    const save = StorageManager.loadSave();
    const bestScore = StorageManager.loadBestScore();

    ui.menuBestScore.textContent = "BEST SCORE: " + bestScore;

    if (save) {
      ui.btnContinue.disabled = false;
      ui.btnContinue.title = "Continue from Level " + save.level;
      ui.saveStatusText.textContent = "SAVE FOUND // LEVEL " + save.level;
    } else {
      ui.btnContinue.disabled = true;
      ui.btnContinue.title = "No saved progress found";
      ui.saveStatusText.textContent = "NO SAVE DATA";
    }
  }

  // Modal helpers (resumes game automatically when closing a Lore Note)
  function openModal(modalEl) {
    if (modalEl) modalEl.classList.remove("hidden");
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.add("hidden");
    if (modalEl === ui.modalNote && game.mode === "reading") {
      game.closeNote();
    }
  }

  function getOpenModal() {
    return modals.find((m) => m && !m.classList.contains("hidden")) || null;
  }

  // Add subtle hover sound to all enabled UI buttons
  document.querySelectorAll(".ui-btn, .hud-pause-btn").forEach((btn) => {
    btn.addEventListener("mouseenter", () => {
      if (!btn.disabled) audio.playUiHover();
    });
  });

  // ------------------------------------------------------------------------
  // MAIN MENU BUTTONS
  // ------------------------------------------------------------------------
  ui.btnNewGame.addEventListener("click", () => {
    audio.playUiClick();
    game.startNewGame();
  });

  ui.btnContinue.addEventListener("click", () => {
    audio.playUiClick();
    const save = StorageManager.loadSave();
    if (save) {
      game.continueFromSave(save);
    } else {
      refreshMenuSaveStatus();
    }
  });

  ui.btnSettings.addEventListener("click", () => {
    audio.playUiClick();
    openModal(ui.modalSettings);
  });

  ui.btnHowToPlay.addEventListener("click", () => {
    audio.playUiClick();
    openModal(ui.modalHowToPlay);
  });

  ui.btnCredits.addEventListener("click", () => {
    audio.playUiClick();
    openModal(ui.modalCredits);
  });

  // ------------------------------------------------------------------------
  // PAUSE MENU & HUD BUTTONS
  // ------------------------------------------------------------------------
  ui.btnHudPause.addEventListener("click", () => {
    audio.playUiClick();
    game.togglePause();
  });

  ui.btnResume.addEventListener("click", () => {
    audio.playUiClick();
    game.resumeGame();
  });

  ui.btnSaveGame.addEventListener("click", () => {
    audio.playUiClick();
    const snapshot = game.getSaveSnapshot();
    const saved = StorageManager.writeSave(snapshot);
    StorageManager.saveBestScore(snapshot.score);
    refreshMenuSaveStatus();
    ui.pauseFeedback.textContent = saved
      ? "Progress saved to LocalStorage."
      : "Could not save in this browser mode.";
  });

  ui.btnPauseSettings.addEventListener("click", () => {
    audio.playUiClick();
    openModal(ui.modalSettings);
  });

  ui.btnReturnMenu.addEventListener("click", () => {
    audio.playUiClick();
    game.returnToMenu();
  });

  // ------------------------------------------------------------------------
  // GAME OVER & VICTORY BUTTONS
  // ------------------------------------------------------------------------
  ui.btnRetryLevel.addEventListener("click", () => {
    audio.playUiClick();
    game.retryCurrentLevel();
  });

  ui.btnGameoverNew.addEventListener("click", () => {
    audio.playUiClick();
    game.startNewGame();
  });

  ui.btnGameoverMenu.addEventListener("click", () => {
    audio.playUiClick();
    game.returnToMenu();
  });

  ui.btnVictoryReplay.addEventListener("click", () => {
    audio.playUiClick();
    game.startNewGame();
  });

  ui.btnVictoryMenu.addEventListener("click", () => {
    audio.playUiClick();
    game.returnToMenu();
  });

  // ------------------------------------------------------------------------
  // MODAL CLOSE HANDLERS (Buttons & Backdrop Click)
  // ------------------------------------------------------------------------
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playUiClick();
      const targetId = btn.getAttribute("data-close");
      closeModal(document.getElementById(targetId));
    });
  });

  modals.forEach((modalEl) => {
    if (!modalEl) return;
    modalEl.addEventListener("click", (event) => {
      if (event.target === modalEl) {
        audio.playUiClick();
        closeModal(modalEl);
      }
    });
  });

  // ------------------------------------------------------------------------
  // SETTINGS LISTENERS (Persisted immediately to LocalStorage)
  // ------------------------------------------------------------------------
  function handleVolumeChange() {
    settings.masterVolume = Number(ui.settingMasterVol.value) / 100;
    settings.musicVolume = Number(ui.settingMusicVol.value) / 100;
    settings.sfxVolume = Number(ui.settingSfxVol.value) / 100;
    syncSettingsUI();
    StorageManager.saveSettings(settings);
  }

  ui.settingMasterVol.addEventListener("input", handleVolumeChange);
  ui.settingMusicVol.addEventListener("input", handleVolumeChange);
  ui.settingSfxVol.addEventListener("input", handleVolumeChange);

  ui.settingCrt.addEventListener("change", () => {
    audio.playUiClick();
    settings.crtEnabled = ui.settingCrt.checked;
    applyVisualSettings();
    StorageManager.saveSettings(settings);
  });

  ui.settingFog.addEventListener("change", () => {
    audio.playUiClick();
    settings.fogEnabled = ui.settingFog.checked;
    applyVisualSettings();
    StorageManager.saveSettings(settings);
  });

  ui.settingTouch.addEventListener("change", () => {
    audio.playUiClick();
    settings.touchControls = ui.settingTouch.checked;
    applyVisualSettings();
    StorageManager.saveSettings(settings);
  });

  ui.btnClearSave.addEventListener("click", () => {
    audio.playUiClick();
    StorageManager.clearSave();
    refreshMenuSaveStatus();
    ui.btnClearSave.textContent = "Cleared!";
    setTimeout(() => {
      ui.btnClearSave.textContent = "Clear Save";
    }, 1400);
  });

  // ------------------------------------------------------------------------
  // KEYBOARD CONTROLS (WASD, Arrows, E, F, ESC)
  // ------------------------------------------------------------------------
  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }

    if (event.code === "Escape") {
      const activeModal = getOpenModal();
      if (activeModal) {
        audio.playUiClick();
        closeModal(activeModal);
        return;
      }
      if (game.mode === "playing" || game.mode === "paused") {
        audio.playUiClick();
        game.togglePause();
      }
      return;
    }

    // Allow pressing E to close an open Lore Note and resume playing
    if (game.mode === "reading") {
      if (event.code === "KeyE" && !event.repeat && ui.modalNote) {
        audio.playUiClick();
        closeModal(ui.modalNote);
      }
      return;
    }

    if (game.mode !== "playing") return;

    switch (event.code) {
      case "KeyW":
      case "ArrowUp":
        game.setInputDirection("up", true);
        break;
      case "KeyS":
      case "ArrowDown":
        game.setInputDirection("down", true);
        break;
      case "KeyA":
      case "ArrowLeft":
        game.setInputDirection("left", true);
        break;
      case "KeyD":
      case "ArrowRight":
        game.setInputDirection("right", true);
        break;
      case "KeyF":
        if (!event.repeat) game.toggleFlashlight();
        break;
      case "KeyE":
        if (!event.repeat) game.triggerInteract();
        break;
    }
  });

  window.addEventListener("keyup", (event) => {
    switch (event.code) {
      case "KeyW":
      case "ArrowUp":
        game.setInputDirection("up", false);
        break;
      case "KeyS":
      case "ArrowDown":
        game.setInputDirection("down", false);
        break;
      case "KeyA":
      case "ArrowLeft":
        game.setInputDirection("left", false);
        break;
      case "KeyD":
      case "ArrowRight":
        game.setInputDirection("right", false);
        break;
    }
  });

  window.addEventListener("blur", () => {
    game.clearInput();
  });

  // ------------------------------------------------------------------------
  // MOBILE TOUCH CONTROLS
  // ------------------------------------------------------------------------
  document.querySelectorAll(".touch-btn[data-dir]").forEach((btn) => {
    const dir = btn.getAttribute("data-dir");

    const press = (e) => {
      e.preventDefault();
      btn.classList.add("pressed");
      game.setInputDirection(dir, true);
    };

    const release = (e) => {
      e.preventDefault();
      btn.classList.remove("pressed");
      game.setInputDirection(dir, false);
    };

    btn.addEventListener("touchstart", press, { passive: false });
    btn.addEventListener("touchend", release, { passive: false });
    btn.addEventListener("touchcancel", release, { passive: false });
    btn.addEventListener("mousedown", press);
    btn.addEventListener("mouseup", release);
    btn.addEventListener("mouseleave", release);
  });

  ui.touchInteract.addEventListener("click", () => {
    if (game.mode === "reading" && ui.modalNote) {
      audio.playUiClick();
      closeModal(ui.modalNote);
    } else {
      game.triggerInteract();
    }
  });

  ui.touchFlashlight.addEventListener("click", () => {
    game.toggleFlashlight();
  });

  // Final UI sync & start the engine
  syncSettingsUI();
  refreshMenuSaveStatus();
  game.start();

  // Expose instance for debugging in browser DevTools
  window.theLastNight = game;
}

window.addEventListener("DOMContentLoaded", bootstrap);
