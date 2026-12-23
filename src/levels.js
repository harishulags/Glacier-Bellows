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
      hint: "Keep both linked hearths between 70° and 90° with airflow for five seconds, activate both Rune Plates, then reach the extraction pod.",
      objectiveDescription: "Maintain both linked hearths between 70° and 90° with airflow for {duration} seconds. Activate both Rune Plates, then enter the extraction pod.",
      hearthHoldDuration: 5,
      hasStorm: false,
      gustCycle: 16,
      gustDuration: 3,
      gustForce: -55,
      warmthDecay: 0,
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
        "#.~~~~.#.~~~~~~....#",
        "#......#...........#",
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
      tokenWind: null,
      cornices: [],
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
      subtitle: "Split-Lane Storm Gauntlet",
      hint: "Cross between the upper and lower lanes using all three bellows bridges. Keep every linked hearth network between 70° and 90° with airflow, activate both Rune Plates, and reach extraction.",
      objectiveDescription: "Inflate all three lane bridges. Maintain each linked hearth network between 70° and 90° with airflow for {duration} seconds, activate both Rune Plates, then reach the extraction pod. Storm gusts and shearing cornices threaten exposed ledges.",
      hearthHoldDuration: 5,
      hasStorm: true,
      gustCycle: 11,
      gustDuration: 4,
      gustForce: -135,
      warmthDecay: 2.3,
      playerStart: { gx: 1, gy: 8 },
      exit: { gx: 18, gy: 2 },
      requireAllBraziersStoked: false,
      grid: parseGrid([
        "####################",
        "#..~~~~......~~~~..#",
        "#..................#",
        "#..~....~....~.....#",
        "#XXXXXXXXXXXXXXXXXX#",
        "#XXXXXXXXXXXXXXXXXX#",
        "#XXXXXXXXXXXXXXXXXX#",
        "#..................#",
        "#..~~~~......~~~~..#",
        "#..................#",
        "#...~~~~....~~~~...#",
        "####################"
      ]),
      plates: [
        { gx: 8, gy: 8 },
        { gx: 17, gy: 2 }
      ],
      braziers: [
        { gx: 2, gy: 8, meltRadius: 135, name: "Lower West Hearth", required: true, requiredTemp: 70, maxRequiredTemp: 90, stoked: false },
        { gx: 13, gy: 2, meltRadius: 150, name: "Upper Spire Hearth", required: true, requiredTemp: 70, maxRequiredTemp: 90, stoked: false },
        { gx: 17, gy: 8, meltRadius: 145, name: "Lower East Hearth", required: true, requiredTemp: 70, maxRequiredTemp: 90, stoked: false }
      ],
      bellowsAssemblies: [
        { gx: 3, gy: 8, dir: { x: 1, y: 0 }, linkedBrazier: 0, linkedBridge: 0, linkedHearths: [0] },
        { gx: 9, gy: 2, dir: { x: 1, y: 0 }, linkedBrazier: 1, linkedBridge: 1, linkedHearths: [1] },
        { gx: 16, gy: 8, dir: { x: 0, y: -1 }, linkedBrazier: 2, linkedBridge: 2, linkedHearths: [2] }
      ],
      bridges: [
        {
          name: "West Split-Lane Span",
          assemblyIndex: 0,
          cells: [
            { gx: 4, gy: 4 },
            { gx: 4, gy: 5 },
            { gx: 4, gy: 6 }
          ],
          connection: { gx: 4, gy: 6 }
        },
        {
          name: "Central Spire Span",
          assemblyIndex: 1,
          cells: [
            { gx: 10, gy: 4 },
            { gx: 10, gy: 5 },
            { gx: 10, gy: 6 }
          ],
          connection: { gx: 10, gy: 4 }
        },
        {
          name: "East Ledge Span",
          assemblyIndex: 2,
          cells: [
            { gx: 15, gy: 4 },
            { gx: 15, gy: 5 },
            { gx: 15, gy: 6 }
          ],
          connection: { gx: 15, gy: 6 }
        }
      ],
      tokens: [
        { id: "Lower Lane Drift Token", gx: 8, gy: 7 },
        { id: "Upper Ledge Token", gx: 17, gy: 3 }
      ],
      unguardedLedgers: [
        { gx: 8, gy: 3 },
        { gx: 11, gy: 7 },
        { gx: 18, gy: 8 }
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
        { gx: 7, gy: 3, cycle: 14, phase: 1 },
        { gx: 12, gy: 7, cycle: 14, phase: 5 },
        { gx: 18, gy: 9, cycle: 14, phase: 9.5 }
      ],
      blocks: [
        { gx: 5, gy: 8 },
        { gx: 11, gy: 2 }
      ],
      shards: [
        { gx: 2, gy: 2 },
        { gx: 9, gy: 7 },
        { gx: 12, gy: 3 },
        { gx: 17, gy: 8 }
      ],
      wisps: [
        { gx: 6, gy: 2, vx: 0, vy: 58, minX: 6, maxX: 8, minY: 1, maxY: 3 },
        { gx: 12, gy: 9, vx: 64, vy: 0, minX: 10, maxX: 14, minY: 8, maxY: 10 }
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
