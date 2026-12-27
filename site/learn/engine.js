export const controlElements = (id) =>
  [...document.querySelectorAll(`[data-control="${id}"]`)].filter(
    (element) => !element.disabled && !element.closest("[hidden]"),
  );

export function lessonProgress(id, value) {
  try {
    const key = `groove:learn:${location.pathname}:${id}`;
    if (value !== undefined) localStorage.setItem(key, JSON.stringify(value));
    return (
      JSON.parse(localStorage.getItem(key)) ?? { step: 0, complete: false }
    );
  } catch {
    return { step: 0, complete: false };
  }
}

export function startProject(board, lesson, previous) {
  const blank = board.blank();
  if (previous && lesson.prepare) return lesson.prepare(previous);
  if (previous) return previous;
  return lesson.start?.(blank) ?? blank;
}

export function createPractice(board, lesson, onStep, { reset = false } = {}) {
  const progress = reset
    ? { step: 0, complete: lessonProgress(lesson.id).complete }
    : lessonProgress(lesson.id);
  let pending = false;
  return {
    get step() {
      return lesson.steps[progress.step];
    },
    get index() {
      return progress.step;
    },
    async update() {
      if (pending || progress.step >= lesson.steps.length) return;
      if (!lesson.steps[progress.step].check(board.state())) return;
      pending = true;
      if (await board.save()) {
        progress.step++;
        if (progress.step === lesson.steps.length) progress.complete = true;
        lessonProgress(lesson.id, progress);
        onStep();
      }
      pending = false;
    },
  };
}
