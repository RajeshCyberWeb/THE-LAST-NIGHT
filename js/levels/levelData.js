// ==========================================================================
// THE LAST NIGHT - Multi-Level Campaign Data (js/levels/levelData.js)
// Phase 7: Levels 1-4 Maps, Lights, Items, Lore Notes & Monster Patrols
// ==========================================================================

export const TILES = {
  VOID: 0,
  FLOOR_CONCRETE: 1,
  FLOOR_WOOD: 2,
  FLOOR_CARPET: 3,
  WALL_BRICK: 4,
  OPEN_DOOR: 5,
  TABLE: 6,
  CRATE: 7,
  LOCKED_DOOR: 8,
  BLOOD_STAIN: 9,
  SHELF: 10,
  BED: 11,
  FLOOR_WATER: 12,
  FLOOR_LAB: 13,
  LAB_CONSOLE: 14
};

export const LEVEL_DEFINITIONS = {
  // ========================================================================
  // LEVEL 1: ABANDONED BUILDING (28 x 20)
  // ========================================================================
  1: {
    id: 1,
    name: "LEVEL 1: ABANDONED BUILDING",
    subtitle: "Sector 1 - Ground Floor",
    objective: "Find the Basement Key and unlock the steel door at the south hall.",
    ambientDarkness: 0.94,
    fogColor: "rgba(130, 148, 170, 0.065)",
    batteryDrainRate: 2.3,
    spawn: { col: 4, row: 16 },
    exitDoor: {
      requiredKeys: [
        { id: "basement_key", name: "Basement Key" }
      ],
      tiles: [
        { col: 13, row: 18 },
        { col: 14, row: 18 }
      ]
    },
    lights: [
      { id: "exit_light", col: 13.5, row: 17.5, radius: 135, color: "rgba(220, 45, 38, 0.22)", flickerSpeed: 6.5 },
      { id: "hall_light", col: 13.5, row: 8.5, radius: 155, color: "rgba(215, 175, 110, 0.14)", flickerSpeed: 3.2 },
      { id: "north_light", col: 13.5, row: 2.5, radius: 130, color: "rgba(170, 195, 225, 0.12)", flickerSpeed: 9.0 }
    ],
    items: [
      {
        id: "lvl1_note_dorm",
        type: "note",
        name: "Facility Memo #01",
        title: "FACILITY MEMO #01 - LOCKDOWN",
        col: 6,
        row: 17,
        scoreValue: 50,
        body:
          "00:14 AM - Power failed across Sector 1.\n\n" +
          "The southern steel door to the Basement is sealed. The director took the Basement Key into the northwest Study before the lights went out.\n\n" +
          "Do NOT shine your beam straight down the north corridor if you hear footsteps. Whatever broke loose hunts light."
      },
      {
        id: "lvl1_battery_guard",
        type: "battery",
        name: "AA Battery Pack",
        col: 21,
        row: 15,
        value: 40,
        scoreValue: 40
      },
      {
        id: "lvl1_note_guard",
        type: "note",
        name: "Night Guard's Log",
        title: "NIGHT GUARD'S LOG",
        col: 23,
        row: 17,
        scoreValue: 50,
        body:
          "Entry 42:\n\n" +
          "If you are injured, I left a First-Aid Kit inside the northeast Storage Room behind the crates.\n\n" +
          "Remember: Press F to kill your flashlight when it walks past. Wait for the red eyes to move away, then run for the Study."
      },
      {
        id: "lvl1_battery_west",
        type: "battery",
        name: "Heavy Cell Battery",
        col: 2,
        row: 10,
        value: 45,
        scoreValue: 40
      },
      {
        id: "lvl1_medkit_storage",
        type: "medkit",
        name: "First-Aid Kit",
        col: 25,
        row: 3,
        value: 45,
        scoreValue: 60
      },
      {
        id: "lvl1_key_basement",
        type: "key",
        name: "Basement Key",
        keyId: "basement_key",
        col: 3,
        row: 2,
        scoreValue: 150
      }
    ],
    monsters: [
      {
        id: "lvl1_stalker_1",
        variant: "stalker",
        col: 13,
        row: 2,
        waypoints: [
          { col: 17, row: 2 },
          { col: 17, row: 7 },
          { col: 10, row: 7 },
          { col: 10, row: 2 }
        ]
      }
    ],
    map: [
      [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4],
      [4,10,10,2,2,2,2,4,1,1,1,1,1,1,1,1,1,1,1,4,10,10,2,2,2,7,7,4],
      [4,2,2,2,6,6,2,4,1,1,1,1,9,1,1,1,1,1,1,4,2,2,2,2,2,2,7,4],
      [4,2,2,2,2,2,2,4,1,1,1,1,1,1,1,1,1,1,1,4,2,2,6,6,2,2,2,4],
      [4,2,7,2,2,2,2,4,4,4,1,1,4,4,4,4,1,1,4,4,2,2,2,2,2,2,2,4],
      [4,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,7,2,4],
      [4,4,4,1,1,4,4,4,1,1,1,1,1,1,1,1,1,1,1,4,4,4,1,1,4,4,4,4],
      [4,1,1,1,1,1,1,1,1,1,3,3,3,3,3,3,3,1,1,1,1,1,1,1,1,1,1,4],
      [4,1,1,1,1,1,1,1,1,1,3,3,3,3,3,3,3,1,1,1,1,1,1,1,1,1,1,4],
      [4,1,7,1,1,4,4,4,1,1,3,3,3,9,3,3,3,1,1,4,4,4,1,1,1,7,1,4],
      [4,1,1,1,1,4,1,1,1,1,3,3,3,3,3,3,3,1,1,1,1,4,1,1,1,1,1,4],
      [4,1,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,4,1,1,1,1,1,4],
      [4,4,4,1,1,4,4,4,4,4,1,1,1,1,1,1,1,4,4,4,4,4,4,1,1,4,4,4],
      [4,11,2,2,2,2,2,10,10,4,1,1,1,1,1,1,1,4,10,10,2,2,2,2,2,2,2,4],
      [4,11,2,2,2,2,2,2,2,4,1,1,7,1,1,1,1,4,2,6,6,2,2,2,2,7,2,4],
      [4,2,2,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,4],
      [4,2,2,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,4],
      [4,2,7,2,2,6,2,2,2,4,1,1,1,9,1,1,1,4,2,2,2,2,6,2,2,2,2,4],
      [4,2,2,2,2,2,2,2,2,4,1,1,1,8,8,1,1,4,2,2,2,2,2,2,2,7,2,4],
      [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4]
    ]
  },

  // ========================================================================
  // LEVEL 2: FLOODED BASEMENT (28 x 20)
  // ========================================================================
  2: {
    id: 2,
    name: "LEVEL 2: FLOODED BASEMENT",
    subtitle: "Sub-Level B1 - Generator Tunnels",
    objective: "Find Power Fuse A and Power Fuse B to power the north blast door.",
    ambientDarkness: 0.955,
    fogColor: "rgba(95, 128, 150, 0.075)",
    batteryDrainRate: 2.5,
    spawn: { col: 14, row: 16 },
    exitDoor: {
      requiredKeys: [
        { id: "fuse_alpha", name: "Power Fuse A" },
        { id: "fuse_beta", name: "Power Fuse B" }
      ],
      tiles: [
        { col: 13, row: 1 },
        { col: 14, row: 1 }
      ]
    },
    lights: [
      { id: "exit_light", col: 13.5, row: 2.0, radius: 140, color: "rgba(220, 45, 38, 0.24)", flickerSpeed: 7.2 },
      { id: "sump_light", col: 13.5, row: 9.5, radius: 145, color: "rgba(56, 189, 248, 0.14)", flickerSpeed: 4.1 },
      { id: "entry_light", col: 14.0, row: 16.5, radius: 120, color: "rgba(215, 175, 110, 0.12)", flickerSpeed: 2.8 }
    ],
    items: [
      {
        id: "lvl2_note_entry",
        type: "note",
        name: "Maintenance Report",
        title: "MAINTENANCE REPORT - SUB-LEVEL B1",
        col: 12,
        row: 16,
        scoreValue: 60,
        body:
          "Basement drainage pumps are offline. Water is rising across the middle sump.\n\n" +
          "The northern blast door leading to the Underground Lab requires TWO fuses: Power Fuse A (northwest pump room) and Power Fuse B (northeast breaker bay).\n\n" +
          "Watch both wings - two Stalkers are hunting down here."
      },
      {
        id: "lvl2_fuse_a",
        type: "fuse",
        name: "Power Fuse A",
        keyId: "fuse_alpha",
        col: 2,
        row: 1,
        scoreValue: 160
      },
      {
        id: "lvl2_fuse_b",
        type: "fuse",
        name: "Power Fuse B",
        keyId: "fuse_beta",
        col: 25,
        row: 1,
        scoreValue: 160
      },
      {
        id: "lvl2_battery_1",
        type: "battery",
        name: "Lithium Cell Pack",
        col: 4,
        row: 16,
        value: 45,
        scoreValue: 45
      },
      {
        id: "lvl2_battery_2",
        type: "battery",
        name: "Spare Battery Pack",
        col: 24,
        row: 16,
        value: 45,
        scoreValue: 45
      },
      {
        id: "lvl2_medkit_1",
        type: "medkit",
        name: "Trauma Kit",
        col: 14,
        row: 9,
        value: 50,
        scoreValue: 75
      }
    ],
    monsters: [
      {
        id: "lvl2_stalker_west",
        variant: "stalker",
        col: 7,
        row: 6,
        waypoints: [
          { col: 7, row: 6 },
          { col: 7, row: 12 },
          { col: 1, row: 12 },
          { col: 1, row: 6 }
        ]
      },
      {
        id: "lvl2_stalker_east",
        variant: "stalker",
        col: 20,
        row: 12,
        waypoints: [
          { col: 20, row: 12 },
          { col: 20, row: 6 },
          { col: 26, row: 6 },
          { col: 26, row: 12 }
        ]
      }
    ],
    map: [
      [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4],
      [4,1,1,1,1,1,1,1,4,1,1,1,1,8,8,1,1,1,1,4,1,1,1,1,1,1,1,4],
      [4,1,7,1,12,12,1,1,4,1,1,1,1,1,1,1,1,1,1,4,1,1,12,12,7,1,1,4],
      [4,1,1,1,12,1,1,1,4,1,1,9,1,1,1,1,9,1,1,4,1,1,1,12,1,1,1,4],
      [4,1,1,1,1,1,1,1,4,4,4,1,1,1,1,1,1,4,4,4,1,1,1,1,1,1,1,4],
      [4,4,4,1,1,4,4,4,4,1,1,1,1,1,1,1,1,1,1,4,4,4,4,1,1,4,4,4],
      [4,1,1,1,1,1,1,1,1,1,1,12,12,1,1,12,12,1,1,1,1,1,1,1,1,1,1,4],
      [4,1,1,1,1,1,1,1,1,1,1,12,1,1,1,1,12,1,1,1,1,1,1,1,1,1,1,4],
      [4,1,1,4,4,4,4,1,1,4,4,4,1,1,1,1,4,4,4,1,1,4,4,4,4,1,1,4],
      [4,1,1,4,7,7,4,1,1,4,1,1,1,9,1,1,1,1,4,1,1,4,7,7,4,1,1,4],
      [4,1,1,4,1,1,4,1,1,4,1,12,12,1,1,12,12,1,4,1,1,4,1,1,4,1,1,4],
      [4,1,1,4,4,4,4,1,1,4,4,4,1,1,1,1,4,4,4,1,1,4,4,4,4,1,1,4],
      [4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,4],
      [4,1,12,12,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,12,12,1,1,4],
      [4,4,4,4,1,1,4,4,4,4,4,1,1,1,1,1,1,4,4,4,4,4,1,1,4,4,4,4],
      [4,7,1,1,1,1,1,1,1,4,1,1,1,1,1,1,1,1,4,1,1,1,1,1,1,1,7,4],
      [4,1,1,1,1,1,6,1,1,4,1,1,1,1,1,1,1,1,4,1,1,6,1,1,1,1,1,4],
      [4,1,1,12,12,1,1,1,1,4,1,1,1,1,1,1,1,1,4,1,1,1,12,12,1,1,1,4],
      [4,7,1,1,1,1,1,1,1,4,1,1,1,1,1,1,1,1,4,1,1,1,1,1,1,1,7,4],
      [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4]
    ]
  },

  // ========================================================================
  // LEVEL 3: SECRET LABORATORY (28 x 20)
  // ========================================================================
  3: {
    id: 3,
    name: "LEVEL 3: SECRET LABORATORY",
    subtitle: "Sub-Level B2 - Containment Core",
    objective: "Retrieve the Security Keycard from the central lab and unlock the east elevator.",
    ambientDarkness: 0.945,
    fogColor: "rgba(95, 165, 160, 0.06)",
    batteryDrainRate: 2.6,
    spawn: { col: 2, row: 9 },
    exitDoor: {
      requiredKeys: [
        { id: "lab_keycard", name: "Security Keycard" }
      ],
      tiles: [
        { col: 26, row: 9 },
        { col: 26, row: 10 }
      ]
    },
    lights: [
      { id: "exit_light", col: 25.5, row: 9.5, radius: 145, color: "rgba(220, 45, 38, 0.24)", flickerSpeed: 7.5 },
      { id: "core_light", col: 13.5, row: 9.5, radius: 165, color: "rgba(45, 212, 191, 0.16)", flickerSpeed: 5.0 },
      { id: "airlock_light", col: 3.0, row: 9.5, radius: 120, color: "rgba(148, 163, 184, 0.14)", flickerSpeed: 3.5 }
    ],
    items: [
      {
        id: "lvl3_note_lab",
        type: "note",
        name: "Dr. Vance's Research",
        title: "PROJECT NIGHTFALL - CONTAINMENT BREACH",
        col: 4,
        row: 9,
        scoreValue: 70,
        body:
          "Specimen 00 - we called it THE WARDEN - tore through the reinforced doors at 00:08.\n\n" +
          "It is faster and deadlier than the Shadow Stalkers. It patrols the main lab ring continuously.\n\n" +
          "The Security Keycard for the eastern lift was dropped inside the central Containment Core. Slip inside when the Warden circles away."
      },
      {
        id: "lvl3_keycard",
        type: "keycard",
        name: "Security Keycard",
        keyId: "lab_keycard",
        col: 14,
        row: 10,
        scoreValue: 220
      },
      {
        id: "lvl3_note_warden",
        type: "note",
        name: "Evacuation Order",
        title: "EMERGENCY EVACUATION ORDER",
        col: 13,
        row: 1,
        scoreValue: 70,
        body:
          "All surviving personnel must reach the East Security Elevator and ascend to the Final Exit Wing.\n\n" +
          "Do not try to outrun the Warden in a straight corridor with your flashlight on. Break line of sight around lab pillars and turn off your beam."
      },
      {
        id: "lvl3_battery_1",
        type: "battery",
        name: "High-Capacity Cell",
        col: 4,
        row: 2,
        value: 50,
        scoreValue: 50
      },
      {
        id: "lvl3_battery_2",
        type: "battery",
        name: "High-Capacity Cell",
        col: 22,
        row: 17,
        value: 50,
        scoreValue: 50
      },
      {
        id: "lvl3_medkit_1",
        type: "medkit",
        name: "Lab Medkit",
        col: 4,
        row: 17,
        value: 55,
        scoreValue: 75
      }
    ],
    monsters: [
      {
        id: "lvl3_warden",
        variant: "warden",
        col: 19,
        row: 5,
        waypoints: [
          { col: 19, row: 5 },
          { col: 19, row: 14 },
          { col: 8, row: 14 },
          { col: 8, row: 5 }
        ]
      },
      {
        id: "lvl3_stalker_core",
        variant: "stalker",
        col: 13,
        row: 6,
        waypoints: [
          { col: 13, row: 6 },
          { col: 13, row: 13 },
          { col: 14, row: 13 },
          { col: 14, row: 6 }
        ]
      }
    ],
    map: [
      [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4],
      [4,14,14,13,13,13,13,4,13,13,13,13,13,13,13,13,13,13,13,4,13,13,13,13,14,14,13,4],
      [4,13,13,13,13,13,13,4,13,13,14,13,13,9,13,13,14,13,13,4,13,13,13,13,13,13,13,4],
      [4,13,13,13,13,13,13,4,13,13,13,13,13,13,13,13,13,13,13,4,13,13,13,13,13,13,13,4],
      [4,4,4,13,13,4,4,4,4,4,13,13,4,4,4,4,13,13,4,4,4,4,13,13,4,4,4,4],
      [4,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,4],
      [4,13,13,13,13,13,13,13,13,13,13,13,13,9,13,13,13,13,13,13,13,13,13,13,13,13,13,4],
      [4,13,13,4,4,4,4,13,13,4,4,4,13,13,13,13,4,4,4,13,13,4,4,4,4,4,4,4],
      [4,13,13,4,14,14,4,13,13,4,13,13,13,13,13,13,13,13,4,13,13,13,13,13,13,13,13,4],
      [4,13,13,13,13,13,13,13,13,4,13,13,14,9,9,14,13,13,4,13,13,13,13,13,13,13,8,4],
      [4,13,13,13,13,13,13,13,13,4,13,13,13,13,13,13,13,13,4,13,13,13,13,13,13,13,8,4],
      [4,13,13,4,14,14,4,13,13,4,13,13,13,13,13,13,13,13,4,13,13,13,13,13,13,13,13,4],
      [4,13,13,4,4,4,4,13,13,4,4,4,13,13,13,13,4,4,4,13,13,4,4,4,4,4,4,4],
      [4,13,13,13,13,13,13,13,13,13,13,13,13,9,13,13,13,13,13,13,13,13,13,13,13,13,13,4],
      [4,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,13,4],
      [4,4,4,13,13,4,4,4,4,4,13,13,4,4,4,4,13,13,4,4,4,4,13,13,4,4,4,4],
      [4,13,13,13,13,13,13,4,13,13,13,13,13,13,13,13,13,13,13,4,13,13,13,13,13,13,13,4],
      [4,13,14,13,13,13,13,4,13,13,14,13,13,9,13,13,14,13,13,4,13,13,13,13,14,13,13,4],
      [4,13,13,13,13,13,13,4,13,13,13,13,13,13,13,13,13,13,13,4,13,13,13,13,13,13,13,4],
      [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4]
    ]
  },

  // ========================================================================
  // LEVEL 4: FINAL ESCAPE WING (28 x 20)
  // ========================================================================
  4: {
    id: 4,
    name: "LEVEL 4: FINAL ESCAPE WING",
    subtitle: "Upper Exit Hall - Dawn Approaches",
    objective: "Find the Master Exit Key and Gate Fuse, then escape through the north gate!",
    ambientDarkness: 0.96,
    fogColor: "rgba(180, 95, 95, 0.065)",
    batteryDrainRate: 2.8,
    spawn: { col: 14, row: 17 },
    exitDoor: {
      requiredKeys: [
        { id: "master_key", name: "Master Exit Key" },
        { id: "gate_fuse", name: "Gate Fuse" }
      ],
      tiles: [
        { col: 13, row: 1 },
        { col: 14, row: 1 }
      ]
    },
    lights: [
      { id: "exit_light", col: 13.5, row: 2.0, radius: 165, color: "rgba(239, 68, 68, 0.28)", flickerSpeed: 8.5 },
      { id: "center_light", col: 13.5, row: 9.5, radius: 150, color: "rgba(217, 119, 6, 0.16)", flickerSpeed: 5.5 },
      { id: "lobby_light", col: 14.0, row: 17.0, radius: 130, color: "rgba(203, 213, 225, 0.12)", flickerSpeed: 3.0 }
    ],
    items: [
      {
        id: "lvl4_note_final",
        type: "note",
        name: "Final Transmission",
        title: "FINAL TRANSMISSION - EXIT GATE",
        col: 12,
        row: 16,
        scoreValue: 80,
        body:
          "You made it to the Final Exit Wing. Dawn is minutes away.\n\n" +
          "The northern exit gate needs BOTH the Master Exit Key (northwest security room) and the Gate Fuse (northeast breaker room).\n\n" +
          "The Warden followed you up from the lab. Stay calm, use the side corridors, and escape alive."
      },
      {
        id: "lvl4_master_key",
        type: "key",
        name: "Master Exit Key",
        keyId: "master_key",
        col: 4,
        row: 2,
        scoreValue: 250
      },
      {
        id: "lvl4_gate_fuse",
        type: "fuse",
        name: "Gate Fuse",
        keyId: "gate_fuse",
        col: 23,
        row: 2,
        scoreValue: 250
      },
      {
        id: "lvl4_battery_1",
        type: "battery",
        name: "Emergency Cell",
        col: 3,
        row: 17,
        value: 50,
        scoreValue: 50
      },
      {
        id: "lvl4_medkit_1",
        type: "medkit",
        name: "Emergency Medkit",
        col: 24,
        row: 17,
        value: 60,
        scoreValue: 80
      },
      {
        id: "lvl4_battery_2",
        type: "battery",
        name: "Overcharge Battery",
        col: 14,
        row: 9,
        value: 60,
        scoreValue: 70
      }
    ],
    monsters: [
      {
        id: "lvl4_warden",
        variant: "warden",
        col: 13,
        row: 6,
        waypoints: [
          { col: 20, row: 6 },
          { col: 20, row: 13 },
          { col: 7, row: 13 },
          { col: 7, row: 6 }
        ]
      },
      {
        id: "lvl4_stalker_outer",
        variant: "stalker",
        col: 1,
        row: 9,
        waypoints: [
          { col: 1, row: 6 },
          { col: 26, row: 6 },
          { col: 26, row: 13 },
          { col: 1, row: 13 }
        ]
      }
    ],
    map: [
      [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4],
      [4,1,1,1,1,1,1,4,1,1,1,1,1,8,8,1,1,1,1,1,4,1,1,1,1,1,1,4],
      [4,1,6,1,1,1,1,4,1,1,3,3,3,3,3,3,3,3,1,1,4,1,1,1,1,6,1,4],
      [4,1,1,1,1,1,1,4,1,1,3,3,3,9,3,3,3,3,1,1,4,1,1,1,1,1,1,4],
      [4,4,4,1,1,4,4,4,1,1,3,3,3,3,3,3,3,3,1,1,4,4,4,1,1,4,4,4],
      [4,1,1,1,1,1,1,1,1,1,3,3,3,3,3,3,3,3,1,1,1,1,1,1,1,1,1,4],
      [4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,4],
      [4,1,1,4,4,4,1,1,4,4,4,1,1,1,1,1,1,4,4,4,1,1,4,4,4,1,1,4],
      [4,1,1,4,7,4,1,1,4,1,1,1,3,3,3,3,1,1,1,4,1,1,4,7,4,1,1,4],
      [4,1,1,1,1,1,1,1,1,1,1,1,3,9,9,3,1,1,1,1,1,1,1,1,1,1,1,4],
      [4,1,1,1,1,1,1,1,1,1,1,1,3,3,3,3,1,1,1,1,1,1,1,1,1,1,1,4],
      [4,1,1,4,7,4,1,1,4,1,1,1,3,3,3,3,1,1,1,4,1,1,4,7,4,1,1,4],
      [4,1,1,4,4,4,1,1,4,4,4,1,1,1,1,1,1,4,4,4,1,1,4,4,4,1,1,4],
      [4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,4],
      [4,4,4,1,1,4,4,4,4,4,1,1,3,3,3,3,1,1,4,4,4,4,4,1,1,4,4,4],
      [4,10,10,2,2,2,2,2,4,1,1,1,3,3,3,3,1,1,1,4,2,2,2,2,2,10,10,4],
      [4,2,2,2,2,6,2,2,4,1,1,1,3,3,3,3,1,1,1,4,2,2,6,2,2,2,2,4],
      [4,2,2,2,2,2,2,2,4,1,1,1,3,3,3,3,1,1,1,4,2,2,2,2,2,2,2,4],
      [4,2,7,2,2,2,2,2,4,1,1,1,1,1,1,1,1,1,1,4,2,2,2,2,2,7,2,4],
      [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4]
    ]
  }
};

export const TOTAL_LEVELS = Object.keys(LEVEL_DEFINITIONS).length;
