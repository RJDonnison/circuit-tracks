# Phase 0: Circuit Tracks reference

**Behavior baseline:** Novation Circuit Tracks User Guide v6.0, with published firmware 1.2 and 1.2.1 notes. The mappings below are the implementation checklist. Reference layouts cover desktop and tablet; exact LED behavior and timing still need a physical unit.

## Interface references

| Reference | Use it to review |
| --- | --- |
| [Novation product photos](https://novationmusic.com/products/circuit-tracks) | Enclosure, tactile controls and overall proportions |
| [Annotated top-panel image](https://userguides.novationmusic.com/hc/article_attachments/26207157435282) | Control positions and staggered encoder rows |
| [Official guide index](https://userguides.novationmusic.com/hc/en-gb/sections/25494476168082-Circuit-Tracks-User-Guide) | Hardware legends, view diagrams and functions |
| [Groove review board](https://rjdonnison.github.io/circuit-tracks/) | Two original treatments of the same panel, each showing Note, Patterns and Mixer |

**A · Hardware-first:** Let pads, printed legends and encoders carry the instrument. Recommended baseline for muscle memory.

**B · With readout:** Keep the same surface and add tempo, track and page context above it. Review whether the readout reduces uncertainty without taking the eye off the pads.

The review board switches visual states only. Its pad contents are fixtures and the encoders and transport are illustrated.

## Control map

| Physical location or control | Base function | Secondary / behavioral detail |
| --- | --- | --- |
| Upper section | Master Volume at left, Master Filter at right; eight staggered encoders, odd numbers below even | Encoders are synth/MIDI macros or drum shaping controls in performance views; Mixer and FX give them contextual roles |
| Utility strip | Scales; down/up; page 1–16 / 17–32; Tempo/Swing; Clear; Duplicate; Save; Projects; Shift | Octaves or contextual paging; Shift + Tempo/Swing = tap; Shift + Clear = click; Shift + Duplicate = Mutate; Shift + Save = Setup; Shift + Projects = Packs |
| Left column | Preset; Note; Velocity; Gate; Pattern Settings | Note → Expanded; Velocity → Fixed; Gate → Micro Step; Pattern Settings → Probability with Shift |
| Top track row | Synth 1/2, MIDI 1/2, Drum 1–4 | Select editing context while other tracks keep playing |
| Right column | Patterns; Mixer; FX; Record; Play | Patterns → View Lock; FX → Side Chain; Record → Record Quantise with Shift |
| 8 × 4 grid | Steps, notes, presets, project slots, scenes and parameters depending on view | Distinguish empty, programmed, playing, recording, selected and queued pads; white play cursor, red while recording |

Implement momentary and latching view behavior where documented. Preserve actions such as hold a step to inspect or edit, Clear + target and Duplicate + target. Support simultaneous touch, keyboard holds and Sticky Shift; release held states on pointer cancellation, loss of focus and interruption. Provide equivalent accessible names, focus and non-color state markers; use those markers subtly so the pads still read as one instrument.

## Behavior and acceptance map

| Area | Hardware baseline | Groove acceptance |
| --- | --- | --- |
| Synth Note / Expanded / Scales | Note View puts steps on the top two rows and playable notes below; Expanded opens the full grid for notes. Root, scale and octave change the layout. | Enter a chord by step or live, hear polyphony, check scale-root landmarks and octave changes, and see recorded steps while other tracks play. Match fixed/variable velocity workflows; pointer velocity requires a software equivalent where input pressure is unavailable. |
| Drum Note / Sample views | Four sample tracks; kit auditions, sample assignment and Sample Flip, six microstep positions usable for retriggers. | Make a four-track rhythm, audition and replace sounds, pick a per-step sample, add retriggers and record shaping. |
| Velocity / Gate / Probability / Micro Step | Individual step velocity, gate length and ties, chance per step, six microsteps with note offsets on synth tracks and retriggers on drums. | Program a tied phrase, a late note and a drum roll; verify timing at multiple swing and sync-rate settings. |
| Patterns / Pattern Settings | Eight slots per track shown as two pages of four; 16/32 steps, independent start/end points, four playback directions (forward, reverse, ping-pong, random), eight sync rates, pattern chains, View Lock and Mutate. | Queue chains while running; verify mixed lengths and rates, View Lock, duplication, clear and mutation; confirm editing and play cursors behave independently. |
| Tempo / Record / Automation | Tempo, tap, swing and click; live and step entry, record quantise, macro recording and removal. | Record and overdub while clock runs; check quantised and unquantised placement, automation playback and clearing, and recording feedback. |
| Mixer / Scenes | Mutes occupy the top row; the lower two rows hold 16 scenes. Scenes store pattern combinations/chains and, since 1.2, mute states. Queued scenes take effect at the current Track 1 pattern boundary. | Queue or chain scenes while tracks run independently; recall stored mute states; verify selected/queued/current feedback and master output. |
| FX / Sidechain / Master | 16 tempo-synced delay presets, eight reverbs, sends, drum-triggered sidechain, bipolar master filter and setup-toggle master compressor. | Verify both synth and drum effects and both standalone inputs; compare ducking, bypass and center filter behavior. |
| MIDI 1/2 / Setup | MIDI sequencer tracks, assignable CC macros/templates, physical routing, clock and program-change controls. | Run two additional internal synths independently, with assignable macro targets. Program Change behavior for external gear is documented but not implemented. Expose only applicable setup controls. |
| Audio inputs | Two external audio inputs with mixer and effects integration. | Route two local file players through mixer, effects and sidechain without network or device audio permissions. Check round-trip backup for loaded files. |
| Projects / Packs / Save | 64 projects, 128 synth patches and 64 drum samples per pack; projects have colors; active project switches preserve tempo, stopped loads adopt saved tempo; overwrite confirmation uses a second Save press. | Reopen projects offline, swap while playing or stopped, confirm overwrite, recover changes and restore complete backups with sample references intact. |
| Components workflow | Factory/user pack, sample, patch and MIDI-template management off the unit. | Use local in-app pack/sample tools and planned patch editor. Native Circuit Tracks file compatibility, physical ports, microSD, battery and firmware update have no implementation requirement. |

Stereo WAV export and automatic local recovery are browser additions. The two virtual synths and local file players are the agreed standalone replacements.

## Browser feasibility and prototype gates

| Finding | Phase 1 verification |
| --- | --- |
| Audio startup can require user activation; secure origins are needed for AudioWorklet and service workers. | Start from a real pad or Play gesture and test suspend/resume after backgrounding, rotation and output changes. Use the production Pages subpath for a smoke test. |
| Browser storage quotas and eviction vary; persistent storage is not guaranteed. | Test saved projects in both browser-tab and installed modes. Validate export/restore independently of browser storage and surface failed writes. |
| Device audio latency and multitouch performance depend on browser and hardware. | Measure first-pad latency, event timing and dropped audio during simultaneous pad and knob gestures on desktop, iPad Safari and Android Chrome. |
| Long audio capture/render can stress tablet memory. | Compare a rendered chain with live output, including reverb tails, and measure memory before setting supported file and export lengths. |

Limits of this phase: documentary research and browser-rendered references. Physical hardware comparisons, installed tablet testing, factory sample clearance and sound/performance measurements remain implementation gates. The guide and published release notes establish a baseline, but the newest downloadable firmware version has not been confirmed on a physical unit.

## Sources

- Novation: [sequencing, synths, MIDI and drums](https://userguides.novationmusic.com/hc/en-gb/articles/26207128061458-Using-Circuit-Tracks-Synths-MIDI-Tracks-and-Drums), [mixing and performance](https://userguides.novationmusic.com/hc/en-gb/articles/26207162799506-Mixing-and-performing-on-your-Circuit-Tracks), [project and pack management](https://userguides.novationmusic.com/hc/en-gb/articles/26207162875922-Managing-your-data-on-the-Circuit-Tracks).
- Novation: [downloads](https://downloads.novationmusic.com/novation/circuit/circuit-tracks), [firmware 1.2](https://us.novationmusic.com/articles/circuit-tracks-12-firmware-update), [firmware 1.2.1 external Program Change behavior](https://support.novationmusic.com/hc/en-gb/articles/24060538791570-Keeping-multiple-Circuit-Tracks-and-Circuit-Rhythm-s-in-sync).
- MDN: [autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay), [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet), [service workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers), [storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).
- GitHub: [Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [custom Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
