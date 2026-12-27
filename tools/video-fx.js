(() => {
  const style = document.createElement("style");
  style.textContent = `
    html { overflow: hidden; }
    .stage, .board-area { width: min(860px, 100%); margin-inline: auto; }
    .session-actions > :not(#hold-pad), .board-area figcaption { display: none !important; }
    .lesson-indicator { outline: 2px solid #efc17a !important; outline-offset: 2px; }
  `;
  document.head.append(style);
  const mark = document.createElement("div");
  mark.style.cssText =
    "position:fixed;top:0;left:0;width:16px;height:16px;background:black;z-index:9999;pointer-events:none";
  document.body.append(mark);

  const cursor = document.createElement("div");
  cursor.style.cssText =
    "position:fixed;top:0;left:0;width:18px;height:18px;border-radius:50%;background:#efc17a;border:2px solid #32251b;z-index:9998;pointer-events:none;opacity:0";
  document.body.append(cursor);
  let position = "translate(450px, 390px)";

  const card = document.createElement("div");
  card.style.cssText =
    "position:fixed;inset:0;display:grid;place-content:center;gap:12px;text-align:center;background:#191917;color:#f4efe0;z-index:9997;pointer-events:none;font:600 44px system-ui;visibility:hidden";
  document.body.append(card);

  const tick = document.createElement("div");
  tick.textContent = "✓";
  tick.style.cssText =
    "position:fixed;right:24px;top:24px;color:#171714;background:#a8ddad;border-radius:50%;padding:6px 12px;font:700 24px system-ui;pointer-events:none;opacity:0;z-index:9996";
  document.body.append(tick);

  window.lessonVideo = {
    card(text, subtitle) {
      const detail = document.createElement("small");
      detail.textContent = subtitle;
      detail.style.cssText = "font-size:18px;color:#efc17a;font-weight:500";
      card.replaceChildren(detail, document.createTextNode(text));
      card.style.visibility = "visible";
    },
    async reveal() {
      await card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280 })
        .finished;
      card.style.visibility = "hidden";
    },
    flash(on) {
      mark.style.background = on ? "white" : "black";
    },
    highlight(ids, centre) {
      for (const node of document.querySelectorAll(".lesson-indicator"))
        node.classList.remove("lesson-indicator");
      for (const id of ids) {
        for (const node of document.querySelectorAll(
          `[data-control="${id}"]:enabled`,
        )) {
          node.classList.add("lesson-indicator");
        }
      }
      const instrument = document.querySelector(".instrument");
      const target =
        centre &&
        instrument.querySelector(`[data-control="${centre}"]:enabled`);
      instrument.style.transformOrigin = target
        ? `${target.offsetLeft + target.offsetWidth / 2}px ${target.offsetTop + target.offsetHeight / 2}px`
        : "center";
      const before = getComputedStyle(instrument).transform;
      instrument.style.transform = target ? "scale(1.06)" : "";
      return instrument.animate(
        [
          { transform: before },
          { transform: instrument.style.transform || "none" },
        ],
        {
          duration: 320,
          easing: "ease-out",
        },
      ).finished;
    },
    async tap(node) {
      const { x, y, width, height } = node.getBoundingClientRect();
      const next = `translate(${x + width / 2 - 9}px, ${y + height / 2 - 9}px)`;
      await cursor.animate(
        [
          { transform: position, opacity: 0 },
          { transform: next, opacity: 1 },
        ],
        { duration: 160, easing: "ease-out" },
      ).finished;
      position = next;
      cursor.animate(
        [
          { transform: next, opacity: 1 },
          { transform: `${next} scale(2.1)`, opacity: 0 },
        ],
        { duration: 260, easing: "ease-out" },
      );
    },
    pass() {
      return tick.animate(
        [
          { opacity: 0, scale: ".9" },
          { opacity: 1, scale: "1", offset: 0.3 },
          { opacity: 0 },
        ],
        { duration: 500 },
      ).finished;
    },
  };
})();
