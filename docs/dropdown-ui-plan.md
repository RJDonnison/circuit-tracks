# Groove dropdown UI plan

Keep the groovebox the main attraction. Its pad grid, control rails, raised caps,
encoders and readout already define Groove's feel. Carry that palette, restraint
and tactile feedback into the controls below it.

## Local review first

Create a working low-fidelity prototype on a local branch. Use existing controls
and real app state to show the hierarchy and interactions across all sections.
Keep the app's project format, audio behavior, offline workflows and keyboard
shortcuts compatible. Commit the plans, the shared UI and the panel improvements
separately. Do not push or deploy the prototype.

| Panel | Local prototype | After review |
| --- | --- | --- |
| Keyboard & dial controls | Task-based shortcut and gesture reference | Programmatically drawn keyboard map |
| Learn | Separate practice entry from walkthrough, transcript and hardware reference | Course browser, progress, offline lessons and hardware companion |
| Mixer & effects | Keep channel selection and separate channel, sends and master controls | Evaluate ten compact channel strips, mobile channel banks and metering |
| Patch editor | Group oscillator, filter, envelope, modulation and macro controls | Evaluate waveform, filter and envelope previews and precise adjustments |
| Audio players | Two identifiable strips with file, transport and level controls | Evaluate waveform, seek, duration and drag-and-drop with a file-picker equivalent |
| Sound library | Separate factory packs, demos and loops from project samples | Search, filter and audition before applying sounds; browse without switching the active kit |
| Projects | Group slots, backups and app status | Named projects, occupied slots and current save status based on completed writes |
| Export & recording | Separate WAV arrangement settings from live capture | Duration and size estimates, render progress and a recording timer |

## Shared interaction rules

- Use full-width disclosures with a clear expandable affordance. Allow several
  to stay open while working. Keep playback and recording running when hidden.
- Keep labeled native selects, buttons, range inputs and file pickers. Style the
  closed fields; use the browser's choice interface for the option list.
- Use layout, captions and action wording before adding decoration. Group
  related fields in an order that also makes sense on a narrow screen.
- Keep important feedback discoverable when the relevant panel is closed. Focus
  board-triggered tools intentionally and keep musical shortcuts scoped to the
  board while users work in fields.
- Target WCAG 2.2 AA: clear names and states, visible unobscured focus, contrast,
  color-independent cues, generously sized targets and reflow at 320 CSS px.
  Support reduced motion, forced colors and keyboard alternatives for gestures.

## Verification and rollout

1. Capture the existing layout and audit static and dynamically built controls.
2. Build and verify the shared rails and every working panel locally. Compare the
   board before and after at the same dimensions. Check keyboard, touch, zoom,
   forced colors, accessibility and open panels at desktop and tablet/mobile sizes.
3. Exercise real workflows: play while editing, make a backup, export audio,
   load a clip, practice and return to the original project. Cover errors and
   long filenames/select values. Keep the prototype local for review.
4. Apply review decisions before adding deferred features or producing tutorial
   videos. Publish through the existing GitHub Actions workflow only when authorized,
   with fresh-context live and offline smoke checks.
