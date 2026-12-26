const countNotes = (pattern) =>
  pattern.steps.filter((step) => step.notes.length).length;

const lessons = [
  {
    title: "Make a kick pattern",
    task: "Select Drum 1 and Note. Tap steps 1, 5, 9 and 13 in the upper two rows.",
    hardware:
      "Use Drum 1 and Note. The upper two rows are step pads in the hardware Note View too.",
    complete: ({ parts }) =>
      [0, 4, 8, 12].every(
        (step) => parts[4].patterns[0].steps[step].notes.length,
      ),
  },
  {
    title: "Add a bassline",
    task: "Select Synth 1 and arm Record. Select a step in the upper rows, then play a note in the lower rows. Fill at least three steps and disarm Record.",
    hardware:
      "Select Synth 1 and Note. With playback stopped, hold a step pad while pressing a note pad. Use Play and Record if you prefer to play the line in live.",
    complete: ({ parts, recording }) =>
      !recording && countNotes(parts[0].patterns[0]) >= 3,
  },
  {
    title: "Make a variation",
    task: "Select Drum 1, open Patterns and select D1·1. Press Duplicate, then D1·2. Return to Note and add or remove a hit in pattern 2.",
    hardware:
      "In Patterns, hold Duplicate and press the source pad, then the destination pad. Select the copy and edit it in Note View.",
    complete: ({ parts }) => {
      const [first, second] = parts[4].patterns;
      return (
        countNotes(second) > 0 &&
        second.steps.some(
          (step, index) =>
            Boolean(step.notes.length) !==
            Boolean(first.steps[index].notes.length),
        )
      );
    },
  },
  {
    title: "Arrange two scenes",
    task: "In Patterns choose D1·1. Open Mixer, turn Shift on, then select scene 1 in the lower rows. Turn Shift off; choose D1·2 and save scene 2 the same way.",
    hardware:
      "In Mixer, hold Shift while pressing a scene pad to store the current chains. Recent firmware stores track mutes too. Tap a saved scene pad to launch it.",
    complete: ({ scenes }) =>
      scenes[0]?.chains[4][0] === 0 && scenes[1]?.chains[4][0] === 1,
  },
  {
    title: "Export your song",
    task: "Open Export & recording. Choose Saved scenes in pad order, then Export stereo WAV. Listen to how the second scene changes the beat.",
    hardware:
      "Circuit Tracks does not export song audio as WAV. Chain or launch scenes and record the stereo outputs with an audio interface or recorder.",
    complete: ({ arrangementExported }) => arrangementExported,
  },
];

export function mountLessons({ start, exit }) {
  const panel = document.querySelector("#exercise");
  const title = document.querySelector("#exercise-title");
  const task = document.querySelector("#exercise-task");
  const hardware = document.querySelector("#exercise-hardware");
  const status = document.querySelector("#exercise-status");
  const next = document.querySelector("#exercise-next");
  const begin = document.querySelector("#start-practice");
  let index = 0;

  function show() {
    const lesson = lessons[index];
    title.textContent = `${index + 1}/${lessons.length} · ${lesson.title}`;
    task.textContent = lesson.task;
    hardware.textContent = lesson.hardware;
    status.textContent = "";
    next.disabled = true;
    next.textContent =
      index === lessons.length - 1 ? "Finish practice" : "Next exercise";
    title.focus();
  }

  function close() {
    panel.hidden = true;
    begin.disabled = false;
    exit();
    begin.focus();
  }

  begin.addEventListener("click", () => {
    if (!start()) return;
    index = 0;
    begin.disabled = true;
    panel.hidden = false;
    show();
  });
  next.addEventListener("click", () => {
    if (++index === lessons.length) close();
    else show();
  });
  document.querySelector("#exercise-exit").addEventListener("click", close);

  return (state) => {
    if (panel.hidden || !next.disabled || !lessons[index].complete(state))
      return;
    status.textContent =
      index === lessons.length - 1
        ? "Song exported. Practice complete."
        : "Exercise complete.";
    next.disabled = false;
  };
}
