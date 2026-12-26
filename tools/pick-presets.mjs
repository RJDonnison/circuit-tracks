// Chooses which draft each synth preset uses, so that presets sound as unlike
// each other as possible. Every draft is rendered in Chromium and compared by
// how its energy is spread over pitch and time.
//
//   node tools/pick-presets.mjs            rewrite `picks` in site/sounds.js
//   node tools/pick-presets.mjs --measure  only report how alike presets are
//
// Needs Playwright and its Chromium.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const site = new URL("../site/", import.meta.url);
const measureOnly = process.argv.includes("--measure");
const drafts = 40;

const server = createServer(async (request, response) => {
  const name = request.url.slice(1);
  if (!name) return response.end("<!doctype html>");
  try {
    const body = await readFile(new URL(name, site));
    response.setHeader("content-type", "text/javascript");
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, resolve));
const browser = await chromium.launch();
const page = await browser.newPage();
page.setDefaultTimeout(0);
page.on("console", (message) => console.log(message.text()));
await page.goto(`http://localhost:${server.address().port}/`);

const picks = await page.evaluate(
  async ({ measureOnly, drafts }) => {
    const sounds = await import("./sounds.js");
    const { GrooveAudio } = await import("./audio.js");
    const rate = 22050;
    const size = 1024;
    const frames = 24;
    const bands = 24;
    // One note per column, so presets of a kind are compared like for like.
    const notes = [36, 60, 60, 60, 67, 72, 60, 60];
    const mel = (hz) => 2595 * Math.log10(1 + hz / 700);
    const band = Array.from({ length: size / 2 }, (_, bin) =>
      Math.min(
        bands - 1,
        Math.floor((mel((bin * rate) / size) / mel(rate / 2)) * bands),
      ),
    );

    function spectrum(samples, start) {
      const real = new Float64Array(size);
      const imag = new Float64Array(size);
      for (let i = 0; i < size; i++) {
        let j = 0;
        for (let bit = 1, value = i; bit < size; bit <<= 1, value >>= 1)
          j = (j << 1) | (value & 1);
        real[j] =
          (samples[start + i] ?? 0) *
          (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
      }
      for (let span = 2; span <= size; span <<= 1) {
        const angle = (-2 * Math.PI) / span;
        for (let from = 0; from < size; from += span) {
          for (let k = 0; k < span / 2; k++) {
            const cos = Math.cos(angle * k);
            const sin = Math.sin(angle * k);
            const a = from + k;
            const b = a + span / 2;
            const x = real[b] * cos - imag[b] * sin;
            const y = real[b] * sin + imag[b] * cos;
            real[b] = real[a] - x;
            imag[b] = imag[a] - y;
            real[a] += x;
            imag[a] += y;
          }
        }
      }
      const energy = new Array(bands).fill(0);
      for (let bin = 1; bin < size / 2; bin++)
        energy[band[bin]] += real[bin] ** 2 + imag[bin] ** 2;
      return energy;
    }

    async function listen(patch, index, pack) {
      const context = new OfflineAudioContext(1, rate * 1.6, rate);
      const engine = new GrooveAudio(context, pack);
      engine.trigger(
        0,
        [notes[index % 8]],
        0,
        0.9,
        patch.macros.map((key) => patch.values[key]),
        false,
        1,
        patch,
      );
      const samples = (await context.startRendering()).getChannelData(0);
      let peak = 0;
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
      const energy = [];
      for (let frame = 0; frame < frames; frame++)
        energy.push(
          ...spectrum(
            samples,
            Math.floor((frame * (samples.length - size)) / (frames - 1)),
          ),
        );
      // Loudness alone should not count as a different sound.
      const top = Math.max(...energy, 1e-12);
      const print = Float32Array.from(energy, (value) =>
        Math.max(-48, 10 * Math.log10(value / top + 1e-12)),
      );
      return { peak, print };
    }

    function distance(one, other, limit) {
      const stop = limit * limit * one.length;
      let sum = 0;
      for (let i = 0; i < one.length && sum < stop; i++)
        sum += (one[i] - other[i]) ** 2;
      return Math.sqrt(sum / one.length);
    }

    const slots = [];
    for (let index = 0; index < sounds.patchCount; index++)
      for (let pack = 0; pack < sounds.packNames.length; pack++)
        slots.push([index, pack]);

    const chosen = [];
    const picks = sounds.packNames.map(() => []);
    for (const [done, [index, pack]] of slots.entries()) {
      if (measureOnly) {
        chosen.push(await listen(sounds.makePatch(index, pack), index, pack));
      } else {
        let best;
        for (let draft = 0; draft < drafts; draft++) {
          const heard = await listen(
            sounds.draftPatch(index, pack, draft),
            index,
            pack,
          );
          if (heard.peak < 0.06 || heard.peak > 0.9) continue;
          let nearest = 96;
          for (const other of chosen) {
            nearest = Math.min(
              nearest,
              distance(heard.print, other.print, nearest),
            );
            if (best && nearest <= best.nearest) break;
          }
          if (!best || nearest > best.nearest)
            best = { ...heard, draft, nearest };
        }
        if (!best) throw new Error(`No audible draft for ${pack}/${index}`);
        picks[pack][index] = best.draft;
        chosen.push(best);
      }
      if (done % 100 === 99) console.log(`${done + 1}/${slots.length}`);
    }

    const nearest = chosen.map((one, i) =>
      chosen.reduce(
        (least, other, j) =>
          i === j
            ? least
            : Math.min(least, distance(one.print, other.print, least)),
        96,
      ),
    );
    nearest.sort((a, b) => a - b);
    const at = (part) =>
      nearest[Math.floor(part * (nearest.length - 1))].toFixed(2);
    console.log(
      `Distance to closest other preset (dB): min ${at(0)}, 5% ${at(0.05)}, median ${at(0.5)}`,
    );
    console.log(`Quietest peak ${Math.min(...chosen.map((c) => c.peak)).toFixed(3)}`);
    return measureOnly ? null : picks;
  },
  { measureOnly, drafts },
);

await browser.close();
server.close();

if (picks) {
  const file = new URL("sounds.js", site);
  const table = picks
    .map((pack) => `  "${pack.join(" ")}",`)
    .join("\n");
  const source = await readFile(file, "utf8");
  await writeFile(
    file,
    source.replace(
      /const picks = [\s\S]*?;\n\nconst clamp/,
      `const picks = [\n${table}\n].map((text) => text.split(" ").map(Number));\n\nconst clamp`,
    ),
  );
}
