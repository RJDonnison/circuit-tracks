# Groove project plan

Build an offline, serverless groovebox with the hands-on sequencing, control placement and immediate pad feedback of the Novation Circuit Tracks. [Phase 0](docs/phase-0.md) is the feature and interaction baseline; where it differs from the initial proposal, use the verified behavior there.

## Product requirements

- Desktop/laptop with mouse and keyboard; iPad Safari and Android Chrome with multitouch and landscape-first layout. Keep the 8 × 4 grid and a usable portrait layout.
- Original hardware-style enclosure, 32 illuminated pads, eight staggered macro encoders, master volume and filter, track buttons, and hardware-style shortcuts and Shift functions. Prefer sparse feedback in the panel itself over a DAW timeline.
- Eight sequencer tracks: two six-voice polyphonic synth tracks, two tracks that retain the MIDI sequencing workflow but control two additional internal synths with macro mappings, and four sample-based drum tracks. Two independent local audio file players replace the two hardware inputs and are available to the mixer, sends and sidechain. No external gear is needed.
- Eight patterns per track, up to 32 steps, with chaining, independent lengths/start/end/rates/play directions, microtiming, velocity, gate/ties, probability, mutation, live and step entry, quantized and unquantized recording, and per-step and live macro automation.
- Scales, octave shifts and Expanded Note; drum sample audition and flip, retriggers and shaping; mute/pan/level, rhythmic sidechain, delay and reverb sends, master filter and compressor; 16 scenes with pattern chains and mute states.
- Local project recovery, 64 project slots per pack, pack management, sample import and portable backups. Export live performances and finite scene chains to stereo WAV; 16-bit and 24-bit are planned. No accounts, subscriptions or application backend.

## Sound and feel

Use an original synth design with two oscillators, analogue-style waves plus wavetables, noise, multimode resonant filters, envelopes, LFOs, modulation routing, glide, mono/poly/legato behavior, drive, and eight assignable macros. Match the hardware’s workflow and broad musical character; exact factory patch or DSP reproduction is not a release criterion. The four drum tracks should cover pitch, decay, grit and filtering with per-step sample changes and automation.

Start with **Foundation** (classic electronic sounds) and a small original prototype kit. The full factory target remains Foundation, **Warehouse** (techno/house), **Drift** (ambient and downtempo), and **Voltage** (breakbeat and bass), each with 64 one-shots, 128 patches, 8 demo projects and 8 loops. Ship sounds created for Groove with documented distribution rights or individually verified CC0 assets. Record asset ID, title, creator, source/version and license in a manifest, and retain evidence of clearance for app bundling, redistribution, modification and commercial musical use. Keep manufacturer photos as outbound references and do not bundle Novation factory content. No sounds are supplied by Phase 0.

## Architecture and hosting

- The provisional app stack is TypeScript, Vite and Svelte, with CSS/SVG for the panel. The current review is plain HTML/CSS/JS.
- Separate the render UI, event/transport model and audio engine. Use an audio clock and evaluate a small AudioWorklet for scheduling and DSP. Put LED feedback downstream of the audio clock. Keep deterministic offline rendering and real-time capture aligned with the live signal path.
- Maintain a versioned local project/sample store in IndexedDB. Ship a service worker for the shell and Foundation assets; download other packs explicitly. Confirm offline readiness only after assets are available. Keep upgrades, recovery and backup restore transactional and make allocation failures visible.
- **GitHub Pages via GitHub Actions is the hosting target.** `main` currently publishes `site/`; when the app build exists, publish its static output instead. Preserve the `/circuit-tracks/` project base path for app assets, Worklet modules, manifests and service worker scope. Avoid origin-root URLs and server-side routes. No hosted processing or user-file uploads.

## Roadmap

Review the [dropdown UI prototype](docs/dropdown-ui-plan.md) locally before starting
the [expanded Groove Learn course](docs/learn-plan.md). Build the course videos
against the approved interface.

| Phase | Deliverable |
| --- | --- |
| 0 · Reference and feasibility | Hardware/user-guide and firmware baseline, control and pad-state map, review concepts, first browser feasibility checks, Pages review deployment |
| 1 · Playable prototype | 32 pads, control surface, audio clock, basic synth, four sample channels, 16 steps, small original kit |
| 2 · Sequencer | 32 steps, patterns/chains, per-step controls, live and step recording, automation, Shift/Clear/Duplicate |
| 3 · Sound engine | Four synths, macro mappings, presets, full drum shaping and flip, two audio file players |
| 4 · Performance | Mixer, effects, sidechain and scene-based arrangement |
| 5 · Local production | Saves/recovery, sample/pack management, project backups, offline install and stereo WAV |
| 6 · Factory library | Four cleared factory packs, demos and license manifest |
| 7 · Release | Hardware workflow comparison, browser/device testing, performance and offline recovery validation |
| 8 · Learn | Short captioned walkthroughs, an editable practice project, and guided exercises from first beat through a finished song. Pair each lesson with Circuit Tracks instructions and flag differences between the web app and hardware. |

## Release checks

Make a first beat in 30 seconds; record a bassline, chords and macros; shape individual steps; chain patterns and scenes; mix and perform on a multitouch tablet; reopen and restore projects offline; export a stereo WAV; exercise every mapped control. Test desktop, iPad Safari and Android Chrome, including interrupted audio, sustained playback, storage failure and installing an update without losing projects.

Initial targets: under 20 ms pad-to-sound where achievable on wired/built-in output; under 2 ms event timing variation measured in the audio engine; 60 fps panel updates where practical; 60 minutes sustained playback with up to 24 synth voices, four drum tracks and two input players active. Treat these as measurements to validate on real devices. No network should be required for a prepared offline set.

## Review decisions

Review the hardware-first and readout interface directions before Phase 1. The built-in patch editor is the proposed local equivalent of the relevant Components editing workflow; agree its depth before Phase 3. Piano roll, unlimited undo/redo, sample waveform editing, and other DAW-style extensions are not part of this plan. Physical-unit access is still open.
