-- ============================================================================
-- RED STRING: Two Halves of a Map
-- 004_seed.sql : 3 complete, data-driven expeditions with verified clues
-- ============================================================================

insert into public.puzzles (
  id,
  title,
  subtitle,
  difficulty,
  theme,
  palette,
  time_limit_seconds,
  description,
  map_config,
  landmarks,
  false_clue_pair,
  role_a_data,
  role_b_data,
  solution
)
values
-- ============================================================================
-- MAP 1: THE LANTERN VILLAGE (Easy, 10 minutes)
-- ============================================================================
(
  'lantern-village',
  'The Lantern Village',
  'Misty river crossings and warm paper lanterns',
  'easy',
  'lantern',
  '{
    "primary": "#C8283F",
    "parchment": "#F4EBD9",
    "ink": "#2A1F1D",
    "accent": "#D97706",
    "fog": "#1D1719",
    "symbols": ["sun", "moon", "star", "rook"]
  }'::jsonb,
  600,
  'A quiet river settlement divided by dusk. Two lanterns look identical from afar; only combined memory reveals which bridges the past.',
  '{
    "width": 100,
    "height": 100,
    "stepUnit": 10,
    "splitX": 50,
    "gridLabel": "1 step = 10 leagues"
  }'::jsonb,
  '[
    {"id": "L1", "x": 20, "y": 30, "icon": "bridge", "name": "Stone Arch Bridge"},
    {"id": "L2", "x": 40, "y": 30, "icon": "lantern", "name": "Crimson Lantern Post"},
    {"id": "L3", "x": 40, "y": 60, "icon": "well", "name": "Mossy Wishing Well"},
    {"id": "L4", "x": 60, "y": 20, "icon": "shrine", "name": "Hilltop Fox Shrine"},
    {"id": "L5", "x": 20, "y": 70, "icon": "tea", "name": "Riverside Teahouse"},
    {"id": "L6", "x": 60, "y": 60, "icon": "lantern", "name": "Old Watch Lantern"}
  ]'::jsonb,
  '{
    "description": "Two lantern icons exist on A''s map: L2 (40,30) and L6 (60,60). Both also satisfy A''s eastern marker pairing unless B eliminates the northern ridge.",
    "decoyId": "L6",
    "trueId": "L2"
  }'::jsonb,
  '{
    "roleTitle": "The Navigator",
    "compassBearing": "North is top (-Y), East is right (+X). 1 step = 10 units.",
    "coordinateRange": "Seam Zone: X 40 to 60, Y 20 to 60",
    "landmarks": [
      {"id": "L1", "x": 20, "y": 30, "icon": "bridge"},
      {"id": "L2", "x": 40, "y": 30, "icon": "lantern"},
      {"id": "L3", "x": 40, "y": 60, "icon": "well"},
      {"id": "L4", "x": 60, "y": 20, "icon": "shrine"},
      {"id": "L5", "x": 20, "y": 70, "icon": "tea"},
      {"id": "L6", "x": 60, "y": 60, "icon": "lantern"}
    ],
    "ch2Sequence": ["sun", "star", "star", "moon"],
    "clues": [
      {
        "id": "lv-a-1",
        "chapter": 1,
        "title": "Two Lanterns Sighted",
        "text": "My chart shows two identical lantern icons: one at (40, 30) and another at (60, 60).",
        "exact_detail": "Lantern icons sit at L2 (40,30) and L6 (60,60); bridge at L1 (20,30); teahouse icon at L5 (20,70)."
      },
      {
        "id": "lv-a-2",
        "chapter": 2,
        "title": "Carved Symbol Sequence",
        "text": "Starting from the western river crossing along X = 20, follow these 4 symbols in order: SUN, STAR, STAR, MOON.",
        "exact_detail": "Sequence: SUN -> STAR -> STAR -> MOON from X=20."
      },
      {
        "id": "lv-a-3",
        "chapter": 3,
        "title": "Between Two Landmarks",
        "text": "The meeting point lies halfway between Crimson Lantern Post (40, 30) and one of the eastern markers at X = 60 — either (60, 20) or (60, 60).",
        "exact_detail": "Candidate midpoints along seam X=50: (50, 25) or (50, 45)."
      }
    ]
  }'::jsonb,
  '{
    "roleTitle": "The Codebreaker",
    "landmarkNames": [
      "Stone Arch Bridge",
      "Crimson Lantern Post",
      "Mossy Wishing Well",
      "Hilltop Fox Shrine",
      "Riverside Teahouse",
      "Old Watch Lantern"
    ],
    "decodingKey": [
      {"symbol": "sun", "meaning": "North (1 step up, -10 Y)"},
      {"symbol": "moon", "meaning": "South (1 step down, +10 Y)"},
      {"symbol": "star", "meaning": "East (1 step right, +10 X)"},
      {"symbol": "rook", "meaning": "West (1 step left, -10 X)"}
    ],
    "hiddenPaths": [
      {"name": "Silk Weaver''s Trail", "points": [[35, 55], [50, 45], [72, 32]]},
      {"name": "Night Watchman''s Path", "points": [[42, 22], [50, 45], [68, 72]]}
    ],
    "clues": [
      {
        "id": "lv-b-1",
        "chapter": 1,
        "title": "Village Relations",
        "text": "Crimson Lantern Post is 2 steps east of Stone Arch Bridge. Mossy Wishing Well is 3 steps south of Crimson Lantern Post. Hilltop Fox Shrine is 2 steps east and 1 step north of Crimson Lantern Post. Riverside Teahouse is 4 steps south of Stone Arch Bridge. Old Watch Lantern is 2 steps east of Mossy Wishing Well.",
        "exact_detail": "Bridge->2E=Crimson Lantern->3S=Wishing Well->2E=Old Watch Lantern. Fox Shrine is 2E,1N of Crimson Lantern."
      },
      {
        "id": "lv-b-2",
        "chapter": 2,
        "title": "Where the Ritual Begins",
        "text": "Begin the symbol walk at Stone Arch Bridge — never at Riverside Teahouse.",
        "exact_detail": "Start at Stone Arch Bridge. Key: SUN=North, MOON=South, STAR=East, ROOK=West."
      },
      {
        "id": "lv-b-3",
        "chapter": 3,
        "title": "Hidden Path Intersection",
        "text": "My half shows the Silk Weaver''s Trail crossing the Night Watchman''s Path right along the center seam at Y = 45, south of the ridge.",
        "exact_detail": "Hidden paths intersect at (50, 45)."
      }
    ]
  }'::jsonb,
  '{
    "chapter1": {
      "assignments": {
        "L1": "Stone Arch Bridge",
        "L2": "Crimson Lantern Post",
        "L3": "Mossy Wishing Well",
        "L4": "Hilltop Fox Shrine",
        "L5": "Riverside Teahouse",
        "L6": "Old Watch Lantern"
      }
    },
    "chapter2": {
      "path": ["L1", "L2"],
      "destinationId": "L2"
    },
    "chapter3": {
      "target": {"x": 50, "y": 45},
      "tolerance": 7,
      "destinationName": "The Old Silk Crossing",
      "destinationLore": "Where two paths cross beneath a single shared lantern, the explorer left a bronze spool wound with scarlet silk."
    },
    "hints": {
      "chapter1": "Place Stone Arch Bridge at (20,30), then step 20 units east for Crimson Lantern Post and 30 units south for the Well.",
      "chapter2": "From Stone Arch Bridge (20,30), go North 10, East 20, South 10 — you return to a glowing landmark at (40,30).",
      "chapter3": "Halfway between (40,30) and (60,60) is (50,45), matching the hidden path intersection at Y = 45."
    },
    "decision_prompt": {
      "question": "Dusk deepens over the Silk Crossing. How will you reach the meeting lantern together?",
      "optionA": {
        "id": "shortcut",
        "label": "Cross the narrow stepping stones",
        "description": "Fast and daring across the river mist, trusting each other''s footing."
      },
      "optionB": {
        "id": "safe",
        "label": "Walk the timber footbridge",
        "description": "Longer and steadier along the riverbank lantern posts."
      }
    },
    "riddle": {
      "prompt": "The treasure was never an object. What did the explorer truly split between two strangers?",
      "revelation": "Half of a truth is only a shadow; listening turns two strangers into one compass."
    }
  }'::jsonb
),

-- ============================================================================
-- MAP 2: THE DROWNED TEMPLE (Medium, 8 minutes)
-- ============================================================================
(
  'drowned-temple',
  'The Drowned Temple',
  'Submerged colonnades and coral-draped obelisks',
  'medium',
  'temple',
  '{
    "primary": "#C8283F",
    "parchment": "#EAE4D7",
    "ink": "#182429",
    "accent": "#0F766E",
    "fog": "#0F1A1E",
    "symbols": ["wave", "shell", "trident", "pearl"]
  }'::jsonb,
  480,
  'Tidal ruins half-swallowed by jade waters. Twin obelisks mirror one another across the flooded nave to mislead solitary treasure hunters.',
  '{
    "width": 100,
    "height": 100,
    "stepUnit": 10,
    "splitX": 50,
    "gridLabel": "1 step = 10 fathoms"
  }'::jsonb,
  '[
    {"id": "T1", "x": 20, "y": 25, "icon": "gate", "name": "Sunken Gate"},
    {"id": "T2", "x": 40, "y": 25, "icon": "obelisk", "name": "Tidal Obelisk"},
    {"id": "T3", "x": 40, "y": 55, "icon": "altar", "name": "Coral Altar"},
    {"id": "T4", "x": 60, "y": 45, "icon": "pool", "name": "Whispering Pool"},
    {"id": "T5", "x": 80, "y": 25, "icon": "arch", "name": "Broken Aqueduct"},
    {"id": "T6", "x": 80, "y": 65, "icon": "vault", "name": "Flooded Vault"},
    {"id": "T7", "x": 20, "y": 65, "icon": "obelisk", "name": "Barnacle Obelisk"}
  ]'::jsonb,
  '{
    "description": "Twin obelisks at T2 (40,25) and T7 (20,65) trick A into choosing the wrong starting obelisk or midpoint (50,35) vs (50,50).",
    "decoyId": "T7",
    "trueId": "T2"
  }'::jsonb,
  '{
    "roleTitle": "The Navigator",
    "compassBearing": "North is top (-Y), East is right (+X). 1 step = 10 units.",
    "coordinateRange": "Nave Zone: X 40 to 60, Y 25 to 55",
    "landmarks": [
      {"id": "T1", "x": 20, "y": 25, "icon": "gate"},
      {"id": "T2", "x": 40, "y": 25, "icon": "obelisk"},
      {"id": "T3", "x": 40, "y": 55, "icon": "altar"},
      {"id": "T4", "x": 60, "y": 45, "icon": "pool"},
      {"id": "T5", "x": 80, "y": 25, "icon": "arch"},
      {"id": "T6", "x": 80, "y": 65, "icon": "vault"},
      {"id": "T7", "x": 20, "y": 65, "icon": "obelisk"}
    ],
    "ch2Sequence": ["trident", "trident", "shell", "shell"],
    "clues": [
      {
        "id": "dt-a-1",
        "chapter": 1,
        "title": "Twin Obelisks",
        "text": "I see two obelisk icons: one at (40, 25) and another at (20, 65). A gate sits in the northwest at (20, 25).",
        "exact_detail": "Obelisks at T2 (40,25) and T7 (20,65); Gate at T1 (20,25); Altar at T3 (40,55)."
      },
      {
        "id": "dt-a-2",
        "chapter": 2,
        "title": "Submerged Glyphs",
        "text": "Begin at one of the two Obelisks and follow: TRIDENT, TRIDENT, SHELL, SHELL.",
        "exact_detail": "Sequence: TRIDENT, TRIDENT, SHELL, SHELL from an Obelisk."
      },
      {
        "id": "dt-a-3",
        "chapter": 3,
        "title": "Dais Alignment",
        "text": "The central dais sits halfway between Whispering Pool (60, 45) and one of the western X = 40 ruins: either (40, 25) or (40, 55).",
        "exact_detail": "Candidate midpoints at X=50: (50, 35) or (50, 50)."
      }
    ]
  }'::jsonb,
  '{
    "roleTitle": "The Codebreaker",
    "landmarkNames": [
      "Sunken Gate",
      "Tidal Obelisk",
      "Coral Altar",
      "Whispering Pool",
      "Broken Aqueduct",
      "Flooded Vault",
      "Barnacle Obelisk"
    ],
    "decodingKey": [
      {"symbol": "wave", "meaning": "North (1 step up, -10 Y)"},
      {"symbol": "shell", "meaning": "South (1 step down, +10 Y)"},
      {"symbol": "trident", "meaning": "East (1 step right, +10 X)"},
      {"symbol": "pearl", "meaning": "West (1 step left, -10 X)"}
    ],
    "hiddenPaths": [
      {"name": "Pilgrim''s Causeway", "points": [[36, 50], [50, 50], [74, 50]]},
      {"name": "Subterranean Canal", "points": [[45, 28], [50, 50], [58, 76]]}
    ],
    "clues": [
      {
        "id": "dt-b-1",
        "chapter": 1,
        "title": "Temple Geometry",
        "text": "Tidal Obelisk lies 2 steps east of Sunken Gate. Barnacle Obelisk lies 4 steps south of Sunken Gate. Coral Altar is 3 steps south of Tidal Obelisk. Whispering Pool is 2 steps east and 1 step north of Coral Altar. Broken Aqueduct is 4 steps east of Tidal Obelisk, and Flooded Vault is 4 steps south of Broken Aqueduct.",
        "exact_detail": "Sunken Gate->2E=Tidal Obelisk, 4S=Barnacle Obelisk. Tidal->3S=Coral Altar->2E,1N=Whispering Pool."
      },
      {
        "id": "dt-b-2",
        "chapter": 2,
        "title": "The True Obelisk",
        "text": "Only Tidal Obelisk carries the tide-priest''s seal; Barnacle Obelisk is a decoy.",
        "exact_detail": "Start at Tidal Obelisk. Key: WAVE=North, SHELL=South, TRIDENT=East, PEARL=West."
      },
      {
        "id": "dt-b-3",
        "chapter": 3,
        "title": "Sunken Causeway Crossing",
        "text": "The Pilgrim''s Causeway intersects the Subterranean Canal squarely at Y = 50 on the center line.",
        "exact_detail": "Submerged paths cross at (50, 50)."
      }
    ]
  }'::jsonb,
  '{
    "chapter1": {
      "assignments": {
        "T1": "Sunken Gate",
        "T2": "Tidal Obelisk",
        "T3": "Coral Altar",
        "T4": "Whispering Pool",
        "T5": "Broken Aqueduct",
        "T6": "Flooded Vault",
        "T7": "Barnacle Obelisk"
      }
    },
    "chapter2": {
      "path": ["T2", "T4"],
      "destinationId": "T4"
    },
    "chapter3": {
      "target": {"x": 50, "y": 50},
      "tolerance": 6,
      "destinationName": "The Submerged Heart Dais",
      "destinationLore": "Beneath crystal tidewater, two carved stone rings lock together only when stood upon from opposite sides."
    },
    "hints": {
      "chapter1": "Sunken Gate is at (20,25); Tidal Obelisk is east at (40,25), while Barnacle Obelisk is south at (20,65).",
      "chapter2": "From Tidal Obelisk (40,25), move East 20 and South 20 to reach Whispering Pool (60,45).",
      "chapter3": "Halfway between Coral Altar (40,55) and Whispering Pool (60,45) is (50,50)."
    },
    "decision_prompt": {
      "question": "The tide is rising inside the nave. Which passage do you take to the heart dais?",
      "optionA": {
        "id": "shortcut",
        "label": "Dive through the flooded arch",
        "description": "Hold breath and swim beneath the sunken lintel together."
      },
      "optionB": {
        "id": "safe",
        "label": "Follow the high colonnade ledge",
        "description": "Keep above the water along the outer stone walkway."
      }
    },
    "riddle": {
      "prompt": "The treasure was never an object. Why did the temple require two separate keys?",
      "revelation": "Every lock in the deep was built wide enough that no single pair of hands could turn both."
    }
  }'::jsonb
),

-- ============================================================================
-- MAP 3: THE MOUNTAIN PASS (Hard, 6 minutes)
-- ============================================================================
(
  'mountain-pass',
  'The Mountain Pass',
  'Wind-scoured ridges, twin cairns, and glacier gaps',
  'hard',
  'mountain',
  '{
    "primary": "#C8283F",
    "parchment": "#EDEAE4",
    "ink": "#1A1D24",
    "accent": "#475569",
    "fog": "#11151E",
    "symbols": ["summit", "gorge", "gale", "frost"]
  }'::jsonb,
  360,
  'A razor-thin alpine crossing wrapped in whiteout fog. Two identical cairns sit on the western slope; mistaking one for the other sends solo climbers over the cliff.',
  '{
    "width": 100,
    "height": 100,
    "stepUnit": 10,
    "splitX": 50,
    "gridLabel": "1 step = 100 paces"
  }'::jsonb,
  '[
    {"id": "M1", "x": 15, "y": 75, "icon": "cairn", "name": "Avalanche Cairn"},
    {"id": "M2", "x": 35, "y": 75, "icon": "tower", "name": "Frozen Watchtower"},
    {"id": "M3", "x": 35, "y": 45, "icon": "crest", "name": "Windmill Ridge"},
    {"id": "M4", "x": 65, "y": 25, "icon": "peak", "name": "Eagle''s Eyrie"},
    {"id": "M5", "x": 65, "y": 55, "icon": "bridge", "name": "Rope Suspension Span"},
    {"id": "M6", "x": 85, "y": 55, "icon": "bell", "name": "Hermit''s Bell"},
    {"id": "M7", "x": 65, "y": 85, "icon": "cave", "name": "Glacier Cavern"},
    {"id": "M8", "x": 15, "y": 55, "icon": "cairn", "name": "Shattered Cairn"}
  ]'::jsonb,
  '{
    "description": "Two cairns at M1 (15,75) and M8 (15,55) plus two X=65 peaks M4 (65,25) and M5 (65,55) create decoy routes and decoy midpoints (50,35) vs (50,50).",
    "decoyId": "M8",
    "trueId": "M1"
  }'::jsonb,
  '{
    "roleTitle": "The Navigator",
    "compassBearing": "North is top (-Y), East is right (+X). 1 step = 10 units.",
    "coordinateRange": "Saddle Zone: X 35 to 65, Y 25 to 55",
    "landmarks": [
      {"id": "M1", "x": 15, "y": 75, "icon": "cairn"},
      {"id": "M2", "x": 35, "y": 75, "icon": "tower"},
      {"id": "M3", "x": 35, "y": 45, "icon": "crest"},
      {"id": "M4", "x": 65, "y": 25, "icon": "peak"},
      {"id": "M5", "x": 65, "y": 55, "icon": "bridge"},
      {"id": "M6", "x": 85, "y": 55, "icon": "bell"},
      {"id": "M7", "x": 65, "y": 85, "icon": "cave"},
      {"id": "M8", "x": 15, "y": 55, "icon": "cairn"}
    ],
    "ch2Sequence": ["gale", "gale", "summit", "summit", "summit"],
    "clues": [
      {
        "id": "mp-a-1",
        "chapter": 1,
        "title": "Western Cairns",
        "text": "Two cairn markers stand along X = 15: one at (15, 75) and one at (15, 55).",
        "exact_detail": "Cairns at M1 (15,75) and M8 (15,55); ridge crest at M3 (35,45); eastern markers at (65,25) and (65,55)."
      },
      {
        "id": "mp-a-2",
        "chapter": 2,
        "title": "Chiseled Trail Marks",
        "text": "From the true cairn at X = 15, trace: GALE, GALE, SUMMIT, SUMMIT, SUMMIT.",
        "exact_detail": "Sequence: GALE, GALE, SUMMIT, SUMMIT, SUMMIT from X=15."
      },
      {
        "id": "mp-a-3",
        "chapter": 3,
        "title": "Across the Chasm",
        "text": "The sheltered saddle lies halfway between Windmill Ridge (35, 45) and one of the X = 65 landmarks: (65, 25) or (65, 55).",
        "exact_detail": "Candidate midpoints at X=50: (50, 35) or (50, 50)."
      }
    ]
  }'::jsonb,
  '{
    "roleTitle": "The Codebreaker",
    "landmarkNames": [
      "Avalanche Cairn",
      "Frozen Watchtower",
      "Windmill Ridge",
      "Eagle''s Eyrie",
      "Rope Suspension Span",
      "Hermit''s Bell",
      "Glacier Cavern",
      "Shattered Cairn"
    ],
    "decodingKey": [
      {"symbol": "summit", "meaning": "North (1 step up, -10 Y)"},
      {"symbol": "gorge", "meaning": "South (1 step down, +10 Y)"},
      {"symbol": "gale", "meaning": "East (1 step right, +10 X)"},
      {"symbol": "frost", "meaning": "West (1 step left, -10 X)"}
    ],
    "hiddenPaths": [
      {"name": "Sherpa Switchback", "points": [[32, 62], [50, 50], [70, 38]]},
      {"name": "Old Timberline Trail", "points": [[40, 35], [50, 50], [66, 70]]}
    ],
    "clues": [
      {
        "id": "mp-b-1",
        "chapter": 1,
        "title": "Alpine Bearings",
        "text": "Avalanche Cairn lies 2 steps west of Frozen Watchtower; Shattered Cairn sits 2 steps north of Avalanche Cairn. Windmill Ridge is 3 steps north of Frozen Watchtower. Eagle''s Eyrie is 3 steps east and 2 steps north of Windmill Ridge. Rope Suspension Span is 3 steps east and 1 step south of Windmill Ridge. Hermit''s Bell is 2 steps east of Rope Suspension Span, and Glacier Cavern is 3 steps south of Rope Suspension Span.",
        "exact_detail": "M1(Avalanche)->2E=M2(Watchtower)->3N=M3(Windmill). M8(Shattered) is 2N of M1. M4(Eyrie) is 3E,2N of M3; M5(Rope) is 3E,1S of M3."
      },
      {
        "id": "mp-b-2",
        "chapter": 2,
        "title": "True Cairn Warning",
        "text": "Start only at Avalanche Cairn in the southern snowfield; Shattered Cairn leads off the cliff.",
        "exact_detail": "Begin at Avalanche Cairn. Key: SUMMIT=North, GORGE=South, GALE=East, FROST=West."
      },
      {
        "id": "mp-b-3",
        "chapter": 3,
        "title": "Timberline Crossing",
        "text": "The Sherpa Switchback crosses the Old Timberline Trail on the central saddle at Y = 50 — well below the sheer northern drop.",
        "exact_detail": "Hidden alpine trails meet at (50, 50)."
      }
    ]
  }'::jsonb,
  '{
    "chapter1": {
      "assignments": {
        "M1": "Avalanche Cairn",
        "M2": "Frozen Watchtower",
        "M3": "Windmill Ridge",
        "M4": "Eagle''s Eyrie",
        "M5": "Rope Suspension Span",
        "M6": "Hermit''s Bell",
        "M7": "Glacier Cavern",
        "M8": "Shattered Cairn"
      }
    },
    "chapter2": {
      "path": ["M1", "M3"],
      "destinationId": "M3"
    },
    "chapter3": {
      "target": {"x": 50, "y": 50},
      "tolerance": 5,
      "destinationName": "The Red-Flagged Saddle",
      "destinationLore": "Where two snow-buried trails cross between ridge and rope bridge, a crimson pennant snaps in the wind."
    },
    "hints": {
      "chapter1": "Avalanche Cairn is at (15,75) west of Frozen Watchtower (35,75); Shattered Cairn is above it at (15,55).",
      "chapter2": "From Avalanche Cairn (15,75), travel East 20 and North 30 to arrive at Windmill Ridge (35,45).",
      "chapter3": "Halfway between Windmill Ridge (35,45) and Rope Suspension Span (65,55) is (50,50)."
    },
    "decision_prompt": {
      "question": "A whiteout squall closes in above the saddle. How do you make the final ascent?",
      "optionA": {
        "id": "shortcut",
        "label": "Cut through the ice-cave shortcut",
        "description": "Shelter inside the narrow glacier tunnel and emerge at the summit."
      },
      "optionB": {
        "id": "safe",
        "label": "Roped traverse along the ridge",
        "description": "Longer climb in the wind, anchored step by step."
      }
    },
    "riddle": {
      "prompt": "The treasure was never an object. What kept both climbers warm across the pass?",
      "revelation": "A rope between two people is not a tether — it is proof that neither climbs alone."
    }
  }'::jsonb
)
on conflict (id) do update set
  title = excluded.title,
  subtitle = excluded.subtitle,
  difficulty = excluded.difficulty,
  theme = excluded.theme,
  palette = excluded.palette,
  time_limit_seconds = excluded.time_limit_seconds,
  description = excluded.description,
  map_config = excluded.map_config,
  landmarks = excluded.landmarks,
  false_clue_pair = excluded.false_clue_pair,
  role_a_data = excluded.role_a_data,
  role_b_data = excluded.role_b_data,
  solution = excluded.solution;
