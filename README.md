# Groove

Groove is a browser groovebox inspired by the Novation Circuit Tracks. It runs
entirely in the browser, with no account or server, and works offline once
loaded.

[Open Groove](https://rjdonnison.github.io/circuit-tracks/)

## What it does

- Eight tracks: two synths, two MIDI-style tracks that play built-in synths, and
  four drum tracks
- Eight patterns per track, up to 32 steps, with chaining and scenes
- Sound packs, demos and your own drum samples
- Mixer, delay, reverb and sidechain
- 64 project slots with autosave, backups and song links
- WAV recording and export

## Run it locally

Serve the `site/` folder, then open <http://localhost:8000>:

```sh
python3 -m http.server -d site
```

Run the tests with Node:

```sh
node tests/sequencer.mjs
node tests/sounds.mjs
```

GitHub Actions publishes `site/` to GitHub Pages on each push to `main`, using
the [Pages workflow](.github/workflows/pages.yml).

## Plans

Lessons are planned but not built yet.

- [Project plan](PLAN.md)
- [Learn plan](docs/learn-plan.md)
- [Learn technical plan](docs/learn-tech-plan.md)
- [Phase 0: hardware mapping and browser checks](docs/phase-0.md)
