if (new URLSearchParams(location.search).has("listen")) {
  document.title = "Shared song · Groove";
  document.querySelector(".listen").hidden = false;
  window.addEventListener("hashchange", () => location.reload());
  import("./listen.js").catch(() => {
    document.querySelector("#listen-status").textContent =
      "Could not load the player. Reload the page to try again.";
  });
} else {
  document.querySelector(".workspace").hidden = false;
  import("./groove.js");
}
