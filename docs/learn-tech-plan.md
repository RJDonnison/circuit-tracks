# Groove Learn technical plan

How to build the [Learn plan](learn-plan.md). Stay with plain JavaScript modules,
as the app does today, with no new runtime dependencies.

## Screens

| Screen | Where | Contents |
| --- | --- | --- |
| Lesson list | Tool panel | Three tabs, lessons, progress |
| Watch | Board area | Video, captions, replay, speed; "Practise it" in the panel |
| Practise | Tool panel beside the live board | One instruction, progress, hint, show me, hardware tip |
| Song | Tool panel | Part tracker, rule list, optional ideas |
| Phone | Below the board | The practice card |

These are mock-ups over screenshots of the current board, not working screens.

### Lesson list

![Lesson list beside the board, with tabs for basics, melodies and songs](learn-designs/lesson-list.png)

### Watch

![Lesson video with captions and playback controls](learn-designs/watch.png)

### Practise

![Board with the next two steps highlighted beside the instruction card](learn-designs/practise.png)

### Song

![House song lesson with the part tracker, rules and ideas](learn-designs/song.png)

### Phone

<img src="learn-designs/phone.png" alt="Practice card below the board on a phone" width="390">

On a 390 px phone the pads are about 31 px wide, below the 44 px touch target.
Try the first lesson on a real phone; landscape may need to be suggested.

## Files

```
site/learn/panel.js      lesson list, watch and practice views
site/learn/engine.js     steps, checks, hints, progress
site/learn/checks.js     small musical checks (pure functions)
site/learn/lessons/      one module per lesson, plus an index
tools/make-videos.mjs    builds video and captions from the lessons
tools/video-fx.js        animations drawn while recording
tests/lessons.mjs        plays every lesson and confirms it passes
```

The existing `site/learn.js` and walkthrough files can go once these replace them.

## One lesson, three uses

A lesson drives practice, video and test, so they cannot drift apart.

```js
export default {
  id: "basics-first-beat",
  title: "Your first beat",
  hardware: "Select Drum 1 and Note. The top two rows are the steps.",
  start: emptyProject,
  steps: [
    {
      say: "Tap steps 1, 5, 9 and 13 to put a kick on every beat.",
      highlight: ["step:1", "step:5", "step:9", "step:13"],
      demo: ["step:1", "step:5", "step:9", "step:13"],
      check: hitsOn("drum1", [0, 4, 8, 12]),
    },
    {
      say: "Press Play and listen.",
      highlight: ["play"],
      demo: ["play", { wait: 4000 }],
      check: (state) => state.playing,
    },
  ],
};
```

- **Control IDs:** add `data-control` to pads and buttons. Labels such as "Play
  Granite kick" change with the sound pack, so they are poor selectors. A pad's
  ID must follow its current view.
- **Checks:** read a copy of project state plus `playing`. Call the engine from
  `render()`, as the old exercises did.
- **Song rules:** the same checks, with choices left open (for example, at least
  four hat hits anywhere).

## Song lessons and app limits

| Limit today | Effect on lessons |
| --- | --- |
| A scene chain is a run of neighbouring scene pads, each played once | A repeated section is saved to two pads; 16 pads hold the whole song |
| A pattern chain is a run of neighbouring pattern slots, eight per track | Give slots a set layout, with fills at the end of a run |
| A pattern is at most 32 steps (two bars at 1/16) | An 8-bar section chains four patterns; a 16-bar section uses two scenes |
| Dial and mixer automation is stored in patterns; the master filter is not | Teach sweeps on synth dials. A master filter move is for live play only |
| WAV export stops at 3 minutes | Song checks use the same ceiling |
| Record WAV stops at 2 minutes | A full live performance cannot be recorded |

**App change needed:** raise the Record WAV limit to at least 4 minutes, and
check memory use on a tablet first.

Section checks are pure functions over scenes and patterns, for example "the
break plays fewer tracks than the drop". Song length comes from `sceneDuration`.
Save progress after each part. Demos for later parts start from a prepared song,
so a video does not have to build everything again.

## Keeping the learner's song safe

This is the riskiest part. The app saves on every click, and `saveRecovery`
writes a recovery copy even when no project slot is selected.

1. Flush any pending save, then keep a snapshot and the current slot.
2. Set a practice flag **inside** `saveRecovery` so it writes to a separate
   practice record. `pagehide` and `visibilitychange` go through the same gate.
3. Leave the tab's remembered project selection (`sessionStorage`) unchanged.
4. Disable Save, Projects, Share and backup restore during practice.
5. On exit or reload, restore the learner's project and slot before clearing
   the flag.

Test: start practice, edit, reload, exit, and compare the original project byte
for byte. Do the same with playback running and with two tabs open.

## Automatic video generation

`node tools/make-videos.mjs [lesson-id]`

1. Serve `site/` locally and open it in Chromium with Playwright.
2. Load the lesson's starting project.
3. Give the app one shared `AudioContext` and copy its output to a
   `MediaRecorder`, with a silent source to keep the stream running.
4. Flash the screen and beep together.
5. Play each step's `demo` with the [animations](#captions-and-animations).
   Note the time of each caption.
6. Flash and beep again, then stop.
7. With ffmpeg, align sound to picture on the first marker, check drift with the
   second, trim both, and write MP4 (H.264 and AAC), WebVTT captions and a
   poster image.
8. Fail if drift is over 40 ms, the audio is silent or clips, or a lesson check
   does not pass at the end.

## Captions and animations

The generator injects an overlay script (`tools/video-fx.js`) into the page. It
draws over the real app while Playwright records, so the app needs no
video-only code and ffmpeg needs no motion graphics.

| Effect | When | How |
| --- | --- | --- |
| Title card | Start | Full-screen card that fades out |
| Highlight ring | A step names controls | Pulsing border on each `data-control` |
| Tap pointer and ripple | Each demo tap | Dot glides to the control, then a ring expands |
| Zoom | Small targets | CSS scale on the app, centred on the control |
| Success tick | A step's check passes | Short tick beside the rule |
| End card | Finish | "Now you try", with the lesson name |

Use the Web Animations API and wait for each animation to finish before the next
action. Measure control positions after a zoom ends.

### Captions

The `say` text is the single source. The generator writes it with its timings to
WebVTT. The lesson player draws those cues itself, in a strip under the video
with a short slide-in, so they can be turned off, resized and corrected without
recording again. A `--burn-captions` flag draws them into the video instead, for
sharing a file outside Groove. Never do both at once.

### Lesson controls

Steps gain two optional fields. Highlights and taps need nothing extra.

```js
{
  say: "Tap steps 1, 5, 9 and 13.",
  caption: "Kick on every beat", // shorter text for the video, if needed
  zoom: "step:5",                // omit to show the whole board
  highlight: ["step:1", "step:5", "step:9", "step:13"],
  demo: ["step:1", "step:5", "step:9", "step:13"],
}
```

### Rules

- Keep each caption to two lines and on screen long enough to read, about three
  words a second.
- Reserve a strip for captions so they never cover pads. Record at 900 x 780.
- One moving thing at a time, apart from the gentle pulse. No rapid flashing.
  Sync flashes are trimmed from the output.
- Motion inside a video cannot follow the viewer's reduced-motion setting, so
  keep zooms slow and few.

### What the tests showed

Throwaway scripts ran steps 3 to 7 against the current app (headless Chromium,
one Linux machine). The first had no effects:

| Measure | Result |
| --- | --- |
| Drift between the two markers | 19 ms over 10.7 s |
| Kicks that could be told apart from the bass | 10, each within 30 ms of its pad lighting |
| Output | 10 s, 216 KB |

- Without the silent source, the recorder skipped the quiet start and drift was
  3.7 s. Keep it, and keep the drift check.
- A second run added a title card, burned-in captions in their own strip,
  pulsing rings, a tap pointer with ripple, and zoom. All recorded, with 10 ms
  drift over 14.5 s.
- Success ticks, end cards and player-drawn captions are not yet tried.
- Both runs used the default project.
- It has not been run in GitHub Actions or on longer videos.

### Publishing

Every deploy regenerates all the videos: the Pages workflow builds them and adds
them to the deployed `site/`, so no binaries are committed. A video that fails
its checks stops the deploy, and the live site stays on the previous version. Add Node, Playwright, Chromium and ffmpeg steps, with a
dev-only `package.json` to pin versions. Prove this on a branch first. If runner
timing is unreliable, build locally and attach the files to a release instead.

Keep videos out of the service worker's `shell` list. Download on request into a
separate cache that survives app updates, and answer Safari's range requests
from the cached file.

## Build order

| PR | Contents | Done when |
| --- | --- | --- |
| 1 | `data-control` IDs, practice isolation | Isolation tests pass |
| 2 | Lesson format, engine, checks, first beat, lesson test | The lesson passes in a browser test |
| 3 | Video generator, effects, captions and workflow step | CI builds lesson 1 within the drift limit |
| 4 | Lesson list, watch and practice screens, progress, offline download | Keyboard, touch and offline checked |
| 5 | "Home note" melody lesson | Accepts more than one valid line |
| 6 | Variation lessons and section checks | Each passes with more than one answer |
| 7 | Longer Record WAV limit | A 3-minute take downloads on a tablet |
| 8 | House song in parts, with saving between parts | A beginner can finish it |

Then try all three with a beginner before writing more lessons.

## Open questions

- Captions only, or a spoken voice as well?
- How many hits or notes should each open choice require?
