import firstBeat from "./first-beat.js";
import homeNote from "./home-note.js";
import changePattern from "./change-pattern.js";
import shapeSong from "./shape-song.js";
import moveSound from "./move-sound.js";
import house from "./house.js";

export const sets = [
  { title: "Groovebox", lessons: [firstBeat] },
  { title: "Melodies", lessons: [homeNote] },
  { title: "Songs", lessons: [changePattern, shapeSong, moveSound, house] },
];

export const lessons = sets.flatMap(({ lessons }) =>
  lessons.flatMap((lesson) => lesson.parts ?? [lesson]),
);
