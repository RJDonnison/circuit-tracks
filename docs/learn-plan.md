# Groove Learn plan

Build from Groove's existing five guided exercises and captioned walkthrough.
The course should take a new player from a first beat to an original arranged
song, with a parallel path for the physical Novation Circuit Tracks. Keep Learn
optional so the board is always the primary instrument. Use the
[approved dropdown layout](dropdown-ui-plan.md) before recording final lessons.

## Curriculum

Plan for 32 short lessons across eight modules. Give each lesson a focused video,
a practice exercise and a challenge or musical variation.

| Module | Four lessons |
| --- | --- |
| Getting started | Controls; beats/bars/steps; first kick pattern; tempo and swing |
| Drum programming | Kit selection; full beat; velocity and microsteps; Sample Flip |
| Melody | Notes and octaves; scales and roots; basslines; chords and melodies |
| Sound design | Oscillators; filters; envelopes and modulation; macros and patches |
| Advanced sequencing | Duplication; pattern lengths and rates; probability and mutation; automation |
| Mixing | Levels and panning; delay and reverb; sidechain; master processing |
| Arrangement | Song structure; scenes; scene chains; transitions |
| Performance and production | Live performance; sampling; saves/backups/export; an independent final song |

Create six original teaching projects: First Light (house), Concrete (techno),
Afterglow (ambient), Low Tide (downtempo), Night Drive (synthwave) and Signal
Bloom (breakbeat). Include a starter, checkpoints, a complete arrangement, a
challenge variation and a downloadable stereo mix for each.

## Watch, practice and challenge

- **Watch:** short, captioned videos with transcripts and original sound examples.
  Provide speed controls, replay, and no autoplay.
- **Practice:** keep the actual Groove board operable and use a named objective,
  control highlights, step feedback and progressively more explicit hints.
  Validate musical outcomes against real app state. Offer an optional demo when
  stuck and keep mistakes reversible.
- **Challenge:** start with a goal and minimal guidance. Credit different valid
  solutions, with hints available on request.
- Preserve the active song before entering practice. Keep practice edits and
  progress separate, restore both across reloads or updates, and let users leave
  or save a practice project independently. Keep progress local and support
  portable backups and selective offline media downloads.

## Original generated assets

Define lessons as timestamped scripted board actions, instructional text, audio
examples and hardware equivalents. Render the real board with programmatically
drawn overlays, gesture cues, pad and playhead states, waveforms, envelopes and
diagrams. Generate all music and audio demonstrations from original sequences and
Groove sounds; create captions, transcripts and video files from the same lesson
definitions. No borrowed footage, manufacturer artwork, factory sounds or
recognizable songs. Keep asset provenance and regeneration instructions. Start
with text and musical demonstrations; narration is optional.

## Circuit Tracks companion

Draw original diagrams with the verified button layout and label press, hold,
Shift and expected LED states. Link to the relevant official manual section.
Explain where the workflows differ: two onboard synths and two MIDI tracks,
external audio inputs, device packs and projects, companion patch editing, and
recording the device output instead of browser WAV export. Hardware steps are
self-confirmed; verify them against the official guide and exercise them on the
physical unit when available. Flag mappings not tested on hardware.

## Sequence and release checks

1. Audit supported actions and hardware mappings. Confirm the dropdown layout.
2. Build the course browser, progress, isolated practice and interaction checks.
3. Generate one end-to-end lesson and validate the rendering/caption pipeline.
4. Build lesson batches 1–8, 9–16, 17–24 and 25–32, including the hardware
   companion and six teaching projects.
5. Verify all objectives, captions/transcripts, asset provenance, keyboard and
   touch operation, reduced motion, offline media, practice recovery across
   reloads and updates, and the original project's safe restoration. Test on
   desktop and tablets and report physical-device gaps separately.
6. Commit by phase and run local checks. When publication is authorized, deploy
   through GitHub Actions and check the live course as well as offline playback.
