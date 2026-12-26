export const synthMacros = [
  ["blend", "Blend"],
  ["detune", "Detune"],
  ["attack", "Attack"],
  ["release", "Release"],
  ["cutoff", "Cutoff"],
  ["resonance", "Resonance"],
  ["motion", "Motion"],
  ["drive", "Drive"],
  ["noise", "Noise"],
  ["glide", "Glide"],
  ["decay", "Decay"],
  ["sustain", "Sustain"],
  ["contour", "Filter contour"],
];

export const drumMacros = [
  null,
  [0, "Pitch"],
  null,
  [2, "Decay"],
  null,
  [7, "Distortion"],
  null,
  [4, "EQ"],
];

export const factoryMacros = [
  ["blend", "Oscillator"],
  ["detune", "Oscillator Mod"],
  ["release", "Amp Envelope"],
  ["contour", "Filter Envelope"],
  ["cutoff", "Filter Frequency"],
  ["resonance", "Resonance"],
  ["motion", "Modulation"],
  ["drive", "FX"],
];

const legacyMacros = synthMacros.slice(0, 8).map(([key]) => key);

export const waves = [
  "sine",
  "triangle",
  "sawtooth",
  "square",
  "glass",
  "reed",
  "hollow",
  "chime",
];
export const filters = ["lowpass", "bandpass", "highpass"];
export const voiceModes = ["poly", "mono", "legato"];
export const modulation = ["pitch", "filter", "amp"];

const base = Object.fromEntries(synthMacros.map(([key]) => [key, 0]));
Object.assign(base, {
  cutoff: 0.85,
  resonance: 0.07,
  release: 0.28,
  decay: 0.3,
  sustain: 0.75,
});

export const packNames = [
  "Foundation",
  "Warehouse",
  "Drift",
  "Voltage",
  "Ember",
  "Tidal",
  "Cassette",
];
export const patchCount = 128;
export const sampleCount = 64;

// One name per preset. No word is used twice.
const names = [
  `Onyx Opal Quartz Amber Cobalt Ivory Jade Topaz
    Garnet Zircon Agate Beryl Flint Mica Pearl Ruby
    Slate Umber Ochre Indigo Violet Crimson Scarlet Azure
    Cerulean Teal Saffron Sable Argent Copper Bronze Pewter
    Halo Corona Zenith Nadir Solstice Equinox Aurora Nimbus
    Cirrus Stratus Cumulus Zephyr Mistral Sirocco Monsoon Tempest
    Vesper Matins Meridian Horizon Apogee Perigee Parallax Eclipse
    Umbra Penumbra Lumen Candela Prism Spectra Mirage Oasis
    Dune Mesa Canyon Summit Ridge Valley Fjord Glacier
    Tundra Savanna Prairie Steppe Delta Basin Atlas Orion
    Lyra Vega Rigel Altair Deneb Sirius Castor Pollux
    Antares Mira Capella Procyon Spica Regulus Cassia Juniper
    Laurel Myrtle Acacia Willow Aspen Alder Linden Rowan
    Falcon Osprey Heron Ibis Kestrel Merlin Harrier Swift
    Lark Wren Cipher Sigil Rune Totem Emblem Crest
    Banner Beacon Lantern Compass Anthem Canto Sonnet Madrigal`,
  `Piston Anvil Girder Rivet Bolt Crane Forklift Pallet
    Conduit Turbine Dynamo Gasket Flange Sprocket Ratchet Winch
    Pulley Lever Crank Axle Bearing Camshaft Manifold Exhaust
    Furnace Boiler Smelter Foundry Ingot Alloy Chrome Nickel
    Cinder Asphalt Gravel Mortar Rebar Scaffold Bunker Vault
    Hangar Depot Silo Gantry Catwalk Shutter Grate Vent
    Duct Sump Klaxon Siren Strobe Laser Fogger Subway
    Viaduct Overpass Culvert Sewer Cellar Basement Loft Attic
    Dock Wharf Freight Cargo Haulage Diesel Octane Kerosene
    Solvent Acid Caustic Ferrite Magnet Solenoid Relay Breaker
    Fuse Capacitor Diode Triode Ballast Jackhammer Chisel Mallet
    Wrench Pliers Clamp Vise Lathe Grinder Welder Solder
    Torch Sparkgap Arcweld Hazard Caution Bypass Override Shutdown
    Lockout Payload Tonnage Voltmeter Ampere Kilowatt Megaton Pressure
    Torque Impact Recoil Rumble Clatter Clang Thud Stomp
    Pound Hammer Sledge Ramrod Bulldozer Dredger Derrick Rigging`,
  `Cloud Mist Haze Fog Dew Frost Rime Snowfall
    Sleet Drizzle Petrichor Rainshade Meadow Glade Grove Thicket
    Hollow Dell Moor Heath Fen Marsh Bog Brook
    Creek Rill Spring Pond Mere Tarn Lagoon Moss
    Lichen Fern Clover Sorrel Yarrow Thistle Heather Lavender
    Primrose Foxglove Bluebell Poppy Lotus Lily Iris Orchid
    Magnolia Camellia Twilight Gloaming Daybreak Dawn Sunset Moonrise
    Starfall Midnight Noon Evensong Lullaby Reverie Slumber Daydream
    Trance Stillness Quietude Serenity Solace Repose Respite Idyll
    Pastoral Nocturne Elegy Murmur Whisper Sigh Breath Exhale
    Feather Down Gossamer Silk Velvet Satin Chiffon Muslin
    Linen Cashmere Mohair Flannel Pillow Blanket Hammock Cradle
    Porch Veranda Arbor Pergola Gazebo Orchard Vineyard Pasture
    Hillock Knoll Upland Lowland Vale Glen Cove Inlet
    Estuary Shallows Ripple Eddy Swirl Meander Wander Amble
    Saunter Float Hover Glide Soar Waft Lilt Sway`,
  `Pixel Vector Raster Sprite Voxel Shader Kernel Daemon
    Socket Packet Buffer Cache Stack Heap Byte Nibble
    Qubit Photon Proton Neutron Quark Lepton Boson Muon
    Gluon Plasma Ion Anode Cathode Neon Argon Xenon
    Krypton Radon Helium Lithium Cesium Iridium Osmium Pulsar
    Quasar Nova Nebula Comet Meteor Bolide Asteroid Zodiac
    Cosmos Warp Flux Surge Spike Jolt Zap Arc
    Glitch Scanline Bitmap Modem Router Firewall Proxy Cursor
    Macro Syntax Lambda Sigma Omega Alpha Gamma Theta
    Kappa Epsilon Zeta Vertex Matrix Tensor Scalar Fractal
    Modulus Integer Binary Ternary Hexcode Gigahertz Terabit Megapixel
    Hologram Android Cyborg Mecha Drone Servo Actuator Sensor
    Radar Sonar Lidar Uplink Downlink Satellite Orbiter Rover
    Lander Booster Thruster Ignition Liftoff Reentry Starship Cockpit
    Visor Exosuit Railgun Ionize Overclock Turbo Nitro Hyper
    Ultra Mega Quantum Synapse Neuron Cortex Axon Dendrite`,
  `Kindling Tinder Bonfire Campfire Hearth Chimney Coal Charcoal
    Soot Ash Blaze Flare Flicker Glow Smoulder Sear
    Scorch Toast Roast Braise Simmer Cedar Maple Walnut
    Hickory Chestnut Hazel Mahogany Teak Ebony Rosewood Sandal
    Redwood Sequoia Cypress Pinewood Birch Beech Elm Oak
    Bamboo Rattan Wicker Cane Reed Twine Jute Hemp
    Burlap Leather Suede Hide Antler Clay Kiln Terracota
    Adobe Brick Loam Peat Sienna Russet Auburn Sorghum
    Harvest Sheaf Barley Rye Wheat Malt Hops Cider
    Mead Brandy Whiskey Bourbon Cognac Molasses Honey Nectar
    Caramel Toffee Praline Cocoa Mocha Espresso Cinnamon Clove
    Nutmeg Ginger Cardamom Paprika Cayenne Chipotle Pepper Cumin
    Anise Fennel Sumac Tamarind Vanilla Almond Pecan Pumpkin
    Quince Persimmon Apricot Fig Date Raisin Currant Damson
    Mulberry Bramble Acorn Conker Gourd Squash Marigold Sunflower
    Dahlia Aster Sepia Cinnabar Carnelian Jasper Sassafras Woodsmoke`,
  `Tide Surf Swell Whitecap Riptide Undertow Backwash Spindrift
    Foam Spray Brine Kelp Algae Coral Reef Atoll
    Shoal Sandbar Trench Abyss Fathom Pelagic Benthic Mariner
    Sailor Skipper Helm Rudder Keel Mast Spinnaker Jib
    Anchor Buoy Harbor Marina Jetty Pier Quay Lighthouse
    Foghorn Sextant Astrolabe Galleon Schooner Frigate Sloop Ketch
    Yawl Skiff Canoe Kayak Raft Dory Trawler Nautilus
    Ammonite Conch Whelk Cowrie Scallop Oyster Mussel Limpet
    Barnacle Urchin Starfish Anemone Medusa Jellyfish Manta Marlin
    Tarpon Barracuda Tuna Mackerel Herring Sardine Anchovy Salmon
    Trout Grouper Snapper Wrasse Blenny Goby Seahorse Octopus
    Squid Cuttle Krill Plankton Dolphin Porpoise Orca Beluga
    Narwhal Walrus Otter Seal Manatee Dugong Turtle Albatross
    Petrel Gannet Puffin Tern Gull Cormorant Pelican Skua
    Neptune Triton Nereid Kraken Selkie Mermaid Atlantis Lemuria
    Aquamarine Seafoam Abalone Driftwood Saltmarsh Maelstrom Vortex Lodestar`,
  `Vinyl Crackle Hiss Wow Flutter Reel Spool Ferric
    Groove Needle Stylus Platter Dubplate Acetate Shellac Sleeve
    Bootleg Mixtape Rewind Sampler Chop Loop Dusty Grain
    Warble Wobble Sag Bleed Smear Fade Lofi Downtempo
    Headnod Backbeat Boombap Swung Laidback Lazy Drowsy Hazy
    Foggy Smoky Noir Film Matinee Cinema Projector Flashback
    Memory Nostalgia Polaroid Darkroom Negative Exposure Sepiatone Monochrome
    Rainfall Puddle Gutter Alley Rooftop Stairwell Lobby Motel
    Diner Jukebox Payphone Neonsign Lamppost Sidewalk Crosswalk Commute
    Lastbus Nightshift Insomnia Smokering Ashtray Lowlight Backroom Speakeasy
    Lounge Parlour Bedsit Kettle Teacup Coffee Raincoat Umbrella
    Cardigan Corduroy Denim Paperback Postcard Letter Inkwell Typewriter
    Cigar Gramophone Wireless Antenna Shortwave Longwave Deadair Interlude
    Outro Downbeat Offbeat Halftime Undertone Lowend Murk Sludge
    Molten Syrup Treacle Narcotic Spellbound Phantom Specter Wraith
    Shadow Silhouette Afterimage Vertigo Deja Limbo Sleepwalk Moody`,
].map((text) => text.split(/\s+/));

// Each column of the preset pads is one kind of sound. A kind lists sixteen
// oscillator pairs, so no two of its presets in a pack share a pair, and the
// ranges its other settings are drawn from.
const kinds = [
  {
    // Bass
    pairs: "sine:triangle triangle:sawtooth sawtooth:square square:sine sine:sawtooth triangle:square hollow:sine reed:sine sawtooth:sawtooth square:square triangle:reed sine:hollow sawtooth:triangle square:triangle glass:sine reed:triangle",
    octaves: [-1, 0, -1, -1],
    modes: ["mono", "mono", "legato", "mono"],
    ranges: { blend: [0.25, 0.6], cutoff: [0.34, 0.62], resonance: [0.08, 0.36], contour: [0.1, 0.6], decay: [0.18, 0.45], sustain: [0.45, 0.85], release: [0.08, 0.25], drive: [0.1, 0.5], detune: [0, 0.18], glide: [0, 0.18] },
  },
  {
    // Keys
    pairs: "sine:glass triangle:sine hollow:triangle sine:chime reed:triangle glass:sine triangle:hollow sine:reed hollow:sine triangle:glass chime:sine square:triangle sine:square reed:sine glass:triangle hollow:glass",
    octaves: [1, 0, 1, 0],
    ranges: { blend: [0.18, 0.48], cutoff: [0.55, 0.82], decay: [0.3, 0.6], sustain: [0.25, 0.6], release: [0.25, 0.55], contour: [0, 0.3], detune: [0.03, 0.2], attack: [0, 0.08] },
  },
  {
    // Pad
    pairs: "sawtooth:sawtooth triangle:glass sawtooth:triangle glass:hollow reed:glass triangle:sawtooth hollow:chime sawtooth:reed glass:sawtooth triangle:triangle sine:sawtooth reed:hollow chime:triangle sawtooth:hollow glass:glass square:sawtooth",
    octaves: [0, 1, 0, -1],
    targets: ["filter", "amp", "filter", "pitch"],
    lfo: [0.08, 0.38],
    ranges: { blend: [0.35, 0.65], cutoff: [0.44, 0.7], resonance: [0.04, 0.2], attack: [0.45, 0.75], release: [0.6, 0.88], sustain: [0.75, 0.95], detune: [0.25, 0.6], motion: [0.08, 0.2] },
  },
  {
    // Pluck
    pairs: "square:reed sawtooth:square triangle:chime square:glass sawtooth:sine hollow:reed square:sawtooth reed:square sawtooth:glass triangle:square square:hollow sawtooth:chime chime:square glass:reed hollow:sawtooth square:sine",
    octaves: [0, 1, 0, 0],
    filters: ["lowpass", "lowpass", "bandpass", "lowpass"],
    ranges: { blend: [0.25, 0.65], cutoff: [0.45, 0.65], resonance: [0.08, 0.28], contour: [0.2, 0.65], decay: [0.14, 0.34], sustain: [0, 0.12], release: [0.12, 0.38], drive: [0, 0.25], detune: [0, 0.15] },
  },
  {
    // Lead
    pairs: "sawtooth:square square:square sawtooth:sawtooth square:sawtooth reed:sawtooth triangle:square sawtooth:chime square:reed hollow:square sawtooth:hollow reed:square glass:sawtooth square:chime triangle:sawtooth sawtooth:glass reed:reed",
    octaves: [0, 1, -1, 0],
    modes: ["legato", "mono", "legato", "poly"],
    targets: ["pitch", "filter", "pitch", "filter"],
    lfo: [0.62, 0.8],
    ranges: { blend: [0.3, 0.55], cutoff: [0.6, 0.82], resonance: [0.08, 0.3], release: [0.18, 0.4], sustain: [0.65, 0.9], detune: [0.08, 0.35], glide: [0.08, 0.3], drive: [0.1, 0.45], motion: [0.05, 0.16], contour: [0, 0.3] },
  },
  {
    // Bell
    pairs: "chime:sine glass:sine chime:glass sine:chime glass:chime sine:glass chime:triangle triangle:chime glass:triangle chime:chime sine:sine triangle:glass chime:hollow hollow:chime glass:glass sine:triangle",
    octaves: [2, 1, 2, 1],
    ranges: { blend: [0.2, 0.5], cutoff: [0.75, 0.92], decay: [0.3, 0.6], sustain: [0, 0.1], release: [0.45, 0.8], detune: [0.02, 0.22] },
  },
  {
    // Organ
    pairs: "sine:sine hollow:sine sine:hollow square:sine triangle:sine reed:hollow hollow:hollow sine:square triangle:hollow hollow:triangle sine:reed reed:sine square:hollow triangle:triangle glass:hollow sine:triangle",
    octaves: [1, 0, -1, 1],
    targets: ["amp", "pitch", "amp", "amp"],
    lfo: [0.6, 0.76],
    ranges: { blend: [0.3, 0.55], cutoff: [0.58, 0.8], sustain: [0.85, 0.95], release: [0.1, 0.3], motion: [0.06, 0.18], drive: [0, 0.3], detune: [0, 0.12], attack: [0, 0.12] },
  },
  {
    // Strings
    pairs: "sawtooth:sawtooth sawtooth:reed reed:sawtooth sawtooth:glass triangle:sawtooth sawtooth:triangle reed:reed sawtooth:square square:reed sawtooth:hollow glass:reed reed:glass triangle:reed sawtooth:chime reed:triangle hollow:sawtooth",
    octaves: [0, 1, 0, -1],
    targets: ["pitch", "filter", "pitch", "filter"],
    lfo: [0.55, 0.72],
    ranges: { blend: [0.4, 0.6], cutoff: [0.55, 0.74], attack: [0.3, 0.55], release: [0.42, 0.68], sustain: [0.8, 0.95], detune: [0.2, 0.45], motion: [0.03, 0.09] },
  },
];

// How each pack leans: brightness, grit, and how slow and long its sounds are.
const flavours = [
  { cutoff: 0, drive: 0, attack: 1, release: 1, detune: 1 },
  { cutoff: -0.04, drive: 0.22, attack: 0.6, release: 0.75, detune: 0.9 },
  { cutoff: -0.08, drive: -0.1, attack: 1.3, release: 1.18, detune: 1.15 },
  { cutoff: 0.07, drive: 0.15, attack: 0.7, release: 0.85, detune: 1.25 },
  { cutoff: -0.06, drive: 0.06, attack: 0.9, release: 0.9, detune: 0.7 },
  { cutoff: 0.03, drive: -0.05, attack: 1.15, release: 1.12, detune: 1.35 },
  { cutoff: -0.17, drive: 0.12, attack: 1, release: 1.05, detune: 1.2 },
];

// The Cassette pack adds tape hiss and a slow wobble in pitch.
const tapePack = 6;

const clamp = (value) => Math.max(0, Math.min(1, value));

export function patchName(index, pack = 0) {
  return names[pack][index];
}

export function makePatch(index, pack = 0) {
  const kind = kinds[index % kinds.length];
  const number = Math.floor(index / kinds.length);
  const pick = (list) => list?.[(number + pack) % list.length];
  const [waveA, waveB] = kind.pairs.split(" ")[(number + pack * 5) % 16].split(":");
  // Irrational strides spread the sixteen presets evenly across each range.
  const spread = ([low, high], key) => {
    const at = (number + 1) * Math.sqrt(key) + pack * Math.sqrt(key + 1);
    return low + (high - low) * (at % 1);
  };
  const values = { ...base };
  const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31];
  Object.entries(kind.ranges).forEach(([key, range], position) => {
    values[key] = spread(range, primes[position]);
  });
  const flavour = flavours[pack];
  values.cutoff = clamp(values.cutoff + flavour.cutoff);
  values.drive = clamp(values.drive + flavour.drive);
  for (const key of ["attack", "release", "detune"])
    values[key] = clamp(values[key] * flavour[key]);
  const filter = pick(kind.filters) ?? "lowpass";
  // A bandpass set high above the note leaves almost nothing to hear.
  if (filter === "bandpass") values.cutoff *= 0.62;
  const tape = pack === tapePack;
  if (tape) {
    values.noise = spread([0.025, 0.11], 41);
    values.motion = spread([0.07, 0.16], 43);
  }
  for (const key of Object.keys(values))
    values[key] = Math.round(values[key] * 1000) / 1000;
  return {
    name: patchName(index, pack),
    waveA,
    waveB,
    octave: pick(kind.octaves),
    mode: pick(kind.modes) ?? "poly",
    filter,
    target: tape ? "pitch" : (pick(kind.targets) ?? "filter"),
    lfoRate:
      tape || kind.lfo
        ? Math.round(spread(tape ? [0.18, 0.42] : kind.lfo, 37) * 1000) / 1000
        : 0.27,
    values,
    macros: factoryMacros.map(([key]) => key),
  };
}

export function hasFactoryPatch(part, pack) {
  const matches = ({ values, macros, ...patch }) =>
    Object.entries(patch).every(([key, value]) => part.patch[key] === value) &&
    Object.entries(values).every(
      ([key, value]) => part.patch.values[key] === value,
    ) &&
    macros.every(
      (key, index) =>
        part.patch.macros[index] === key &&
        part.settings[index] === values[key],
    );

  return (
    matches(makePatch(part.preset, pack)) ||
    packNames.some((_, bank) => matches(makePatch(part.preset, bank)))
  );
}

export function upgradeSoundMacros(part) {
  if (!part.patch) {
    part.settings[4] /= 2;
    for (const { steps } of part.patterns) {
      for (const { macros } of steps) {
        if (macros[4] != null) macros[4] /= 2;
      }
    }
    return;
  }
  if (!legacyMacros.every((key, index) => part.patch.macros[index] === key))
    return;

  const steps = part.patterns.flatMap((pattern) => pattern.steps);
  if (steps.some(({ macros }) => macros[2] != null)) return;
  part.patch.values.attack = part.settings[2];
  part.patch.macros = factoryMacros.map(([key]) => key);
  part.settings[2] = part.settings[3];
  part.settings[3] = part.patch.values.contour;
  for (const { macros } of steps) {
    if (macros[3] == null) continue;
    macros[2] = macros[3];
    delete macros[3];
  }
}

export function patchValues(patch, macros) {
  const values = { ...patch.values };
  patch.macros.forEach((key, index) => {
    values[key] = macros[index] ?? values[key];
  });
  return values;
}

const basicSamples = [
  "Kick",
  "Snare",
  "Closed hat",
  "Clap",
  "Deep kick",
  "Rim",
  "Open hat",
  "Snap",
  "Short kick",
  "Brush",
  "Shaker",
  "Block",
  "Thump",
  "Low tom",
  "Metal",
  "Stick",
];

export const sampleNames = Array.from({ length: sampleCount }, (_, index) => {
  const bank = Math.floor(index / basicSamples.length);
  return bank
    ? `${["", "Compact", "Resonant", "Airy"][bank]} ${basicSamples[index % 16]}`
    : basicSamples[index];
});
