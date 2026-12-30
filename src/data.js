/* =========================================================
   Farm to Fork 3D — CBSE Class 4–5 Curriculum Data, Mini-Games & Quizzes
   ========================================================= */
(function (global) {
  'use strict';

  /* Inline SVG mini-illustrations for crisp visual picture-based questions & cards */
  const ICONS = {
    plough: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><rect x="10" y="34" width="44" height="16" rx="4" fill="#8D5A34"/><path d="M12 40h40M12 46h40" stroke="#5A361C" stroke-width="2"/><path d="M18 18h20l8 16H36l-4-8H18z" fill="#D93A2B"/><circle cx="22" cy="34" r="7" fill="#2D3436"/><circle cx="22" cy="34" r="3" fill="#F5C542"/><circle cx="40" cy="35" r="5" fill="#2D3436"/><path d="M8 26l10 8" stroke="#5A6572" stroke-width="4" stroke-linecap="round"/></svg>`,
    seeds: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><path d="M14 48c0-10 8-18 18-18s18 8 18 18H14z" fill="#7C5230"/><ellipse cx="22" cy="24" rx="4" ry="7" transform="rotate(-25 22 24)" fill="#F5C542"/><ellipse cx="33" cy="18" rx="4" ry="7" fill="#FFD966"/><ellipse cx="43" cy="26" rx="4" ry="7" transform="rotate(28 43 26)" fill="#F5C542"/><path d="M22 44v-4M32 44v-6M42 44v-4" stroke="#53A838" stroke-width="3" stroke-linecap="round"/></svg>`,
    manure: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><path d="M14 46c0-12 7-20 18-20s18 8 18 20H14z" fill="#5D3A1E"/><circle cx="26" cy="36" r="2.5" fill="#9E7E43"/><circle cx="38" cy="38" r="2.2" fill="#9E7E43"/><circle cx="32" cy="31" r="2" fill="#B5934E"/><path d="M32 26v-10M32 22c-5 0-8-4-8-8 5 0 8 3 8 8zm0-2c5 0 8-4 8-8-5 0-8 3-8 8z" fill="#46B049" stroke="#2D7E30" stroke-width="1.5"/></svg>`,
    water: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><path d="M32 10C22 25 16 34 16 42a16 16 0 0 0 32 0c0-8-6-17-16-32z" fill="#2FA2DA"/><path d="M24 41a8 8 0 0 0 8 8" stroke="#BDF0FF" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="20" r="3" fill="#63C5F2"/><circle cx="15" cy="24" r="2.5" fill="#63C5F2"/></svg>`,
    protect: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><path d="M32 8L14 16v16c0 12 8 20 18 24 10-4 18-12 18-24V16L32 8z" fill="#2E8B57"/><path d="M32 20v22M32 32c-6-1-9-5-9-10 5 1 9 4 9 10zm0-3c6-1 9-5 9-10-5 1-9 4-9 10z" fill="#A9E34B"/></svg>`,
    harvest: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><path d="M24 52V22M24 34c-6-2-9-7-9-12 5 2 9 6 9 12zm0-8c6-2 9-7 9-12-5 2-9 6-9 12z" stroke="#D99B1E" stroke-width="3" fill="#F7CB45" stroke-linecap="round"/><path d="M40 52V18M40 30c-6-2-9-7-9-12 5 2 9 6 9 12zm0-6c6-2 9-7 9-12-5 2-9 6-9 12z" stroke="#C98A16" stroke-width="3" fill="#FFE066" stroke-linecap="round"/><path d="M12 52h40" stroke="#9E6E28" stroke-width="4" stroke-linecap="round"/></svg>`,
    storage: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><path d="M10 28L32 12l22 16v24H10V28z" fill="#C94333"/><path d="M8 29L32 11l24 18" stroke="#7A2116" stroke-width="4" stroke-linecap="round"/><rect x="23" y="34" width="18" height="18" rx="2" fill="#F7EBD2"/><path d="M32 34v18" stroke="#7A4C2A" stroke-width="2"/><rect x="15" y="42" width="10" height="10" rx="2" fill="#C8A56E"/></svg>`,
    khurpi: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><rect x="14" y="36" width="18" height="8" rx="3" transform="rotate(-40 14 36)" fill="#8D5A34"/><path d="M27 32L46 14l5 14-18 11z" fill="#9AA5B1" stroke="#5A6572" stroke-width="2"/></svg>`,
    sickle: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><path d="M20 42c16 2 26-10 22-24-2 10-11 16-22 16" fill="#CBD5E1" stroke="#475569" stroke-width="2.5"/><rect x="12" y="39" width="16" height="7" rx="3" transform="rotate(35 12 39)" fill="#8D5A34"/></svg>`,
    sprinkler: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><rect x="29" y="30" width="6" height="24" fill="#64748B"/><rect x="16" y="25" width="32" height="6" rx="3" fill="#EAB308"/><path d="M18 22c-4-7-8-8-10-4M46 22c4-7 8-8 10-4M26 19c-2-7-4-9-8-8M38 19c2-7 4-9 8-8" stroke="#2FA2DA" stroke-width="3" stroke-linecap="round"/></svg>`,
    drip: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><rect x="6" y="24" width="52" height="6" rx="2" fill="#334155"/><path d="M18 32c-4 6-4 10 0 10s4-4 0-10zm14 0c-4 6-4 10 0 10s4-4 0-10zm14 0c-4 6-4 10 0 10s4-4 0-10z" fill="#2FA2DA"/><path d="M12 48h40" stroke="#7C5230" stroke-width="5" stroke-linecap="round"/></svg>`,
    bag: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><path d="M22 18l-6 30c0 4 4 6 16 6s16-2 16-6l-6-30z" fill="#C8A56E" stroke="#8C6B3B" stroke-width="2"/><path d="M20 18c4-6 20-6 24 0" fill="#B58E52"/><path d="M21 20h22" stroke="#D95F3B" stroke-width="3"/></svg>`,
    scarecrow: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none"><path d="M32 18v36M14 30h36" stroke="#8D5A34" stroke-width="5" stroke-linecap="round"/><rect x="24" y="26" width="16" height="16" rx="2" fill="#E07A3D"/><circle cx="32" cy="18" r="7" fill="#E5C38B"/><path d="M20 14h24l-5-7H25z" fill="#D4A359"/></svg>`,
  };

  const STAGES = [
    {
      num: 1,
      id: 'prepare',
      title: 'Prepare the Soil',
      short: 'Plough',
      icon: ICONS.plough,
      badge: { name: 'Soil Master', desc: 'Loosened and turned the soil cleanly!' },
      goal: 20,
      voice: 'Level 1! Prepare the soil. Choose the red tractor or wooden plough, then click plots or drive over the field to turn all 20 soil plots.',
      instruction: 'Choose a ploughing tool and loosen all 20 dry soil plots into rich furrows!',
      fact: 'Ploughing loosens hard soil so air, water, and plant roots can travel easily underground.',
      options: [
        { id: 'tractor', label: 'Red Tractor + Plough', desc: 'Fast modern machine for big farms', icon: ICONS.plough, good: true },
        { id: 'plough', label: 'Traditional Wooden Plough', desc: 'Farmer walks behind and turns soil', icon: ICONS.khurpi, good: true },
        { id: 'broom', label: 'House Broom', desc: 'Only sweeps flat dust on floors', icon: ICONS.bag, good: false, why: 'A broom cannot break hard soil! Farmers need a plough or tractor.' },
      ],
      quiz: [
        {
          q: 'Why do farmers plough the soil before sowing seeds?',
          svg: ICONS.plough,
          opts: ['To loosen the soil so air and roots go deep', 'To paint the field brown', 'To dry up all the water', 'To hide the grains'],
          ans: 0,
          explain: 'Ploughing loosens and turns the soil, letting air and water reach plant roots and bringing nutrients to the top!',
        },
        {
          q: 'Which modern machine helps farmers plough large fields quickly?',
          svg: ICONS.plough,
          opts: ['Bicycle', 'Tractor with cultivator', 'Ceiling fan', 'Refrigerator'],
          ans: 1,
          explain: 'A tractor pulls a cultivator or plough to loosen large fields quickly and save time!',
        },
      ],
    },
    {
      num: 2,
      id: 'sow',
      title: 'Sow the Seeds',
      short: 'Sow',
      icon: ICONS.seeds,
      badge: { name: 'Seed Sower', desc: 'Selected healthy seeds and spaced them right!' },
      goal: 20,
      voice: 'Level 2! Sow the seeds. First pick healthy golden wheat seeds — not damaged hollow ones. Then sow them evenly with proper spacing.',
      instruction: 'Pick healthy golden seeds and sow them evenly across all 20 ploughed plots!',
      fact: 'Healthy seeds float test: good seeds sink in water, while hollow damaged seeds float!',
      options: [
        { id: 'healthy', label: 'Healthy Golden Seeds', desc: 'Clean, plump & properly spaced (Seed Drill)', icon: ICONS.seeds, good: true },
        { id: 'crowded', label: 'Dump Too Many Together', desc: 'Crowds plants in one tiny spot', icon: ICONS.seeds, good: false, why: 'Overcrowding causes plants to fight for sunlight, water, and nutrients!' },
        { id: 'damaged', label: 'Damaged / Hollow Seeds', desc: 'Float on water and will not sprout', icon: ICONS.bag, good: false, why: 'Damaged seeds often fail to germinate. Farmers always select healthy seeds!' },
      ],
      quiz: [
        {
          q: 'How can farmers separate healthy seeds from hollow damaged seeds?',
          svg: ICONS.seeds,
          opts: ['Put them in water — healthy seeds sink', 'Freeze them in ice', 'Paint them green', 'Shake them in a box'],
          ans: 0,
          explain: 'Healthy seeds are heavy and sink in water, while insect-eaten or hollow seeds float on top.',
        },
        {
          q: 'Why should seeds be sown at proper intervals (spacing)?',
          svg: ICONS.seeds,
          opts: ['So plants get enough sunlight, air, and nutrients', 'To use more rocks', 'So weeds can grow taller', 'To keep birds happy'],
          ans: 0,
          explain: 'Proper spacing stops overcrowding so every seedling gets sunlight, water, and minerals to grow strong.',
        },
      ],
    },
    {
      num: 3,
      id: 'manure',
      title: 'Add Manure',
      short: 'Manure',
      icon: ICONS.manure,
      badge: { name: 'Eco Composer', desc: 'Fed the soil with healthy nutrients!' },
      goal: 20,
      voice: 'Level 3! Add manure and fertilisers. Choose natural organic compost manure or balanced NPK fertiliser to nourish the sprouts.',
      instruction: 'Choose safe plant food and nourish all 20 seeded plots so sprouts turn lush green!',
      fact: 'Organic manure is made from plant waste and cow dung. It improves soil humus and holds moisture!',
      options: [
        { id: 'organic', label: 'Organic Compost Manure', desc: 'Natural & keeps soil rich and soft', icon: ICONS.manure, good: true },
        { id: 'npk', label: 'Balanced NPK Fertiliser', desc: 'Gives quick Nitrogen, Phosphorus & Potassium', icon: ICONS.bag, good: true },
        { id: 'plastic', label: 'Plastic & Excess Salt', desc: 'Harms soil worms and burns roots', icon: ICONS.khurpi, good: false, why: 'Plastic pollutes the soil and excess salt dries out and kills young roots!' },
      ],
      quiz: [
        {
          q: 'What is organic manure mostly made from?',
          svg: ICONS.manure,
          opts: ['Decayed plant waste and animal dung', 'Crushed plastic bottles', 'Steel nails', 'Glass sand'],
          ans: 0,
          explain: 'Organic manure is prepared by decomposing dead leaves, kitchen peels, and cow dung naturally!',
        },
        {
          q: 'What is a big advantage of manure over chemical fertilisers?',
          svg: ICONS.manure,
          opts: ['It improves soil texture and water-holding ability', 'It turns wheat blue', 'It stops rain forever', 'It freezes the soil'],
          ans: 0,
          explain: 'Manure adds humus to soil, helping helpful microbes and keeping the soil moist and fertile.',
        },
      ],
    },
    {
      num: 4,
      id: 'irrigate',
      title: 'Irrigation Challenge',
      short: 'Irrigate',
      icon: ICONS.water,
      badge: { name: 'Water Saver', desc: 'Irrigated the thirsty crop wisely!' },
      goal: 20,
      voice: 'Level 4! Irrigation challenge. Pick a smart irrigation method like drip irrigation or rotating sprinklers, then water the dry plots until they shine!',
      instruction: 'Select Drip, Sprinkler, or Canal irrigation and water the growing crops!',
      fact: 'Drip irrigation drops water directly at the roots — saving up to 50% of water!',
      options: [
        { id: 'drip', label: 'Drip Irrigation', desc: 'Drops water right at roots (Water Saver Bonus!)', icon: ICONS.drip, good: true, bonus: true },
        { id: 'sprinkler', label: 'Rotating Sprinklers', desc: 'Sprays water evenly like gentle rain', icon: ICONS.sprinkler, good: true },
        { id: 'canal', label: 'Canal / Furrow Flow', desc: 'Fills water channel from the pond', icon: ICONS.water, good: true },
        { id: 'salt', label: 'Salty Sea Water', desc: 'Harms freshwater farm crops', icon: ICONS.water, good: false, why: 'Salty water damages roots and stops wheat from growing. Crops need fresh water!' },
      ],
      quiz: [
        {
          q: 'Which modern irrigation method saves the MOST water by dripping at roots?',
          svg: ICONS.drip,
          opts: ['Drip irrigation', 'Flooding the whole road', 'Leaving the tap running', 'Waiting without water'],
          ans: 0,
          explain: 'Drip irrigation delivers tiny drops straight to the plant roots so almost no water is wasted!',
        },
        {
          q: 'Why do growing crops need regular irrigation?',
          svg: ICONS.water,
          opts: ['Water dissolves minerals and helps seeds germinate', 'To make plants rusty', 'To stop sunlight', 'To create weeds'],
          ans: 0,
          explain: 'Plants absorb minerals dissolved in water, and water keeps stems firm and leaves cool.',
        },
      ],
    },
    {
      num: 5,
      id: 'protect',
      title: 'Protect the Crops',
      short: 'Protect',
      icon: ICONS.protect,
      badge: { name: 'Crop Guardian', desc: 'Removed weeds and stopped pests safely!' },
      goal: 13,
      voice: 'Level 5! Protect the crops! Use the Khurpi tool to pull purple weeds, and use organic Neem Oil spray to drive away buzzing pests!',
      instruction: 'Pull every purple weed with the Khurpi and spray every buzzing pest with Neem Oil!',
      fact: 'Weeds steal water, sunlight, and nutrients from crops. Neem oil protects crops naturally!',
      options: [
        { id: 'khurpi', label: 'Khurpi (Weeding Tool)', desc: 'Click purple weeds to uproot them', icon: ICONS.khurpi, good: true, mode: 'weed' },
        { id: 'spray', label: 'Organic Neem Spray', desc: 'Click buzzing pests to protect leaves', icon: ICONS.protect, good: true, mode: 'pest' },
        { id: 'scarecrow', label: 'Keep Scarecrow Ready', desc: 'Scares away hungry birds safely', icon: ICONS.scarecrow, good: true, mode: 'info' },
      ],
      quiz: [
        {
          q: 'What are weeds in a farm field?',
          svg: ICONS.khurpi,
          opts: ['Unwanted wild plants that compete with crops', 'Healthy golden wheat grains', 'Helpful earthworms', 'Water droplets'],
          ans: 0,
          explain: 'Weeds are unwanted plants that steal nutrients, sunlight, and water from our main crop.',
        },
        {
          q: 'Which natural, child-safe spray helps protect crops from insect pests?',
          svg: ICONS.protect,
          opts: ['Neem oil spray', 'Sugar syrup', 'Cooking oil', 'Glue water'],
          ans: 0,
          explain: 'Neem oil is an eco-friendly natural pesticide that keeps pests away without harming the soil.',
        },
      ],
    },
    {
      num: 6,
      id: 'harvest',
      title: 'Harvest Time',
      short: 'Harvest',
      icon: ICONS.harvest,
      badge: { name: 'Golden Harvester', desc: 'Harvested the ripe golden wheat on time!' },
      goal: 20,
      voice: 'Level 6! Harvest time! First check if the crop is golden and ripe. Then use the sickle or yellow combine harvester to gather all 20 wheat plots!',
      instruction: 'Choose the Sickle or Combine Harvester and reap all 20 ripe golden wheat plots!',
      fact: 'When wheat turns bright golden-yellow and grains feel dry and hard, it is ready to harvest!',
      options: [
        { id: 'sickle', label: 'Sharp Curved Sickle', desc: 'Traditional hand tool to cut ripe wheat', icon: ICONS.sickle, good: true },
        { id: 'harvester', label: 'Combine Harvester', desc: 'Fast machine that cuts & threshes grain', icon: ICONS.harvest, good: true },
        { id: 'too_early', label: 'Harvest While Green', desc: 'Unripe soft grains spoil fast', icon: ICONS.harvest, good: false, why: 'Green crops are not mature yet! Wait until grains turn golden and dry.' },
      ],
      quiz: [
        {
          q: 'How can a farmer tell wheat crops are ready to harvest?',
          svg: ICONS.harvest,
          opts: ['Stalks turn golden-yellow and grains feel hard', 'Leaves are tiny green sprouts', 'Soil is dry and empty', 'It is snowing'],
          ans: 0,
          explain: 'Mature wheat turns bright golden-yellow and the grain ears droop with dry, firm seeds.',
        },
        {
          q: 'Which hand tool is commonly used in India to cut wheat crops?',
          svg: ICONS.sickle,
          opts: ['Sickle', 'Spoon', 'Ruler', 'Eraser'],
          ans: 0,
          explain: 'Farmers hold a bunch of wheat stalks and cut them neatly near the ground with a curved sickle.',
        },
      ],
    },
    {
      num: 7,
      id: 'store',
      title: 'Store the Grains',
      short: 'Store',
      icon: ICONS.storage,
      badge: { name: 'Grain Keeper', desc: 'Dried and stored grains safely in the granary!' },
      goal: 3,
      voice: 'Level 7! Store the grains safely! First dry the harvested wheat in the sun, add dried neem leaves to stop insects, and store the gunny bags inside the dry granary!',
      instruction: 'Complete all 3 steps: Dry in sun → Add neem leaves → Pack & store in the dry Granary!',
      fact: 'Fresh grains have moisture that causes mould. Sun-drying and dried neem leaves keep grains safe for months!',
      options: [
        { id: 'dry', label: '1. Sun-Dry on Mat', desc: 'Lower grain moisture so mould cannot grow', icon: ICONS.harvest, good: true, step: 'dry' },
        { id: 'neem', label: '2. Add Dried Neem Leaves', desc: 'Natural insect & pest shield inside bags', icon: ICONS.protect, good: true, step: 'neem' },
        { id: 'granary', label: '3. Store in Dry Granary', desc: 'Safe raised bags away from puddles & rats', icon: ICONS.storage, good: true, step: 'granary' },
        { id: 'puddle', label: 'Leave Near Wet Puddle', desc: 'Damp air ruins grain with fungus!', icon: ICONS.water, good: false, why: 'Moisture causes fungus and rot! Never store grains near wet ground or puddles.' },
      ],
      quiz: [
        {
          q: 'Why must freshly harvested grains be dried in the sun before storing?',
          svg: ICONS.storage,
          opts: ['To remove moisture and prevent mould and rot', 'To make them purple', 'To attract rats', 'To turn them into soup'],
          ans: 0,
          explain: 'Sun-drying removes extra moisture so fungi, bacteria, and insects cannot spoil the stored harvest.',
        },
        {
          q: 'Why do households put dried neem leaves inside grain storage containers?',
          svg: ICONS.protect,
          opts: ['To naturally keep insects away from grains', 'To make grains wet', 'To add sand', 'To melt the bag'],
          ans: 0,
          explain: 'Dried neem leaves act as a safe, natural insect repellent in homes and traditional granaries.',
        },
      ],
    },
  ];

  const TOOL_MATCH_PAIRS = [
    { id: 'plough', name: 'Plough / Tractor', fn: 'Loosens and turns the soil before sowing', icon: ICONS.plough },
    { id: 'drill', name: 'Seed Drill', fn: 'Sows seeds evenly at proper spacing and depth', icon: ICONS.seeds },
    { id: 'manure', name: 'Compost Bucket', fn: 'Adds natural organic nutrients (humus) to soil', icon: ICONS.manure },
    { id: 'sprinkler', name: 'Drip / Sprinkler', fn: 'Waters growing crops while saving water', icon: ICONS.sprinkler },
    { id: 'khurpi', name: 'Khurpi', fn: 'Uproots unwanted weeds from between crops', icon: ICONS.khurpi },
    { id: 'sickle', name: 'Sickle', fn: 'Cuts mature golden wheat stalks at harvest', icon: ICONS.sickle },
    { id: 'silo', name: 'Gunny Bag & Silo', fn: 'Keeps dried grains safe from pests and rain', icon: ICONS.bag },
  ];

  const CROP_DOCTOR_CASES = [
    {
      id: 'yellow',
      title: 'Case 1: Pale Yellow Leaves',
      symptom: 'The wheat sprouts are short and turning pale yellow instead of bright green.',
      stagePreset: 3,
      plotColor: 'pale',
      wilt: 0.15,
      opts: [
        { id: 'manure', label: 'Add Organic Manure / Nitrogen Fertiliser', ok: true },
        { id: 'harvest', label: 'Harvest them immediately', ok: false },
        { id: 'salt', label: 'Pour salty sea water', ok: false },
      ],
      explain: 'Pale yellow leaves usually mean the soil lacks nitrogen and nutrients — compost manure or balanced fertiliser fixes it!',
    },
    {
      id: 'wilting',
      title: 'Case 2: Drooping & Cracked Soil',
      symptom: 'The soil looks pale and cracked. Leaves are drooping sadly in the warm sun.',
      stagePreset: 4,
      plotColor: 'green',
      wilt: 0.85,
      opts: [
        { id: 'water', label: 'Irrigate using Drip or Sprinklers', ok: true },
        { id: 'stop', label: 'Cover the whole farm with stones', ok: false },
        { id: 'pull', label: 'Pull out the wheat plants', ok: false },
      ],
      explain: 'Drooping plants and cracked dry soil are signs of thirst — smart irrigation quickly revives the crops!',
    },
    {
      id: 'pests',
      title: 'Case 3: Buzzing Insects & Holes',
      symptom: 'Red beetles and locusts are circling the field and chewing tiny holes in green leaves.',
      stagePreset: 5,
      plotColor: 'green',
      wilt: 0.25,
      opts: [
        { id: 'spray', label: 'Spray Eco-Friendly Neem Oil', ok: true },
        { id: 'dump', label: 'Dump extra seeds on top', ok: false },
        { id: 'dry', label: 'Leave the grains in a wet puddle', ok: false },
      ],
      explain: 'Chewed leaves and buzzing bugs mean a pest attack! Safe organic neem spray drives pests away.',
    },
    {
      id: 'weeds',
      title: 'Case 4: Choked by Wild Plants',
      symptom: 'Spiky purple wild plants are growing everywhere and stealing sunlight from the wheat.',
      stagePreset: 5,
      plotColor: 'pale',
      wilt: 0.35,
      opts: [
        { id: 'weed', label: 'Remove weeds carefully using a Khurpi', ok: true },
        { id: 'ignore', label: 'Feed the purple plants extra manure', ok: false },
        { id: 'wet', label: 'Flood the granary with water', ok: false },
      ],
      explain: 'Weeds rob crops of water and minerals. Uprooting them with a khurpi helps wheat thrive!',
    },
  ];

  const SPOT_MISTAKES = [
    {
      id: 'dry_crop',
      title: 'Mistake 1: Check the Irrigation!',
      prompt: 'Look closely at the 3D farm field! Spot the dry, neglected plots that need urgent help.',
      stagePreset: 4,
      targetPlots: [6, 7, 11, 12],
      fixLabel: 'Missing water! These thirsty plots have cracked dry soil while the rest is moist.',
    },
    {
      id: 'weeds_attack',
      title: 'Mistake 2: Spot the Crop Thieves!',
      prompt: 'Something unwanted is growing inside our healthy green wheat field. Click the mistake in 3D!',
      stagePreset: 5,
      targetPlots: [4, 9, 12],
      fixLabel: 'Purple weeds spotted! They steal water and sunlight from the crop and must be pulled with a Khurpi.',
    },
    {
      id: 'unripe_harvest',
      title: 'Mistake 3: Too Early to Harvest?',
      prompt: 'A farmer wants to harvest tomorrow. Click the unripe GREEN section that is NOT ready yet!',
      stagePreset: 6,
      targetPlots: [13, 14, 18, 19],
      fixLabel: 'Good eye! Green unripe stalks are still growing and should wait until they turn golden.',
    },
  ];

  const HARVEST_STATES = [
    { id: 'sprout', name: 'Day 20 — Young Green Sprouts', desc: 'Short, soft green leaves. Grain heads have not formed yet.', moisture: '78%', color: '#50b538', ready: false, h: 0.3 },
    { id: 'milky', name: 'Day 65 — Green-Yellow Plants', desc: 'Tall stalks, grains are still soft and milky inside.', moisture: '44%', color: '#a8c23c', ready: false, h: 0.72 },
    { id: 'golden', name: 'Day 110 — Bright Golden Wheat', desc: 'Stalks are sunny golden-yellow, grain ears droop & feel dry and firm!', moisture: '16%', color: '#f2bf38', ready: true, h: 1.0 },
    { id: 'rotten', name: 'Day 150 — Rain-Soaked & Overripe', desc: 'Grain ears have fallen on wet soil and started spoiling.', moisture: '32%', color: '#7a6345', ready: false, h: 0.65 },
  ];

  global.FARM_DATA = {
    ICONS,
    STAGES,
    TOOL_MATCH_PAIRS,
    CROP_DOCTOR_CASES,
    SPOT_MISTAKES,
    HARVEST_STATES,
  };
})(window);
