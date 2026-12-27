import {
  controlElements,
  createPractice,
  lessonProgress,
  startProject,
} from "./engine.js";
import { sets } from "./lessons/index.js";
import { media, downloaded, saveMedia } from "./video.js";

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text ?? "";
  if (className) node.className = className;
  return node;
}

function button(text, action, primary = false) {
  const node = element("button", text, primary ? "tool-primary" : "");
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function details(title, content) {
  const node = element("details");
  node.append(element("summary", title), content);
  return node;
}

export function mountLearn(board) {
  const content = document.querySelector("#learn-content");
  const heading = document.querySelector("#learn-heading");
  const message = document.querySelector("#learn-status");
  const watch = document.querySelector("#learn-watch");
  const figure = watch.nextElementSibling;
  let tab = 0;
  let current, song, practice, view;
  let visible = false;
  let busy = false;

  function screen(title) {
    heading.textContent = title;
    message.textContent = "";
    content.replaceChildren();
  }

  function showBoard() {
    watch.hidden = true;
    watch.replaceChildren();
    figure.hidden = false;
  }

  function highlight() {
    for (const node of document.querySelectorAll(".learn-target"))
      node.classList.remove("learn-target");
    if (!visible || view !== "practice") return;
    for (const id of practice.step?.highlight ?? []) {
      for (const node of controlElements(id))
        node.classList.add("learn-target");
    }
  }

  function list(focus = true) {
    view = "list";
    practice = current = song = null;
    showBoard();
    screen("Learn");
    const tabs = element("div", "", "learn-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Lesson sets");
    const panel = element("div");
    panel.id = "learn-set";
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", `learn-tab-${tab}`);
    sets.forEach(({ title }, index) => {
      const node = button(title, () => {
        tab = index;
        list(false);
        document.getElementById(`learn-tab-${tab}`).focus();
      });
      node.id = `learn-tab-${index}`;
      node.setAttribute("role", "tab");
      node.setAttribute("aria-controls", panel.id);
      node.setAttribute("aria-selected", index === tab);
      node.tabIndex = index === tab ? 0 : -1;
      node.addEventListener("keydown", (event) => {
        const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!direction && event.key !== "Home" && event.key !== "End") return;
        event.preventDefault();
        tab = direction
          ? (index + direction + sets.length) % sets.length
          : event.key === "Home"
            ? 0
            : sets.length - 1;
        list(false);
        document.getElementById(`learn-tab-${tab}`).focus();
      });
      tabs.append(node);
    });
    const rows = element("ol", "", "learn-lessons");
    for (const lesson of sets[tab].lessons) {
      const row = element("li");
      const completed = (lesson.parts ?? [lesson]).filter(
        (part) => lessonProgress(part.id).complete,
      ).length;
      const status = lesson.parts
        ? `${completed} of ${lesson.parts.length} parts complete`
        : completed
          ? "Completed"
          : lessonProgress(lesson.id).step
            ? "In progress"
            : "Watch & practise";
      const select = button("", () =>
        lesson.parts ? songPage(lesson) : watchPage(lesson),
      );
      select.append(element("strong", lesson.title), element("span", status));
      row.append(select);
      rows.append(row);
    }
    panel.append(rows);
    content.append(tabs, panel);
    if (focus) heading.focus();
  }

  function songPage(lesson) {
    song = lesson;
    current = practice = null;
    view = "song";
    showBoard();
    screen(lesson.title);
    content.append(button("All lessons", list), element("p", lesson.intro));
    const parts = element("ol", "", "learn-lessons");
    lesson.parts.forEach((part, index) => {
      const item = element("li");
      const completed = lessonProgress(part.id).complete;
      const next =
        !index || lessonProgress(lesson.parts[index - 1].id).complete;
      const node = button("", () => watchPage(part, index), false);
      node.append(
        element("strong", part.title),
        element(
          "span",
          completed
            ? "Completed"
            : next
              ? "Watch & practise"
              : "Finish previous part",
        ),
      );
      node.disabled = !next;
      item.append(node);
      parts.append(item);
    });
    const rules = element("ul");
    for (const rule of song.rules) rules.append(element("li", rule));
    content.append(parts, details("Song rules", rules));
    heading.focus();
  }

  function mountVideo(lesson) {
    showBoard();
    const urls = media(lesson.id);
    figure.hidden = true;
    watch.hidden = false;
    const video = element("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.setAttribute("aria-label", `${lesson.title} demonstration`);
    video.poster = urls.poster;
    const captions = element("track");
    captions.kind = "captions";
    captions.src = urls.captions;
    captions.srclang = "en";
    captions.label = "English";
    captions.default = true;
    video.append(captions);
    const strip = element("p", "", "learn-captions");
    strip.setAttribute("aria-hidden", "true");
    const controls = element("div", "", "learn-actions");
    const replay = button("Replay", () => {
      video.currentTime = 0;
      void video.play().catch(() => {});
    });
    const toggle = button("Captions", () => {
      const on = toggle.getAttribute("aria-pressed") === "false";
      toggle.setAttribute("aria-pressed", on);
      captions.track.mode = on ? "hidden" : "disabled";
      strip.textContent = "";
    });
    toggle.setAttribute("aria-pressed", "true");
    captions.track.mode = "hidden";
    captions.track.addEventListener("cuechange", () => {
      strip.textContent = Array.from(
        captions.track.activeCues ?? [],
        (cue) => cue.text,
      ).join(" ");
    });
    const rate = element("label", "Speed ");
    const speeds = element("select");
    for (const value of [0.75, 1, 1.25, 1.5]) {
      const option = element("option", `${value}×`);
      option.value = value;
      option.selected = value === 1;
      speeds.append(option);
    }
    speeds.addEventListener("change", () => {
      video.playbackRate = Number(speeds.value);
    });
    rate.append(speeds);
    controls.append(replay, toggle, rate);
    const unavailable = element(
      "p",
      "Video is unavailable. You can still practise the lesson.",
      "panel-note",
    );
    unavailable.hidden = true;
    video.addEventListener("error", () => {
      unavailable.hidden = false;
      controls.hidden = true;
    });
    watch.append(video, strip, controls, unavailable);
    video.src = urls.video;
  }

  function back() {
    if (song) songPage(song);
    else list();
  }

  async function watchPage(lesson, index) {
    if (busy) return;
    busy = true;
    if (!(await board.pause())) {
      message.textContent =
        "Finish the current recording or project action first.";
      busy = false;
      return;
    }
    busy = false;
    current = lesson;
    view = "watch";
    screen(lesson.title);
    if (visible) mountVideo(lesson);
    content.append(
      button(song ? "Back to parts" : "All lessons", back),
      element(
        "p",
        lesson.intro ??
          `Part ${index + 1} of ${song.parts.length} · ${song.title}`,
      ),
    );
    const actions = element("div", "", "learn-actions");
    actions.append(
      button(
        lessonProgress(lesson.id).step ? "Continue practice" : "Practise it",
        () => begin(lesson, index),
        true,
      ),
    );
    const download = button("Download video", async () => {
      download.disabled = true;
      message.textContent = "Downloading video and captions…";
      try {
        await saveMedia(lesson.id);
        download.textContent = "Video saved offline";
        message.textContent = "This lesson video is ready to watch offline.";
      } catch {
        download.disabled = false;
        message.textContent =
          "The video could not be downloaded. Check your connection and try again.";
      }
    });
    actions.append(download);
    content.append(actions);
    void downloaded(lesson.id).then((saved) => {
      if (saved) {
        download.disabled = true;
        download.textContent = "Video saved offline";
      }
    });
    if (lessonProgress(lesson.id).step)
      content.append(button("Start over", () => begin(lesson, index, true)));
    const transcript = element("ol");
    for (const step of lesson.steps) transcript.append(element("li", step.say));
    content.append(details("Read the steps", transcript));
    heading.focus();
  }

  async function begin(lesson, index, reset = false) {
    if (busy) return;
    busy = true;
    try {
      const previous =
        index > 0 ? await board.read(song.parts[index - 1].id) : null;
      if (
        !(await board.start(lesson.id, startProject(board, lesson, previous), {
          track: lesson.track,
          reset,
        }))
      ) {
        message.textContent =
          "Could not open practice. Finish any recording and check that local storage is available.";
        return;
      }
      await board.save();
      if (reset)
        lessonProgress(lesson.id, {
          step: 0,
          complete: lessonProgress(lesson.id).complete,
        });
      current = lesson;
      view = "practice";
      practice = createPractice(board, lesson, renderStep);
      showBoard();
      renderStep(true);
    } catch {
      message.textContent = "Could not load the practice project. Try again.";
    } finally {
      busy = false;
    }
  }

  async function leave(after) {
    if (busy) return;
    busy = true;
    try {
      if (await board.exit()) after();
      else
        message.textContent =
          "Finish any recording or try saving practice again before leaving.";
    } finally {
      busy = false;
    }
  }

  function renderStep(focus = false) {
    if (!practice) return;
    const focusPanel =
      focus === true || content.contains(document.activeElement);
    screen(current.title);
    const step = practice.step;
    const count = current.steps.length;
    content.append(
      element(
        "p",
        step
          ? `Step ${practice.index + 1} of ${count}`
          : `${count} of ${count} steps`,
        "learn-progress",
      ),
    );
    const actions = element("div", "", "learn-actions");
    if (step) {
      const instruction = element("p", step.say, "learn-instruction");
      instruction.setAttribute("role", "status");
      content.append(instruction);
      if (step.hint) content.append(details("Hint", element("p", step.hint)));
      content.append(
        button("Show me", () => {
          const target = step.highlight
            ?.flatMap(controlElements)
            .find((node) => node.matches(".instrument *, #hold-pad"));
          if (target) {
            target.focus();
            target.scrollIntoView({ block: "nearest" });
          } else message.textContent = step.hint ?? step.say;
        }),
      );
      if (step.demo.some((action) => action.export)) {
        const status = element("p");
        status.setAttribute("role", "status");
        const save = button(
          "Export scene chain",
          async () => {
            save.disabled = true;
            await board.exportChain(status);
            save.disabled = false;
          },
          true,
        );
        save.dataset.control = "learn-export";
        content.append(save, status);
      }
    } else {
      content.append(
        element(
          "p",
          "Lesson complete. Your practice project is saved.",
          "learn-instruction",
        ),
      );
      actions.append(
        button(song ? "Back to parts" : "All lessons", () => leave(back), true),
      );
    }
    if (current.ideas)
      content.append(details("Ideas to try", element("p", current.ideas)));
    if (current.hardware) {
      const tip = element("p", `${current.hardware} `);
      const link = element("a", "Novation’s guide");
      link.href = current.source;
      tip.append(link, " · Not tested on a physical Circuit Tracks.");
      content.append(details("Circuit Tracks tip", tip));
    }
    if (step) actions.append(button("Exit practice", () => leave(back)));
    content.append(actions);
    highlight();
    if (focusPanel && visible) heading.focus();
    void practice.update();
  }

  board.listen(() => {
    if (view !== "practice" || !practice) return;
    highlight();
    void practice.update();
  });
  list(false);
  return {
    visible(value) {
      visible = value;
      if (view === "watch" && visible) mountVideo(current);
      else showBoard();
      highlight();
    },
    close() {
      if (view !== "practice") return false;
      void leave(() => {
        back();
        document.querySelector("#learn-tool").click();
      });
      return true;
    },
  };
}
