# Groove Learn plan

Teach a total beginner to use Groove, write a melody and finish a song. Each
lesson is a short generated video, then practice on the real board. Learn stays
optional: the board is the main instrument. The
[technical plan](learn-tech-plan.md) covers how to build it.

## Decisions

| Topic | Decision |
| --- | --- |
| Learner | Total beginners: no music or groovebox knowledge assumed |
| Format | Short video, then practice |
| Videos | Generated files, rebuilt by a script when the interface changes |
| Theory | Light: introduce root, scale and chord only when a lesson needs them |
| Song freedom | Guided with choices: check genre rules, not exact notes |
| Genres | House, lo-fi / trip hop, techno, drum and bass |
| Circuit Tracks | Optional short text tip on each lesson |
| First build | One lesson from each set |

## Starting point

The app has no lessons today. Five guided exercises and a walkthrough were added
in `52ec6d5` and unhooked in `d3cc730`. `site/learn.js` and the walkthrough
files remain unused. Reuse the idea of checking real project state. Rewrite the
lesson text and replace the old video.

## Lesson shape

1. **Watch:** 30–60 seconds, captioned, no autoplay, replayable.
2. **Do:** one goal at a time on the board, with the relevant pads highlighted.
3. **Check:** pass on the musical result, so any route to it counts.
4. **Play:** one small change of the learner's own, then hear it.

Hints appear on request. Each lesson starts from its own prepared project, so
lessons can be taken in any order, with a suggested order shown.

## Set 1: Learn the groovebox

| # | Lesson | Passes when |
| --- | --- | --- |
| 1 | Your first beat | A kick on every beat, and Play has been pressed |
| 2 | Four drums | Kick, snare and hat tracks each have hits |
| 3 | Synths and notes | A synth track has notes on three or more steps |
| 4 | Changing sounds | A preset and a macro dial have been changed |
| 5 | Shaping steps | One step has a changed velocity and one a changed gate |
| 6 | Patterns | A copy differs from its original and the two are chained |
| 7 | Mixer and effects | A level is changed and a send is used |
| 8 | Scenes and saving | Two different scenes are saved and the project is kept |

## Set 2: Create melodies

| # | Lesson | Idea introduced | Passes when |
| --- | --- | --- | --- |
| 1 | Home note | Root | A short line starts and ends on the root |
| 2 | Safe notes | Scale | Five or more notes using two or more pitches |
| 3 | Rhythm | Gaps and long notes | Has a rest and a longer note |
| 4 | Repeat and change | Motif | The second half repeats the first with a change |
| 5 | Bass and lead | Register | Bass sits below the lead and both play |
| 6 | Chords | Chord | A three-note chord, then a second chord |

## Set 3: Make full songs

Every song follows the same path: drums, bass, chords or lead, variation, then
scenes for intro, main, break and ending. Each step checks a genre rule and
leaves the rest to the learner. Tempo ranges are teaching choices.

| Song | Tempo | Fixed rules | Learner chooses |
| --- | --- | --- | --- |
| House | 118–128 | Kick on each beat, clap on beats 2 and 4 | Hats, bassline, chords, sounds |
| Lo-fi / trip hop (Cassette pack) | 70–90 | Swing on, snare backbeat | Kick placement, chords, melody |
| Techno | 128–140 | Steady kick, one part that changes over time | Percussion, riff, automation |
| Drum and bass | 165–178 | Snare on beats 2 and 4, syncopated kick | Break details, bass, lead |

## First build: one lesson from each set

Build these three and try them on a beginner before writing the rest:

- Set 1, lesson 1: Your first beat
- Set 2, lesson 1: Home note
- Set 3: House

| Step | Work | Done when |
| --- | --- | --- |
| 1 | Lesson definition: one data file per lesson with text, actions, captions, checks and hardware tip | The same file drives practice and video |
| 2 | Practice mode: separate practice project, highlights, checks, exit | The learner's own song is unchanged after exit or reload |
| 3 | Video proof: a script plays lesson 1 on the real app and records picture, sound and captions | One command rebuilds it with sound in time |
| 4 | Learn panel: three sets, lesson list, local progress | Works with keyboard and touch |
| 5 | The other two lessons, then a beginner trial | Notes on where they got stuck |

## Risks to settle early

- **Autosave:** practice must never write over the learner's saved project.
- **Video sound:** browser screen recorders may not capture audio. Prove a way
  to record or render the audio and join it to the picture before writing videos.
- **Size:** do not precache every video. Download lessons for offline use on
  request.
- **House length:** a full song is too long for one sitting. Split it into
  parts of one video and one practice each, and save between parts.
- **Hardware tips:** check each against the official guide and mark those not
  tried on a real unit.

## Checks before release

Every check accepts more than one valid answer where the lesson allows it.
Captions match the video, progress and practice work offline, reduced motion is
respected, and desktop and tablets are tested.
