import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { lessons } from "../site/learn/lessons/index.js";
import {
  act,
  checkStep,
  lessonBrowser,
  sleep,
  startLesson,
} from "./lesson-browser.mjs";

const size = { width: 900, height: 780 };
const fps = 25;
const rate = 48_000;
const output = new URL("../site/lesson-media/", import.meta.url).pathname;
const burn = process.argv.includes("--burn-captions");
const id = process.argv.slice(2).find((argument) => !argument.startsWith("--"));
const selected = id ? lessons.filter((lesson) => lesson.id === id) : lessons;
assert(selected.length, `No lesson called ${id}`);

function ffmpeg(args, cwd) {
  const result = spawnSync(
    "ffmpeg",
    ["-hide_banner", "-nostdin", "-y", ...args],
    { cwd, maxBuffer: 32 * 1024 * 1024 },
  );
  if (result.error) throw result.error;
  if (result.status) throw new Error(result.stderr.toString());
  return result;
}

function stamp(time) {
  return new Date(Math.round(time * 1000)).toISOString().slice(11, 23);
}

function wrap(text) {
  const lines = [""];
  for (const word of text.split(/\s+/)) {
    const line = lines.at(-1);
    if (line && `${line} ${word}`.length > 52) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines.reduce((pairs, line, index) => {
    if (index % 2) pairs[pairs.length - 1] += `\n${line}`;
    else pairs.push(line);
    return pairs;
  }, []);
}

function captionFile(cues, trim) {
  return (
    [
      "WEBVTT",
      ...cues.flatMap(({ start, end, text }) => {
        const pages = wrap(text);
        const length = (end - start) / pages.length;
        return pages.map(
          (page, index) =>
            `${stamp(start - trim + index * length)} --> ${stamp(start - trim + (index + 1) * length)}\n${page}`,
        );
      }),
    ].join("\n\n") + "\n"
  );
}

function risingEdges(samples, lit, interval) {
  const starts = [];
  let on = true;
  for (let index = 0; index < samples.length; index++) {
    const next = lit(samples[index]);
    if (next && !on && index * interval - (starts.at(-1) ?? -1) > 0.3)
      starts.push(index * interval);
    on = next;
  }
  assert.equal(
    starts.length,
    2,
    `Expected two sync markers, got ${starts.join(", ")}`,
  );
  return starts;
}

function markers(picture, audio) {
  const pixels = ffmpeg([
    "-loglevel",
    "error",
    "-i",
    picture,
    "-vf",
    "crop=8:8:4:4,scale=1:1,format=gray",
    "-f",
    "rawvideo",
    "-",
  ]).stdout;
  const frames = risingEdges(pixels, (value) => value > 220, 1 / fps);
  const pcm = ffmpeg([
    "-loglevel",
    "error",
    "-i",
    audio,
    "-af",
    "bandpass=f=8000:t=h:w=200",
    "-ac",
    "1",
    "-ar",
    String(rate),
    "-f",
    "f32le",
    "-",
  ]).stdout;
  const levels = [];
  for (let offset = 0; offset + 4 * 96 <= pcm.length; offset += 4 * 96) {
    let peak = 0;
    for (let index = 0; index < 96; index++)
      peak = Math.max(peak, Math.abs(pcm.readFloatLE(offset + index * 4)));
    levels.push(peak);
  }
  const sound = risingEdges(levels, (value) => value > 0.09, 96 / rate);
  const drift = Math.abs(frames[1] - frames[0] - (sound[1] - sound[0]));
  assert(
    drift <= 0.040001,
    `Audio/video drift ${(drift * 1000).toFixed(1)} ms exceeds 40 ms (picture: ${frames.join(", ")}; audio: ${sound.join(", ")})`,
  );
  return { picture: frames, sound, drift };
}

function tapAudio() {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (next, ...args) {
    if (
      next === this.context.destination &&
      this.context instanceof AudioContext &&
      !window.lessonAudio
    ) {
      const context = this.context;
      const stream = context.createMediaStreamDestination();
      connect.call(this, stream);
      const constant = context.createConstantSource();
      const silence = context.createGain();
      silence.gain.value = 0.00001;
      constant.connect(silence).connect(stream);
      constant.start();
      const recorder = new MediaRecorder(stream.stream, {
        mimeType: "audio/webm;codecs=opus",
        audioBitsPerSecond: 192000,
      });
      const chunks = [];
      recorder.ondataavailable = (event) => chunks.push(event.data);
      window.lessonAudio = {
        start: () => recorder.start(),
        mark: () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => {
              const oscillator = context.createOscillator();
              oscillator.frequency.value = 8000;
              const level = context.createGain();
              level.gain.value = 0.45;
              oscillator.connect(level).connect(stream);
              oscillator.start();
              oscillator.stop(context.currentTime + 0.11);
              window.lessonVideo.flash(true);
              resolve(performance.now());
              setTimeout(() => window.lessonVideo.flash(false), 160);
            }),
          ),
        finish: () =>
          new Promise((resolve) => {
            recorder.onstop = async () =>
              resolve(
                Array.from(
                  new Uint8Array(await new Blob(chunks).arrayBuffer()),
                ),
              );
            recorder.stop();
          }),
      };
    }
    return connect.call(this, next, ...args);
  };
}

await mkdir(output, { recursive: true });
await lessonBrowser(async (browser, url) => {
  for (const lesson of selected) {
    const dir = await mkdtemp(
      join(process.env.TMPDIR || tmpdir(), "groove-video-"),
    );
    const context = await browser.newContext({
      viewport: size,
      serviceWorkers: "block",
      recordVideo: { dir, size },
    });
    try {
      await context.addInitScript(tapAudio);
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(url);
      await page.addScriptTag({
        path: new URL("./video-fx.js", import.meta.url).pathname,
      });
      await startLesson(page, lesson.id);
      await act(page, "play");
      await page.waitForFunction(() => Boolean(window.lessonAudio));
      await act(page, "play");
      await page.evaluate((title) => {
        window.lessonVideo.card(title, "Groove · Learn");
        window.lessonAudio.start();
      }, lesson.title);
      await sleep(450);
      const first = await page.evaluate(() => window.lessonAudio.mark());
      const cues = [];
      await sleep(2500);
      await page.evaluate(() => window.lessonVideo.reveal());
      for (const [index, step] of lesson.steps.entries()) {
        const text = step.caption ?? step.say;
        const start =
          ((await page.evaluate(() => performance.now())) - first) / 1000;
        await page.evaluate(
          ({ highlight, zoom }) =>
            window.lessonVideo.highlight(highlight, zoom),
          { highlight: step.highlight, zoom: step.zoom },
        );
        for (const action of step.demo) await act(page, action, true);
        await checkStep(page, lesson.id, index);
        await page.evaluate(() => window.lessonVideo.pass());
        const elapsed =
          ((await page.evaluate(() => performance.now())) - first) / 1000;
        await sleep(
          Math.max(
            0,
            (start + Math.max(3, text.split(/\s+/).length / 3) - elapsed) *
              1000,
          ),
        );
        cues.push({
          start,
          end: ((await page.evaluate(() => performance.now())) - first) / 1000,
          text,
        });
      }
      const elapsed = await page.evaluate(
        (first) => performance.now() - first,
        first,
      );
      await sleep(Math.max(0, 28_500 - elapsed));
      await page.evaluate(async (title) => {
        await (await import("/groove.js")).learnBoard.pause();
        window.lessonVideo.card("Now you try", title);
      }, lesson.title);
      await sleep(2500);
      await page.evaluate(() => window.lessonAudio.mark());
      await sleep(400);
      const recordedAudio = join(dir, "audio.webm");
      await writeFile(
        recordedAudio,
        Buffer.from(await page.evaluate(() => window.lessonAudio.finish())),
      );
      assert.deepEqual(errors, []);
      const video = page.video();
      await context.close();
      const picture = await video.path();
      const audio = join(dir, "audio.wav");
      ffmpeg([
        "-loglevel",
        "error",
        "-i",
        recordedAudio,
        "-af",
        "aresample=48000:async=480:first_pts=0:min_hard_comp=0.02",
        audio,
      ]);
      const sync = markers(picture, audio);
      const trim = 0.22;
      const duration = sync.picture[1] - sync.picture[0] - trim - 0.08;
      assert(
        duration >= 30 && duration <= 60,
        `${lesson.id} has length ${duration.toFixed(2)} s`,
      );
      await writeFile(join(dir, "captions.vtt"), captionFile(cues, trim));
      const filter = burn
        ? "drawbox=x=0:y=698:w=900:h=82:color=0x191917:t=fill,subtitles=captions.vtt:force_style='FontSize=18,MarginV=14'"
        : "drawbox=x=0:y=0:w=16:h=16:color=0x191917:t=fill";
      ffmpeg(
        [
          "-loglevel",
          "error",
          "-ss",
          String(sync.picture[0] + trim),
          "-i",
          picture,
          "-ss",
          String(sync.sound[0] + trim),
          "-i",
          audio,
          "-map",
          "0:v",
          "-map",
          "1:a",
          "-t",
          String(duration),
          "-vf",
          filter,
          "-c:v",
          "libx264",
          "-threads",
          "2",
          "-pix_fmt",
          "yuv420p",
          "-crf",
          "22",
          "-c:a",
          "aac",
          "-b:a",
          "160k",
          "-movflags",
          "+faststart",
          "lesson.mp4",
        ],
        dir,
      );
      const { stderr } = ffmpeg(
        ["-i", "lesson.mp4", "-vn", "-af", "volumedetect", "-f", "null", "-"],
        dir,
      );
      const peak = Number(
        /max_volume:\s*(-?[\d.]+)/.exec(stderr.toString())?.[1],
      );
      assert(
        peak < 0 && peak > -35,
        `${lesson.id} audio peaks at ${peak} dBFS`,
      );
      ffmpeg(
        [
          "-loglevel",
          "error",
          "-ss",
          "3.2",
          "-i",
          "lesson.mp4",
          "-frames:v",
          "1",
          "-update",
          "1",
          "poster.jpg",
        ],
        dir,
      );
      for (const [source, suffix] of [
        ["lesson.mp4", "mp4"],
        ["poster.jpg", "jpg"],
        ["captions.vtt", "vtt"],
      ]) {
        await copyFile(
          join(dir, source),
          join(output, `${lesson.id}${burn ? "-captioned" : ""}.${suffix}`),
        );
      }
      console.log(
        `${lesson.id}: ${duration.toFixed(2)} s, ${(sync.drift * 1000).toFixed(1)} ms drift, ${peak} dBFS peak`,
      );
    } finally {
      await context.close();
      await rm(dir, { recursive: true, force: true });
    }
  }
});
