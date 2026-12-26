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
  "organ",
  "pulse",
  "vocal",
  "buzz",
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

// Each column of the preset pads is one kind of sound. A kind lists the choices
// and ranges its presets are drawn from. Intervals are semitones between the two
// oscillators, and ratios set the FM modulator against the played note.
const kinds = [
  {
    label: "Bass",
    waves: "sine triangle sawtooth square hollow reed pulse organ buzz",
    octaves: [-1, -1, 0],
    intervals: [0, 0, 0, 7],
    modes: ["mono", "mono", "legato"],
    filters: ["lowpass"],
    targets: ["filter", "filter", "amp"],
    lfo: [0.3, 0.85],
    ratios: [0.5, 1, 1, 2, 3],
    fm: 0.45,
    ranges: { blend: [0.15, 0.7], cutoff: [0.25, 0.72], resonance: [0, 0.6], contour: [0, 0.85], attack: [0, 0.12], decay: [0.1, 0.65], sustain: [0.2, 0.9], release: [0.04, 0.35], drive: [0, 0.75], detune: [0, 0.3], glide: [0, 0.2], motion: [0, 0.25] },
  },
  {
    label: "Keys",
    waves: "sine triangle hollow glass chime reed organ pulse vocal square",
    octaves: [0, 0, 1],
    intervals: [0, 0, 7, 12],
    filters: ["lowpass"],
    targets: ["amp", "pitch", "filter"],
    lfo: [0.4, 0.75],
    ratios: [1, 1, 2, 3, 4, 7],
    fm: 0.6,
    ranges: { blend: [0.1, 0.6], cutoff: [0.45, 0.9], resonance: [0, 0.3], contour: [0, 0.6], attack: [0, 0.15], decay: [0.2, 0.8], sustain: [0.1, 0.7], release: [0.15, 0.65], drive: [0, 0.35], detune: [0, 0.3], motion: [0, 0.2] },
  },
  {
    label: "Pad",
    waves: "sawtooth triangle glass hollow reed chime sine vocal organ pulse square",
    octaves: [-1, 0, 0, 1],
    intervals: [0, 0, 5, 7, 12],
    filters: ["lowpass", "lowpass", "bandpass", "highpass"],
    targets: ["filter", "amp", "pitch"],
    lfo: [0.05, 0.6],
    ratios: [0.5, 1, 2, 3],
    fm: 0.3,
    ranges: { blend: [0.25, 0.75], cutoff: [0.3, 0.82], resonance: [0, 0.45], attack: [0.25, 0.9], release: [0.45, 0.95], sustain: [0.55, 1], detune: [0.05, 0.75], motion: [0, 0.55], noise: [0, 0.12] },
  },
  {
    label: "Pluck",
    waves: "square sawtooth triangle chime glass reed hollow sine pulse buzz vocal",
    octaves: [0, 0, 1],
    intervals: [0, 0, 7, 12],
    filters: ["lowpass", "lowpass", "bandpass", "highpass"],
    targets: ["filter"],
    ratios: [1, 2, 3, 5, 1.41],
    fm: 0.4,
    ranges: { blend: [0.2, 0.7], cutoff: [0.35, 0.75], resonance: [0, 0.6], contour: [0, 0.85], decay: [0.08, 0.55], sustain: [0, 0.15], release: [0.05, 0.55], drive: [0, 0.45], detune: [0, 0.35], noise: [0, 0.14] },
  },
  {
    label: "Lead",
    waves: "sawtooth square reed triangle chime hollow glass pulse buzz vocal organ",
    octaves: [-1, 0, 0, 1],
    intervals: [0, 0, 5, 7, 12],
    modes: ["legato", "mono", "poly"],
    filters: ["lowpass", "lowpass", "bandpass"],
    targets: ["pitch", "filter", "amp"],
    lfo: [0.45, 0.95],
    ratios: [1, 2, 3, 4, 1.5],
    fm: 0.4,
    ranges: { blend: [0.2, 0.7], cutoff: [0.45, 0.9], resonance: [0, 0.6], attack: [0, 0.3], release: [0.1, 0.55], sustain: [0.45, 0.95], decay: [0.15, 0.6], detune: [0, 0.6], glide: [0, 0.4], drive: [0, 0.7], motion: [0, 0.4], contour: [0, 0.6] },
  },
  {
    label: "Bell",
    waves: "chime glass sine triangle hollow organ",
    octaves: [1, 1, 2],
    intervals: [0, 0, 4, 7, 12],
    filters: ["lowpass", "lowpass", "highpass"],
    targets: ["amp", "pitch"],
    lfo: [0.4, 0.8],
    ratios: [1.41, 2.76, 3.5, 4.2, 5.4, 7],
    fm: 0.75,
    ranges: { blend: [0.15, 0.65], cutoff: [0.55, 0.95], decay: [0.15, 0.85], sustain: [0, 0.15], release: [0.3, 0.95], detune: [0, 0.4], motion: [0, 0.3] },
  },
  {
    label: "Organ",
    waves: "sine hollow square triangle reed glass organ pulse vocal",
    octaves: [-1, 0, 1, 1],
    intervals: [0, 0, 7, 12],
    filters: ["lowpass"],
    targets: ["amp", "pitch", "amp"],
    lfo: [0.45, 0.9],
    ratios: [1, 2, 3, 4, 6],
    fm: 0.25,
    ranges: { blend: [0.2, 0.7], cutoff: [0.4, 0.92], resonance: [0, 0.25], sustain: [0.8, 1], release: [0.05, 0.4], motion: [0, 0.45], drive: [0, 0.6], detune: [0, 0.25], attack: [0, 0.2], noise: [0, 0.08] },
  },
  {
    label: "Strings",
    waves: "sawtooth reed glass triangle square chime hollow vocal buzz pulse",
    octaves: [-1, 0, 0, 1],
    intervals: [0, 0, 7, 12],
    filters: ["lowpass", "lowpass", "bandpass", "highpass"],
    targets: ["pitch", "filter", "amp"],
    lfo: [0.35, 0.8],
    ratios: [1, 2, 3],
    fm: 0.2,
    ranges: { blend: [0.3, 0.7], cutoff: [0.4, 0.85], resonance: [0, 0.35], attack: [0.12, 0.7], release: [0.3, 0.8], sustain: [0.65, 1], detune: [0.1, 0.65], motion: [0, 0.3], contour: [0, 0.3], noise: [0, 0.08] },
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

// Which draft of each preset to use. tools/pick-presets.mjs chooses them by
// ear-like comparison of rendered audio, so run it again after changing the
// recipes above or the synth engine.
const picks = [
  "0 0 29 28 31 17 0 1 25 18 36 22 25 4 8 36 4 4 36 28 28 24 18 28 8 9 37 7 27 28 38 13 17 2 11 9 5 36 14 9 14 39 16 8 3 23 32 12 14 13 6 36 19 20 3 27 14 17 6 39 21 29 8 14 37 29 14 19 32 4 31 15 9 34 14 23 12 38 33 27 24 13 2 37 7 15 2 11 19 18 6 36 36 3 27 10 31 12 38 13 11 32 32 8 14 30 8 26 3 31 10 4 7 34 31 22 22 22 10 14 11 38 7 15 25 20 18 27",
  "13 18 31 21 39 8 18 32 23 2 2 1 14 2 3 9 36 15 16 33 38 23 23 1 30 1 4 18 11 2 22 9 33 30 13 29 27 27 6 17 21 38 11 1 30 8 21 23 33 6 31 10 9 12 34 20 2 10 32 38 23 33 35 6 22 19 19 36 37 5 3 23 30 0 20 33 27 31 20 3 12 14 27 4 24 28 38 14 13 11 24 39 2 24 20 10 20 8 21 32 30 37 1 33 24 12 21 26 39 37 22 38 21 9 1 13 2 34 25 15 24 26 12 22 2 31 33 10",
  "37 4 25 23 3 28 2 1 14 23 16 12 18 15 37 35 20 10 24 10 39 7 36 34 27 36 19 14 29 31 14 39 24 11 18 32 20 31 23 26 9 9 12 27 15 5 2 20 1 0 18 11 25 21 37 39 1 7 27 33 36 1 10 12 14 31 19 24 21 26 30 23 8 27 25 10 1 12 5 39 10 9 37 6 20 0 29 0 20 16 20 34 16 28 18 0 12 10 21 32 3 22 26 21 12 13 30 32 13 5 34 1 4 7 35 31 15 28 11 23 6 38 37 4 27 21 25 39",
  "15 9 5 34 18 17 26 2 12 26 15 17 20 19 36 7 2 13 37 20 17 15 9 36 11 35 32 32 8 27 36 35 30 20 32 35 18 32 13 14 21 19 28 15 23 33 2 19 18 19 27 33 27 0 38 8 11 32 13 20 16 3 38 6 12 25 39 5 21 1 10 30 24 28 39 24 31 3 24 17 13 6 11 36 23 1 10 11 13 31 5 29 0 25 4 30 31 21 22 7 35 18 4 25 0 25 22 8 5 6 0 34 34 27 17 7 25 20 33 28 27 17 12 33 14 17 11 32",
  "5 35 0 9 16 17 1 2 16 9 12 26 6 32 36 3 18 28 19 31 23 5 8 17 17 17 37 25 21 4 33 33 22 33 8 35 10 0 32 36 30 20 33 3 35 11 21 2 11 11 33 38 25 35 35 8 13 9 32 8 5 4 21 28 21 31 27 34 0 18 22 39 18 38 15 32 10 6 31 32 6 12 25 19 14 26 21 39 33 7 13 21 21 9 20 22 26 7 35 18 31 25 7 37 36 31 1 4 4 14 29 16 24 30 37 32 31 8 7 21 30 19 37 16 9 25 9 1",
  "29 29 33 9 36 14 3 3 3 8 19 32 2 1 20 10 30 33 23 5 20 34 14 18 2 35 25 6 31 38 2 22 3 5 10 2 9 13 10 1 20 0 1 8 16 15 30 33 32 22 39 4 19 26 7 24 26 35 4 11 1 4 8 27 1 37 14 21 39 26 16 26 32 0 32 26 9 26 12 15 24 33 19 3 36 35 11 10 17 36 17 16 15 23 4 20 38 15 39 1 21 35 32 22 5 27 12 27 2 6 16 9 26 33 16 26 14 2 37 12 23 17 12 15 20 4 29 0",
  "7 35 34 35 33 32 25 11 4 8 21 38 21 37 22 13 19 4 19 19 35 26 11 2 7 36 35 4 9 32 20 2 25 27 35 20 28 35 19 26 17 24 21 37 34 3 29 34 31 6 19 24 25 1 25 15 11 21 20 32 11 1 10 28 14 32 35 36 18 25 31 24 22 18 21 6 38 7 23 10 18 23 17 16 39 36 24 15 34 13 23 37 5 3 16 37 27 8 17 8 14 38 4 3 21 24 16 7 34 23 36 0 12 5 29 11 23 9 2 23 24 32 21 16 8 26 4 37",
].map((text) => text.split(" ").map(Number));

const clamp = (value) => Math.max(0, Math.min(1, value));
const round = (value) => Math.round(value * 1000) / 1000;

function generator(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function patchName(index, pack = 0) {
  return `${names[pack][index]} ${kinds[index % kinds.length].label}`;
}

export function draftPatch(index, pack, draft) {
  const kind = kinds[index % kinds.length];
  const random = generator(pack * 1000003 + index * 1009 + draft);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const between = ([low, high]) => low + (high - low) * random();
  const waveList = kind.waves.split(" ");
  const values = { ...base };
  for (const [key, range] of Object.entries(kind.ranges))
    values[key] = between(range);
  const flavour = flavours[pack];
  values.cutoff = clamp(values.cutoff + flavour.cutoff);
  values.drive = clamp(values.drive + flavour.drive);
  for (const key of ["attack", "release", "detune"])
    values[key] = clamp(values[key] * flavour[key]);
  const filter = pick(kind.filters);
  // A bandpass or highpass set far above the note leaves little to hear.
  if (filter !== "lowpass") values.cutoff *= 0.62;
  const tape = pack === tapePack;
  if (tape) {
    values.noise = between([0.025, 0.11]);
    values.motion = between([0.07, 0.16]);
  }
  for (const key of Object.keys(values)) values[key] = round(values[key]);
  const fm = random() < kind.fm;
  return {
    name: patchName(index, pack),
    waveA: pick(waveList),
    waveB: pick(waveList),
    octave: pick(kind.octaves),
    interval: pick(kind.intervals),
    fmRatio: fm ? pick(kind.ratios) : 1,
    fmDepth: fm ? round(between([0.08, 0.8])) : 0,
    fmHold: fm ? round(random()) : 0,
    mode: kind.modes ? pick(kind.modes) : "poly",
    filter,
    target: tape ? "pitch" : pick(kind.targets),
    lfoRate: round(tape ? between([0.18, 0.42]) : between(kind.lfo ?? [0.27, 0.27])),
    values,
    macros: factoryMacros.map(([key]) => key),
  };
}

export function makePatch(index, pack = 0) {
  return draftPatch(index, pack, picks[pack]?.[index] ?? 0);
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

// A word for each pack and each of its four sets of sixteen drum samples.
const drumWords = [
  "Granite Pebble Marble Chalk",
  "Iron Tin Steel Zinc",
  "Cotton Dandelion Willow Cloudy",
  "Laser Micro Plasma Static",
  "Timber Twig Drum Smoke",
  "Ocean Minnow Cavern Bubble",
  "Vinyl Pocket Spring Hiss",
].map((text) => text.split(" "));

export function drumName(index, pack = 0) {
  const word = drumWords[pack][Math.floor(index / basicSamples.length)];
  return `${word} ${basicSamples[index % basicSamples.length].toLowerCase()}`;
}
