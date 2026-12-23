(function (global) {
  "use strict";

  const CHAR_TO_TILE = {
    "#": "WALL",
    ".": "FLOOR",
    "~": "ICE",
    "X": "CREVASSE",
    "=": "CRACKED",
    "C": "CORNICE",
    "B": "FROZEN_BARRIER"
  };

  function parseGrid(rows) {
    return rows.map((row) =>
      row.split("").map((ch) => CHAR_TO_TILE[ch] || "FLOOR")
    );
  }

  const LEVELS = [
    {
      id: 1,
      name: "Sector 1: Frostbite Ridge",
      subtitle: "Puzzle & Bellows Mastery",
      hint: "Hold E or click a linked bellows, then release to distribute airflow; keep both linked Hearths between 70° and 90° together and place blocks on the Rune Plates.",
      hasStorm: true,
      gustCycle: 16,
      gustDuration: 3,
      gustForce: -55,
      warmthDecay: 1.6,
      playerStart: { gx: 2, gy: 6 },
      exit: { gx: 17, gy: 6 },
      requireAllBraziersStoked: false,
      grid: parseGrid([
        "####################",
        "#......#...........#",
        "#.~~~~.#.~~~~~~~~..#",
        "#......#...........#",
        "#......#..~~~~~~~..#",
        "#......B...........#",
        "#......B...........#",
        "#......#...........#",
        "#.~~~~.#.~~~~~~C...#",
        "#......#..C=XX.....#",
        "#..................#",
        "####################"
      ]),
      plates: [
        { gx: 5, gy: 8 },
        { gx: 15, gy: 4 }
      ],
      braziers: [
        { gx: 6, gy: 4, meltRadius: 155, name: "Ridge Hearth", required: true, requiredTemp: 70, maxRequiredTemp: 90, stoked: false },
        { gx: 13, gy: 6, meltRadius: 140, name: "Relay Hearth", required: true, requiredTemp: 70, maxRequiredTemp: 90, stoked: false }
      ],
      bellowsAssemblies: [
        { gx: 5, gy: 4, dir: { x: 1, y: 0 }, linkedBrazier: 0, linkedHearths: [0, 1] },
        { gx: 12, gy: 6, dir: { x: 1, y: 0 }, linkedBrazier: 1, linkedHearths: [0, 1] }
      ],
      tokens: [
        { id: "Ridge Drift Token", gx: 8, gy: 7 },
        { id: "Relay Drift Token", gx: 14, gy: 8 }
      ],
      unguardedLedgers: [
        { gx: 17, gy: 6 }
      ],
      tokenWind: {
        direction: -1,
        strength: 72,
        duration: 3,
        cycle: 13,
        alternateDirection: true,
        ledgeMultiplier: 2
      },
      cornices: [
        { gx: 10, gy: 9, cycle: 17, phase: 3 },
        { gx: 15, gy: 8, cycle: 17, phase: 8 }
      ],
      blocks: [
        { gx: 3, gy: 8 },
        { gx: 11, gy: 4 }
      ],
      shards: [
        { gx: 2, gy: 2 },
        { gx: 10, gy: 8 },
        { gx: 16, gy: 2 }
      ],
      wisps: []
    },
    {
      id: 2,
      name: "Sector 2: Starfall Crevasse",
      subtitle: "Survival & Storm Gauntlet",
      hint: "Cross Cracked Ice, inflate the bridge, repel Cryo-Wisps, and keep both linked Hearths between 70° and 90° together.",
      hasStorm: true,
      gustCycle: 11,
      gustDuration: 4,
      gustForce: -135,
      warmthDecay: 2.3,
      playerStart: { gx: 2, gy: 6 },
      exit: { gx: 18, gy: 6 },
      requireAllBraziersStoked: false,
      grid: parseGrid([
        "####################",
        "#...XX.............#",
        "#...XX...~~~~~~~~..#",
        "#...XX...~~~~~~~~..#",
        "#...=C.............#",
        "#...XX..........B..#",
        "#...XX..........B..#",
        "#...XX..........#..#",
        "#...C=...........C.#",
        "#...XX...~~~~~~~~..#",
        "#...XX.............#",
        "####################"
      ]),
      plates: [
        { gx: 15, gy: 3 },
        { gx: 15, gy: 9 }
      ],
      braziers: [
        { gx: 3, gy: 5, meltRadius: 135, name: "Crevasse Hearth", required: true, requiredTemp: 70, maxRequiredTemp: 90, stoked: false },
        { gx: 14, gy: 6, meltRadius: 165, name: "Starfall Hearth", required: true, requiredTemp: 70, maxRequiredTemp: 90, stoked: false }
      ],
      bellowsAssemblies: [
        { gx: 2, gy: 5, dir: { x: 1, y: 0 }, linkedBrazier: 0, linkedBridge: 0, linkedHearths: [0, 1] },
        { gx: 13, gy: 6, dir: { x: 1, y: 0 }, linkedBrazier: 1, linkedHearths: [0, 1] }
      ],
      bridges: [
        {
          name: "Starfall Crevasse Span",
          assemblyIndex: 0,
          cells: [
            { gx: 4, gy: 6 },
            { gx: 5, gy: 6 }
          ],
          connection: { gx: 4, gy: 6 }
        }
      ],
      tokens: [
        { id: "Starfall Light Token", gx: 6, gy: 6 },
        { id: "Crevasse Light Token", gx: 17, gy: 7 }
      ],
      unguardedLedgers: [
        { gx: 3, gy: 6 },
        { gx: 6, gy: 6 },
        { gx: 17, gy: 6 }
      ],
      tokenWind: {
        direction: -1,
        strength: 96,
        duration: 4,
        cycle: 11,
        alternateDirection: true,
        ledgeMultiplier: 2.2
      },
      cornices: [
        { gx: 5, gy: 4, cycle: 14, phase: 1 },
        { gx: 4, gy: 8, cycle: 14, phase: 5 },
        { gx: 17, gy: 8, cycle: 14, phase: 9.5 }
      ],
      blocks: [
        { gx: 10, gy: 3 },
        { gx: 10, gy: 9 }
      ],
      shards: [
        { gx: 2, gy: 2 },
        { gx: 8, gy: 6 },
        { gx: 12, gy: 5 },
        { gx: 16, gy: 2 }
      ],
      wisps: [
        { gx: 8, gy: 3, vx: 0, vy: 62, minX: 7, maxX: 11, minY: 2, maxY: 9 },
        { gx: 13, gy: 6, vx: 68, vy: 0, minX: 11, maxX: 15, minY: 4, maxY: 8 }
      ]
    },
    {
      id: 0,
      name: "Training Room: Cryo-Bellows Basics",
      subtitle: "Controlled Tutorial Room",
      hint: "Follow each objective to practice bellows alignment, pressure control, and forge airflow.",
      tutorialRoom: true,
      trainingAssembly: 0,
      trainingBrazier: 0,
      hasStorm: false,
      warmthDecay: 0,
      playerStart: { gx: 2, gy: 6 },
      exit: { gx: 18, gy: 9 },
      requireAllBraziersStoked: false,
      grid: parseGrid([
        "####################",
        "#..................#",
        "#..................#",
        "#..................#",
        "#..................#",
        "#..................#",
        "#..................#",
        "#..................#",
        "#..................#",
        "#..................#",
        "#..................#",
        "####################"
      ]),
      plates: [],
      braziers: [
        {
          gx: 8,
          gy: 6,
          meltRadius: 0,
          name: "Training Forge",
          required: false,
          requiredTemp: 35,
          maxRequiredTemp: 85,
          temp: 0
        }
      ],
      bellowsAssemblies: [
        { gx: 5, gy: 6, dir: { x: 1, y: 0 }, linkedBrazier: 0, linkedHearths: [0] }
      ],
      bridges: [],
      blocks: [],
      tokens: [],
      unguardedLedgers: [],
      shards: [],
      wisps: []
    }
  ];

  global.GlacierLevels = LEVELS;
})(window);
